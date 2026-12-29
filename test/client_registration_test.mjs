// Browser-half registration, rendering and interaction regression test with a tiny hook runtime.
// No browser or React dependency is required: hooks are expanded with deterministic local state.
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

let activeRuntime = null;
const ReactMock = {
  createElement(type, props, ...children) {
    return { type, props: { ...(props || {}), children } };
  },
  useCallback(fn, deps) { return activeRuntime.useCallback(fn, deps); },
  useEffect(fn, deps) { activeRuntime.useEffect(fn, deps); },
  useId() { activeRuntime.hook(); return 'id'; },
  useMemo(fn, deps) { return activeRuntime.useMemo(fn, deps); },
  useState(init) { return activeRuntime.useState(init); },
  useRef(value) { return activeRuntime.useRef(value); },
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

function expand(node) {
  if (Array.isArray(node)) return node.map(expand);
  if (node === null || node === undefined || typeof node !== 'object') return node;
  if (typeof node.type === 'function') {
    return expand(node.type({ ...node.props, children: node.props.children }));
  }
  return { ...node, props: { ...node.props, children: expand(node.props.children) } };
}

function collect(node, predicate, out = []) {
  if (Array.isArray(node)) { node.forEach(item => collect(item, predicate, out)); return out; }
  if (node === null || node === undefined || typeof node !== 'object') return out;
  if (predicate(node)) out.push(node);
  collect(node.props && node.props.children, predicate, out);
  return out;
}

function textOf(node) {
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (node === null || node === undefined) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (node.type === 'style') return '';
  return textOf(node.props && node.props.children);
}

function createRuntime() {
  const slots = [];
  let cursor = 0;
  let queuedEffects = [];
  function depsChanged(previous, deps) {
    return !previous
      || !deps
      || !previous.deps
      || deps.length !== previous.deps.length
      || deps.some((value, i) => !Object.is(value, previous.deps[i]));
  }
  return {
    hook() { cursor += 1; },
    useState(init) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = [typeof init === 'function' ? init() : init];
      const set = value => {
        slots[index][0] = typeof value === 'function' ? value(slots[index][0]) : value;
      };
      return [slots[index][0], set];
    },
    useRef(value) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = { current: value };
      return slots[index];
    },
    useCallback(fn, deps) {
      const index = cursor++;
      if (depsChanged(slots[index], deps)) slots[index] = { deps: deps ? deps.slice() : undefined, value: fn };
      return slots[index].value;
    },
    useMemo(fn, deps) {
      const index = cursor++;
      if (depsChanged(slots[index], deps)) slots[index] = { deps: deps ? deps.slice() : undefined, value: fn() };
      return slots[index].value;
    },
    useEffect(fn, deps) {
      const index = cursor++;
      if (depsChanged(slots[index], deps)) queuedEffects.push(fn);
      slots[index] = { deps: deps ? deps.slice() : undefined };
    },
    render(component) {
      let tree;
      for (let pass = 0; pass < 20; pass += 1) {
        cursor = 0;
        queuedEffects = [];
        tree = expand(component());
        const effects = queuedEffects;
        queuedEffects = [];
        effects.forEach(fn => fn());
        if (!effects.length) return tree;
      }
      throw new Error('render did not settle');
    },
  };
}

const validDetails = {
  contractPath: '.dsh/contracts/demo.md',
  contractPreview: '契约正文：两个写作者各自只写自己的文件，共享只读 src/types.js，完成后由主智能体集成验证。'
    + '\n'.repeat(1) + '验收：node test/demo.test.mjs。'.repeat(30),
  sharedRead: ['src/types.js'],
  workers: [
    {
      name: 'greet-js',
      description: '实现 greet.js',
      prompt: '先完整阅读契约文件 `.dsh/contracts/demo.md`。你是写作者 `greet-js`，只负责 `src/greet.js`。',
      files: ['src/greet.js'],
      recommended: { provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'high' },
    },
    {
      name: 'page',
      description: '实现 index.html',
      prompt: '先完整阅读契约文件 `.dsh/contracts/demo.md`。你是写作者 `page`，只负责 `index.html`。',
      files: ['index.html'],
      recommended: { provider: 'codex-chatgpt', model: 'gpt-6.3-astra', reasoningEffort: 'low' },
    },
  ],
  routes: [
    { provider: 'qianmu', model: 'deepseek-flash', efforts: ['low', 'high'] },
    { provider: 'codex-chatgpt', model: 'gpt-6.3-astra', label: 'GPT-6.3-Astra', efforts: ['low', 'high'] },
  ],
};

function mount(overrides = {}) {
  const runtime = createRuntime();
  activeRuntime = runtime;
  const calls = [];
  const props = {
    proposal: { details: overrides.details || validDetails },
    summary: 'summary',
    fallback: 'fallback',
    Folded: () => null,
    act: overrides.act || (async (verb, payload) => {
      calls.push({ verb, payload });
      return { status: 'settled' };
    }),
    t: key => key,
    decision: overrides.decision,
  };
  let tree;
  function render() {
    activeRuntime = runtime;
    tree = runtime.render(() => cardRegistration.Body(props));
    return tree;
  }
  return { render, calls, tree: () => tree, props };
}

function findAll(tree, predicate) {
  return collect(tree, predicate);
}

function byAria(tree, label) {
  const found = findAll(tree, node => node.props && node.props['aria-label'] === label);
  assert.ok(found.length, 'missing aria-label: ' + label);
  return found[0];
}

function byText(tree, text, tag = 'button') {
  const found = findAll(tree, node => (!tag || node.type === tag)
    && textOf(node).includes(text)
    && (node.type !== 'div' || (node.props && node.props.children !== undefined)));
  assert.ok(found.length, 'missing text: ' + text);
  return found[0];
}

async function click(node, render) {
  assert.ok(node && typeof node.props.onClick === 'function', 'clickable node expected');
  const result = node.props.onClick({ preventDefault() {}, stopPropagation() {} });
  if (result && typeof result.then === 'function') await result;
  return render();
}

function change(node, render, value, checked = false) {
  assert.ok(node && typeof node.props.onChange === 'function', 'changeable node expected');
  node.props.onChange({ target: { value, checked } });
  return render();
}

function rows(tree) {
  return findAll(tree, node => node.props && node.props['data-worker-row'])
    .map(node => node.props['data-worker-row']);
}

function tiles(tree) {
  return findAll(tree, node => node.props && node.props['data-worker-tile'])
    .map(node => node.props['data-worker-tile']);
}

function effortSelects(tree) {
  return findAll(tree, node => node.type === 'select' && String(node.props.id || '').includes('-effort-'));
}

function modelSelects(tree) {
  return findAll(tree, node => node.type === 'select' && String(node.props.id || '').includes('-model-'));
}

function buttonByAria(tree, label) {
  return byAria(tree, label);
}

// Invalid details must render the frame-provided fallback (dismiss-only) instead of throwing.
const fallback = { fallback: true };
activeRuntime = createRuntime();
assert.deepEqual(cardRegistration.Body({
  proposal: { details: { workers: [] } },
  fallback,
  t: key => key,
}), fallback);

// Initial rendering: recommendations, files, contract disclosure and per-writer details.
{
  const harness = mount();
  let tree = harness.render();
  assert.deepEqual(rows(tree), ['greet-js', 'page']);
  assert.deepEqual(effortSelects(tree).map(select => select.props.value), ['high', 'low']);
  assert.deepEqual(modelSelects(tree).map(select => select.props.value), ['0', '1']);
  assert.ok(textOf(tree).includes('writableFiles'));

  tree = await click(byText(tree, 'contractFull'), () => harness.render());
  assert.ok(textOf(tree).includes('src/types.js'));
  assert.ok(findAll(tree, node => node.type === 'pre').length >= 1);
  tree = await click(byText(tree, 'collapseContract'), () => harness.render());

  tree = await click(byAria(tree, 'openDetails · greet-js'), () => harness.render());
  const detail = findAll(tree, node => node.props && node.props['data-worker-detail'] === 'greet-js');
  assert.equal(detail.length, 1);
  assert.ok(textOf(detail[0]).includes('src/greet.js'));
  assert.ok(textOf(detail[0]).includes('只负责 `src/greet.js`'));
  assert.ok(textOf(detail[0]).includes('recommended'));
  tree = await click(byAria(tree, 'close'), () => harness.render());
  assert.equal(findAll(tree, node => node.props && node.props['data-worker-detail']).length, 0);
}

// Search and model filtering reduce both the list and the distribution map.
{
  const harness = mount();
  let tree = harness.render();
  const search = byAria(tree, 'searchPlaceholder');
  tree = change(search, () => harness.render(), 'index.html');
  assert.deepEqual(rows(tree), ['page']);
  assert.ok(textOf(tree).includes('1 / 2'));
  tree = change(byAria(tree, 'searchPlaceholder'), () => harness.render(), '');
  assert.deepEqual(rows(tree), ['greet-js', 'page']);

  tree = await click(byAria(tree, 'models · qianmu/deepseek-flash'), () => harness.render());
  assert.deepEqual(rows(tree), ['greet-js']);
  tree = await click(byAria(tree, 'models · qianmu/deepseek-flash'), () => harness.render());
  assert.deepEqual(rows(tree), ['greet-js', 'page']);
}

// Approval sends the current selections, including a per-writer change.
{
  const harness = mount();
  let tree = harness.render();
  tree = change(effortSelects(tree)[0], () => harness.render(), 'low');
  assert.ok(textOf(tree).includes('changed'));
  tree = await click(byText(tree, 'approve'), () => harness.render());
  assert.equal(harness.calls.length, 1);
  assert.equal(harness.calls[0].verb, 'approve');
  assert.deepEqual(harness.calls[0].payload.selections, [
    { name: 'greet-js', provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'low' },
    { name: 'page', provider: 'codex-chatgpt', model: 'gpt-6.3-astra', reasoningEffort: 'low' },
  ]);
}

// After approval, Host-recorded selections take precedence over recommendations on reconnect.
const recordedDecision = {
  cardId: 'card-1',
  action: 'contract_dispatch',
  phase: 'dispatched',
  data: {
    dispatched: ['greet-js', 'page'],
    selections: [
      { name: 'greet-js', provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'low' },
      { name: 'page', provider: 'codex-chatgpt', model: 'gpt-6.3-astra', reasoningEffort: 'low' },
    ],
  },
};
{
  const harness = mount({ decision: recordedDecision });
  const tree = harness.render();
  assert.deepEqual(effortSelects(tree).map(select => select.props.value), ['low', 'low']);
  assert.equal(findAll(tree, node => node.type === 'button' && textOf(node).includes('approve')).length, 0);
}

// A failed dispatch stays editable for retry and keeps the attempted selections visible.
{
  const failedDecision = {
    cardId: 'card-1',
    action: 'contract_dispatch',
    phase: 'failed',
    data: {
      failed: ['greet-js', 'page'],
      error: 'start failed',
      selections: recordedDecision.data.selections,
    },
  };
  const harness = mount({ decision: failedDecision });
  const tree = harness.render();
  assert.deepEqual(effortSelects(tree).map(select => select.props.value), ['low', 'low']);
  assert.ok(textOf(tree).includes('start failed'));
  assert.ok(findAll(tree, node => node.type === 'button' && textOf(node).includes('approve')).length > 0);
  assert.equal(byText(tree, 'reject').props.disabled, false);
}

// Batch settings: no selection applies to all matches; selecting across a filter keeps the hidden member.
{
  const harness = mount();
  let tree = harness.render();
  tree = await click(byAria(tree, 'batchOpen'), () => harness.render());
  assert.equal(byAria(tree, 'batchModel').props.value, '');
  tree = change(byAria(tree, 'batchModel'), () => harness.render(), '0');
  tree = change(byAria(tree, 'batchEffort'), () => harness.render(), 'low');
  tree = await click(byText(tree, 'batchApply', 'button'), () => harness.render());
  assert.deepEqual(modelSelects(tree).map(select => select.props.value), ['0', '0']);
  assert.deepEqual(effortSelects(tree).map(select => select.props.value), ['low', 'low']);
  assert.ok(textOf(tree).includes('2'));

  // Only changed writers remain after filtering, then batch-restore the recommendation.
  tree = change(byAria(tree, 'filterLabel'), () => harness.render(), 'changed');
  assert.deepEqual(rows(tree), ['greet-js', 'page']);
  tree = await click(byAria(tree, 'batchOpen'), () => harness.render());
  tree = await click(byText(tree, 'batchRestore', 'button'), () => harness.render());
  tree = change(byAria(tree, 'filterLabel'), () => harness.render(), '');
  assert.deepEqual(effortSelects(tree).map(select => select.props.value), ['high', 'low']);
  assert.deepEqual(modelSelects(tree).map(select => select.props.value), ['0', '1']);
}
{
  const harness = mount();
  let tree = harness.render();
  tree = change(byAria(tree, 'batch · greet-js'), () => harness.render(), undefined, true);
  tree = change(byAria(tree, 'searchPlaceholder'), () => harness.render(), 'page');
  assert.deepEqual(rows(tree), ['page']);
  tree = await click(byAria(tree, 'batchOpen'), () => harness.render());
  const bulk = findAll(tree, node => node.props && node.props.className === 'dsc-bulk')[0];
  assert.ok(textOf(bulk).includes('batchScopeSelected'));
  assert.ok(textOf(byText(tree, 'batchApply', 'button')).includes('1'));
  tree = await click(byText(tree, 'batchCancel', 'button'), () => harness.render());
  assert.equal(findAll(tree, node => node.props && node.props['aria-label'] === 'batchModel').length, 0);
}

// 40-way and 101-way cards use the compact all-writers view with no worker-count cap.
const fortyDetails = {
  contractPath: '.dsh/contracts/forty.md',
  contractPreview: '契约正文：40 个写作者各自负责独立文件。',
  sharedRead: [],
  workers: Array.from({ length: 40 }, (_, index) => ({
    name: 'worker-' + index,
    description: '写作者 ' + index,
    prompt: '先完整阅读契约文件 `.dsh/contracts/forty.md`。你是写作者 `worker-' + index + '`。',
    files: ['src/worker-' + index + '.js'],
    recommended: { provider: 'qianmu', model: 'deepseek-flash', reasoningEffort: 'low' },
  })),
  routes: [{ provider: 'qianmu', model: 'deepseek-flash', efforts: ['low', 'high'] }],
};
{
  const harness = mount({ details: fortyDetails });
  let tree = harness.render();
  assert.notEqual(tree, 'fallback');
  assert.equal(rows(tree).length, 0);
  assert.equal(tiles(tree).length, 40);
  assert.equal(findAll(tree, node => node.props && String(node.props.className || '').includes('dsc-mapCell')).length, 40);
  assert.equal(effortSelects(tree).length, 0);
  assert.ok(findAll(tree, node => node.type === 'button' && textOf(node).includes('approve')).length === 1);

  const tile = findAll(tree, node => node.props && node.props['data-worker-tile'] === 'worker-0')[0];
  const open = collect(tile, node => node.type === 'button' && String(node.props['aria-label'] || '').startsWith('openDetails'))[0];
  tree = await click(open, () => harness.render());
  const detail = findAll(tree, node => node.props && node.props['data-worker-detail'] === 'worker-0');
  assert.equal(detail.length, 1);
  assert.equal(collect(detail[0], node => node.type === 'select').length, 2);
}
{
  const overHundredDetails = {
    ...fortyDetails,
    workers: Array.from({ length: 101 }, (_, index) => ({
      ...fortyDetails.workers[0],
      name: 'worker-' + index,
      description: '写作者 ' + index,
      files: ['src/worker-' + index + '.js'],
    })),
  };
  const harness = mount({ details: overHundredDetails });
  const tree = harness.render();
  assert.equal(tiles(tree).length, 101);
}

console.log('CLIENT REGISTRATION + INTERACTION TEST PASSED');
