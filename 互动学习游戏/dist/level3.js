(function (global) {
  'use strict';

  const FIELDS = [
    { key: 'petalLength', name: '花瓣长度', unit: 'cm', when: '预测前 · 尺量记录', safe: true },
    { key: 'petalWidth', name: '花瓣宽度', unit: 'cm', when: '预测前 · 尺量记录', safe: true },
    { key: 'afterResult', name: '鉴定回执码', unit: '码', when: '预测后 · 人工鉴定完成', safe: false }
  ];
  // 教学构造的固定二维花卉数据。重叠区域故意保留难例，不能删除它们刷分。
  const rawTrain = [
    [2.0,.70,0],[2.5,.85,0],[2.8,.95,0],[3.0,1.00,0],
    [3.3,1.05,0],[3.5,1.10,0],[3.7,1.15,0],[3.8,1.20,0],
    [4.0,1.25,0],[4.1,1.30,0],[4.3,1.40,0],[4.4,1.35,0],
    [4.0,1.45,1],[4.2,1.50,1],[4.4,1.55,1],[4.5,1.60,1],
    [4.7,1.65,1],[4.9,1.70,1],[5.1,1.80,1],[5.3,1.90,1],
    [5.5,2.00,1],[5.8,2.10,1],[6.0,2.20,1],[6.3,2.30,1]
  ];
  const rawValidation = [
    [2.3,.80,0],[3.1,1.02,0],[3.65,1.14,0],[4.15,1.32,0],
    [4.25,1.51,0],[4.50,1.61,0],[4.05,1.46,1],[4.35,1.37,1],
    [4.85,1.72,1],[5.20,1.85,1],[5.70,2.05,1],[6.60,2.45,1]
  ];
  const rows = (data, prefix) => data.map((r, i) => ({
    id: prefix + String(i + 1).padStart(2, '0'), petalLength: r[0],
    petalWidth: r[1], y: r[2], afterResult: r[2] * 100
  }));
  const TRAIN = rows(rawTrain, 'T');
  const VALIDATION = rows(rawValidation, 'V');
  const DEFAULT = { features: FIELDS.map(f => f.key), split: 'overlap', scope: 'all' };
  const clone = value => JSON.parse(JSON.stringify(value));
  const pct = x => (100 * x).toFixed(1) + '%';
  const escape = x => String(x).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  function normalize(config) {
    const c = config || {};
    return {
      features: FIELDS.map(f => f.key).filter(k => Array.isArray(c.features) && c.features.includes(k)),
      split: c.split === 'clean' ? 'clean' : 'overlap',
      scope: c.scope === 'train' ? 'train' : 'all'
    };
  }
  function signature(config) { return JSON.stringify(normalize(config)); }
  function trainingRows(config) {
    return config.split === 'clean' ? TRAIN.slice() : TRAIN.concat(VALIDATION);
  }
  function issues(config) {
    const c = normalize(config), out = [];
    if (c.features.includes('afterResult')) out.push({ key: 'post', text: '输入仍含预测后才产生的鉴定回执码。' });
    if (c.split !== 'clean') out.push({ key: 'overlap', text: '12 条验证记录仍被复制到训练部分。' });
    if (c.scope !== 'train') out.push({ key: 'scope', text: '标准化仍使用训练与验证的全部输入拟合。' });
    return out;
  }
  function fitScaler(fitRows, features) {
    return Object.fromEntries(features.map(key => {
      const mean = fitRows.reduce((s, row) => s + row[key], 0) / fitRows.length;
      const variance = fitRows.reduce((s, row) => s + (row[key] - mean) ** 2, 0) / fitRows.length;
      return [key, { mean, sd: Math.sqrt(variance) || 1 }];
    }));
  }
  function evaluate(config) {
    const c = normalize(config);
    if (!c.features.length) return { ok: false, error: '至少保留一个预测前可测量的输入，才能训练模型。' };
    const training = trainingRows(c);
    const fitRows = c.scope === 'train' ? training : TRAIN.concat(VALIDATION);
    const scaler = fitScaler(fitRows, c.features);
    const predictions = VALIDATION.map(row => {
      let best = null, distance = Infinity;
      for (const candidate of training) {
        const d = c.features.reduce((s, key) => s + ((row[key] - candidate[key]) / scaler[key].sd) ** 2, 0);
        if (d < distance) { best = candidate; distance = d; }
      }
      return { id: row.id, actual: row.y, predicted: best.y,
        neighborId: best.id, distance: Math.sqrt(distance), correct: best.y === row.y };
    });
    const correct = predictions.filter(r => r.correct).length;
    return { ok: true, config: c, signature: signature(c), accuracy: correct / VALIDATION.length,
      correct, total: VALIDATION.length, trainCount: training.length, fitCount: fitRows.length,
      overlapIds: training.filter(r => VALIDATION.some(v => v.id === r.id)).map(r => r.id),
      scaler, predictions, issues: issues(c), legal: issues(c).length === 0 };
  }
  function freshState() {
    return { version: 1, config: clone(DEFAULT), evidence: { post: false, overlap: false, scope: false },
      baseline: null, lastRun: null, history: [], hint: 0, opened: '', completed: false,
      feedback: '先复算接手的 100% 报告，再翻查档案。高分只是调查起点。', tone: '' };
  }
  function checkSubmission(state) {
    const blockers = [];
    if (!state.baseline || state.baseline.signature !== signature(DEFAULT))
      blockers.push('还没有亲自运行接手方案。先点“复算原报告”。');
    const missing = ['post', 'overlap', 'scope'].filter(k => !state.evidence[k]);
    if (missing.length) blockers.push('证据还不完整：请翻开' + missing.map(k => ({ post: '字段时间', overlap: '编号交集', scope: '拟合范围' }[k])).join('、') + '。');
    if (!state.lastRun || state.lastRun.signature !== signature(state.config))
      blockers.push('当前方案尚未重训，旧分数不能代表新的配置。');
    const remaining = issues(state.config);
    if (remaining.length) blockers.push(...remaining.map(x => x.text));
    if (!state.config.features.length) blockers.push('至少保留一个预测前测量字段。');
    return { pass: blockers.length === 0, blockers };
  }

  function mount(root, api) {
    api = api || {};
    let state = freshState(), destroyed = false;
    try {
      const saved = api.load && api.load();
      if (saved && saved.version === 1) {
        state = Object.assign(freshState(), saved);
        state.config = normalize(saved.config);
        state.evidence = Object.assign({ post: false, overlap: false, scope: false }, saved.evidence || {});
        state.history = Array.isArray(saved.history) ? saved.history.slice(-8) : [];
        // 成绩随确定性数据重新计算，存档不提供伪造分数的入口。
        state.baseline = saved.baseline ? evaluate(DEFAULT) : null;
        state.lastRun = saved.lastRun && saved.lastRun.config ? evaluate(saved.lastRun.config) : null;
      }
    } catch (_) { state = freshState(); }
    const inherited = evaluate(DEFAULT);
    function log(type, data) { if (api.log) api.log(type, data); }
    function save() { if (api.save) api.save(clone(state)); }
    function feedback(text, tone) { state.feedback = text; state.tone = tone || ''; }
    function persistRender() { save(); render(); }
    function evidenceCount() { return ['post', 'overlap', 'scope'].filter(k => state.evidence[k]).length; }
    function currentResult() {
      return state.lastRun && state.lastRun.signature === signature(state.config) ? state.lastRun : null;
    }
    function workflowSvg() {
      const c = state.config, mixed = c.split !== 'clean', all = c.scope !== 'train';
      const trainN = mixed ? 36 : 24, fitN = all ? 36 : trainN;
      return `<svg class="l3-flow" viewBox="0 0 650 180" role="img" aria-label="当前数据流：${trainN} 条训练记录，${fitN} 条记录拟合标准化，12 条固定验证记录">
        <defs><marker id="l3-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#8294ad"/></marker></defs>
        <g stroke="#c9d7ec" stroke-width="1.5"><rect x="8" y="35" width="154" height="70" rx="13" fill="${mixed ? '#fff4e3' : '#edf2ff'}"/><rect x="218" y="35" width="180" height="70" rx="13" fill="${all ? '#fff4e3' : '#e8f6f4'}"/><rect x="454" y="35" width="184" height="70" rx="13" fill="#edf2ff"/></g>
        <g stroke="#8294ad" stroke-width="2" marker-end="url(#l3-arrow)"><path d="M163 70H209"/><path d="M399 70H445"/></g>
        <g fill="#19314e" text-anchor="middle" font-family="inherit" font-size="14"><text x="85" y="61">训练记录 ${trainN} 条</text><text x="85" y="84">${mixed ? '含 12 条验证副本' : '仅 T01–T24'}</text><text x="308" y="61">拟合标准化 ${fitN} 条</text><text x="308" y="84">${all ? '训练 + 验证输入' : '只用当前训练输入'}</text><text x="546" y="61">1 近邻分类器</text><text x="546" y="84">固定验证 V01–V12</text><text x="325" y="145" font-size="13" fill="#60738b">模型与预处理一起重建 · 验证对象始终保持不变</text></g></svg>`;
    }
    function comparisonSvg() {
      const r = currentResult(), old = state.baseline || inherited;
      const bar = (value, y, color, label) => `<text x="12" y="${y + 14}" fill="#526782" font-size="12">${label}</text><rect x="79" y="${y}" width="${Math.max(1, value * 167)}" height="21" rx="5" fill="${color}"/><text x="${87 + value * 167}" y="${y + 15}" fill="#19314e" font-size="12">${pct(value)}</text>`;
      return `<svg viewBox="0 0 300 92" class="l3-compare" role="img" aria-label="原报告 ${pct(old.accuracy)}；当前${r ? pct(r.accuracy) : '尚未重训'}">${bar(old.accuracy, 12, '#eaa34a', '原报告')}${r ? bar(r.accuracy, 54, r.legal ? '#008d86' : '#315fea', '当前方案') : '<text x="12" y="70" fill="#60738b" font-size="13">当前方案：等待重训</text>'}</svg>`;
    }
    function scatterSvg(result) {
      const x = v => 36 + (v - 1.8) / 5 * 490, y = v => 215 - (v - .5) / 2.2 * 185;
      let dots = TRAIN.map(r => `<circle cx="${x(r.petalLength)}" cy="${y(r.petalWidth)}" r="4" fill="${r.y ? '#008d86' : '#315fea'}" opacity=".38"/>`).join('');
      dots += VALIDATION.map(r => {
        const p = result && result.predictions.find(p => p.id === r.id);
        return `<circle cx="${x(r.petalLength)}" cy="${y(r.petalWidth)}" r="6" fill="${r.y ? '#008d86' : '#315fea'}" stroke="${p && !p.correct ? '#c87427' : '#fff'}" stroke-width="${p && !p.correct ? 3 : 1.4}"><title>${r.id} · 真实类别 ${r.y ? 'B' : 'A'}${p ? ' · 预测 ' + (p.predicted ? 'B' : 'A') : ''}</title></circle>`;
      }).join('');
      return `<svg class="l3-scatter" viewBox="0 0 560 253" role="img" aria-label="课堂花卉二维测量分布，小点为训练，大点为验证，橙色描边为预测错误"><path d="M36 24V215H535" stroke="#bccbe0" fill="none"/><g fill="#61758e" font-size="11"><text x="40" y="15">花瓣宽度 / cm</text><text x="225" y="245">花瓣长度 / cm</text>${[2,3,4,5,6].map(v=>`<text x="${x(v)}" y="233" text-anchor="middle">${v}</text>`).join('')}${[1,1.5,2,2.5].map(v=>`<text x="29" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('')}</g>${dots}</svg>`;
    }
    function evidencePanel() {
      if (state.opened === 'field-petalLength' || state.opened === 'field-petalWidth') {
        const f = FIELDS.find(f => 'field-' + f.key === state.opened);
        return `<div class="l3-dossier"><span class="tag">字段档案</span><h3>${f.name}</h3><p>采集时间：${f.when}。预测新花卉前可以取得，适合作为输入。</p><div class="l3-example">T01：${TRAIN[0][f.key]} ${f.unit}　V01：${VALIDATION[0][f.key]} ${f.unit}</div></div>`;
      }
      if (state.opened === 'post') return `<div class="l3-dossier"><span class="tag">证据 1 / 时间边界</span><h3>答案写进了回执码</h3><p>这列在人工鉴定后生成：A 类填 0，B 类填 100。实际预测时，回执尚未产生。</p><div class="l3-example">V01：回执 0 → A 类　V07：回执 100 → B 类</div><p class="l3-muted">操作：从上方输入槽移出“鉴定回执码”。高相关性不能替代可用性检查。</p></div>`;
      if (state.opened === 'overlap') return `<div class="l3-dossier"><span class="tag">证据 2 / 样本身份</span><h3>训练表里有验证记录的副本</h3><p>接手方案的交集为 ${inherited.overlapIds.length} 条；1 近邻可以找到距离为 0 的同一条记录。</p><div class="l3-id-list">${inherited.overlapIds.map(id => `<span class="chip">${id}</span>`).join('')}</div><p class="l3-muted">操作：切换为“训练只保留 T 编号”。验证集固定为 V01–V12，不能删掉难例。</p></div>`;
      if (state.opened === 'scope') {
        const trainScale = fitScaler(TRAIN, ['petalLength', 'petalWidth']);
        return `<div class="l3-dossier"><span class="tag">证据 3 / 拟合边界</span><h3>这把尺子看过验证输入</h3><p>接手方案用全部 36 条输入决定尺度，即使没有读取标签，也把验证信息用于拟合。</p><div class="table-wrap"><table><thead><tr><th>花瓣长度均值</th><th>数值</th></tr></thead><tbody><tr><td>仅 24 条训练</td><td>${trainScale.petalLength.mean.toFixed(4)}</td></tr><tr><td>全部 36 条输入</td><td>${inherited.scaler.petalLength.mean.toFixed(4)}</td></tr></tbody></table></div><p class="l3-muted">操作：选择“只用训练部分拟合”。分数不变也不代表流程合法。</p></div>`;
      }
      return '<div class="l3-dossier l3-empty">翻开字段卡，或点“查编号交集”“查拟合范围”。三份证据会留在你的调查档案中。</div>';
    }
    function render() {
      if (destroyed) return;
      const c = state.config, result = currentResult(), n = evidenceCount();
      const stale = !!state.lastRun && !result;
      const legal = result && result.legal;
      root.innerHTML = `<div class="level-three">
      <style>
        .level-three{color:#19314e}.level-three button{font:inherit}.level-three h3{margin:.3rem 0 .7rem;font-size:1.06rem}.level-three p{line-height:1.65}.level-three .l3-small,.level-three .l3-muted{font-size:.86rem;color:#60738b}.level-three .l3-field-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:16px 0}.level-three .l3-field{border:1px solid #d5dfef;background:#f7f9ff;border-radius:13px;padding:13px;min-width:0}.level-three .l3-field.selected{border:2px solid #315fea;padding:12px;background:#eff3ff}.level-three .l3-field-title{display:flex;justify-content:space-between;gap:5px;align-items:start;margin-bottom:9px}.level-three .l3-field-title strong{font-size:.95rem}.level-three .l3-field button{padding:7px 10px;min-height:36px;font-size:.83rem}.level-three .l3-field .l3-field-actions{display:flex;flex-wrap:wrap;gap:6px}.level-three .l3-slot-tag{font-size:.7rem;color:#315fea;white-space:nowrap}.level-three .l3-control-row{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:13px 0;border-top:1px solid #e4eaf4;flex-wrap:wrap}.level-three .l3-control-row>div:first-child{flex:1;min-width:160px}.level-three .l3-toggle{display:flex;gap:5px;flex-wrap:wrap}.level-three .l3-toggle button{font-size:.82rem;padding:8px 10px}.level-three .l3-toggle button[aria-pressed=true]{background:#315fea;color:white;border-color:#315fea}.level-three .l3-evidence-buttons{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.level-three .l3-evidence-buttons button{font-size:.85rem}.level-three .l3-dossier{border:1px dashed #b8c9e4;border-radius:12px;padding:17px;background:#fbfcff;margin:12px 0;min-height:130px}.level-three .l3-dossier p{margin:8px 0}.level-three .l3-empty{display:grid;place-content:center;color:#61758e;text-align:center}.level-three .l3-example{background:#edf2ff;border-radius:8px;padding:10px;font-size:.9rem}.level-three .l3-id-list{display:flex;gap:4px;flex-wrap:wrap}.level-three .l3-id-list .chip{font-size:.75rem}.level-three .l3-flow,.level-three .l3-scatter,.level-three .l3-compare{display:block;width:100%;height:auto}.level-three .l3-flow{margin:0 0 2px}.level-three .l3-side-stack{display:grid;gap:16px;align-content:start}.level-three .l3-count{font-size:2rem;font-weight:800;color:#315fea;letter-spacing:-.06em}.level-three .l3-evidence-list{display:grid;gap:9px;padding:0;list-style:none;font-size:.9rem}.level-three .l3-evidence-list li{display:flex;gap:8px;align-items:center}.level-three .l3-check{width:23px;height:23px;display:grid;place-items:center;border-radius:50%;background:#e8eef8;color:#637b9d;font-size:.75rem}.level-three .l3-check.done{background:#d9f1e9;color:#008d86}.level-three .l3-run-strip{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:16px 0}.level-three .l3-run-strip .btn{flex:1;min-width:140px}.level-three .l3-run-strip .secondary{flex:initial}.level-three .l3-report{border-radius:10px;padding:12px;background:#f1f5fc;margin:12px 0}.level-three .l3-report.good{background:#e7f5f0}.level-three .l3-report.warn{background:#fff4e3}.level-three .l3-report strong{display:block;margin-bottom:5px}.level-three .l3-report ul{padding-left:18px;margin:5px 0;font-size:.87rem;line-height:1.6}.level-three .l3-legend{font-size:.78rem;color:#60738b;margin-top:-5px}.level-three .l3-legend span{margin-right:10px}.level-three .l3-knowledge{margin-top:16px;border:1px solid #a7d8cd;background:#eef9f5;border-radius:14px;padding:18px}.level-three .l3-knowledge p{margin:6px 0}.level-three .l3-hint{padding:12px;border-radius:10px;background:#fff7e9;font-size:.88rem;line-height:1.65;margin-top:12px}.level-three .l3-history{font-size:.83rem;line-height:1.6;margin-top:8px}.level-three .l3-history div{border-bottom:1px solid #edf1f6;padding:5px 0}.level-three .l3-step-line{display:flex;gap:7px;flex-wrap:wrap;margin:16px 0}.level-three .l3-step-line span{border-radius:30px;background:#edf2fb;padding:6px 10px;font-size:.8rem}.level-three .l3-step-line .done{background:#def3ec;color:#007c72}.level-three .feedback{margin:14px 0}.level-three table{border-collapse:collapse;width:100%;font-size:.85rem}.level-three th,.level-three td{padding:7px 9px;border-bottom:1px solid #dce5f1;text-align:left}.level-three .l3-prediction-table{max-height:220px;overflow:auto}.level-three .l3-status{font-size:.85rem;font-weight:700;color:#008d86}.level-three .l3-hint-actions{display:flex;gap:8px;flex-wrap:wrap}.level-three .l3-footer-note{font-size:.78rem;color:#6c7f97}.level-three .l3-legend .a{color:#315fea}.level-three .l3-legend .b{color:#008d86}@media(max-width:820px){.level-three .l3-field-grid{grid-template-columns:1fr}.level-three .l3-field{display:flex;justify-content:space-between;align-items:center;gap:10px}.level-three .l3-field-title{margin:0}.level-three .l3-control-row{align-items:start}.level-three .l3-toggle{width:100%}.level-three .l3-toggle button{flex:1}.level-three .l3-flow{min-height:110px}.level-three .l3-run-strip .btn{flex:1}}
      </style>
      <header class="stage-head"><div class="eyebrow">第三关 · 第 3 章 · 可信评价</div><h1>可疑高分调查</h1><p class="lead">你接手了一份准确率 ${pct(inherited.accuracy)} 的花卉鉴别报告。复算、取证、修复，再交付一个可以解释的成绩。</p></header>
      <div class="l3-step-line progress-steps" aria-label="调查进度"><span class="${state.baseline ? 'done' : ''}">1 复算原报告</span><span class="${n === 3 ? 'done' : ''}">2 收集证据 ${n}/3</span><span class="${legal ? 'done' : ''}">3 修复并重训</span><span class="${state.completed ? 'done' : ''}">4 提交调查</span></div>
      <div class="workspace-grid"><section class="workbench">
        <div class="panel"><div class="panel-head"><h2>模型输入槽</h2><span class="tag">预测时刻：人工鉴定之前</span></div><p class="l3-small">点“翻档案”查采集时间；点“移出 / 放入”改变模型输入。</p>
          <div class="l3-field-grid">${FIELDS.map(f => `<article class="l3-field ${c.features.includes(f.key) ? 'selected' : ''}"><div class="l3-field-title"><strong>${f.name}</strong><span class="l3-slot-tag">${c.features.includes(f.key) ? '已接入' : '未接入'}</span></div><div class="l3-field-actions"><button class="btn ghost" data-action="inspect-field" data-field="${f.key}">翻档案</button><button class="btn secondary" data-action="toggle-field" data-field="${f.key}" aria-pressed="${c.features.includes(f.key)}">${c.features.includes(f.key) ? '移出' : '放入'}</button></div></article>`).join('')}</div>
          <div class="l3-control-row"><div><strong>训练记录来源</strong><div class="l3-small">验证固定 12 条，不随操作改变</div></div><div class="l3-toggle"><button class="btn secondary" data-action="set-split" data-value="overlap" aria-pressed="${c.split === 'overlap'}">T 编号 + V 副本</button><button class="btn secondary" data-action="set-split" data-value="clean" aria-pressed="${c.split === 'clean'}">只保留 T 编号</button></div></div>
          <div class="l3-control-row"><div><strong>标准化拟合范围</strong><div class="l3-small">模型复用这套均值与标准差</div></div><div class="l3-toggle"><button class="btn secondary" data-action="set-scope" data-value="all" aria-pressed="${c.scope === 'all'}">全部输入</button><button class="btn secondary" data-action="set-scope" data-value="train" aria-pressed="${c.scope === 'train'}">只用训练部分</button></div></div>
          ${workflowSvg()}
          <div class="l3-evidence-buttons"><button class="btn secondary" data-action="inspect-overlap">${state.evidence.overlap ? '✓ ' : ''}查编号交集</button><button class="btn secondary" data-action="inspect-scope">${state.evidence.scope ? '✓ ' : ''}查拟合范围</button></div>
          ${evidencePanel()}
          <div class="l3-run-strip"><button id="l3-original" class="btn secondary" data-action="run-original">${state.baseline ? '重看原报告' : '复算原报告'}</button><button id="l3-train" class="btn" data-action="train">重训当前方案</button></div>
          <div class="feedback ${escape(state.tone)}" role="status" aria-live="polite">${escape(state.feedback)}</div>
        </div>
        <div class="panel"><div class="panel-head"><h2>同一批花卉，逐条核对</h2><span class="tag">固定验证 V01–V12</span></div>${scatterSvg(result)}<p class="l3-legend"><span class="a">● A 类</span><span class="b">● B 类</span><span>小点：训练　大点：验证　橙圈：错例</span></p>
          ${result ? `<details><summary>查看 12 条真实计算的预测及最近邻</summary><div class="table-wrap l3-prediction-table"><table><thead><tr><th>编号</th><th>实际</th><th>预测</th><th>最近邻</th><th>距离</th></tr></thead><tbody>${result.predictions.map(p => `<tr><td>${p.id}</td><td>${p.actual ? 'B' : 'A'}</td><td>${p.predicted ? 'B' : 'A'} ${p.correct ? '✓' : '×'}</td><td>${p.neighborId}</td><td>${p.distance.toFixed(3)}</td></tr>`).join('')}</tbody></table></div></details>` : '<p class="l3-small">重训后显示逐条预测。二维图只画测量值；回执码若被接入，也会参与模型距离计算。</p>'}
        </div>
      </section><aside class="l3-side-stack">
        <section class="panel"><div class="panel-head"><h2>调查档案</h2><span class="l3-count">${n}<small>/3</small></span></div><ul class="l3-evidence-list">${[['post','预测时刻与字段来源'],['overlap','训练 / 验证编号交集'],['scope','预处理拟合范围']].map(([k,label])=>`<li><span class="l3-check ${state.evidence[k] ? 'done' : ''}">${state.evidence[k] ? '✓' : '○'}</span>${label}</li>`).join('')}</ul><p class="l3-small">合法性由信息流判断。100% 本身不能证明泄漏。</p></section>
        <section class="panel"><div class="panel-head"><h2>报告对比</h2></div>${comparisonSvg()}<div class="l3-report ${result ? result.legal ? 'good' : 'warn' : ''}"><strong>${stale ? '配置已修改 · 分数已过期' : result ? result.legal ? '信息边界检查通过' : `仍有 ${result.issues.length} 处信息越界` : '当前方案等待重训'}</strong>${result ? `<div>${result.correct} / ${result.total} 条预测正确</div>${result.issues.length ? '<ul>' + result.issues.map(i => '<li>' + i.text + '</li>').join('') + '</ul>' : '<p class="l3-small">错例保留在验证集中，成绩可以下降。</p>'}` : '<p class="l3-small">先运行方案，再评价其结果与流程。</p>'}</div><button id="l3-submit" class="btn" data-action="submit">提交修复后的模型</button><p class="l3-small">过关目标：亲自复算、证据齐全、三处修复、完成重训。没有最低准确率门槛。</p></section>
        <section class="panel"><h2>需要一点线索？</h2><div class="l3-hint-actions"><button class="btn secondary" data-action="hint">${state.hint === 0 ? '提示 1' : state.hint === 1 ? '提示 2' : '再看提示'}</button><button class="btn ghost" data-action="reset">重置本关</button></div>${state.hint ? `<div class="l3-hint">${state.hint === 1 ? '按三个时间点调查：预测之前能否取得字段？训练时是否见过验证对象？处理规则由谁决定？' : '翻开“鉴定回执码”并移出；查编号交集后选择“只保留 T 编号”；查拟合范围后选择“只用训练部分”。最后重训并提交，分数下降也可以成功。'}</div>` : ''}${state.history.length ? `<details class="l3-history"><summary>本关运行记录 ${state.history.length} 条</summary>${state.history.slice().reverse().map(h=>`<div>${escape(h.label)} · ${pct(h.accuracy)} · ${h.issueCount} 处越界</div>`).join('')}</details>` : ''}</section>
      </aside></div>
      ${state.completed ? `<section class="l3-knowledge"><span class="l3-status">✓ 第三关完成 · 你修复了评价流程</span><h2>分数下降，证据更可信</h2><p>原报告 ${pct(inherited.accuracy)}；你的提交 ${pct(state.lastRun.accuracy)}。两者使用同一批 12 条验证记录。</p><p>你检查了预测时刻、样本身份与拟合边界。错误样本是后续诊断的线索，不能为了提高分数把它们删掉。</p><div class="challenge-footer"><button class="btn" data-action="next">查看实验档案</button><button class="btn secondary" data-action="reset">重新挑战</button></div></section>` : ''}
      <p class="l3-footer-note">数据为教学构造的 24 条训练记录与 12 条验证记录，固定用于课堂比较。算法为标准化后的 1 近邻，成绩由当前配置实时计算。页面已展示验证信息，不构成独立盲测。</p>
      </div>`;
    }
    function recordRun(result, label) {
      state.history.push({ label, accuracy: result.accuracy, issueCount: result.issues.length, config: clone(result.config) });
      state.history = state.history.slice(-8);
    }
    function changed() {
      state.completed = false;
      feedback('配置已改变。重新训练后，才能把新的成绩记入报告。');
      log('configuration-change', clone(state.config));
      persistRender();
    }
    function handleClick(event) {
      const button = event.target.closest('[data-action]');
      if (!button || !root.contains(button)) return;
      const action = button.dataset.action;
      if (action === 'inspect-field') {
        const key = button.dataset.field;
        if (key === 'afterResult') { state.opened = 'post'; state.evidence.post = true; }
        else state.opened = 'field-' + key;
        feedback(key === 'afterResult' ? '证据已入档：回执在预测之后才生成。现在可以修复输入槽。' : '测量发生在预测之前，这个字段可以使用。', key === 'afterResult' ? 'warn' : 'good');
        log('inspect-field', { field: key });
        persistRender();
      } else if (action === 'inspect-overlap' || action === 'inspect-scope') {
        const key = action === 'inspect-overlap' ? 'overlap' : 'scope';
        state.opened = key; state.evidence[key] = true;
        feedback(key === 'overlap' ? '证据已入档：12 条验证记录也出现在原训练表中。' : '证据已入档：原标准化规则使用了验证输入。', 'warn');
        log('inspect-evidence', { evidence: key }); persistRender();
      } else if (action === 'toggle-field') {
        const key = button.dataset.field;
        state.config.features = state.config.features.includes(key) ? state.config.features.filter(k => k !== key) : state.config.features.concat(key);
        state.config = normalize(state.config); changed();
      } else if (action === 'set-split' || action === 'set-scope') {
        state.config[action === 'set-split' ? 'split' : 'scope'] = button.dataset.value; changed();
      } else if (action === 'run-original') {
        state.baseline = evaluate(DEFAULT); recordRun(state.baseline, '复算原报告');
        feedback(`原报告已复算：${state.baseline.correct} / ${state.baseline.total}，准确率 ${pct(state.baseline.accuracy)}。先查字段时间、编号交集与拟合范围；单凭高分不能断言泄漏。`);
        log('run-original', { accuracy: state.baseline.accuracy }); persistRender();
      } else if (action === 'train') {
        const result = evaluate(state.config);
        if (!result.ok) { feedback(result.error, 'warn'); persistRender(); return; }
        state.lastRun = result; state.completed = false; recordRun(result, '重训当前方案');
        feedback(result.legal ? `重训完成：${result.correct} / ${result.total}，准确率 ${pct(result.accuracy)}。信息边界正确，保留错例后可以提交。` : `重训完成，准确率 ${pct(result.accuracy)}。仍需修复：${result.issues.map(i=>i.text).join('')}`, result.legal ? 'good' : 'warn');
        log('train', { config: clone(result.config), accuracy: result.accuracy, issues: result.issues.map(i=>i.key) }); persistRender();
      } else if (action === 'submit') {
        const check = checkSubmission(state);
        if (!check.pass) { feedback(check.blockers.join(' '), 'warn'); log('submit-incomplete', { blockers: check.blockers }); persistRender(); return; }
        state.completed = true;
        feedback('调查完成。分数下降没有使你的工作失败：你交付了边界正确、可以解释的模型。', 'good');
        persistRender();
        const evidence = { level: 3, title: '可疑高分调查', beforeAccuracy: state.baseline.accuracy,
          afterAccuracy: state.lastRun.accuracy, validationCount: VALIDATION.length,
          validationIds: VALIDATION.map(r => r.id), repaired: ['post-prediction-field', 'sample-overlap', 'preprocessing-scope'],
          config: clone(state.config), evidence: clone(state.evidence), model: 'standardized-1-nearest-neighbor',
          dataset: 'constructed-flowers-v1', note: '课堂验证结果；不是独立盲测。' };
        log('complete', evidence); if (api.complete) api.complete(evidence);
      } else if (action === 'hint') {
        state.hint = Math.min(2, state.hint + 1); log('hint', { level: state.hint }); persistRender();
      } else if (action === 'reset') {
        state = freshState(); log('reset', {}); persistRender(); if (api.toast) api.toast('第三关已重置，可以重新调查。');
      } else if (action === 'next') { if (api.next) api.next(); }
    }
    root.addEventListener('click', handleClick);
    render();
    return function cleanup() { destroyed = true; root.removeEventListener('click', handleClick); };
  }
  global.LeakagePuzzle = { defaultConfig: clone(DEFAULT), fields: clone(FIELDS), train: clone(TRAIN),
    validation: clone(VALIDATION), evaluate, issues, fitScaler, signature, freshState, checkSubmission };
  global.LabLevels = global.LabLevels || {};
  global.LabLevels[3] = { mount };
})(typeof window !== 'undefined' ? window : globalThis);
