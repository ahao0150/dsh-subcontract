window.__ModuleLoader__.load({
  id: 'dsh-subcontract',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useId, useMemo, useRef, useState } = React;
    const ACTION = 'contract_dispatch';
    const NS = 'contractMode';
    const WORKER_NAME = /^[a-z][a-z0-9-]{0,31}$/;
    const PAGE_SIZE = 8;
    const CONTRACT_MAX = 12000;
    const PATH_MAX = 300;
    const FILES_MAX = 100;
    const SHARED_READ_MAX = 200;
    const KEEP = '__keep__';
    const MODEL_DEFAULT = '__default__';
    const MODEL_COLORS = [
      'var(--dsw-static-deepseek-500)',
      'var(--dsw-static-green-500)',
      'var(--dsw-static-violet-600)',
      'var(--dsw-static-amber-500)',
      'var(--dsw-static-blue-400)',
      'var(--dsw-static-red-400)',
    ];

    const ICONS = {
      search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
      list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
      grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
      file: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Zm0 0v6h6M8 13h8m-8 4h5',
      folder: 'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18',
      sliders: 'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
      chevronLeft: 'm15 6-6 6 6 6',
      chevronRight: 'm9 6 6 6-6 6',
      close: 'm6 6 12 12M6 18 18 6',
      arrow: 'M4 12h16m-7-7 7 7-7 7',
      shield: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5Zm-4 9 3 3 5-5',
    };

    const COPY = {
      zh: {
        previewTitle: '契约',
        workersTitle: '写作者',
        hint: 'AI 推荐已预填；可搜索、按模型筛选，逐人或批量调整模型与推理强度。点击“同意并派发”后才会启动子智能体。',
        model: '模型',
        effort: '推理强度',
        defaultEffort: '默认（模型默认）',
        recommendedLabel: 'AI 推荐',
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
        contractFull: '查看契约全文',
        collapseContract: '收起契约',
        sharedRead: '共享只读文件',
        noSharedRead: '无',
        models: '模型',
        writableFiles: '可写文件',
        changed: '已调整',
        searchPlaceholder: '搜索写作者、任务、路径或模型',
        filterLabel: '筛选写作者',
        filterAll: '全部强度',
        filterChanged: '仅看已调整',
        listView: '明细',
        gridView: '全员',
        viewLabel: '写作者视图',
        selectAllMatches: '全选筛选结果',
        selected: '已选',
        clearSelection: '清除选择',
        batch: '批量设置',
        batchOpen: '打开批量设置',
        batchKeepModel: '保留原模型',
        batchKeepEffort: '保留原推理强度',
        modelDefault: '模型默认',
        batchModel: '批量模型',
        batchEffort: '批量推理强度',
        batchApply: '应用到',
        batchRestore: '恢复推荐',
        batchCancel: '取消',
        batchScopeSelected: '将修改勾选的 {n} 人。',
        batchScopeFiltered: '将修改全部筛选结果中的 {n} 人。',
        batchOutside: '其中 {n} 人在当前筛选之外。',
        batchNote: '只修改模型与推理强度，不会改变写作者、文件归属或契约。',
        batchNoTargets: '没有可修改的写作者。',
        batchScopeHintSelected: '已勾选 {n} 人，仅用于批量设置；审批仍会派发全部 {total} 人。',
        batchScopeHintFiltered: '未勾选时，批量设置作用于当前筛选结果；审批会派发全部 {total} 人。',
        batchScopeHintNone: '可逐人调整模型与推理强度；审批会派发全部 {total} 人。',
        personTitle: '写作者详情',
        task: '任务',
        files: '可写文件',
        noFiles: '未声明可写文件',
        prompt: '派发提示词',
        recommended: 'AI 推荐',
        current: '当前设置',
        editSettings: '模型与推理强度',
        close: '关闭',
        openDetails: '查看分工',
        empty: '没有匹配的写作者',
        resetFilters: '清除筛选',
        pagePrev: '上一页',
        pageNext: '下一页',
        stateStarting: '正在启动',
        stateDispatched: '已派发',
        stateFailed: '未启动',
        colon: '：',
        listSep: '、',
        itemSep: '；',
      },
      en: {
        previewTitle: 'Contract',
        workersTitle: 'Writers',
        hint: 'AI recommendations are prefilled. Search, filter by model, then adjust one writer or a batch. Subagents start only after you approve.',
        model: 'Model',
        effort: 'Reasoning effort',
        defaultEffort: 'Default (model default)',
        recommendedLabel: 'AI recommendation',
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
        contractFull: 'View full contract',
        collapseContract: 'Collapse contract',
        sharedRead: 'Shared read-only files',
        noSharedRead: 'None',
        models: 'Models',
        writableFiles: 'Writable files',
        changed: 'Adjusted',
        searchPlaceholder: 'Search writers, tasks, paths or models',
        filterLabel: 'Filter writers',
        filterAll: 'All efforts',
        filterChanged: 'Adjusted only',
        listView: 'List',
        gridView: 'All',
        viewLabel: 'Writer view',
        selectAllMatches: 'Select all matching',
        selected: 'selected',
        clearSelection: 'Clear selection',
        batch: 'Batch settings',
        batchOpen: 'Open batch settings',
        batchKeepModel: 'Keep current model',
        batchKeepEffort: 'Keep current effort',
        modelDefault: 'Model default',
        batchModel: 'Batch model',
        batchEffort: 'Batch reasoning effort',
        batchApply: 'Apply to',
        batchRestore: 'Restore recommendations',
        batchCancel: 'Cancel',
        batchScopeSelected: 'This changes the {n} selected writers.',
        batchScopeFiltered: 'This changes all {n} matching writers.',
        batchOutside: 'Of those, {n} are outside the current filter.',
        batchNote: 'Only model and effort change. Writers, file ownership and the contract stay the same.',
        batchNoTargets: 'No writers to change.',
        batchScopeHintSelected: '{n} selected for batch settings only. Approval still dispatches all {total} writers.',
        batchScopeHintFiltered: 'Batch settings apply to matching writers. Approval dispatches all {total} writers.',
        batchScopeHintNone: 'Adjust each writer or use batch settings. Approval dispatches all {total} writers.',
        personTitle: 'Writer details',
        task: 'Task',
        files: 'Writable files',
        noFiles: 'No writable files declared',
        prompt: 'Dispatch prompt',
        recommended: 'AI recommendation',
        current: 'Current settings',
        editSettings: 'Model and reasoning effort',
        close: 'Close',
        openDetails: 'View assignment',
        empty: 'No matching writers',
        resetFilters: 'Clear filters',
        pagePrev: 'Previous page',
        pageNext: 'Next page',
        stateStarting: 'Starting',
        stateDispatched: 'Dispatched',
        stateFailed: 'Not started',
        colon: ': ',
        listSep: ', ',
        itemSep: '; ',
      },
    };

    const STYLE_TEXT = `
      .dsc-root { display:flex; flex-direction:column; gap:12px; min-width:0; padding:12px 20px 20px; color:var(--dsw-alias-label-primary); font-family:var(--dsw-font-family); font-size:13px; line-height:1.5; color-scheme:light; }
      body[data-ds-dark-theme] .dsc-root { color-scheme:dark; }
      .dsc-root * { box-sizing:border-box; }
      .dsc-root button, .dsc-root input, .dsc-root select { font:inherit; }
      .dsc-root button { cursor:pointer; }
      .dsc-root button:disabled { cursor:default; opacity:.48; }
      .dsc-root svg { display:block; flex:none; }
      .dsc-sr { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }
      .dsc-root button:focus-visible, .dsc-root input:focus-visible, .dsc-root select:focus-visible { outline:2px solid var(--dsw-alias-state-business-primary); outline-offset:1px; }
      .dsc-summary { display:flex; flex-direction:column; gap:4px; min-width:0; }
      .dsc-contract { display:flex; flex-direction:column; gap:6px; min-width:0; padding:10px 12px; border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-md); background:var(--dsw-alias-bg-layer-2); }
      .dsc-contractHead { display:flex; flex-wrap:wrap; align-items:center; gap:8px; min-width:0; }
      .dsc-sectionTitle { display:inline-flex; align-items:center; gap:6px; color:var(--dsw-alias-label-secondary); font-size:12px; font-weight:600; }
      .dsc-path { min-width:0; flex:1 1 180px; color:var(--dsw-alias-label-secondary); font-family:var(--dsw-font-family-mono, ui-monospace, SFMono-Regular, Consolas, monospace); font-size:11px; overflow-wrap:anywhere; }
      .dsc-contractSnippet { margin:0; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.7; white-space:pre-wrap; overflow-wrap:anywhere; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
      .dsc-contractFull { display:flex; flex-direction:column; gap:8px; min-width:0; }
      .dsc-pre { margin:0; padding:8px 9px; border:1px solid var(--dsw-alias-border-l1); border-radius:6px; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font-family:var(--dsw-font-family-mono, ui-monospace, SFMono-Regular, Consolas, monospace); font-size:11.5px; line-height:1.7; white-space:pre-wrap; overflow-wrap:anywhere; max-height:280px; overflow:auto; }
      .dsc-metrics { display:flex; flex-wrap:wrap; align-items:baseline; gap:0; }
      .dsc-metric { display:inline-flex; align-items:baseline; gap:5px; padding:0 12px; white-space:nowrap; }
      .dsc-metric:first-child { padding-left:0; }
      .dsc-metric + .dsc-metric { border-left:1px solid var(--dsw-alias-border-l2); }
      .dsc-metricLabel { color:var(--dsw-alias-label-secondary); font-size:11px; }
      .dsc-metricValue { color:var(--dsw-alias-label-primary); font-size:17px; font-weight:600; letter-spacing:-.02em; }
      .dsc-metric.is-changed .dsc-metricValue { color:var(--dsw-alias-state-business-primary); }
      .dsc-hint { margin:0; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.6; }
      .dsc-overview { display:flex; flex-direction:column; gap:7px; padding:9px 12px 10px; border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-md); background:var(--dsw-alias-bg-layer-2); }
      .dsc-overviewHead { display:flex; flex-wrap:wrap; align-items:center; gap:8px; min-width:0; }
      .dsc-legend { display:flex; flex-wrap:wrap; gap:4px 6px; min-width:0; }
      .dsc-legendBtn { display:inline-flex; align-items:center; gap:5px; min-height:24px; padding:1px 6px; border:1px solid transparent; border-radius:5px; background:transparent; color:var(--dsw-alias-label-secondary); font-size:11px; }
      .dsc-legendBtn:hover, .dsc-legendBtn[aria-pressed='true'] { border-color:var(--dsw-alias-border-l2); background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); }
      .dsc-legendCount { color:var(--dsw-alias-label-secondary); font-weight:600; }
      .dsc-map { display:grid; grid-template-columns:repeat(auto-fill, minmax(17px, 1fr)); gap:3px; max-height:76px; overflow:auto; padding:1px; }
      .dsc-mapCell { height:16px; min-width:0; padding:0; border:0; border-radius:3px; background:color-mix(in srgb, var(--dsc-model) 34%, var(--dsw-alias-bg-layer-2)); box-shadow:inset 0 0 0 1px color-mix(in srgb, var(--dsc-model) 52%, transparent); }
      .dsc-mapCell:hover, .dsc-mapCell:focus-visible { background:var(--dsc-model); }
      .dsc-mapCell.is-dimmed { opacity:.18; }
      .dsc-mapCell.is-selected { box-shadow:inset 0 -3px 0 var(--dsw-alias-label-primary), 0 0 0 1px var(--dsw-alias-state-business-primary); }
      .dsc-panel { display:flex; flex-direction:column; min-width:0; border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-md); background:var(--dsw-alias-bg-layer-1); overflow:hidden; }
      .dsc-toolbar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:10px 12px; border-bottom:1px solid var(--dsw-alias-border-l1); }
      .dsc-heading { display:inline-flex; align-items:baseline; gap:6px; margin-right:auto; white-space:nowrap; }
      .dsc-heading strong { font-size:13px; font-weight:600; }
      .dsc-count { padding:0 6px; border-radius:4px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); font-size:11px; }
      .dsc-seg { display:inline-flex; gap:2px; padding:2px; border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-sm); background:var(--dsw-alias-bg-layer-2); }
      .dsc-segBtn { display:inline-flex; align-items:center; gap:4px; min-height:26px; padding:2px 8px; border:0; border-radius:5px; background:transparent; color:var(--dsw-alias-label-secondary); font-size:11px; white-space:nowrap; }
      .dsc-segBtn:hover { color:var(--dsw-alias-label-primary); }
      .dsc-segBtn[aria-pressed='true'] { background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); box-shadow:0 1px 3px rgba(0,0,0,.12); font-weight:600; }
      .dsc-search { display:flex; align-items:center; gap:6px; flex:1 1 180px; max-width:320px; min-width:150px; height:32px; padding:0 8px; border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-sm); background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-secondary); }
      .dsc-search:focus-within { border-color:var(--dsw-alias-state-business-primary); }
      .dsc-input { width:100%; min-width:0; padding:0; border:0; outline:none; background:transparent; color:var(--dsw-alias-label-primary); font-size:12px; }
      .dsc-input::placeholder { color:var(--dsw-alias-label-tertiary); }
      .dsc-select { width:100%; height:32px; min-width:0; max-width:100%; padding:0 7px; border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-sm); background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font-size:12px; }
      .dsc-select.is-changed { border-color:var(--dsw-alias-state-business-primary); background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 6%, var(--dsw-alias-bg-base)); font-weight:600; }
      .dsc-btn { display:inline-flex; align-items:center; justify-content:center; gap:6px; min-height:32px; padding:0 11px; border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-sm); background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font-size:12px; font-weight:500; white-space:nowrap; }
      .dsc-btn:hover:not(:disabled) { background:var(--dsw-alias-interactive-bg-hover); }
      .dsc-btnPrimary { border-color:transparent; background:var(--dsw-alias-button-primary-fill); color:var(--dsw-alias-label-primary-inverted); font-weight:600; }
      .dsc-btnPrimary:hover:not(:disabled) { background:var(--dsw-alias-button-primary-fill); opacity:.86; }
      .dsc-btnGhost { border-color:transparent; background:transparent; color:var(--dsw-alias-label-secondary); }
      .dsc-btnGhost:hover:not(:disabled) { color:var(--dsw-alias-label-primary); }
      .dsc-btnLink { display:inline-flex; align-items:center; gap:4px; padding:0; border:0; border-radius:4px; background:transparent; color:var(--dsw-alias-state-business-primary); font-size:12px; font-weight:500; white-space:nowrap; }
      .dsc-btnLink:hover:not(:disabled) { text-decoration:underline; }
      .dsc-iconBtn { display:inline-flex; align-items:center; justify-content:center; width:28px; height:28px; padding:0; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-label-secondary); }
      .dsc-iconBtn:hover:not(:disabled) { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
      .dsc-selectionBar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:7px 12px; border-bottom:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); font-size:11.5px; }
      .dsc-check { display:inline-flex; align-items:center; gap:6px; cursor:pointer; }
      .dsc-root input[type='checkbox'] { width:15px; height:15px; margin:0; accent-color:var(--dsw-alias-state-business-primary); }
      .dsc-check input:disabled { cursor:default; }
      .dsc-bulk { display:flex; flex-direction:column; gap:8px; margin:10px 12px 4px; padding:10px 12px; border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-sm); background:var(--dsw-alias-bg-layer-2); }
      .dsc-bulkHead { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
      .dsc-bulkGrid { display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:8px; }
      .dsc-field { display:flex; flex-direction:column; gap:3px; min-width:0; }
      .dsc-fieldLabel { color:var(--dsw-alias-label-secondary); font-size:11px; }
      .dsc-bulkActions { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
      .dsc-spacer { margin-left:auto; }
      .dsc-note { margin:0; color:var(--dsw-alias-label-secondary); font-size:11.5px; line-height:1.6; }
      .dsc-detail { display:flex; flex-direction:column; gap:8px; margin:10px 12px 4px; padding:10px 12px; border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-sm); background:var(--dsw-alias-bg-layer-2); max-height:360px; overflow:auto; }
      .dsc-detailHead { display:flex; align-items:center; gap:8px; min-width:0; }
      .dsc-detailTitle { display:flex; flex-wrap:wrap; align-items:center; gap:6px; min-width:0; margin-right:auto; font-size:13px; font-weight:600; overflow-wrap:anywhere; }
      .dsc-detailGrid { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:8px; }
      .dsc-detailText { margin:0; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.65; white-space:pre-wrap; overflow-wrap:anywhere; }
      .dsc-pathList { display:flex; flex-wrap:wrap; gap:4px; margin:0; padding:0; list-style:none; }
      .dsc-pathPill { max-width:100%; padding:1px 5px; border:1px solid var(--dsw-alias-border-l1); border-radius:4px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-secondary); font-family:var(--dsw-font-family-mono, ui-monospace, SFMono-Regular, Consolas, monospace); font-size:11px; overflow-wrap:anywhere; }
      .dsc-root .dsc-prePrompt { max-height:none; overflow:visible; }
      .dsc-table { min-width:0; }
      .dsc-rows { max-height:520px; overflow:auto; scrollbar-width:thin; }
      .dsc-thead, .dsc-row { display:grid; grid-template-columns:22px minmax(100px, .9fr) minmax(120px, 1.3fr) minmax(120px, 1.1fr) minmax(128px, 1.15fr) minmax(100px, .85fr) 28px; align-items:center; column-gap:8px; }
      .dsc-thead { padding:6px 12px; border-bottom:1px solid var(--dsw-alias-border-l2); color:var(--dsw-alias-label-secondary); font-size:11px; }
      .dsc-row { padding:8px 12px; border-bottom:1px solid var(--dsw-alias-border-l1); min-height:44px; }
      .dsc-row:last-child { border-bottom:0; }
      .dsc-row:hover { background:var(--dsw-alias-interactive-bg-hover); }
      .dsc-row.is-selected { background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 4%, transparent); }
      .dsc-row.is-focused { background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 6%, transparent); box-shadow:inset 3px 0 var(--dsw-alias-state-business-primary); }
      .dsc-cell { min-width:0; }
      .dsc-cellCheck { justify-self:start; }
      .dsc-cellMore { justify-self:end; }
      .dsc-cellName { display:flex; align-items:center; gap:4px; min-width:0; }
      .dsc-workerName { max-width:100%; padding:0; border:0; border-radius:3px; background:transparent; color:var(--dsw-alias-label-primary); font-size:13px; font-weight:600; text-align:left; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .dsc-workerName:hover { color:var(--dsw-alias-state-business-primary); }
      .dsc-task { color:var(--dsw-alias-label-secondary); font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .dsc-ell { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .dsc-fileChip { display:inline-flex; align-items:center; gap:4px; max-width:100%; padding:1px 5px; border:1px solid var(--dsw-alias-border-l1); border-radius:4px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); font-size:11px; }
      button.dsc-fileChip:hover:not(:disabled) { border-color:var(--dsw-alias-border-l2); color:var(--dsw-alias-label-primary); }
      .dsc-moreCount { color:var(--dsw-alias-label-tertiary); font-size:10.5px; }
      .dsc-muted { color:var(--dsw-alias-label-tertiary); }
      .dsc-changedDot { display:inline-block; flex:none; width:6px; height:6px; border-radius:50%; background:var(--dsw-alias-state-business-primary); }
      .dsc-state { display:inline-block; padding:0 5px; border:1px solid var(--dsw-alias-border-l2); border-radius:10px; color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:1.6; white-space:nowrap; }
      .dsc-state[data-state='dispatched'] { border-color:transparent; background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); color:var(--dsw-alias-state-success-primary); }
      .dsc-state[data-state='failed'] { border-color:transparent; background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color:var(--dsw-alias-state-error-primary); }
      .dsc-state[data-state='starting'] { border-color:transparent; background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent); color:var(--dsw-alias-state-business-primary); }
      .dsc-tiles { display:grid; grid-template-columns:repeat(auto-fill, minmax(158px, 1fr)); gap:8px; padding:10px 12px; max-height:560px; overflow:auto; scrollbar-width:thin; }
      .dsc-tile { position:relative; display:flex; min-width:0; min-height:68px; border:1px solid var(--dsw-alias-border-l2); border-left:3px solid var(--dsc-model, var(--dsw-alias-border-l4)); border-radius:8px; background:var(--dsw-alias-bg-layer-2); }
      .dsc-tile.is-selected { border-color:var(--dsw-alias-state-business-primary); background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 6%, var(--dsw-alias-bg-layer-2)); }
      .dsc-tile.is-focused { outline:1px solid var(--dsw-alias-state-business-primary); outline-offset:1px; }
      .dsc-tileOpen { display:flex; flex:1; flex-direction:column; align-items:stretch; gap:4px; min-width:0; padding:8px 27px 8px 9px; border:0; border-radius:6px; background:transparent; color:inherit; text-align:left; }
      .dsc-tileName { display:flex; align-items:center; gap:4px; min-width:0; color:var(--dsw-alias-label-primary); font-size:13px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .dsc-tileTask { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; color:var(--dsw-alias-label-secondary); font-size:11.5px; line-height:1.4; }
      .dsc-tileMeta { display:flex; align-items:center; gap:5px; min-width:0; color:var(--dsw-alias-label-secondary); font-size:11px; }
      .dsc-tileCheck { position:absolute; z-index:1; top:7px; right:7px; display:inline-flex; padding:2px; cursor:pointer; }
      .dsc-tileCheck input { width:14px; height:14px; }
      .dsc-dot { display:inline-block; flex:none; width:7px; height:7px; border-radius:50%; background:var(--dsc-model); }
      .dsc-signal { display:inline-flex; align-items:flex-end; flex:none; gap:2px; height:10px; color:var(--dsw-alias-state-business-primary); }
      .dsc-signal i { width:2px; border-radius:1px; background:currentColor; opacity:.18; }
      .dsc-signal i:nth-child(1) { height:4px; }
      .dsc-signal i:nth-child(2) { height:6px; }
      .dsc-signal i:nth-child(3) { height:8px; }
      .dsc-signal i:nth-child(4) { height:10px; }
      .dsc-signal i.is-on { opacity:.9; }
      .dsc-empty { padding:28px 16px; color:var(--dsw-alias-label-secondary); font-size:12px; text-align:center; }
      .dsc-pagination { display:flex; align-items:center; gap:8px; min-height:40px; padding:7px 12px; border-top:1px solid var(--dsw-alias-border-l1); color:var(--dsw-alias-label-secondary); font-size:11.5px; }
      .dsc-pages { display:inline-flex; align-items:center; gap:4px; margin-left:auto; }
      .dsc-pageLabel { min-width:44px; text-align:center; font-variant-numeric:tabular-nums; }
      .dsc-status { margin:0; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.6; overflow-wrap:anywhere; }
      .dsc-alert { margin:0; color:var(--dsw-alias-state-error-primary); font-size:12px; line-height:1.6; overflow-wrap:anywhere; }
      .dsc-footer { display:flex; flex-wrap:wrap; align-items:center; gap:10px; min-width:0; }
      .dsc-footerNote { display:flex; align-items:flex-start; gap:6px; flex:1 1 230px; min-width:0; margin:0; color:var(--dsw-alias-label-secondary); font-size:11.5px; line-height:1.6; }
      .dsc-footerNote svg { margin-top:3px; color:var(--dsw-alias-state-business-primary); }
      .dsc-actions { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-left:auto; }
      .dsc-approve { min-height:36px; padding:0 14px; }
      .dsc-reject { min-height:36px; padding:0 12px; }
      @media (max-width:760px) {
        .dsc-root { padding:12px 14px 16px; gap:10px; }
        .dsc-toolbar { padding:9px 10px; gap:6px; }
        .dsc-search { order:5; flex-basis:100%; max-width:none; }
        .dsc-thead { display:none; }
        .dsc-row { grid-template-columns:22px minmax(0,1fr) minmax(120px,1fr) minmax(96px,.85fr) 28px; grid-template-areas:'check name model effort more' 'check task task task task' 'check files files files files'; row-gap:6px; align-items:start; padding:10px; }
        .dsc-cellCheck { grid-area:check; align-self:start; padding-top:2px; }
        .dsc-cellName { grid-area:name; align-self:center; }
        .dsc-cellTask { grid-area:task; }
        .dsc-cellFiles { grid-area:files; }
        .dsc-cellModel { grid-area:model; }
        .dsc-cellEffort { grid-area:effort; }
        .dsc-cellMore { grid-area:more; align-self:start; }
        .dsc-select { height:30px; font-size:11.5px; }
      }
      @media (max-width:520px) {
        .dsc-row { grid-template-columns:22px minmax(0,1fr) 28px; grid-template-areas:'check name more' 'check task task' 'check files files' 'check model model' 'check effort effort'; }
        .dsc-cellCheck { grid-row:1 / 6; }
        .dsc-metric { padding:0 8px; }
        .dsc-metrics { row-gap:4px; }
        .dsc-segBtn { padding-inline:6px; }
        .dsc-actions { width:100%; margin-left:0; }
        .dsc-actions .dsc-btn { flex:1; }
        .dsc-bulk, .dsc-detail { margin-inline:8px; }
        .dsc-tiles { padding:8px; grid-template-columns:repeat(auto-fill, minmax(138px, 1fr)); }
        .dsc-pagination { padding-inline:10px; }
        .dsc-rows { max-height:480px; }
        .dsc-tiles { max-height:480px; }
      }
      @media (prefers-reduced-motion:reduce) {
        .dsc-root * { transition:none !important; animation:none !important; }
      }
    `;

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
      const contractPath = nonEmptyString(input.contractPath, 1, PATH_MAX);
      const contractPreview = nonEmptyString(input.contractPreview, 1, CONTRACT_MAX);
      const sharedRead = stringList(input.sharedRead, SHARED_READ_MAX, PATH_MAX);
      if (!contractPath || !contractPreview || sharedRead === null) return null;
      if (!Array.isArray(input.workers) || input.workers.length < 1) return null;
      const workers = [];
      const names = new Set();
      for (const raw of input.workers) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
        const workerName = nonEmptyString(raw.name, 1, 32);
        const description = nonEmptyString(raw.description, 1, 240);
        const prompt = nonEmptyString(raw.prompt, 1, 8000);
        const files = stringList(raw.files, FILES_MAX, PATH_MAX);
        if (!workerName || !WORKER_NAME.test(workerName) || workerName === 'lead' || names.has(workerName) || !description || !prompt || files === null) return null;
        const rec = raw.recommended;
        if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return null;
        const provider = nonEmptyString(rec.provider, 1, 120);
        const model = nonEmptyString(rec.model, 1, 200);
        const reasoningEffort = optionalString(rec.reasoningEffort, 100);
        if (!provider || !model || reasoningEffort === null) return null;
        names.add(workerName);
        workers.push({
          name: workerName,
          description,
          prompt,
          files,
          recommended: { provider, model, ...(reasoningEffort ? { reasoningEffort } : {}) },
        });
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
      }
      for (const worker of workers) {
        const key = routeKey(worker.recommended.provider, worker.recommended.model);
        if (!seenRoutes.has(key)) {
          seenRoutes.add(key);
          routes.push({ provider: worker.recommended.provider, model: worker.recommended.model, efforts: [] });
        }
      }
      return { contractPath, contractPreview, sharedRead, workers, routes };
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

    function routeShort(route, routes) {
      const sameModel = routes.filter(item => item.model === route.model).length > 1;
      if (sameModel) {
        const base = route.provider + '/' + route.model;
        return route.label ? base + ' — ' + route.label : base;
      }
      return route.label || route.model;
    }

    function recommendedText(worker) {
      const rec = worker.recommended;
      return rec.provider + '/' + rec.model + (rec.reasoningEffort ? ' · ' + rec.reasoningEffort : '');
    }

    function pathBasename(path) {
      const parts = path.split(/[\\/]/);
      return parts[parts.length - 1] || path;
    }

    function icon(name, size = 14) {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.75,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      }, h('path', { d: ICONS[name] }));
    }

    function defaultSelection(worker, routes) {
      let routeIndex = routes.findIndex(route => route.provider === worker.recommended.provider && route.model === worker.recommended.model);
      if (routeIndex < 0) routeIndex = 0;
      const route = routes[routeIndex];
      const recommendedEffort = worker.recommended.reasoningEffort || '';
      const effort = route.efforts.some(item => item.id === recommendedEffort) ? recommendedEffort : '';
      return { routeIndex, effort };
    }

    function sameSelection(a, b) {
      return !!a && !!b && a.routeIndex === b.routeIndex && a.effort === b.effort;
    }

    function effortText(route, effort) {
      if (!effort) return '';
      const item = route.efforts.find(entry => entry.id === effort);
      return item ? (item.label || item.id) : effort;
    }

    function ContractDispatchBody(props) {
      const details = useMemo(() => parseDetails(props.proposal.details), [props.proposal.details]);
      if (!details) return props.fallback;
      return h(InnerBody, { ...props, details });
    }

    function InnerBody({ details, decision, summary, act, t }) {
      const uid = useId();
      const { workers, routes, sharedRead } = details;
      const recordedSelections = useMemo(() => recordedSelectionsOf(decision, workers, routes), [decision, workers, routes]);
      const recordedSignature = recordedSelections ? JSON.stringify(recordedSelections) : '';
      const [selections, setSelections] = useState(() => recordedSelections || workers.map(worker => defaultSelection(worker, routes)));
      const [pending, setPending] = useState(null);
      const [error, setError] = useState('');
      const [view, setView] = useState(workers.length >= 32 ? 'grid' : 'list');
      const [query, setQuery] = useState('');
      const [filterValue, setFilterValue] = useState('');
      const [modelFilter, setModelFilter] = useState('');
      const [page, setPage] = useState(1);
      const [selected, setSelected] = useState(() => new Set());
      const [detailName, setDetailName] = useState(null);
      const [bulkOpen, setBulkOpen] = useState(false);
      const [bulkModel, setBulkModel] = useState('');
      const [bulkEffort, setBulkEffort] = useState(KEEP);
      const [contractOpen, setContractOpen] = useState(false);
      const pendingRef = useRef(false);
      const allRef = useRef(null);
      const phase = decision && decision.phase;
      const data = decision && decision.data && typeof decision.data === 'object' ? decision.data : {};
      const open = phase === undefined || phase === 'failed';
      const busy = pending !== null || phase === 'starting';
      const disabled = !open || busy;
      pendingRef.current = busy;

      const failedNames = useMemo(() => new Set(Array.isArray(decision && decision.data && decision.data.failed) ? decision.data.failed : []), [decision]);
      const dispatchedNames = useMemo(() => new Set(Array.isArray(decision && decision.data && decision.data.dispatched) ? decision.data.dispatched : []), [decision]);

      // 审批后的重渲染/重连可能重置本地 state；以 Host 记录的实际选择为准回显。
      useEffect(() => {
        if (recordedSelections) setSelections(recordedSelections);
      }, [recordedSignature]);

      const enriched = useMemo(() => workers.map((worker, index) => {
        const selection = selections[index] || defaultSelection(worker, routes);
        const route = routes[selection.routeIndex] || routes[0];
        const recommendedSelection = defaultSelection(worker, routes);
        const changed = !sameSelection(selection, recommendedSelection);
        const effortLabel = effortText(route, selection.effort);
        const searchText = [
          worker.name,
          worker.description,
          worker.prompt,
          ...worker.files,
          ...sharedRead,
          formatRoute(route),
          selection.effort,
          effortLabel,
          worker.recommended.provider,
          worker.recommended.model,
        ].join('\n').toLowerCase();
        return { worker, index, selection, route, changed, effortLabel, searchText };
      }), [workers, routes, selections, sharedRead]);

      const effortOptions = useMemo(() => {
        const map = new Map();
        for (const route of routes) {
          for (const item of route.efforts) {
            if (!map.has(item.id)) map.set(item.id, item.label || item.id);
          }
        }
        return Array.from(map, ([id, label]) => ({ id, label }));
      }, [routes]);

      const modelLegend = useMemo(() => {
        const counts = new Map();
        for (const item of enriched) {
          const key = routeKey(item.route.provider, item.route.model);
          const current = counts.get(key);
          if (current) current.count += 1;
          else counts.set(key, { key, route: item.route, count: 1 });
        }
        return Array.from(counts.values());
      }, [enriched, routes]);

      useEffect(() => {
        if (modelFilter && !modelLegend.some(item => item.key === modelFilter)) setModelFilter('');
      }, [modelFilter, modelLegend]);
      useEffect(() => {
        if (filterValue.startsWith('effort:') && !effortOptions.some(item => item.id === filterValue.slice(7))) setFilterValue('');
      }, [filterValue, effortOptions]);

      const matches = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return enriched.filter(item => {
          const key = routeKey(item.route.provider, item.route.model);
          if (modelFilter && key !== modelFilter) return false;
          if (filterValue === 'changed' && !item.changed) return false;
          if (filterValue.startsWith('effort:') && item.selection.effort !== filterValue.slice(7)) return false;
          if (needle && !item.searchText.includes(needle)) return false;
          return true;
        });
      }, [enriched, filterValue, modelFilter, query]);

      const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
      const safePage = Math.min(page, pageCount);
      const hasActiveFilters = !!query.trim() || !!filterValue || !!modelFilter;
      const allMatchesSelected = matches.length > 0 && matches.every(item => selected.has(item.worker.name));
      const someMatchesSelected = matches.some(item => selected.has(item.worker.name));
      const selectedCount = selected.size;
      const batchTargets = selectedCount > 0 ? enriched.filter(item => selected.has(item.worker.name)) : matches;
      const outsideSelected = selectedCount > 0 ? batchTargets.filter(item => !matches.includes(item)).length : 0;
      const bulkModelRoute = bulkModel !== '' ? routes[Number(bulkModel)] : null;
      const commonEffortIds = (() => {
        if (!batchTargets.length) return [];
        const sets = batchTargets.map(item => new Set(item.route.efforts.map(effort => effort.id)));
        return effortOptions.filter(item => sets.every(set => set.has(item.id))).map(item => item.id);
      })();
      const bulkEffortOptions = bulkModelRoute
        ? [
            { id: KEEP, label: t('batchKeepEffort') },
            { id: MODEL_DEFAULT, label: t('modelDefault') },
            ...bulkModelRoute.efforts.map(item => ({ id: item.id, label: item.label || item.id })),
          ]
        : [
            { id: KEEP, label: t('batchKeepEffort') },
            ...effortOptions.filter(item => commonEffortIds.includes(item.id)),
          ];
      const bulkApplyDisabled = !bulkModel && bulkEffort === KEEP;

      useEffect(() => {
        if (page > pageCount) setPage(pageCount);
      }, [page, pageCount]);
      useEffect(() => {
        if (allRef.current) allRef.current.indeterminate = someMatchesSelected && !allMatchesSelected;
      }, [allMatchesSelected, someMatchesSelected]);

      const updateModel = useCallback((index, value) => {
        const routeIndex = Number(value);
        if (!Number.isInteger(routeIndex) || !routes[routeIndex]) return;
        setError('');
        setSelections(previous => previous.map((selection, i) => (
          i === index ? { routeIndex, effort: '' } : selection
        )));
      }, [routes]);

      const updateEffort = useCallback((index, value) => {
        setError('');
        setSelections(previous => previous.map((selection, i) => (
          i === index ? { ...selection, effort: value } : selection
        )));
      }, []);

      const toggleSelected = useCallback((name, checked) => {
        setSelected(previous => {
          const next = new Set(previous);
          if (checked) next.add(name);
          else next.delete(name);
          return next;
        });
      }, []);

      const toggleAllMatches = useCallback((checked) => {
        setSelected(previous => {
          const next = new Set(previous);
          for (const item of matches) {
            if (checked) next.add(item.worker.name);
            else next.delete(item.worker.name);
          }
          return next;
        });
      }, [matches]);

      const clearSelection = useCallback(() => setSelected(new Set()), []);
      const clearFilters = useCallback(() => {
        setQuery('');
        setFilterValue('');
        setModelFilter('');
        setPage(1);
      }, []);

      const openDetail = useCallback((name) => {
        setDetailName(name);
        setBulkOpen(false);
      }, []);

      const jumpTo = useCallback((item) => {
        setView('list');
        setQuery('');
        setFilterValue('');
        setModelFilter('');
        setPage(Math.floor(item.index / PAGE_SIZE) + 1);
        setDetailName(item.worker.name);
        setBulkOpen(false);
      }, []);

      const openBulk = useCallback(() => {
        if (!open || busy || batchTargets.length === 0) return;
        setDetailName(null);
        setBulkModel('');
        setBulkEffort(KEEP);
        setBulkOpen(true);
      }, [batchTargets.length, busy, open]);

      const applyBulk = useCallback(() => {
        if (!open || busy || batchTargets.length === 0 || bulkApplyDisabled) return;
        const targetNames = new Set(batchTargets.map(item => item.worker.name));
        const targetRouteIndex = bulkModel !== '' ? Number(bulkModel) : null;
        setSelections(previous => previous.map((selection, index) => {
          if (!targetNames.has(workers[index].name)) return selection;
          const routeIndex = targetRouteIndex !== null && routes[targetRouteIndex] ? targetRouteIndex : selection.routeIndex;
          const route = routes[routeIndex] || routes[0];
          let effort = selection.effort;
          if (bulkEffort === MODEL_DEFAULT) effort = '';
          else if (bulkEffort !== KEEP) effort = route.efforts.some(item => item.id === bulkEffort) ? bulkEffort : '';
          else if (routeIndex !== selection.routeIndex && !route.efforts.some(item => item.id === selection.effort)) effort = '';
          return { routeIndex, effort };
        }));
        setBulkOpen(false);
        setSelected(new Set());
        setError('');
      }, [batchTargets, bulkApplyDisabled, bulkEffort, bulkModel, busy, open, routes, workers]);

      const restoreRecommended = useCallback(() => {
        if (!open || busy || batchTargets.length === 0) return;
        const targetNames = new Set(batchTargets.map(item => item.worker.name));
        setSelections(previous => previous.map((selection, index) => (
          targetNames.has(workers[index].name) ? defaultSelection(workers[index], routes) : selection
        )));
        setBulkOpen(false);
        setSelected(new Set());
        setError('');
      }, [batchTargets, busy, open, routes, workers]);

      const approve = useCallback(async () => {
        if (!open || pendingRef.current) return;
        setPending('approve');
        setError('');
        try {
          const payload = {
            selections: workers.map((worker, index) => {
              const selection = selections[index] || defaultSelection(worker, routes);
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
          else if (result.status === 'refused') setError(t('refused') + (result.reason ? t('colon') + result.reason : ''));
          else if (result.status === 'unconfirmed') setError(t('unconfirmed'));
          else if (result.status === 'settled' && result.decision && result.decision.phase === 'failed') {
            const failure = result.decision.data && result.decision.data.error;
            setError(t('failed') + (failure ? t('colon') + failure : ''));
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
          else if (result.status === 'refused') setError(t('refused') + (result.reason ? t('colon') + result.reason : ''));
          else if (result.status === 'unconfirmed') setError(t('unconfirmed'));
        } catch (err) {
          setError(t('transport'));
        } finally {
          setPending(null);
        }
      }, [act, open, t]);

      const stateOf = useCallback(name => {
        if (phase === 'starting') return 'starting';
        if (phase === 'dispatched') {
          if (dispatchedNames.has(name)) return 'dispatched';
          if (failedNames.has(name)) return 'failed';
          return '';
        }
        if (phase === 'failed') return 'failed';
        return '';
      }, [dispatchedNames, failedNames, phase]);

      const stateLabel = state => (
        state === 'starting' ? t('stateStarting')
          : state === 'dispatched' ? t('stateDispatched')
            : state === 'failed' ? t('stateFailed') : ''
      );

      let status = '';
      if (phase === 'starting') status = t('starting');
      else if (phase === 'dispatched') {
        const names = Array.isArray(data.dispatched) ? data.dispatched.join(t('listSep')) : '';
        status = t('dispatched') + names + t('dispatchedSuffix');
        if (Array.isArray(data.failed) && data.failed.length) status += ' ' + t('partialFailed') + t('colon') + data.failed.join(t('listSep'));
        if (recordedSelections) {
          const started = new Set(Array.isArray(data.dispatched) ? data.dispatched : []);
          const actual = workers.flatMap((worker, index) => {
            if (!started.has(worker.name)) return [];
            const selection = recordedSelections[index];
            const route = routes[selection.routeIndex];
            return [worker.name + ' → ' + route.provider + '/' + route.model + (selection.effort ? ' · ' + selection.effort : '')];
          });
          if (actual.length) status += ' ' + t('actualDispatch') + t('colon') + actual.join(t('itemSep'));
        }
      } else if (phase === 'failed') status = t('failed') + (typeof data.error === 'string' && data.error ? t('colon') + data.error : '');
      else if (phase === 'rejected') status = t('rejected');
      else if (phase === 'dismissed') status = t('dismissed');

      const changedCount = enriched.filter(item => item.changed).length;
      const modelCount = new Set(enriched.map(item => routeKey(item.route.provider, item.route.model))).size;
      const fileCount = workers.reduce((count, worker) => count + worker.files.length, 0);
      const matchCountText = matches.length === workers.length ? String(workers.length) : matches.length + ' / ' + workers.length;
      const pageLabel = safePage + ' / ' + pageCount;
      const startItem = matches.length ? (safePage - 1) * PAGE_SIZE + 1 : 0;
      const endItem = Math.min(matches.length, safePage * PAGE_SIZE);
      const contractSnippet = details.contractPreview.length > 360
        ? details.contractPreview.slice(0, 360).trimEnd() + '…'
        : details.contractPreview;

      const renderFilesCell = worker => {
        if (!worker.files.length) return h('span', { className: 'dsc-muted' }, '—');
        return h('button', {
          type: 'button',
          className: 'dsc-fileChip',
          title: worker.files.join('\n'),
          'aria-label': t('openDetails') + ' · ' + t('files') + ' · ' + worker.name,
          'aria-expanded': detailName === worker.name,
          onClick: () => openDetail(worker.name),
        },
          icon('file', 12),
          h('span', { className: 'dsc-ell' }, pathBasename(worker.files[0])),
          worker.files.length > 1 ? h('span', { className: 'dsc-moreCount' }, '+' + (worker.files.length - 1)) : null
        );
      };

      const renderState = (name, state) => {
        const label = stateLabel(state);
        if (!label) return null;
        return h('span', { className: 'dsc-state', 'data-state': state }, label);
      };

      const renderRow = item => {
        const { worker, index, route, selection, changed } = item;
        const modelId = uid + '-model-' + index;
        const effortId = uid + '-effort-' + index;
        const state = stateOf(worker.name);
        const isFocused = detailName === worker.name;
        return h('div', {
          key: worker.name,
          className: 'dsc-row' + (isFocused ? ' is-focused' : '') + (selected.has(worker.name) ? ' is-selected' : ''),
          'data-worker-row': worker.name,
        },
          h('div', { className: 'dsc-cell dsc-cellCheck' },
            open ? h('input', {
              type: 'checkbox',
              checked: selected.has(worker.name),
              disabled: busy,
              'aria-label': t('batch') + ' · ' + worker.name,
              onChange: event => toggleSelected(worker.name, event.target.checked),
            }) : renderState(worker.name, state)
          ),
          h('div', { className: 'dsc-cell dsc-cellName' },
            h('button', {
              type: 'button',
              className: 'dsc-workerName',
              title: worker.name,
              'aria-label': t('openDetails') + ' · ' + worker.name,
              'aria-expanded': isFocused,
              onClick: () => openDetail(worker.name),
            }, worker.name),
            changed ? h('span', { className: 'dsc-changedDot', title: t('changed'), 'aria-label': t('changed') }) : null,
            renderState(worker.name, state)
          ),
          h('div', { className: 'dsc-cell dsc-cellTask dsc-task', title: worker.description }, worker.description),
          h('div', { className: 'dsc-cell dsc-cellFiles' }, renderFilesCell(worker)),
          h('div', { className: 'dsc-cell dsc-cellModel' },
            h('select', {
              id: modelId,
              className: 'dsc-select' + (changed ? ' is-changed' : ''),
              value: String(selection.routeIndex),
              disabled,
              'aria-label': t('model') + ' · ' + worker.name,
              title: t('recommendedLabel') + t('colon') + recommendedText(worker),
              onChange: event => updateModel(index, event.target.value),
            }, routes.map((entry, routeIndex) => h('option', {
              key: routeKey(entry.provider, entry.model),
              value: String(routeIndex),
              title: formatRoute(entry),
            }, routeShort(entry, routes))))
          ),
          h('div', { className: 'dsc-cell dsc-cellEffort' },
            h('select', {
              id: effortId,
              className: 'dsc-select',
              value: selection.effort,
              disabled: disabled || route.efforts.length === 0,
              'aria-label': t('effort') + ' · ' + worker.name,
              title: t('recommendedLabel') + t('colon') + recommendedText(worker),
              onChange: event => updateEffort(index, event.target.value),
            },
              h('option', { value: '' }, t('defaultEffort') + (route.defaultEffort ? ' (' + route.defaultEffort + ')' : '')),
              route.efforts.map(effort => h('option', { key: effort.id, value: effort.id }, effort.label || effort.id))
            )
          ),
          h('div', { className: 'dsc-cell dsc-cellMore' },
            h('button', {
              type: 'button',
              className: 'dsc-iconBtn',
              'aria-label': t('openDetails') + ' · ' + worker.name,
              title: t('openDetails'),
              'aria-expanded': isFocused,
              onClick: () => openDetail(worker.name),
            }, icon('chevronRight'))
          )
        );
      };

      const renderTile = item => {
        const { worker, route, selection, changed } = item;
        const state = stateOf(worker.name);
        const level = selection.effort ? Math.max(1, route.efforts.findIndex(entry => entry.id === selection.effort) + 1) : 0;
        const modelIndex = routes.indexOf(route);
        const color = MODEL_COLORS[(modelIndex < 0 ? 0 : modelIndex) % MODEL_COLORS.length];
        return h('div', {
          key: worker.name,
          className: 'dsc-tile' + (selected.has(worker.name) ? ' is-selected' : '') + (detailName === worker.name ? ' is-focused' : ''),
          style: { '--dsc-model': color },
          'data-worker-tile': worker.name,
        },
          open ? h('label', { className: 'dsc-tileCheck', title: t('batch') },
            h('input', {
              type: 'checkbox',
              checked: selected.has(worker.name),
              disabled: busy,
              'aria-label': t('batch') + ' · ' + worker.name,
              onChange: event => toggleSelected(worker.name, event.target.checked),
            })
          ) : null,
          h('button', {
            type: 'button',
            className: 'dsc-tileOpen',
            'aria-label': t('openDetails') + ' · ' + worker.name + ' · ' + formatRoute(route),
            title: worker.description,
            'aria-expanded': detailName === worker.name,
            onClick: () => openDetail(worker.name),
          },
            h('span', { className: 'dsc-tileName' },
              h('span', { className: 'dsc-ell' }, worker.name),
              changed ? h('span', { className: 'dsc-changedDot', title: t('changed') }) : null,
              renderState(worker.name, state)
            ),
            h('span', { className: 'dsc-tileTask' }, worker.description),
            h('span', { className: 'dsc-tileMeta' },
              h('i', { className: 'dsc-dot' }),
              h('span', { className: 'dsc-ell' }, routeShort(route, routes))
            ),
            h('span', { className: 'dsc-tileMeta' },
              h('span', { className: 'dsc-signal', 'aria-hidden': 'true' },
                [0, 1, 2, 3].map(index => h('i', { key: index, className: index < level ? 'is-on' : '' }))
              ),
              h('span', { className: 'dsc-ell' }, selection.effort ? (item.effortLabel || selection.effort) : t('defaultEffort'))
            )
          )
        );
      };

      const detailItem = detailName ? enriched.find(item => item.worker.name === detailName) : null;

      const bulkTargetsText = selectedCount > 0 ? t('batchScopeSelected').replace('{n}', String(batchTargets.length)) : t('batchScopeFiltered').replace('{n}', String(batchTargets.length));
      const bulkOutsideText = outsideSelected > 0 ? ' ' + t('batchOutside').replace('{n}', String(outsideSelected)) : '';
      const footerScopeText = selectedCount > 0
        ? t('batchScopeHintSelected').replace('{n}', String(selectedCount)).replace('{total}', String(workers.length))
        : matches.length < workers.length
          ? t('batchScopeHintFiltered').replace('{total}', String(workers.length))
          : t('batchScopeHintNone').replace('{total}', String(workers.length));

      return h('div', { className: 'dsc-root' },
        h('style', null, STYLE_TEXT),
        h('div', { className: 'dsc-summary' }, summary),
        h('div', { className: 'dsc-contract' },
          h('div', { className: 'dsc-contractHead' },
            h('span', { className: 'dsc-sectionTitle' }, icon('folder', 14), t('previewTitle')),
            h('span', { className: 'dsc-path' }, details.contractPath),
            h('button', {
              type: 'button',
              className: 'dsc-btnLink',
              'aria-expanded': contractOpen,
              onClick: () => setContractOpen(value => !value),
            }, contractOpen ? t('collapseContract') : t('contractFull'))
          ),
          contractOpen
            ? h('div', { className: 'dsc-contractFull' },
              h('pre', { className: 'dsc-pre' }, details.contractPreview),
              h('span', { className: 'dsc-sectionTitle' }, t('sharedRead') + t('colon') + (sharedRead.length ? '' : t('noSharedRead'))),
              sharedRead.length ? h('ul', { className: 'dsc-pathList' }, sharedRead.map(path => h('li', { key: path, className: 'dsc-pathPill' }, path))) : null
            )
            : h('p', { className: 'dsc-contractSnippet' }, contractSnippet)
        ),
        h('div', { className: 'dsc-metrics' },
          h('div', { className: 'dsc-metric' }, h('span', { className: 'dsc-metricLabel' }, t('workersTitle')), h('b', { className: 'dsc-metricValue' }, String(workers.length))),
          h('div', { className: 'dsc-metric' }, h('span', { className: 'dsc-metricLabel' }, t('models')), h('b', { className: 'dsc-metricValue' }, String(modelCount))),
          fileCount > 0 ? h('div', { className: 'dsc-metric' }, h('span', { className: 'dsc-metricLabel' }, t('writableFiles')), h('b', { className: 'dsc-metricValue' }, String(fileCount))) : null,
          changedCount > 0 ? h('div', { className: 'dsc-metric is-changed' }, h('span', { className: 'dsc-metricLabel' }, t('changed')), h('b', { className: 'dsc-metricValue' }, String(changedCount))) : null
        ),
        open ? h('p', { className: 'dsc-hint' }, t('hint')) : null,
        h('div', { className: 'dsc-overview' },
          h('div', { className: 'dsc-overviewHead' },
            h('span', { className: 'dsc-sectionTitle' }, t('models')),
            h('div', { className: 'dsc-legend', 'aria-label': t('models') },
              modelLegend.map(item => h('button', {
                key: item.key,
                type: 'button',
                className: 'dsc-legendBtn',
                'aria-pressed': modelFilter === item.key,
                'aria-label': t('models') + ' · ' + formatRoute(item.route),
                title: formatRoute(item.route),
                style: { '--dsc-model': MODEL_COLORS[(routes.indexOf(item.route) < 0 ? 0 : routes.indexOf(item.route)) % MODEL_COLORS.length] },
                onClick: () => {
                  setModelFilter(previous => previous === item.key ? '' : item.key);
                  setPage(1);
                },
              },
                h('i', { className: 'dsc-dot' }),
                h('span', null, routeShort(item.route, routes)),
                h('b', { className: 'dsc-legendCount' }, String(item.count))
              ))
            )
          ),
          h('div', { className: 'dsc-map', 'aria-label': t('workersTitle') },
            enriched.map(item => {
              const key = routeKey(item.route.provider, item.route.model);
              const modelIndex = routes.indexOf(item.route);
              const visible = matches.includes(item);
              return h('button', {
                key: item.worker.name,
                type: 'button',
                className: 'dsc-mapCell' + (visible ? '' : ' is-dimmed') + (selected.has(item.worker.name) || detailName === item.worker.name ? ' is-selected' : ''),
                style: { '--dsc-model': MODEL_COLORS[(modelIndex < 0 ? 0 : modelIndex) % MODEL_COLORS.length] },
                title: item.worker.name + '\n' + formatRoute(item.route) + ' · ' + (item.selection.effort || t('defaultEffort')),
                'aria-label': item.worker.name + ' · ' + formatRoute(item.route) + ' · ' + (item.selection.effort || t('defaultEffort')),
                onClick: () => jumpTo(item),
              });
            })
          )
        ),
        h('div', { className: 'dsc-panel' },
          h('div', { className: 'dsc-toolbar' },
            h('div', { className: 'dsc-heading' },
              h('strong', null, t('workersTitle')),
              h('span', { className: 'dsc-count' }, matchCountText)
            ),
            h('div', { className: 'dsc-seg', role: 'group', 'aria-label': t('viewLabel') },
              h('button', {
                type: 'button',
                className: 'dsc-segBtn',
                'aria-pressed': view === 'list',
                'aria-label': t('listView'),
                onClick: () => { setView('list'); setPage(1); },
              }, icon('list', 14), t('listView')),
              h('button', {
                type: 'button',
                className: 'dsc-segBtn',
                'aria-pressed': view === 'grid',
                'aria-label': t('gridView'),
                onClick: () => { setView('grid'); setPage(1); },
              }, icon('grid', 14), t('gridView'))
            ),
            h('label', { className: 'dsc-search' },
              icon('search', 14),
              h('input', {
                className: 'dsc-input',
                type: 'search',
                value: query,
                'aria-label': t('searchPlaceholder'),
                placeholder: t('searchPlaceholder'),
                onChange: event => { setQuery(event.target.value); setPage(1); },
              })
            ),
            h('label', { className: 'dsc-field', style: { minWidth: 132 } },
              h('span', { className: 'dsc-sr' }, t('filterLabel')),
              h('select', {
                className: 'dsc-select',
                value: filterValue,
                'aria-label': t('filterLabel'),
                onChange: event => { setFilterValue(event.target.value); setPage(1); },
              },
                h('option', { value: '' }, t('filterAll')),
                h('option', { value: 'changed' }, t('filterChanged')),
                effortOptions.map(item => h('option', { key: item.id, value: 'effort:' + item.id }, t('effort') + ' · ' + item.label))
              )
            ),
            open ? h('button', {
              type: 'button',
              className: 'dsc-btn',
              'aria-label': t('batchOpen'),
              'aria-expanded': bulkOpen,
              disabled: busy || batchTargets.length === 0,
              onClick: openBulk,
            }, icon('sliders', 14), t('batch') + (selectedCount ? ' (' + selectedCount + ')' : '')) : null
          ),
          open && matches.length > 0 ? h('div', { className: 'dsc-selectionBar' },
            h('label', { className: 'dsc-check' },
              h('input', {
                ref: allRef,
                type: 'checkbox',
                checked: allMatchesSelected,
                disabled: busy,
                'aria-checked': someMatchesSelected && !allMatchesSelected ? 'mixed' : allMatchesSelected,
                'aria-label': t('selectAllMatches'),
                onChange: event => toggleAllMatches(event.target.checked),
              }),
              t('selectAllMatches') + ' (' + matches.length + ')'
            ),
            selectedCount > 0 ? h('span', null, t('selected') + ': ' + selectedCount) : null,
            selectedCount > 0 ? h('button', { type: 'button', className: 'dsc-btnLink', onClick: clearSelection }, t('clearSelection')) : null
          ) : null,
          bulkOpen ? h('div', { className: 'dsc-bulk', role: 'group', 'aria-label': t('batch') },
            h('div', { className: 'dsc-bulkHead' },
              h('strong', { className: 'dsc-sectionTitle' }, t('batch') + ' · ' + batchTargets.length),
              h('span', { className: 'dsc-note' }, bulkTargetsText + bulkOutsideText)
            ),
            h('div', { className: 'dsc-bulkGrid' },
              h('label', { className: 'dsc-field' },
                h('span', { className: 'dsc-fieldLabel' }, t('batchModel')),
                h('select', {
                  className: 'dsc-select',
                  value: bulkModel,
                  'aria-label': t('batchModel'),
                  onChange: event => { setBulkModel(event.target.value); setBulkEffort(KEEP); },
                },
                  h('option', { value: '' }, t('batchKeepModel')),
                  routes.map((route, index) => h('option', { key: routeKey(route.provider, route.model), value: String(index) }, formatRoute(route)))
                )
              ),
              h('label', { className: 'dsc-field' },
                h('span', { className: 'dsc-fieldLabel' }, t('batchEffort')),
                h('select', {
                  className: 'dsc-select',
                  value: bulkEffort,
                  'aria-label': t('batchEffort'),
                  onChange: event => setBulkEffort(event.target.value),
                }, bulkEffortOptions.map(item => h('option', { key: item.id, value: item.id }, item.label)))
              )
            ),
            h('p', { className: 'dsc-note' }, t('batchNote')),
            h('div', { className: 'dsc-bulkActions' },
              h('button', { type: 'button', className: 'dsc-btn dsc-btnGhost', onClick: restoreRecommended }, t('batchRestore')),
              h('span', { className: 'dsc-spacer' }),
              h('button', { type: 'button', className: 'dsc-btn dsc-btnGhost', onClick: () => setBulkOpen(false) }, t('batchCancel')),
              h('button', { type: 'button', className: 'dsc-btn dsc-btnPrimary', disabled: bulkApplyDisabled, onClick: applyBulk }, t('batchApply') + ' ' + batchTargets.length)
            )
          ) : null,
          detailItem ? h('div', { className: 'dsc-detail', role: 'region', 'aria-label': t('personTitle') + ' · ' + detailItem.worker.name, 'data-worker-detail': detailItem.worker.name },
            h('div', { className: 'dsc-detailHead' },
              h('span', { className: 'dsc-detailTitle' }, icon('file', 15), detailItem.worker.name, renderState(detailItem.worker.name, stateOf(detailItem.worker.name))),
              h('button', { type: 'button', className: 'dsc-iconBtn', 'aria-label': t('close'), title: t('close'), onClick: () => setDetailName(null) }, icon('close', 15))
            ),
            h('div', { className: 'dsc-detailGrid' },
              h('div', null,
                h('div', { className: 'dsc-fieldLabel' }, t('task')),
                h('p', { className: 'dsc-detailText' }, detailItem.worker.description)
              ),
              h('div', null,
                h('div', { className: 'dsc-fieldLabel' }, t('recommended')),
                h('p', { className: 'dsc-detailText' }, recommendedText(detailItem.worker))
              )
            ),
            h('div', null,
              h('div', { className: 'dsc-fieldLabel' }, t('files')),
              detailItem.worker.files.length
                ? h('ul', { className: 'dsc-pathList' }, detailItem.worker.files.map(path => h('li', { key: path, className: 'dsc-pathPill' }, path)))
                : h('p', { className: 'dsc-detailText' }, t('noFiles'))
            ),
            sharedRead.length ? h('div', null,
              h('div', { className: 'dsc-fieldLabel' }, t('sharedRead')),
              h('ul', { className: 'dsc-pathList' }, sharedRead.map(path => h('li', { key: path, className: 'dsc-pathPill' }, path)))
            ) : null,
            view === 'grid' ? h('div', null,
              h('div', { className: 'dsc-fieldLabel' }, t('editSettings')),
              h('div', { className: 'dsc-detailGrid' },
                h('label', { className: 'dsc-field' },
                  h('span', { className: 'dsc-sr' }, t('model')),
                  h('select', {
                    className: 'dsc-select' + (detailItem.changed ? ' is-changed' : ''),
                    value: String(detailItem.selection.routeIndex),
                    disabled,
                    'aria-label': t('model') + ' · ' + detailItem.worker.name,
                    onChange: event => updateModel(detailItem.index, event.target.value),
                  }, routes.map((route, index) => h('option', { key: routeKey(route.provider, route.model), value: String(index), title: formatRoute(route) }, routeShort(route, routes))))
                ),
                h('label', { className: 'dsc-field' },
                  h('span', { className: 'dsc-sr' }, t('effort')),
                  h('select', {
                    className: 'dsc-select',
                    value: detailItem.selection.effort,
                    disabled: disabled || detailItem.route.efforts.length === 0,
                    'aria-label': t('effort') + ' · ' + detailItem.worker.name,
                    onChange: event => updateEffort(detailItem.index, event.target.value),
                  },
                    h('option', { value: '' }, t('defaultEffort') + (detailItem.route.defaultEffort ? ' (' + detailItem.route.defaultEffort + ')' : '')),
                    detailItem.route.efforts.map(effort => h('option', { key: effort.id, value: effort.id }, effort.label || effort.id))
                  )
                )
              )
            ) : h('div', null,
              h('div', { className: 'dsc-fieldLabel' }, t('current')),
              h('p', { className: 'dsc-detailText' }, formatRoute(detailItem.route) + ' · ' + (detailItem.selection.effort ? (detailItem.effortLabel || detailItem.selection.effort) : t('defaultEffort')))
            ),
            h('div', null,
              h('div', { className: 'dsc-fieldLabel' }, t('prompt')),
              h('pre', { className: 'dsc-pre dsc-prePrompt' }, detailItem.worker.prompt)
            )
          ) : null,
          view === 'grid'
            ? matches.length
              ? h('div', { className: 'dsc-tiles' }, matches.map(renderTile))
              : h('div', { className: 'dsc-empty' }, t('empty'))
            : matches.length
              ? h('div', { className: 'dsc-table' },
                h('div', { className: 'dsc-thead' },
                  h('span', null, ''),
                  h('span', null, t('workersTitle')),
                  h('span', null, t('task')),
                  h('span', null, t('files')),
                  h('span', null, t('model')),
                  h('span', null, t('effort')),
                  h('span', null, '')
                ),
                h('div', { className: 'dsc-rows' }, matches.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE).map(renderRow))
              )
              : h('div', { className: 'dsc-empty' },
                t('empty'),
                hasActiveFilters ? h('div', { style: { marginTop: 8 } }, h('button', { type: 'button', className: 'dsc-btnLink', onClick: clearFilters }, t('resetFilters'))) : null
              ),
          h('div', { className: 'dsc-pagination' },
            h('span', null,
              view === 'list'
                ? (matches.length ? startItem + '–' + endItem + ' / ' + matches.length : '0 / ' + workers.length)
                : matches.length + ' / ' + workers.length
            ),
            h('span', { className: 'dsc-pages' },
              hasActiveFilters ? h('button', { type: 'button', className: 'dsc-btnLink', onClick: clearFilters }, t('resetFilters')) : null,
              view === 'list' && pageCount > 1 ? h('button', {
                type: 'button',
                className: 'dsc-iconBtn',
                'aria-label': t('pagePrev'),
                title: t('pagePrev'),
                disabled: safePage <= 1,
                onClick: () => setPage(Math.max(1, safePage - 1)),
              }, icon('chevronLeft', 15)) : null,
              view === 'list' && pageCount > 1 ? h('span', { className: 'dsc-pageLabel' }, pageLabel) : null,
              view === 'list' && pageCount > 1 ? h('button', {
                type: 'button',
                className: 'dsc-iconBtn',
                'aria-label': t('pageNext'),
                title: t('pageNext'),
                disabled: safePage >= pageCount,
                onClick: () => setPage(Math.min(pageCount, safePage + 1)),
              }, icon('chevronRight', 15)) : null
            )
          )
        ),
        error ? h('p', { role: 'alert', className: 'dsc-alert' }, error) : null,
        status ? h('p', { role: 'status', className: 'dsc-status' }, status) : null,
        open ? h('div', { className: 'dsc-footer' },
          h('p', { className: 'dsc-footerNote' }, icon('shield', 15), h('span', null, footerScopeText)),
          h('div', { className: 'dsc-actions' },
            h('button', {
              type: 'button',
              className: 'dsc-btn dsc-btnGhost dsc-reject',
              disabled: busy,
              onClick: reject,
            }, pending === 'reject' ? t('rejecting') : t('reject')),
            h('button', {
              type: 'button',
              className: 'dsc-btn dsc-btnPrimary dsc-approve',
              disabled: busy,
              onClick: approve,
            }, pending === 'approve' ? t('approving') : t('approve') + ' (' + workers.length + ')', icon('arrow', 15))
          )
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
