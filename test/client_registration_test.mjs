// Browser-half registration and render-state regression test with a mocked React/module loader.
// No browser needed: function components are expanded with simple hook mocks.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

let definition;
globalThis.window = {
  __ModuleLoader__: {
    load(def) { definition = def; },
  },
};
vm.runInThisContext(fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8'), { filename: 'client.js' });
assert.equal(definition.id, 'dsh-subcontract');

const ReactMock = {
  createElement(type, props, ...children) {
    return { type, props: { ...(props || {}), children } };
  },
  useCallback: fn => fn,
  useEffect: () => {},
  useId: () => 'id',
  useMemo: fn => fn(),
  useState: init => [typeof init === 'function' ? init() : init, () => {}],
  useRef: value => ({ current: value }),
};
const mod = definition.factory(name => {
  if (name === 'react') return ReactMock;
  throw new Error('unexpected require: ' + name);
});
assert.deepEqual(mod.inject, ['actionCards', 'locale']);

let localeRegistration;
let cardRegistration;
const ctx = {
  effect(fn) { return fn(); },
  locale: {
    register(namespace, copy) {
      localeRegistration = { namespace, copy };
      return () => {};
    },
  },
  actionCards: {
    register(descriptor) {
      cardRegistration = descriptor;
      return () => {};
    },
  },
};
mod.apply(ctx);
assert.equal(localeRegistration.namespace, 'contractMode');
assert.ok(localeRegistration.copy.zh.approve);
assert.ok(localeRegistration.copy.en.approve);
assert.equal(cardRegistration.action, 'contract_dispatch');
assert.equal(cardRegistration.locale, 'contractMode');
assert.equal(typeof cardRegistration.Body, 'function');

// Expand function components in the mock element tree (one render pass; hooks return their initial values).
function expand(node) {
  if (Array.isArray(node)) return node.map(expand);
  if (node === null || node === undefined || typeof node !== 'object') return node;
  if (typeof node.type === 'function') {
    return expand(node.type({ ...node.props, children: node.props.children }));
  }
  return { ...node, props: { ...node.props, children: expand(node.props.children) } };
}
function collect(node, type, out = []) {
  if (Array.isArray(node)) { node.forEach(item => collect(item, type, out)); return out; }
  if (node === null || node === undefined || typeof node !== 'object') return out;
  if (node.type === type) out.push(node);
  collect(node.props && node.props.children, type, out);
  return out;
}
function Folded(props) {
  return { type: 'folded', props: { ...props, children: [] } };
}

// Invalid details must render the frame-provided fallback (dismiss-only) instead of throwing.
const fallback = { fallback: true };
const invalid = cardRegistration.Body({
  proposal: { details: { workers: [] } },
  fallback,
  t: key => key,
});
assert.deepEqual(invalid, fallback);

const validDetails = {
  contractPath: '.dsh/contracts/demo.md',
  contractPreview: '契约预览：两个写作者各自只写自己的文件，完成后由主智能体集成验证。',
  workers: [
    {
      name: 'greet-js',
      description: '实现 greet.js',
      prompt: '先完整阅读契约文件 `.dsh/contracts/demo.md`。你是写作者 `greet-js`，只负责 `greet.js`。',
      recommended: { provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'high' },
    },
    {
      name: 'page',
      description: '实现 index.html',
      prompt: '先完整阅读契约文件 `.dsh/contracts/demo.md`。你是写作者 `page`，只负责 `index.html`。',
      recommended: { provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'high' },
    },
  ],
  routes: [
    { provider: 'qianmu', model: 'deepseek-flash', efforts: ['low', 'high'] },
  ],
};
const baseProps = {
  proposal: { details: validDetails },
  summary: 'summary',
  fallback: 'fallback',
  Folded,
  act: async () => undefined,
  t: key => key,
};
function effortValues(decision) {
  const tree = expand(cardRegistration.Body({ ...baseProps, decision }));
  const selects = collect(tree, 'select');
  return selects
    .filter(select => String(select.props.id).includes('-effort-'))
    .map(select => select.props.value);
}

// Before approval: default selections are the AI recommendations (high).
assert.deepEqual(effortValues(undefined), ['high', 'high']);

// After approval: the card must echo the actually dispatched choices (low), not reset to AI recommendations.
const dispatchedDecision = {
  cardId: 'card-1',
  action: 'contract_dispatch',
  phase: 'dispatched',
  data: {
    dispatched: ['greet-js', 'page'],
    selections: [
      { name: 'greet-js', provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'low' },
      { name: 'page', provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'low' },
    ],
  },
};
assert.deepEqual(effortValues(dispatchedDecision), ['low', 'low']);

// A failed dispatch also keeps the attempted selections visible for retry.
const failedDecision = {
  cardId: 'card-1',
  action: 'contract_dispatch',
  phase: 'failed',
  data: {
    failed: ['greet-js', 'page'],
    error: 'start failed',
    selections: dispatchedDecision.data.selections,
  },
};
assert.deepEqual(effortValues(failedDecision), ['low', 'low']);

// 40-way dispatch (matching the real 40-worker card) must validate and render approval buttons, not fallback.
const fortyDetails = {
  contractPath: '.dsh/contracts/forty.md',
  contractPreview: '契约预览：40 个写作者各自负责独立文件。',
  workers: Array.from({ length: 40 }, (_, index) => ({
    name: 'worker-' + index,
    description: '写作者 ' + index,
    prompt: '先完整阅读契约文件 `.dsh/contracts/forty.md`。你是写作者 `worker-' + index + '`。',
    recommended: { provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'low' },
  })),
  routes: [{ provider: 'qianmu', model: 'deepseek-flash', efforts: ['low', 'high'] }],
};
const fortyTree = expand(cardRegistration.Body({
  ...baseProps,
  proposal: { details: fortyDetails },
}));
assert.notEqual(fortyTree, baseProps.fallback);
assert.equal(collect(fortyTree, 'select').filter(select => String(select.props.id).includes('-effort-')).length, 40);
const fortyButtons = collect(fortyTree, 'button');
assert.ok(fortyButtons.some(button => (button.props.children || []).includes('approve')));
assert.ok(fortyButtons.some(button => (button.props.children || []).includes('reject')));

// No worker-count cap: 101 workers must also validate and render.
const overHundredDetails = {
  ...fortyDetails,
  workers: Array.from({ length: 101 }, (_, index) => ({
    name: 'worker-' + index,
    description: '写作者 ' + index,
    prompt: '先完整阅读契约文件 `.dsh/contracts/forty.md`。你是写作者 `worker-' + index + '`。',
    recommended: { provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'low' },
  })),
};
const overHundredTree = expand(cardRegistration.Body({
  ...baseProps,
  proposal: { details: overHundredDetails },
}));
assert.notEqual(overHundredTree, baseProps.fallback);
assert.equal(
  collect(overHundredTree, 'select').filter(select => String(select.props.id).includes('-effort-')).length,
  101,
);

console.log('CLIENT REGISTRATION + SELECTION ECHO TEST PASSED');
