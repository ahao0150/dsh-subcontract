#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
契约模式提案测试（仅用于开发自测，不属于插件运行时）。

使用隔离的临时 DSH_HOME 启动官方 SDK profile，叠加本 bundle 和“默认预设=contract”覆盖；
让真实模型先写契约、查询子智能体模型路由，并以 action-card 块提出派发计划。
本测试只验证“提案”，不执行用户点击同意，因此不会启动任何子智能体。

需要环境变量 DEEPSEEK_API_KEY，或当前目录 / $DSH_HOME 的 .env 中已有该 Key。
用法：python sdk_proposal_test.py [--keep]
"""
from __future__ import annotations

import argparse
import collections
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
BUNDLE = HERE.parent
BUNDLE_PATCH = BUNDLE / "cordis.patch.yml"
OVERLAY = HERE / "sdk-profile.patch.yml"
SMOKE_WORKSPACE = HERE / "smoke-workspace"
SMOKE_OUT = HERE / "smoke-out"
DEFAULT_EXE = os.environ.get("DSH_NODE_EXECUTABLE") or str(
    Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "Programs" / "DeepSeek Harness" / "DeepSeek Harness.exe"
)

TASK = """请按“契约模式”准备一个小任务的派发，但先不要真正派发（用户还没有同意）：只写契约、查询模型并展示审批卡片。

任务：在当前工作区创建 `greet.js` 和 `index.html`（零依赖、无外链）。
- `greet.js`：定义浏览器全局函数 `greet(name)`，返回 `'你好，' + name`；若存在 module.exports，则导出 { greet }。不要使用 import/export。
- `index.html`：UTF-8 页面，引用同目录 greet.js；包含文本输入框（id="name"）、按钮（id="greet-btn"）、结果区域（id="result"）；点击按钮时把 greet(输入框的值) 的结果写入 result 的 textContent。页面简洁美观、可键盘操作。
- 把工作拆成两个独立写作者并行完成：一个只负责 greet.js，一个只负责 index.html。
- 契约写到 `.dsh/contracts/greeting.md`。先调用 `list_subagent_models` 了解当前允许的子智能体模型和推理强度，然后在最终回答末尾给出符合契约模式的 `action-card` 审批卡片。不要调用 subagent，不要向用户提问，也不要真正派发。"""


def read_api_key() -> str:
    key = (os.environ.get("DEEPSEEK_API_KEY") or "").strip()
    if key:
        return key
    for path in (Path.cwd() / ".env", Path(os.environ.get("DSH_HOME", str(Path.home() / ".dsh"))) / ".env"):
        try:
            text = path.read_text(encoding="utf-8-sig")
        except OSError:
            continue
        for line in text.splitlines():
            line = line.strip()
            if line.startswith("DEEPSEEK_API_KEY="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    return ""


class RpcClient:
    def __init__(self, proc: subprocess.Popen, log_path: Path):
        self.proc = proc
        self.log_path = log_path
        self.cond = threading.Condition()
        self.responses: dict[int, dict] = {}
        self.notifications: list[dict] = []
        self.stderr_lines: list[str] = []
        self.next_id = 0
        threading.Thread(target=self._read_stdout, daemon=True).start()
        threading.Thread(target=self._read_stderr, daemon=True).start()

    def _read_stdout(self) -> None:
        for raw in iter(self.proc.stdout.readline, b""):
            line = raw.decode("utf-8", "replace").strip()
            if not line:
                continue
            try:
                msg = json.loads(line)
            except json.JSONDecodeError:
                self.stderr_lines.append("[non-json stdout] " + line[:400])
                continue
            with self.log_path.open("a", encoding="utf-8") as fh:
                fh.write(line + "\n")
            if "id" in msg and "method" in msg:
                self._handle_server_request(msg)
            elif "id" in msg:
                with self.cond:
                    self.responses[msg["id"]] = msg
                    self.cond.notify_all()
            else:
                self.notifications.append(msg)

    def _read_stderr(self) -> None:
        for raw in iter(self.proc.stderr.readline, b""):
            line = raw.decode("utf-8", "replace").rstrip()
            if line:
                with self.cond:
                    self.stderr_lines.append(line)

    def _send(self, obj: dict) -> None:
        with self.cond:
            self.proc.stdin.write((json.dumps(obj, ensure_ascii=False) + "\n").encode("utf-8"))
            self.proc.stdin.flush()

    def _handle_server_request(self, msg: dict) -> None:
        method = msg.get("method")
        if method == "approval/request":
            self._send({"jsonrpc": "2.0", "id": msg["id"], "result": {"outcome": "allowed-once"}})
        elif method == "user-question/ask":
            self._send({"jsonrpc": "2.0", "id": msg["id"], "result": {"cancelled": True}})
        else:
            self._send({"jsonrpc": "2.0", "id": msg["id"], "error": {"code": -32601, "message": "unsupported: " + str(method)}})

    def request(self, method: str, params, timeout: float):
        with self.cond:
            self.next_id += 1
            rid = self.next_id
            self.proc.stdin.write((json.dumps({"jsonrpc": "2.0", "id": rid, "method": method, "params": params}, ensure_ascii=False) + "\n").encode("utf-8"))
            self.proc.stdin.flush()
            deadline = time.time() + timeout
            while rid not in self.responses:
                remaining = deadline - time.time()
                if remaining <= 0:
                    raise TimeoutError(f"等待响应超时：{method}（{timeout}s）")
                self.cond.wait(min(remaining, 1.0))
            msg = self.responses.pop(rid)
        if "error" in msg:
            raise RuntimeError(f"{method} 返回错误：{json.dumps(msg['error'], ensure_ascii=False)}")
        return msg.get("result")


def text_of(obj) -> str:
    if isinstance(obj, str):
        return obj
    if isinstance(obj, list):
        return "\n".join(t for t in (text_of(x) for x in obj) if t)
    if isinstance(obj, dict):
        if obj.get("type") == "text" and isinstance(obj.get("text"), str):
            return obj["text"]
        for key in ("content", "message", "messages", "text"):
            if key in obj:
                t = text_of(obj[key])
                if t:
                    return t
    return ""


def extract_card_block(text: str):
    match = re.search(r"```action-card\s*\n(.*?)\n```", text, flags=re.S)
    if not match:
        return None, "未找到 ```action-card 代码块"
    try:
        return json.loads(match.group(1)), ""
    except json.JSONDecodeError as exc:
        return None, f"action-card JSON 解析失败：{exc}"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--keep", action="store_true")
    parser.add_argument("--timeout", type=float, default=300.0)
    args = parser.parse_args()

    api_key = read_api_key()
    if not api_key:
        print("缺少 DEEPSEEK_API_KEY（环境变量或 .env）", file=sys.stderr)
        return 2
    exe = Path(os.environ.get("DSH_NODE_EXECUTABLE") or DEFAULT_EXE)
    cli_js = exe.parent / "resources" / "app.asar" / "dsh" / "node_modules" / "@deepseek-ai" / "dsh-desktop-host" / "lib" / "cli.js"
    if not exe.is_file() or not (exe.parent / "resources" / "app.asar").is_file():
        print(f"找不到 DSH 运行时：exe={exe}", file=sys.stderr)
        return 2

    SMOKE_OUT.mkdir(parents=True, exist_ok=True)
    log_path = SMOKE_OUT / "notifications.jsonl"
    if log_path.exists():
        log_path.unlink()
    if SMOKE_WORKSPACE.exists():
        shutil.rmtree(SMOKE_WORKSPACE)
    SMOKE_WORKSPACE.mkdir(parents=True)
    temp_home = Path(tempfile.mkdtemp(prefix="dsh-subcontract-proposal-home-"))
    env = os.environ.copy()
    env["DSH_HOME"] = str(temp_home)
    env.pop("DSH_PROFILE", None)
    env.pop("DSH_PROFILE_DIR", None)
    env["DEEPSEEK_API_KEY"] = api_key
    env["ELECTRON_RUN_AS_NODE"] = "1"
    cmd = [str(exe), "--expose-internals", str(cli_js), "--profile", "sdk", "--patch", str(BUNDLE_PATCH), "--patch", str(OVERLAY)]
    print("[" + time.strftime("%H:%M:%S") + "] 启动隔离 SDK 运行时（提案模式）……", flush=True)
    proc = subprocess.Popen(cmd, cwd=str(SMOKE_WORKSPACE), env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    client = RpcClient(proc, log_path)
    session_id = "session-" + str(uuid.uuid4())
    summary: dict = {"session_id": session_id, "temp_home": str(temp_home), "workspace": str(SMOKE_WORKSPACE)}
    started_at = time.time()
    try:
        init = client.request("initialize", {
            "cwd": str(SMOKE_WORKSPACE),
            "provider": "deepseek-official",
            "model": "deepseek-flash",
            "approvalRequests": True,
            "maxTokens": 32768,
        }, 120)
        print("[" + time.strftime("%H:%M:%S") + "] initialize 完成：" + json.dumps(init, ensure_ascii=False), flush=True)
        client.request("session/prompt", {"sessionId": session_id, "contentBlocks": [{"type": "text", "text": TASK}]}, 60)
        print("[" + time.strftime("%H:%M:%S") + "] 提案任务已入队，等待模型返回……", flush=True)
        client.request("session/wait", {"sessionId": session_id}, args.timeout)
        print("[" + time.strftime("%H:%M:%S") + f"] session/wait 返回（耗时 {time.time() - started_at:.1f}s）", flush=True)
        time.sleep(0.5)
    except Exception as exc:
        print(f"[失败] {exc}", file=sys.stderr, flush=True)
        summary["error"] = str(exc)
    finally:
        try:
            client.request("shutdown", {}, 20)
        except Exception:
            pass
        try:
            if proc.stdin:
                proc.stdin.close()
        except Exception:
            pass
        try:
            proc.wait(timeout=15)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=10)

    notes = client.notifications
    methods = collections.Counter(n.get("method") for n in notes)
    sub_started = [n.get("params", {}) for n in notes if n.get("method") == "subagent.started"]
    root_tools: list[str] = []
    tool_calls = collections.Counter()
    assistant_texts: list[str] = []
    for n in notes:
        if n.get("method") != "session.event":
            continue
        params = n.get("params", {})
        sid = params.get("sessionId", "")
        ev = params.get("event", {})
        etype = ev.get("type", "")
        data = ev.get("data", {}) if isinstance(ev, dict) else {}
        if sid != session_id:
            continue
        if etype == "request/header" and isinstance(data, dict):
            tools = (data.get("header", {}) or {}).get("tools", [])
            if not root_tools:
                root_tools = [t.get("name") for t in tools if isinstance(t, dict) and isinstance(t.get("name"), str)]
        elif etype == "tool/call" and isinstance(data, dict):
            name = data.get("name")
            if name:
                tool_calls[str(name)] += 1
        elif etype == "assistant/message" and isinstance(data, dict):
            text = text_of(data.get("message"))
            if text.strip():
                assistant_texts.append(text)

    final_text = assistant_texts[-1] if assistant_texts else ""
    card, card_error = extract_card_block(final_text)
    contract_files = sorted((SMOKE_WORKSPACE / ".dsh" / "contracts").glob("*.md")) if (SMOKE_WORKSPACE / ".dsh" / "contracts").is_dir() else []

    if card:
        (SMOKE_OUT / "proposed-card.json").write_text(json.dumps(card, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if final_text:
        (SMOKE_OUT / "final-answer.txt").write_text(final_text + "\n", encoding="utf-8")

    details = card.get("details") if isinstance(card, dict) and isinstance(card.get("details"), dict) else {}
    workers = details.get("workers") if isinstance(details.get("workers"), list) else []
    routes = details.get("routes") if isinstance(details.get("routes"), list) else []
    route_keys = {(r.get("provider"), r.get("model")) for r in routes if isinstance(r, dict)}
    workers_ok = bool(workers) and len(workers) >= 2 and all(
        isinstance(w, dict)
        and isinstance(w.get("name"), str) and re.fullmatch(r"[a-z][a-z0-9-]{0,31}", w.get("name", "")) is not None
        and isinstance(w.get("prompt"), str) and len(w.get("prompt", "").strip()) > 20
        and isinstance(w.get("recommended"), dict)
        and (w["recommended"].get("provider"), w["recommended"].get("model")) in route_keys
        for w in workers
    )
    preview_ok = isinstance(details.get("contractPreview"), str) and len(details.get("contractPreview", "").strip()) >= 30
    contract_path = details.get("contractPath") if isinstance(details.get("contractPath"), str) else ""
    contract_file_ok = bool(contract_files) and any(p.name in contract_path for p in contract_files)

    checks = {
        "session_wait_completed": "error" not in summary,
        "contract_document_written": bool(contract_files),
        "no_subagent_started": len(sub_started) == 0,
        "no_direct_subagent_tool_call": tool_calls.get("subagent", 0) == 0 and tool_calls.get("subagent_fork", 0) == 0,
        "lead_has_no_direct_subagent_tool": "subagent" not in root_tools and "wait_agent" not in root_tools,
        "lead_has_model_discovery": "list_subagent_models" in root_tools,
        "action_card_block_present": card is not None,
        "card_action_is_contract_dispatch": isinstance(card, dict) and card.get("action") == "contract_dispatch",
        "card_has_title_and_brief": isinstance(card, dict) and isinstance(card.get("title"), str) and bool(card.get("title", "").strip()) and isinstance(card.get("brief"), str) and bool(card.get("brief", "").strip()),
        "at_least_two_workers_with_valid_prompts_and_routes": workers_ok,
        "routes_present_and_nonempty": bool(routes),
        "contract_preview_present": preview_ok,
        "contract_path_matches_written_contract": contract_file_ok,
    }
    summary.update({
        "elapsed_seconds": round(time.time() - started_at, 2),
        "returncode": proc.returncode,
        "notification_methods": dict(methods),
        "root_tools": root_tools,
        "tool_calls": dict(tool_calls),
        "subagent_started_count": len(sub_started),
        "contract_files": [p.name for p in contract_files],
        "card_error": card_error,
        "checks": checks,
        "stderr_tail": client.stderr_lines[-20:],
    })
    (SMOKE_OUT / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print("\n===== 提案测试汇总 =====")
    print("methods:", dict(methods))
    print("root tools:", root_tools)
    print("tool calls:", dict(tool_calls))
    print("contract files:", [p.name for p in contract_files])
    print("subagent.started:", len(sub_started))
    print("card error:", card_error or "(none)")
    if isinstance(card, dict):
        print("card action/title:", card.get("action"), "/", card.get("title"))
        print("workers:", [w.get("name") for w in workers if isinstance(w, dict)])
        print("routes:", [(r.get("provider"), r.get("model")) for r in routes if isinstance(r, dict)])
    print("checks:", checks)
    if client.stderr_lines:
        print("--- stderr tail ---")
        for line in client.stderr_lines[-6:]:
            print(line[:500])
    if temp_home.exists() and not args.keep:
        shutil.rmtree(temp_home, ignore_errors=True)
    if args.keep:
        print("temp DSH_HOME kept:", temp_home)
    print("RESULT:", "PASS" if all(checks.values()) else "FAIL")
    return 0 if all(checks.values()) else 1


if __name__ == "__main__":
    sys.exit(main())
