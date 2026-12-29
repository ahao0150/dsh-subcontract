// Host-side unit test for the contract_dispatch approval card. No DSH process or model calls.
import assert from 'node:assert/strict';
import { apply, parseDetails } from '../index.js';

const detailsInput = {
  contractPath: '.dsh/contracts/demo.md',
  contractPreview: '契约预览：创建 greet.js 和 index.html，两个写作者各自只写自己的文件。',
  sharedRead: ['src/types.js'],
  workers: [
    {
      name: 'greet-js',
      description: '实现 greet.js',
      prompt: '先完整阅读契约文件 `.dsh/contracts/demo.md`。你是写作者 `greet-js`，只负责 `greet.js`。',
      files: ['src/greet.js'],
      recommended: { provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'high' },
    },
    {
      name: 'page',
      description: '实现 index.html',
      prompt: '先完整阅读契约文件 `.dsh/contracts/demo.md`。你是写作者 `page`，只负责 `index.html`。',
      files: ['index.html'],
      recommended: { provider: 'qianmu', model: 'deepseek-flash' },
    },
  ],
  routes: [
    { provider: 'qianmu', model: 'deepseek-flash', efforts: ['off', 'low', 'medium', 'high', 'xhigh', 'max'] },
    { provider: 'codex-chatgpt', model: 'gpt-6.3-astra', label: 'GPT-6.3-Astra', efforts: [{ id: 'low', label: 'Low' }, 'high'] },
  ],
};

function makeHarness(options = {}) {
  const registered = [];
  const decisions = [];
  const starts = [];
  const resolved = [];
  const agent = { id: 'root', model: { current: () => ({ provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'high' }) } };
  const services = {
    llm: {
      resolveCallConfig: async (config) => {
        if (options.rejectRoute && config.model === options.rejectRoute) throw new Error('route rejected');
        resolved.push(config);
      },
    },
    subagentModelSelection: {
      allowedRoutes: () => options.allowedRoutes ?? [
        { provider: 'qianmu', model: 'deepseek-flash' },
        { provider: 'codex-chatgpt', model: 'gpt-6.3-astra' },
      ],
    },
  };
  const ctx = {
    effect(fn) { return fn(); },
    get(name) { return services[name]; },
    actionCards: {
      register(kind) { registered.push(kind); return () => {}; },
      record(_agent, decision) { decisions.push(decision); },
    },
    subagents: {
      async startActivation(spec) {
        if (options.failAll || options.failName === spec.name) throw new Error('start failed for ' + spec.name);
        starts.push(spec);
        return { name: spec.name, childId: 'child-' + spec.name, result: Promise.resolve({}), dispose: async () => {} };
      },
    },
  };
  apply(ctx);
  assert.equal(registered.length, 1);
  const kind = registered[0];
  const parsed = kind.details.safeParse(options.proposalDetails ?? detailsInput);
  assert.equal(parsed.success, true);
  const proposal = {
    cardId: 'card-1', action: 'contract_dispatch', title: '契约派发：demo', brief: '派发两个写作者', turn: 1, details: parsed.data,
  };
  return { kind, agent, proposal, decisions, starts, resolved };
}

// 1. details 校验与归一化
{
  const parsed = parseDetails(detailsInput);
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.workers.length, 2);
  assert.deepEqual(parsed.data.sharedRead, ['src/types.js']);
  assert.deepEqual(parsed.data.workers[0].files, ['src/greet.js']);
  assert.deepEqual(parsed.data.routes[1].efforts, [{ id: 'low', label: 'Low' }, { id: 'high' }]);
  assert.equal(parseDetails({ ...detailsInput, workers: [] }).success, false);
  assert.equal(parseDetails({ ...detailsInput, workers: [{ ...detailsInput.workers[0], name: 'Lead' }] }).success, false);
  assert.equal(parseDetails({ ...detailsInput, workers: [{ ...detailsInput.workers[0], name: 'greet-js' }, { ...detailsInput.workers[1], name: 'greet-js' }] }).success, false);
  // 推荐路由不在 routes 时自动补上，保证卡片至少有推荐模型
  const missingRoute = parseDetails({ ...detailsInput, routes: [] });
  assert.equal(missingRoute.success, true);
  assert.equal(missingRoute.data.routes.length, 1);
  assert.equal(missingRoute.data.routes[0].model, 'deepseek-flash');
  // 旧卡片没有 files/sharedRead 时仍然兼容，并归一化为空列表。
  const legacy = parseDetails({
    ...detailsInput,
    sharedRead: undefined,
    workers: detailsInput.workers.map(worker => ({ ...worker, files: undefined })),
  });
  assert.equal(legacy.success, true);
  assert.deepEqual(legacy.data.sharedRead, []);
  assert.deepEqual(legacy.data.workers.map(worker => worker.files), [[], []]);
  // 文件元数据去重；非法类型、超限内容整体拒绝。
  const deduped = parseDetails({
    ...detailsInput,
    workers: [{ ...detailsInput.workers[0], files: ['src/greet.js', 'src/greet.js'] }, detailsInput.workers[1]],
  });
  assert.equal(deduped.success, true);
  assert.deepEqual(deduped.data.workers[0].files, ['src/greet.js']);
  assert.equal(parseDetails({ ...detailsInput, sharedRead: 'src/types.js' }).success, false);
  assert.equal(parseDetails({ ...detailsInput, workers: [{ ...detailsInput.workers[0], files: [42] }, detailsInput.workers[1]] }).success, false);
  assert.equal(parseDetails({ ...detailsInput, contractPreview: 'x'.repeat(12001) }).success, false);
}

// 2. 同意：按所选模型/推理强度启动两个工人，记录 starting → dispatched
{
  const { kind, agent, proposal, decisions, starts, resolved } = makeHarness();
  const result = await kind.act(agent, proposal, 'approve', {
    selections: [
      { name: 'greet-js', provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'medium' },
      { name: 'page', provider: 'codex-chatgpt', model: 'gpt-6.3-astra', reasoningEffort: 'low' },
    ],
  });
  assert.equal(result.status, 'settled');
  assert.equal(result.decision.phase, 'dispatched');
  assert.deepEqual(result.decision.data.dispatched.sort(), ['greet-js', 'page']);
  assert.deepEqual(result.decision.data.selections, [
    { name: 'greet-js', provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'medium' },
    { name: 'page', provider: 'codex-chatgpt', model: 'gpt-6.3-astra', reasoningEffort: 'low' },
  ]);
  assert.deepEqual(decisions[0].data.selections, result.decision.data.selections);
  assert.deepEqual(decisions.map(d => d.phase), ['starting', 'dispatched']);
  assert.equal(starts.length, 2);
  const greet = starts.find(s => s.name === 'greet-js');
  assert.equal(greet.provider, 'spawn');
  assert.equal(greet.agentPreset, 'contract-worker');
  assert.deepEqual(greet.agentOptions, { provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'medium' });
  assert.equal(greet.delivery, 'parent');
  const page = starts.find(s => s.name === 'page');
  assert.deepEqual(page.agentOptions, { provider: 'codex-chatgpt', model: 'gpt-6.3-astra', reasoningEffort: 'low' });
  assert.equal(resolved.length, 2);
}

// 3. 拒绝：不启动任何工人，只记录 rejected
{
  const { kind, agent, proposal, decisions, starts } = makeHarness();
  const result = await kind.act(agent, proposal, 'reject', undefined);
  assert.equal(result.status, 'settled');
  assert.equal(result.decision.phase, 'rejected');
  assert.equal(result.decision.data, undefined);
  assert.equal(starts.length, 0);
  assert.deepEqual(decisions.map(d => d.phase), ['rejected']);
}

// 4. 未授权路由：拒绝操作、不启动、不记录
{
  const { kind, agent, proposal, decisions, starts } = makeHarness({ allowedRoutes: [{ provider: 'qianmu', model: 'deepseek-flash' }] });
  const result = await kind.act(agent, proposal, 'approve', {
    selections: [
      { name: 'greet-js', provider: 'qianmu', model: 'deepseek-flash' },
      { name: 'page', provider: 'codex-chatgpt', model: 'gpt-6.3-astra' },
    ],
  });
  assert.equal(result.status, 'refused');
  assert.match(result.reason, /不在当前允许范围/);
  assert.equal(starts.length, 0);
  assert.equal(decisions.length, 0);
}

// 5. 模型/推理强度预检失败：拒绝操作、不启动、不记录
{
  const { kind, agent, proposal, decisions, starts } = makeHarness({ rejectRoute: 'gpt-6.3-astra' });
  const result = await kind.act(agent, proposal, 'approve', {
    selections: [
      { name: 'greet-js', provider: 'qianmu', model: 'deepseek-flash' },
      { name: 'page', provider: 'codex-chatgpt', model: 'gpt-6.3-astra' },
    ],
  });
  assert.equal(result.status, 'refused');
  assert.match(result.reason, /模型或推理强度不可用/);
  assert.equal(starts.length, 0);
  assert.equal(decisions.length, 0);
}

// 6. 部分启动失败：已启动的工人保留，记录 dispatched + failed
{
  const { kind, agent, proposal, decisions, starts } = makeHarness({ failName: 'greet-js' });
  const result = await kind.act(agent, proposal, 'approve', {
    selections: [
      { name: 'greet-js', provider: 'qianmu', model: 'deepseek-flash' },
      { name: 'page', provider: 'qianmu', model: 'deepseek-flash' },
    ],
  });
  assert.equal(result.status, 'settled');
  assert.equal(result.decision.phase, 'dispatched'); // page 已启动，因此是部分派发
  assert.deepEqual(result.decision.data.failed, ['greet-js']);
  assert.equal(result.decision.data.selections.length, 2);
  assert.equal(starts.length, 1);
  assert.deepEqual(decisions.map(d => d.phase), ['starting', 'dispatched']);
  assert.ok(kind.openPhases.includes('failed'));
}

// 6b. 全部启动失败：记录 failed，可重试；没有工人启动
{
  const { kind, agent, proposal, decisions, starts } = makeHarness({ failAll: true });
  const result = await kind.act(agent, proposal, 'approve', {
    selections: [
      { name: 'greet-js', provider: 'qianmu', model: 'deepseek-flash' },
      { name: 'page', provider: 'qianmu', model: 'deepseek-flash' },
    ],
  });
  assert.equal(result.status, 'settled');
  assert.equal(result.decision.phase, 'failed');
  assert.deepEqual(result.decision.data.failed.sort(), ['greet-js', 'page']);
  assert.equal(result.decision.data.selections.length, 2);
  assert.match(result.decision.data.error, /start failed/);
  assert.equal(starts.length, 0);
  assert.deepEqual(decisions.map(d => d.phase), ['starting', 'failed']);
}

// 7. 缺少选择、未知写作者、错误字段：拒绝
{
  const { kind, agent, proposal, starts } = makeHarness();
  assert.equal((await kind.act(agent, proposal, 'approve', { selections: [] })).status, 'refused');
  assert.equal((await kind.act(agent, proposal, 'approve', {
    selections: [
      { name: 'greet-js', provider: 'qianmu', model: 'deepseek-flash' },
      { name: 'ghost', provider: 'qianmu', model: 'deepseek-flash' },
    ],
  })).status, 'refused');
  assert.equal(starts.length, 0);
}

// 8. 大规模派发：40 个写作者（与 40 路并发实测一致）必须通过校验；插件不设人数上限
{
  const many = {
    ...detailsInput,
    workers: Array.from({ length: 40 }, (_, index) => ({
      name: 'worker-' + index,
      description: '写作者 ' + index,
      prompt: '先完整阅读契约文件 `.dsh/contracts/demo.md`。你是写作者 `worker-' + index + '`。',
      recommended: { provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'low' },
    })),
  };
  const parsed = parseDetails(many);
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.workers.length, 40);
  assert.equal(parsed.data.workers[39].recommended.reasoningEffort, 'low');

  const { kind, agent, proposal, starts } = makeHarness({
    proposalDetails: many,
    allowedRoutes: [{ provider: 'qianmu', model: 'deepseek-flash' }],
  });
  const result = await kind.act(agent, proposal, 'approve', {
    selections: parsed.data.workers.map(worker => ({
      name: worker.name,
      provider: 'qianmu',
      model: 'deepseek-flash',
      reasoningEffort: 'low',
    })),
  });
  assert.equal(result.status, 'settled');
  assert.equal(result.decision.phase, 'dispatched');
  assert.equal(starts.length, 40);
  assert.equal(result.decision.data.selections.length, 40);

  const overHundred = {
    ...many,
    workers: Array.from({ length: 101 }, (_, index) => ({
      name: 'worker-' + index,
      description: '写作者 ' + index,
      prompt: '任务 ' + index,
      recommended: { provider: 'qianmu', model: 'deepseek-flash' },
    })),
  };
  const parsedOverHundred = parseDetails(overHundred);
  assert.equal(parsedOverHundred.success, true);
  assert.equal(parsedOverHundred.data.workers.length, 101);
}

console.log('HOST ACTION CARD TESTS PASSED');
