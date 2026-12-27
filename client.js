window.__ModuleLoader__.load({
  id: 'dsh-subcontract',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useId, useMemo, useState } = React;
    const ACTION = 'contract_dispatch';
    const NS = 'contractMode';
    const WORKER_NAME = /^[a-z][a-z0-9-]{0,31}$/;

    const COPY = {
      zh: {
        previewTitle: '契约预览',
        workersTitle: '派发写作者',
        hint: 'AI 推荐已预填；可修改每个写作者的模型与推理强度。点击“同意并派发”后才会启动子智能体。',
        model: '模型',
        effort: '推理强度',
        defaultEffort: '默认（模型默认）',
        recommendedLabel: 'AI 推荐（默认）',
        approve: '同意并派发',
        approving: '正在派发…',
        reject: '拒绝',
        rejecting: '正在拒绝…',
        starting: '正在派发写作者…',
        dispatched: '已派发：',
        dispatchedSuffix: '。写作者完成后会自动通知主智能体。',
        actualDispatch: '实际派发',
        partialFailed: '以下写作者未启动',
        failed: '派发失败',
        rejected: '已拒绝，未派发写作者。若还要继续，请重新给主智能体发消息。',
        dismissed: '已关闭，未派发写作者。若还要继续，请重新给主智能体发消息。',
        transport: '请求未送达，请重试。',
        refused: '操作被拒绝',
        unconfirmed: '操作结果未确认，请刷新后重试。',
        expand: '展开',
        collapse: '收起',
      },
      en: {
        previewTitle: 'Contract preview',
        workersTitle: 'Dispatch writers',
        hint: 'AI recommendations are prefilled; adjust each writer’s model or reasoning effort. Subagents start only after you approve.',
        model: 'Model',
        effort: 'Reasoning effort',
        defaultEffort: 'Default (model default)',
        recommendedLabel: 'AI recommendation (default)',
        approve: 'Approve and dispatch',
        approving: 'Dispatching…',
        reject: 'Reject',
        rejecting: 'Rejecting…',
        starting: 'Starting writers…',
        dispatched: 'Dispatched: ',
        dispatchedSuffix: '. Writers will notify the lead automatically when they finish.',
        actualDispatch: 'Actually dispatched',
        partialFailed: 'Writers that did not start',
        failed: 'Dispatch failed',
        rejected: 'Rejected. No writers were started. Send the lead another message to continue.',
        dismissed: 'Closed. No writers were started. Send the lead another message to continue.',
        transport: 'Request was not delivered. Please try again.',
        refused: 'Request refused',
        unconfirmed: 'Result unconfirmed. Refresh and try again.',
        expand: 'Expand',
        collapse: 'Collapse',
      },
    };

    const STYLES = {
      root: { display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0 },
      summary: { display: 'flex', flexDirection: 'column', gap: '4px' },
      preview: {
        display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0,
        padding: '10px 12px', borderRadius: '10px',
        border: '1px solid var(--dsw-alias-border-l1)', background: 'var(--dsw-alias-bg-layer-2)',
      },
      previewHead: { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' },
      sectionTitle: { fontSize: '12px', fontWeight: 600, color: 'var(--dsw-alias-label-secondary)' },
      path: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary)', overflowWrap: 'anywhere' },
      workersHead: { display: 'flex', flexDirection: 'column', gap: '4px' },
      hint: { margin: 0, fontSize: '12px', lineHeight: 1.6, color: 'var(--dsw-alias-label-secondary)' },
      worker: {
        display: 'flex', flexDirection: 'column', gap: '8px', minWidth: 0,
        padding: '10px 12px', borderRadius: '10px',
        border: '1px solid var(--dsw-alias-border-l1)', background: 'var(--dsw-alias-bg-layer-1)',
      },
      workerHead: { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '8px' },
      workerName: { fontSize: '13px', color: 'var(--dsw-alias-label-primary)' },
      workerDesc: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary)' },
      recommended: { margin: 0, fontSize: '12px', color: 'var(--dsw-alias-label-secondary)', overflowWrap: 'anywhere' },
      grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' },
      field: { display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 },
      fieldLabel: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary)' },
      select: {
        width: '100%', boxSizing: 'border-box', padding: '6px 8px', borderRadius: '8px',
        border: '1px solid var(--dsw-alias-border-l2)', background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)', font: 'inherit', fontSize: '13px',
      },
      status: { margin: 0, fontSize: '12px', lineHeight: 1.6, color: 'var(--dsw-alias-label-secondary)' },
      alert: { margin: 0, fontSize: '12px', lineHeight: 1.6, color: 'var(--dsw-alias-state-error-primary)' },
      buttons: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' },
      primary: {
        padding: '7px 14px', borderRadius: '8px', border: '1px solid var(--dsw-alias-brand-primary)',
        background: 'transparent', color: 'var(--dsw-alias-brand-primary)', font: 'inherit',
        fontSize: '13px', fontWeight: 600, cursor: 'pointer',
      },
      secondary: {
        padding: '7px 14px', borderRadius: '8px', border: '1px solid var(--dsw-alias-border-l2)',
        background: 'transparent', color: 'var(--dsw-alias-label-primary)', font: 'inherit',
        fontSize: '13px', cursor: 'pointer',
      },
    };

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

    function routeKey(provider, model) {
      return provider + '\u0000' + model;
    }

    function parseDetails(input) {
      if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
      const contractPath = nonEmptyString(input.contractPath, 1, 300);
      const contractPreview = nonEmptyString(input.contractPreview, 1, 6000);
      if (!contractPath || !contractPreview) return null;
      if (!Array.isArray(input.workers) || input.workers.length < 1 || input.workers.length > 10) return null;
      const workers = [];
      const names = new Set();
      for (const raw of input.workers) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
        const workerName = nonEmptyString(raw.name, 1, 32);
        const description = nonEmptyString(raw.description, 1, 120);
        const prompt = nonEmptyString(raw.prompt, 1, 8000);
        if (!workerName || !WORKER_NAME.test(workerName) || workerName === 'lead' || names.has(workerName) || !description || !prompt) return null;
        const rec = raw.recommended;
        if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return null;
        const provider = nonEmptyString(rec.provider, 1, 120);
        const model = nonEmptyString(rec.model, 1, 200);
        const reasoningEffort = optionalString(rec.reasoningEffort, 100);
        if (!provider || !model || reasoningEffort === null) return null;
        names.add(workerName);
        workers.push({ name: workerName, description, prompt, recommended: { provider, model, ...(reasoningEffort ? { reasoningEffort } : {}) } });
      }
      if (input.routes !== undefined && !Array.isArray(input.routes)) return null;
      const routes = [];
      const seenRoutes = new Set();
      for (const raw of input.routes || []) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
        const provider = nonEmptyString(raw.provider, 1, 120);
        const model = nonEmptyString(raw.model, 1, 200);
        const label = optionalString(raw.label, 200);
        const defaultEffort = optionalString(raw.defaultEffort, 100);
        const efforts = normalizeEfforts(raw.efforts);
        if (!provider || !model || label === null || defaultEffort === null || efforts === null) return null;
        const key = routeKey(provider, model);
        if (seenRoutes.has(key)) continue;
        seenRoutes.add(key);
        routes.push({ provider, model, ...(label ? { label } : {}), ...(defaultEffort ? { defaultEffort } : {}), efforts });
        if (routes.length > 40) return null;
      }
      for (const worker of workers) {
        const key = routeKey(worker.recommended.provider, worker.recommended.model);
        if (!seenRoutes.has(key)) {
          seenRoutes.add(key);
          routes.push({ provider: worker.recommended.provider, model: worker.recommended.model, efforts: [] });
        }
      }
      return { contractPath, contractPreview, workers, routes };
    }

    function recordedSelectionsOf(decision, workers, routes) {
      if (!decision || !decision.data || !Array.isArray(decision.data.selections)) return null;
      const byName = new Map();
      for (const raw of decision.data.selections) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
        const name = nonEmptyString(raw.name, 1, 32);
        const provider = nonEmptyString(raw.provider, 1, 120);
        const model = nonEmptyString(raw.model, 1, 200);
        if (!name || !provider || !model) continue;
        byName.set(name, { provider, model, reasoningEffort: optionalString(raw.reasoningEffort, 100) });
      }
      if (byName.size !== workers.length) return null;
      const result = [];
      for (const worker of workers) {
        const raw = byName.get(worker.name);
        if (!raw) return null;
        const routeIndex = routes.findIndex(route => route.provider === raw.provider && route.model === raw.model);
        if (routeIndex < 0) return null;
        const route = routes[routeIndex];
        const effort = raw.reasoningEffort && route.efforts.some(item => item.id === raw.reasoningEffort) ? raw.reasoningEffort : '';
        result.push({ routeIndex, effort });
      }
      return result;
    }

    function formatRoute(route) {
      const base = route.provider + '/' + route.model;
      return route.label && route.label !== route.model ? base + ' — ' + route.label : base;
    }

    function recommendedText(worker) {
      const rec = worker.recommended;
      return rec.provider + '/' + rec.model + (rec.reasoningEffort ? ' · ' + rec.reasoningEffort : '');
    }

    function ContractDispatchBody(props) {
      const details = useMemo(() => parseDetails(props.proposal.details), [props.proposal.details]);
      if (!details) return props.fallback;
      return h(InnerBody, { ...props, details });
    }

    function InnerBody({ details, decision, summary, fallback, Folded, act, t }) {
      const uid = useId();
      const { workers, routes } = details;
      const recordedSelections = useMemo(() => recordedSelectionsOf(decision, workers, routes), [decision, workers, routes]);
      const recordedSignature = recordedSelections ? JSON.stringify(recordedSelections) : '';
      const [selections, setSelections] = useState(() => recordedSelections || workers.map(worker => {
        let routeIndex = routes.findIndex(route => route.provider === worker.recommended.provider && route.model === worker.recommended.model);
        if (routeIndex < 0) routeIndex = 0;
        const route = routes[routeIndex];
        const recommendedEffort = worker.recommended.reasoningEffort || '';
        const effort = route.efforts.some(item => item.id === recommendedEffort) ? recommendedEffort : '';
        return { routeIndex, effort };
      }));
      // 审批后的重渲染/重连可能重置本地 state；以 Host 记录的实际选择为准回显。
      useEffect(() => {
        if (recordedSelections) setSelections(recordedSelections);
      }, [recordedSignature]);
      const [pending, setPending] = useState(null);
      const [error, setError] = useState('');
      const phase = decision && decision.phase;
      const data = decision && decision.data && typeof decision.data === 'object' ? decision.data : {};
      const open = phase === undefined || phase === 'failed';
      const busy = pending !== null || phase === 'starting';
      const disabled = !open || busy;
      const pendingRef = React.useRef(false);
      pendingRef.current = busy;

      const updateModel = useCallback((index, value) => {
        const routeIndex = Number(value);
        setError('');
        setSelections(previous => previous.map((selection, i) => (
          i === index ? { routeIndex, effort: '' } : selection
        )));
      }, []);

      const updateEffort = useCallback((index, value) => {
        setError('');
        setSelections(previous => previous.map((selection, i) => (
          i === index ? { ...selection, effort: value } : selection
        )));
      }, []);

      const approve = useCallback(async () => {
        if (!open || pendingRef.current) return;
        setPending('approve');
        setError('');
        try {
          const payload = {
            selections: workers.map((worker, index) => {
              const selection = selections[index];
              const route = routes[selection.routeIndex] || routes[0];
              return {
                name: worker.name,
                provider: route.provider,
                model: route.model,
                ...(selection.effort ? { reasoningEffort: selection.effort } : {}),
              };
            }),
          };
          const result = await act('approve', payload);
          if (result === undefined) setError(t('transport'));
          else if (result.status === 'refused') setError(t('refused') + (result.reason ? '：' + result.reason : ''));
          else if (result.status === 'unconfirmed') setError(t('unconfirmed'));
          else if (result.status === 'settled' && result.decision && result.decision.phase === 'failed') {
            const failure = result.decision.data && result.decision.data.error;
            setError(t('failed') + (failure ? '：' + failure : ''));
          }
        } catch (err) {
          setError(t('transport'));
        } finally {
          setPending(null);
        }
      }, [act, open, routes, selections, t, workers]);

      const reject = useCallback(async () => {
        if (!open || pendingRef.current) return;
        setPending('reject');
        setError('');
        try {
          const result = await act('reject');
          if (result === undefined) setError(t('transport'));
          else if (result.status === 'refused') setError(t('refused') + (result.reason ? '：' + result.reason : ''));
          else if (result.status === 'unconfirmed') setError(t('unconfirmed'));
        } catch (err) {
          setError(t('transport'));
        } finally {
          setPending(null);
        }
      }, [act, open, t]);

      let status = '';
      if (phase === 'starting') status = t('starting');
      else if (phase === 'dispatched') {
        const names = Array.isArray(data.dispatched) ? data.dispatched.join('、') : '';
        status = t('dispatched') + names + t('dispatchedSuffix');
        if (Array.isArray(data.failed) && data.failed.length) status += ' ' + t('partialFailed') + '：' + data.failed.join('、');
        if (recordedSelections) {
          const startedNames = new Set(Array.isArray(data.dispatched) ? data.dispatched : []);
          const actual = workers.flatMap((worker, index) => {
            if (!startedNames.has(worker.name)) return [];
            const selection = recordedSelections[index];
            const route = routes[selection.routeIndex];
            return [worker.name + ' → ' + route.provider + '/' + route.model + (selection.effort ? ' · ' + selection.effort : '')];
          });
          if (actual.length) status += ' ' + t('actualDispatch') + '：' + actual.join('；');
        }
      } else if (phase === 'failed') {
        status = t('failed') + (typeof data.error === 'string' && data.error ? '：' + data.error : '');
      } else if (phase === 'rejected') status = t('rejected');
      else if (phase === 'dismissed') status = t('dismissed');

      return h('div', { style: STYLES.root },
        h('div', { style: STYLES.summary }, summary),
        h('div', { style: STYLES.preview },
          h('div', { style: STYLES.previewHead },
            h('span', { style: STYLES.sectionTitle }, t('previewTitle')),
            h('span', { style: STYLES.path }, details.contractPath)
          ),
          h(Folded, { text: details.contractPreview, expandLabel: t('expand'), collapseLabel: t('collapse') })
        ),
        h('div', { style: STYLES.workersHead },
          h('span', { style: STYLES.sectionTitle }, t('workersTitle')),
          open ? h('p', { style: STYLES.hint }, t('hint')) : null
        ),
        ...workers.map((worker, index) => {
          const selection = selections[index];
          const route = routes[selection.routeIndex] || routes[0];
          const modelId = uid + '-model-' + index;
          const effortId = uid + '-effort-' + index;
          return h('div', { key: worker.name, style: STYLES.worker },
            h('div', { style: STYLES.workerHead },
              h('strong', { style: STYLES.workerName }, worker.name),
              h('span', { style: STYLES.workerDesc }, worker.description)
            ),
            h('p', { style: STYLES.recommended }, t('recommendedLabel') + '：' + recommendedText(worker)),
            h('div', { style: STYLES.grid },
              h('div', { style: STYLES.field },
                h('label', { htmlFor: modelId, style: STYLES.fieldLabel }, t('model')),
                h('select', {
                  id: modelId,
                  value: String(selection.routeIndex),
                  disabled,
                  onChange: event => updateModel(index, event.target.value),
                  style: { ...STYLES.select, opacity: disabled ? 0.6 : 1 },
                }, routes.map((item, routeIndex) => h('option', { key: routeKey(item.provider, item.model), value: String(routeIndex) }, formatRoute(item))))
              ),
              h('div', { style: STYLES.field },
                h('label', { htmlFor: effortId, style: STYLES.fieldLabel }, t('effort')),
                h('select', {
                  id: effortId,
                  value: selection.effort,
                  disabled: disabled || route.efforts.length === 0,
                  onChange: event => updateEffort(index, event.target.value),
                  style: { ...STYLES.select, opacity: (disabled || route.efforts.length === 0) ? 0.6 : 1 },
                },
                  h('option', { value: '' }, t('defaultEffort') + (route.defaultEffort ? ' (' + route.defaultEffort + ')' : '')),
                  route.efforts.map(item => h('option', { key: item.id, value: item.id }, item.label || item.id))
                )
              )
            )
          );
        }),
        error ? h('p', { role: 'alert', style: STYLES.alert }, error) : null,
        status ? h('p', { role: 'status', style: STYLES.status }, status) : null,
        open ? h('div', { style: STYLES.buttons },
          h('button', {
            type: 'button',
            disabled: busy,
            onClick: approve,
            style: { ...STYLES.primary, opacity: busy ? 0.6 : 1 },
          }, pending === 'approve' ? t('approving') : t('approve')),
          h('button', {
            type: 'button',
            disabled: busy,
            onClick: reject,
            style: { ...STYLES.secondary, opacity: busy ? 0.6 : 1 },
          }, pending === 'reject' ? t('rejecting') : t('reject'))
        ) : null
      );
    }

    return {
      inject: ['actionCards', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, COPY), 'subcontract: locale');
        ctx.effect(() => ctx.actionCards.register({ action: ACTION, locale: NS, Body: ContractDispatchBody }), 'subcontract: card body');
      },
    };
  },
});
