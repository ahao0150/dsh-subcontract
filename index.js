/**
 * 契约模式的 Host 侧：注册 contract_dispatch 审批卡。
 * 用户在卡片上同意后，这里才真正启动 contract-worker 子智能体；拒绝只记录决定，不派发、不唤醒主智能体。
 */

const ACTION = 'contract_dispatch';
const WORKER_NAME = /^[a-z][a-z0-9-]{0,31}$/;
const CONTRACT_MAX = 12000;
const PATH_MAX = 300;
const FILES_MAX = 100;
const SHARED_READ_MAX = 200;

export const name = 'subcontract';
export const inject = ['actionCards', 'agents', 'subagents'];

function nonEmptyString(value, min, max) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length >= min && trimmed.length <= max ? trimmed : null;
}

function optionalString(value, max) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return undefined;
  return trimmed.length <= max ? trimmed : null;
}

function stringList(value, maxItems, maxLength) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return null;
  const seen = new Set();
  const result = [];
  for (const item of value) {
    if (typeof item !== 'string') return null;
    const trimmed = item.trim();
    if (!trimmed) continue;
    if (trimmed.length > maxLength) return null;
    if (seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length > maxItems) return null;
  }
  return result;
}

function routeKey(provider, model) {
  return provider + '\u0000' + model;
}

function normalizeEfforts(raw) {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) return null;
  const seen = new Set();
  const result = [];
  for (const item of raw) {
    let id;
    let label;
    if (typeof item === 'string') {
      id = nonEmptyString(item, 1, 100);
      label = id;
    } else if (item && typeof item === 'object' && !Array.isArray(item)) {
      id = nonEmptyString(item.id, 1, 100);
      label = optionalString(item.label, 100);
      if (id === null) return null;
    } else {
      return null;
    }
    if (!id || seen.has(id)) continue;
    seen.add(id);
    result.push({ id, ...(label && label !== id ? { label } : {}) });
    if (result.length > 30) return null;
  }
  return result;
}

/**
 * 校验并归一化 action-card 的 details。
 * @param {unknown} input - 卡片块里的 details。
 * @returns {{success: true, data: object} | {success: false}}
 */
export function parseDetails(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { success: false };
  const contractPath = nonEmptyString(input.contractPath, 1, PATH_MAX);
  const contractPreview = nonEmptyString(input.contractPreview, 1, CONTRACT_MAX);
  const sharedRead = stringList(input.sharedRead, SHARED_READ_MAX, PATH_MAX);
  if (!contractPath || !contractPreview || sharedRead === null) return { success: false };
  if (!Array.isArray(input.workers) || input.workers.length < 1) return { success: false };

  const workers = [];
  const names = new Set();
  for (const raw of input.workers) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { success: false };
    const workerName = nonEmptyString(raw.name, 1, 32);
    const description = nonEmptyString(raw.description, 1, 240);
    const prompt = nonEmptyString(raw.prompt, 1, 8000);
    const files = stringList(raw.files, FILES_MAX, PATH_MAX);
    if (!workerName || !WORKER_NAME.test(workerName) || workerName === 'lead' || names.has(workerName) || !description || !prompt || files === null) {
      return { success: false };
    }
    const rec = raw.recommended;
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return { success: false };
    const provider = nonEmptyString(rec.provider, 1, 120);
    const model = nonEmptyString(rec.model, 1, 200);
    const reasoningEffort = optionalString(rec.reasoningEffort, 100);
    if (!provider || !model || reasoningEffort === null) return { success: false };
    names.add(workerName);
    workers.push({
      name: workerName,
      description,
      prompt,
      files,
      recommended: { provider, model, ...(reasoningEffort ? { reasoningEffort } : {}) },
    });
  }

  if (input.routes !== undefined && !Array.isArray(input.routes)) return { success: false };
  const routes = [];
  const seenRoutes = new Set();
  for (const raw of input.routes || []) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { success: false };
    const provider = nonEmptyString(raw.provider, 1, 120);
    const model = nonEmptyString(raw.model, 1, 200);
    const label = optionalString(raw.label, 200);
    const defaultEffort = optionalString(raw.defaultEffort, 100);
    const efforts = normalizeEfforts(raw.efforts);
    if (!provider || !model || label === null || defaultEffort === null || efforts === null) return { success: false };
    const key = routeKey(provider, model);
    if (seenRoutes.has(key)) continue;
    seenRoutes.add(key);
    routes.push({
      provider,
      model,
      ...(label ? { label } : {}),
      ...(defaultEffort ? { defaultEffort } : {}),
      efforts,
    });
  }

  // 即使模型漏写了 routes，也保证每个写作者的推荐模型至少可被选中。
  for (const worker of workers) {
    const key = routeKey(worker.recommended.provider, worker.recommended.model);
    if (!seenRoutes.has(key)) {
      seenRoutes.add(key);
      routes.push({ provider: worker.recommended.provider, model: worker.recommended.model, efforts: [] });
    }
  }

  return { success: true, data: { contractPath, contractPreview, sharedRead, workers, routes } };
}

function shortError(error) {
  if (error && typeof error === 'object') {
    if (typeof error.message === 'string' && error.message.trim()) return error.message.trim().slice(0, 400);
    if (typeof error.code === 'string') return error.code.slice(0, 200);
  }
  return String(error).slice(0, 400);
}

function allowedRoutes(ctx, agent) {
  const service = ctx.get('subagentModelSelection');
  let routes;
  if (service && typeof service.allowedRoutes === 'function') routes = service.allowedRoutes();
  if (routes === undefined) {
    const current = agent.model && typeof agent.model.current === 'function' ? agent.model.current() : undefined;
    if (!current || !current.provider || !current.model) throw new Error('当前会话没有可用的模型路由');
    routes = [{ provider: current.provider, model: current.model }];
  }
  if (!Array.isArray(routes) || routes.length === 0) throw new Error('没有可用的子智能体模型路由');
  return routes;
}

function parseSelections(payload, workers) {
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.selections)) return null;
  const byName = new Map();
  for (const raw of payload.selections) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const workerName = nonEmptyString(raw.name, 1, 32);
    const provider = nonEmptyString(raw.provider, 1, 120);
    const model = nonEmptyString(raw.model, 1, 200);
    const reasoningEffort = optionalString(raw.reasoningEffort, 100);
    if (!workerName || !provider || !model || reasoningEffort === null || byName.has(workerName)) return null;
    byName.set(workerName, { provider, model, ...(reasoningEffort ? { reasoningEffort } : {}) });
  }
  if (byName.size !== workers.length) return null;
  const pairs = [];
  for (const worker of workers) {
    const selection = byName.get(worker.name);
    if (!selection) return null;
    pairs.push({ worker, selection });
  }
  return pairs;
}

export function apply(ctx) {
  ctx.effect(() => ctx.actionCards.register({
    action: ACTION,
    details: { safeParse: parseDetails },
    verbs: { approve: { writes: true }, reject: {} },
    // 失败（一个工人都没启动）可重试；starting/dispatched/rejected/dismissed 不再开放操作。
    openPhases: ['failed'],
    statusGuidance:
      'contract_dispatch 卡片：dispatched 表示用户已同意且写作者已派发，完成通知会自动唤起主智能体；'
      + 'failed 表示没有任何写作者启动，可重试；rejected 或 dismissed 表示用户未同意，不要继续派发，'
      + '需要用户再发消息才能继续。',
    statusFields: ['dispatched', 'failed', 'error'],
    async act(agent, proposal, verb, payload) {
      if (verb === 'reject') {
        const decision = { cardId: proposal.cardId, action: ACTION, phase: 'rejected' };
        ctx.actionCards.record(agent, decision);
        return { status: 'settled', decision };
      }
      if (verb !== 'approve') return { status: 'refused', reason: 'unavailable' };

      const { workers } = proposal.details;
      const pairs = parseSelections(payload, workers);
      if (!pairs) return { status: 'refused', reason: '写作者或模型选择不完整' };

      let allowed;
      try {
        allowed = allowedRoutes(ctx, agent);
      } catch (error) {
        return { status: 'refused', reason: shortError(error) };
      }
      const llm = ctx.get('llm');
      if (!llm || typeof llm.resolveCallConfig !== 'function') {
        return { status: 'refused', reason: 'llm 服务不可用，无法校验模型选择' };
      }
      for (const { selection } of pairs) {
        if (!allowed.some(route => route.provider === selection.provider && route.model === selection.model)) {
          return { status: 'refused', reason: `模型路由 ${selection.provider}/${selection.model} 不在当前允许范围内` };
        }
        try {
          await llm.resolveCallConfig({
            provider: selection.provider,
            model: selection.model,
            ...(selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {}),
          }, new AbortController().signal);
        } catch (error) {
          return { status: 'refused', reason: `模型或推理强度不可用：${shortError(error)}` };
        }
      }

      const record = (phase, data) => {
        const decision = { cardId: proposal.cardId, action: ACTION, phase, ...(data && Object.keys(data).length ? { data } : {}) };
        ctx.actionCards.record(agent, decision);
        return decision;
      };
      // 记录用户最终确认的选择，供卡片在重新渲染/重连后回显，而不是退回 AI 推荐默认值。
      const attemptedSelections = pairs.map(({ worker, selection }) => ({
        name: worker.name,
        provider: selection.provider,
        model: selection.model,
        ...(selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {}),
      }));
      record('starting', { selections: attemptedSelections });

      const controller = new AbortController();
      const settled = await Promise.allSettled(pairs.map(async ({ worker, selection }) => {
        const started = await ctx.subagents.startActivation({
          provider: 'spawn',
          label: worker.description,
          name: worker.name,
          prompt: [{ type: 'text', text: worker.prompt }],
          parent: agent,
          agentPreset: 'contract-worker',
          agentOptions: {
            provider: selection.provider,
            model: selection.model,
            ...(selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {}),
          },
          maxDepth: 1,
          signal: controller.signal,
          delivery: 'parent',
        });
        return {
          name: started.name,
          childId: started.childId,
          provider: selection.provider,
          model: selection.model,
          ...(selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {}),
        };
      }));

      const started = [];
      const failures = [];
      settled.forEach((result, index) => {
        const worker = pairs[index].worker;
        if (result.status === 'fulfilled') started.push(result.value);
        else failures.push({ name: worker.name, error: shortError(result.reason) });
      });

      if (started.length === 0) {
        const error = failures.map(item => `${item.name}: ${item.error}`).join('; ').slice(0, 800) || '没有写作者启动';
        const decision = record('failed', {
          selections: attemptedSelections,
          failed: failures.map(item => item.name),
          error,
        });
        return { status: 'settled', decision };
      }
      const data = {
        selections: attemptedSelections,
        dispatched: started.map(item => item.name),
        ...(failures.length ? {
          failed: failures.map(item => item.name),
          error: failures.map(item => `${item.name}: ${item.error}`).join('; ').slice(0, 800),
        } : {}),
      };
      const decision = record('dispatched', data);
      return { status: 'settled', decision };
    },
  }), 'subcontract: approval card');
}
