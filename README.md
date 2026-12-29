# Subcontract（契约模式）

**先写契约，用户点头，才把工作分包给隔离子智能体并行完成。**

Subcontract 是 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的插件。它增加一个名为 **契约模式** 的 Agent 预设：主智能体先写出可执行的契约文档，再用一张审批卡片请你确认契约内容、每个子写作者的模型与推理强度；**只有你点“同意并派发”后，宿主才启动子智能体**。子智能体只拿到文件读写/检索工具和契约，完成后自动唤醒主智能体；主智能体负责集成、验证与交付。

- 仓库：<https://github.com/ahao0150/dsh-subcontract>
- 版本：`0.2.0`
- 许可：MIT
- 要求：DSH `0.4.0-rc.1`（`engines.dsh: ^0.4.0-rc.1`）

## 工作流

```mermaid
sequenceDiagram
    participant U as 用户
    participant L as 主智能体（契约模式）
    participant H as Subcontract Host
    participant W as 契约写作者（隔离）

    U->>L: 描述任务
    L->>L: 写契约 .dsh/contracts/<任务>.md
    L->>U: 回答末尾的 action-card 审批块
    U->>U: 在卡片中确认/修改模型与推理强度
    U->>H: 同意并派发
    H->>W: 校验路由后并行启动
    W-->>L: 完成通知（自动唤醒）
    L->>L: 集成 + 验证
    L-->>U: 最终报告
```

1. **主智能体先写契约**：`<workspace>/.dsh/contracts/<任务短名>.md`。契约包含目标/非目标、交付物、文件归属、共享接口、集成顺序、验收命令和写作者报告格式。
2. **查询模型目录**：调用 `list_subagent_models` 获取当前允许的 provider、model 和 reasoning efforts。
3. **给出审批卡片**：主智能体的最终回答以一个顶层 `action-card` 代码块结束，其中包含契约预览、写作者分工与提示词、允许的模型路由以及 AI 推荐的模型/推理强度。
4. **用户审批**：卡片出现在回答下方。可以逐个写作者修改模型和推理强度；点 **同意并派发** 才会启动，点 **拒绝**（或 Not now）则不启动。
5. **子智能体并行工作**：同意后，Host 按卡片中的选择并行启动 `contract-worker`。子智能体完成后自动发出完成通知并唤起主智能体；主智能体不会调用 `wait_agent` 等待。
6. **集成与验证**：主智能体按契约收齐产物、运行验证并汇报。若全部写作者启动失败，卡片显示失败并允许重试；部分启动失败会列出未启动的写作者，且不会自动重试已启动的写作者。

拒绝或关闭卡片后，**不会启动任何写作者，也不会唤醒主智能体**；要继续时由用户再次给主智能体发消息。

## 安装

```powershell
# 桌面版
dsh plugin --profile desktop add github:ahao0150/dsh-subcontract

# Web 版
dsh plugin --profile web add github:ahao0150/dsh-subcontract
```

也可以在 DSH 的 **Plugins → Add plugin** 中填入仓库地址 `https://github.com/ahao0150/dsh-subcontract`。

安装后**新建一个会话**，在模式选择器中选择 **契约模式**。列表底部的 **契约写作者** 是内部预设，不需要手动选择。已有会话保留它加载时的预设版本；升级或重新安装后请使用新会话。

如果看不到模式或卡片，请刷新页面/重启 DSH；新加入的 Client 模块需要浏览器重新加载。

## 审批卡片

卡片使用 DSH 的 Action Cards 机制，显示在完成回答的下方：

- **契约审阅**：显示契约路径和截断预览，点 **查看契约全文** 展开 `contractPreview` 与 `sharedRead` 共享只读文件；
- **模型总览**：显示写作者、模型、可写文件与已调整数量；色块分布图对应每位写作者，图例可按模型筛选；
- **写作者视图**：**明细** 用表格逐人编辑，每页 8 人；**全员** 用卡片网格显示全部匹配项，适合 32 人及以上的多写作者场景，默认在 32 人及以上进入全员视图；
- **搜索与筛选**：可搜索写作者、任务、可写路径、共享只读路径、模型或推理强度，并只看已调整项；
- **写作者详情**：点击名字、文件或全员卡片，展开任务、全部可写文件、共享只读文件、派发提示词、AI 推荐和当前设置；全员视图可直接在详情中修改模型与强度；
- **批量设置**：先勾选写作者（可跨筛选与分页保留），或不勾选直接对当前筛选结果设置模型/强度；提交前显示目标人数与范围，并支持恢复推荐；
- **同意并派发 / 拒绝**：只有同意才启动写作者；拒绝不会启动，也不会唤醒主智能体；
- **派发结果**：成功后显示实际派发的写作者，以及每个写作者实际使用的模型和推理强度；部分/全部启动失败都有明确状态，失败后可重试。

AI 推荐默认值会预填在控件里；你修改后的选择会被 Host 记录到派发决定中，卡片重新渲染或重连后仍会回显实际选择，不会退回推荐默认值。勾选仅用于批量设置，**审批始终覆盖卡片中的全部写作者**。

卡片保持 DSH Action Cards 的卡片容器、字体和紧凑密度，视觉统一使用 `--dsw-alias-*`、`--dsw-radius-*` 与静态主题色令牌，支持浅色/深色主题、窄屏布局和键盘焦点样式。

## 隔离设计

### 主智能体：契约模式

主预设只暴露契约工作流需要的工具：

`read, write, edit, apply_patch, glob, grep, read_image, pwsh, bash, job_output, job_list, job_kill, list_subagent_models, send_message, list_agents, ask_user_question, todo_write, present`

- **没有 `subagent` 工具**：不能绕过审批直接派发。`tool-subagent` 实例只用于提供 `list_subagent_models` 查询模型目录，`subagent` 不在白名单里。
- **没有 `wait_agent`**：完成通知会自动唤醒主智能体；人设明确禁止等待、轮询或 shell 睡眠。
- 没有 `subagent_fork`、skills、Web、计划模式、目标、日程、插件管理、CUA 等。

### 契约写作者：内部预设

- 独立预设，不继承主预设的 persona 或插件树。
- `persona` 使用 `complete: true` + `includeRuntimeContext: false`：整个 system prompt 只有「契约写作者」这段固定提示（实测 351 个字符）。
- 工具白名单精确为 `read, write, edit, glob, grep`。
- 不携带 skills、shell、项目指令（AGENTS.md）、父对话、时间/进度提示或其他写作者的分工。
- 只读契约、相关接口和分工文件；不能运行测试、联网或继续委派。验证由主智能体负责。

## Host 与 Client

### Host（`index.js`）

- 通过 `ctx.actionCards.register()` 注册 `contract_dispatch` kind；details schema 校验卡片内容。除原有字段外，支持可选的 `sharedRead`（最多 200 个路径）与写作者 `files`（最多 100 个路径）；省略时归一化为空列表，旧卡片保持兼容。
- `contractPreview` 最多 12000 字符；Host 与 Client 使用同一套归一化规则。
- verbs：`approve`（`writes: true`，只读会话会被拒绝）和 `reject`。
- 同意时：
  1. 读取当前 `subagentModelSelection.allowedRoutes()`（设置关闭时只用父级当前路由）；
  2. 用 `llm.resolveCallConfig` 预检模型与推理强度；
  3. 记录 `starting`（包含实际选择）；
  4. 通过 `ctx.subagents.startActivation()` 以 `provider: spawn`、`agentPreset: contract-worker`、选中的 `provider/model/reasoningEffort` 并行启动所有写作者；
  5. 记录 `dispatched`；全部失败记录 `failed` 并允许重试，部分失败记录失败名单。
- 拒绝时只记录 `rejected`，不启动、不唤醒。
- Host 在 `starting` / `dispatched` / `failed` 决定数据中保存 `selections`（name/provider/model/reasoningEffort），供卡片回显与审计；状态通知只报告 `dispatched`/`failed`/`error`，不会把 worker prompt 再送回主智能体上下文。

### Client（`client.js`）

- 通过 `ctx.actionCards.register({ action, locale, Body })` 注册卡片 Body。
- 渲染契约全文折叠、模型分布与图例筛选、明细/全员视图、搜索与“仅看已调整”、逐人详情、批量设置、同意/拒绝按钮与派发状态。
- 32 人及以上默认全员视图；全员与明细共用同一份模型选择状态，搜索或筛选后批量设置的目标范围会在提交前显示。
- 使用 DSH 的 `--dsw-alias-*`、`--dsw-radius-*`、字体与静态主题色令牌；支持浅色/深色主题、窄屏和键盘焦点。
- 以 Host 决定里的 `selections` 为准回显，避免重渲染/重连后回到 AI 推荐默认值。

### 卡片块格式

主智能体人设要求最终回答以如下块结束（只出现一次，位于最外层，JSON 合法）：

````markdown
```action-card
{
  "action": "contract_dispatch",
  "title": "契约派发：<任务短名>",
  "brief": "<1-2 句摘要>",
  "details": {
    "contractPath": ".dsh/contracts/<任务短名>.md",
    "contractPreview": "<契约的可审阅正文，建议 800-4000 字，最多 12000 字符>",
    "sharedRead": ["src/types.js"],
    "workers": [
      {
        "name": "greet-js",
        "description": "实现 greet.js 的问候函数与边界处理",
        "files": ["greet.js"],
        "prompt": "先完整阅读契约文件 ...",
        "recommended": {"provider": "qianmu", "model": "deepseek-flash", "reasoningEffort": "high"}
      }
    ],
    "routes": [
      {"provider": "qianmu", "model": "deepseek-flash", "efforts": ["off", "low", "medium", "high", "xhigh", "max"]}
    ]
  }
}
```
````

- `workers` 的 `name` 使用小写字母、数字、连字符；`prompt` 只包含契约路径、写作者名字、负责/禁止修改的文件、输出报告要求。
- `description` 是简洁任务说明（最多 240 字符）；`files` 是该写作者独占的可写相对路径数组；`sharedRead` 是写作者可只读参考的共享路径数组。没有对应内容时可省略。
- `routes` 来自 `list_subagent_models`，用于客户端下拉框；`recommended` 是 AI 推荐默认值。
- Host 会在同意时按**当前**允许路由重新校验，不信任卡片里的路由列表；如果模型漏写 `routes`，Host 会把每个写作者的推荐模型补进可选项，保证至少能选到推荐模型。
- 卡片块在 UI 中隐藏；契约预览与路由会随回答进入会话日志，不要把密钥或令牌放进去。

## 已验证

- 当前 DSH `0.4.0-rc.1` 的 desktop profile 上，Host 行与两个预设均为 `active`。
- Host 逻辑单测（`node test/host_action_test.mjs`）通过：
  - details 校验与归一化（非法名称/重复名称/推荐路由补齐、`files` 去重、`sharedRead` 兼容与上限校验）
  - 同意后按选择启动两个工人，校验 `agentPreset: contract-worker`、选中模型/推理强度、`delivery: parent`，记录 `starting → dispatched` 与实际 `selections`
  - 拒绝：不启动任何工人，只记录 `rejected`
  - 未授权路由、模型/推理强度预检失败：返回 refused，不启动、不记录
  - 部分启动失败、全部启动失败、缺少/未知写作者选择
  - 40 个写作者的 details 校验与同意派发（40 个 `startActivation` 全部触发）；101 个写作者同样通过校验（不设人数上限）
- Client 注册与回显回归（`node test/client_registration_test.mjs`）通过：
  - 模拟 module loader / React 加载 `client.js`，确认注册了 `contractMode` locale 与 `contract_dispatch` Body
  - 未审批时默认显示 AI 推荐 `high`；派发/失败决定中的 `selections` 为 `low` 时回显 `low`，不会回到推荐默认值
  - 契约全文/共享只读展开、搜索、模型筛选、逐人详情、批量设置与恢复推荐
  - 40 个写作者默认全员视图并渲染 40 张写作者卡片；101 个写作者渲染 101 张，不设人数上限
- 真实 React + Chrome（Playwright）渲染预览通过：14/40/101 人、浅色/深色、1050px 与 390px 窄屏，无运行时错误；长列表和全员网格使用卡片内滚动。
- 真实模型提案测试脚本保留；本次 UI 升级未重跑真实模型调用（会消耗 API 费用）。上一版本 `python test/sdk_proposal_test.py --keep` 曾通过 **13/13**：
  - 隔离的临时 `DSH_HOME` + 官方 SDK profile，真实调用 `deepseek-official/deepseek-flash`
  - 模型先写出 `.dsh/contracts/greeting.md`
  - 根工具列表没有 `subagent`、`wait_agent`，有 `list_subagent_models`
  - 模型没有调用 `subagent`，`subagent.started` 数量为 0（提案阶段不派发）
  - 最终回答包含合法 `action-card` 块：两个写作者、有效 prompt、`routes`、推荐模型、契约预览与匹配的契约路径
  - 该 SDK profile 没有挂载 `actionCards` 服务，因此只验证提案生成；Host 派发路径由 Host 单测覆盖
- 基础派发流程已在桌面 GUI 验证；本次 UI 升级的渲染与交互由真实 React + Chrome 预览和 Client 回归测试覆盖。

## 开发与测试

```powershell
git clone https://github.com/ahao0150/dsh-subcontract.git
cd dsh-subcontract
node test\host_action_test.mjs
node test\client_registration_test.mjs
python test\sdk_proposal_test.py --keep   # 真实模型调用，会消耗 API 费用
```

- `sdk_proposal_test.py` 需要 `DEEPSEEK_API_KEY`（环境变量，或当前目录 / `$DSH_HOME/.env`）；还需要可用的 DSH 安装（Windows 默认从 `%LOCALAPPDATA%\Programs\DeepSeek Harness` 查找，可用 `DSH_NODE_EXECUTABLE` 覆盖）。
- 提案测试每次重建 `test/smoke-workspace`，把通知、最终回答、模型生成的卡片与汇总写入 `test/smoke-out/`；这些生成物已被 `.gitignore` 忽略。
- 测试脚本修改后请确保 `node --check index.js`、`node --check client.js` 通过。

## 文件结构

| 文件 | 说明 |
| --- | --- |
| `package.json` | bundle 清单；Host 入口、Client 导出、locale/icon 导出；`engines.dsh: ^0.4.0-rc.1` |
| `index.js` | Host 插件：`contract_dispatch` 审批卡 kind、路由校验、子智能体启动与决定记录 |
| `client.js` | 浏览器端卡片 Body：契约审阅、模型总览、明细/全员视图、搜索筛选、逐人详情、批量设置、同意/拒绝、状态与错误显示 |
| `cordis.patch.yml` | Host 行 + 两个 Agent 预设声明；契约模式人设含审批卡格式 |
| `locale/zh.json`, `locale/en.json` | Plugin Manager 显示标题/说明 |
| `icon.svg` | 原创图标（契约文档 + 三个并行节点） |
| `test/host_action_test.mjs` | Host 逻辑单测（无模型调用） |
| `test/client_registration_test.mjs` | 客户端注册、渲染与交互回归（本地 hook 运行时，无浏览器依赖） |
| `test/sdk_proposal_test.py` | 隔离 SDK 的真实模型提案测试 |
| `test/sdk-profile.patch.yml` | 提案测试用 overlay：启用预设注册表并设默认预设为 `contract` |

## 设计取舍与限制

- **审批是强制的**：主智能体没有 `subagent` 工具，只有 Host 的 `contract_dispatch` 审批处理器能在同意后调用 `ctx.subagents.startActivation`。
- **模型选项由模型写进卡片**：主智能体用 `list_subagent_models` 查询后把允许路由写进 `details.routes`；Host 在同意时重新校验。路由列表不完整时，用户只能看到模型写出的选项（推荐路由会自动补齐）。
- **审批状态机**：`starting`/`dispatched`/`rejected`/`dismissed` 不再开放操作；`failed` 允许重试。部分启动失败不自动重试，避免重复创建已启动的工人。
- **并发规模**：卡片不限制写作者数量和模型路由数量；单个写作者 `prompt` 最多 8000 字符，`contractPreview` 最多 12000 字符，`files` 每名写作者最多 100 个、`sharedRead` 最多 200 个，单个路径最多 300 字符。实际能同时运行多少写作者由 profile 的 `subagent.maxActiveSubagents` 决定（当前 desktop profile 为 100），例如 40 路并发需要该值不小于 40。
- **批量设置只改模型/强度**：勾选用于批量设置，不缩小审批范围；审批始终派发卡片中的全部写作者。批量修改模型后会保留原强度（若新模型支持），否则回到模型默认。
- **文件元数据用于审阅**：`files` 与 `sharedRead` 显示在卡片中，Host 不把它们作为文件权限的硬门禁；写作者的可写范围仍由契约、任务提示词和 DSH 文件工具约束。
- **拒绝后不唤醒**：用户需要再次发消息才能继续；卡片决定会在主智能体下一次请求时作为状态通知出现。
- **契约文件不是 Host 侧硬门禁**：主智能体被要求先写契约，但 Host 审批处理器没有读取/校验契约文件；需要更强保证时可以扩展 `ctx.fs` 检查。
- **写作者是工具能力隔离，不是安全沙箱**：它们通过 DSH 文件工具和会话沙箱读写；工具白名单限制能力，不构成进程/权限隔离。
- **契约模式工具是精选集**：没有 skills、Web、插件管理和 `subagent_fork`。需要常规模式能力时请切回标准模式。
- **模型输出上限**不在插件控制范围内；长推理导致写作者 `max-tokens` 时，请调整会话/模型路由的输出预算或缩小契约与分工。
- **子会话持久化**由 DSH 的 subagent/persistence 机制管理；它们不进入主会话上下文，只通过完成通知与显式消息交互。

## License

[MIT](LICENSE) © 2026 ahao0150
