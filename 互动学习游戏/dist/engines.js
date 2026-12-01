/* 从原型中保留已校验的真实计算内核；界面由新的逐幕游戏负责。 */
(function () {
  'use strict';
  const POINTS = [[1,1],[1,2],[2,1],[2,2],[2,3],[3,1],[3,2],[7,1],[7,2],[8,1],[8,2],[8,3],[9,1],[9,2],[4,7],[4,8],[5,6],[5,7],[5,8],[6,7],[6,8]];
  const KEY_POINTS = [4, 10, 17];
  const COLORS = ['#315fea', '#008d86', '#b87821'];
  const LIMIT = 30;
  const clone = value => JSON.parse(JSON.stringify(value));
  const distance2 = (a, b) => (a[0]-b[0])**2 + (a[1]-b[1])**2;
  function assign(points, centers) {
    return points.map(point => centers.reduce((best, center, index) => distance2(point, center) < distance2(point, centers[best]) - 1e-10 ? index : best, 0));
  }
  function means(points, labels, k = 3) {
    return Array.from({length:k}, (_, c) => {
      const group = points.filter((_, i) => labels[i] === c);
      return group.length ? [0,1].map(j => group.reduce((sum, p) => sum + p[j], 0) / group.length) : null;
    });
  }
  function objective(points, centers, labels) {
    return points.reduce((sum, p, i) => sum + distance2(p, centers[labels[i]]), 0);
  }
  function isStable(points, centers, labels) {
    if (!labels || centers.some(c => !c)) return false;
    const next = assign(points, centers), target = means(points, labels, centers.length);
    return next.every((v, i) => v === labels[i]) && target.every((c,i) => c && distance2(c, centers[i]) < 1e-12);
  }
  function qualifies(s) {
    return s.phase === 'stable' && s.manualPassed === true && s.rounds >= 1 && isStable(POINTS, s.centers, s.labels) && objective(POINTS, s.centers, s.labels) <= LIMIT + 1e-8;
  }
  window.KMeansPuzzle = {points: clone(POINTS), keyPoints:[...KEY_POINTS], limit:LIMIT, distance2, assign, means, objective, isStable, qualifies};
})();
/* 近邻修复：确定性教学花卉数据；所有距离、投票与分数均在本机实际计算。 */
(function () {
  'use strict';
  const COLORS = ['#315fea', '#d98b26'];
  const NAMES = ['青岚', '暖橙'];
  function makeData(seed = 20261031) {
    let state = seed >>> 0;
    const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
    const sample = (i, prefix) => {
      const label = i % 2;
      return { id: prefix + String(i + 1).padStart(2, '0'), label,
        x: [Number(((label ? 5.2 : 2.3) + (random() - .5) * .95).toFixed(3)),
          Number((2.5 + (random() - .5) * 2.2).toFixed(3))] };
    };
    return { train: Array.from({length:48}, (_,i) => sample(i,'T')), validation: Array.from({length:20}, (_,i) => sample(i,'V')) };
  }
  const DATA = makeData();
  function normalize(c) {
    return { k: [1,3,5,7,9].includes(Number(c && c.k)) ? Number(c.k) : 3,
      unit: c && c.unit === 'cm' ? 'cm' : 'um', standard: !!(c && c.standard) };
  }
  function fit(rows) {
    if (!rows.length) throw Error('训练记录不能为空。');
    const means = [0,1].map(j=>rows.reduce((s,r)=>s+r.x[j],0)/rows.length);
    const sd = means.map((m,j)=>Math.sqrt(rows.reduce((s,r)=>s+(r.x[j]-m)**2,0)/rows.length));
    return { means, sd };
  }
  function query(point, configuration, train = DATA.train) {
    const config = normalize(configuration), stats = fit(train), factor = config.unit === 'um' ? 10000 : 1;
    const ranks = train.map((row,index) => {
      const contributions = [0,1].map(j => {
        const unitFactor = j === 1 ? factor : 1;
        // Positive unit changes cancel in a z-score. Compute this equivalent form to avoid rounding drift.
        const delta = config.standard ? (row.x[j]-point.x[j])/(stats.sd[j]||1) : (row.x[j]-point.x[j])*unitFactor;
        return delta*delta;
      });
      return { ...row, index, contributions, distance:Math.sqrt(contributions[0]+contributions[1]) };
    }).sort((a,b)=>a.distance-b.distance||a.index-b.index);
    const neighbors=ranks.slice(0,config.k), votes=[0,0];
    neighbors.forEach(n=>votes[n.label]++);
    const prediction=votes[1]>votes[0]?1:0;
    return { config, stats, ranks, neighbors, votes, prediction,
      share: neighbors.reduce((s,n)=>s+n.contributions[1],0) / (neighbors.reduce((s,n)=>s+n.contributions[0]+n.contributions[1],0)||1) };
  }
  function evaluate(configuration, data = DATA) {
    const config=normalize(configuration);
    const results=data.validation.map(point=>({id:point.id,label:point.label,...query(point,config,data.train)}));
    const correct=results.filter(r=>r.prediction===r.label).length;
    return {config,results,correct,total:results.length,accuracy:correct/results.length};
  }
  function controlledPair(a,b) {
    if(!a||!b) return false;
    const x=normalize(a.config||a),y=normalize(b.config||b);
    return x.k===y.k && Number(x.unit!==y.unit)+Number(x.standard!==y.standard)===1;
  }
  function checkPair(pair) {
    if(!pair||!pair.configBefore||!pair.configAfter) return {ok:false,error:'请先保存一组完整的修复对照。'};
    const a=normalize(pair.configBefore),b=normalize(pair.configAfter);
    if(a.unit!=='um'||a.standard||!controlledPair(a,b)) return {ok:false,error:'已保存的对照必须以故障配置为起点，并且只改变单位换算或标准化。'};
    const before=evaluate(a),after=evaluate(b),index=DATA.validation.findIndex(row=>row.id===pair.sample);
    if(index<0||after.accuracy<.9||after.correct<=before.correct) return {ok:false,error:'这组对照尚未达到修复目标，请重新保存。'};
    const old=before.results[index],repaired=after.results[index];
    if(old.prediction===old.label||repaired.prediction!==repaired.label) return {ok:false,error:'保存的对照需要记录同一株花从识别错误到正确的变化。'};
    const fault={runId:pair.before,config:{...a},sample:old.id,share:old.share,neighbors:old.neighbors.map(n=>n.id),prediction:old.prediction,actual:old.label};
    const comparison={before:pair.before,after:pair.after,configBefore:{...a},configAfter:{...b},from:before.correct,to:after.correct,changed:a.unit!==b.unit?'单位换算':'标准化',sample:old.id};
    return {ok:true,evidence:{concept:'KNN 与特征尺度',data:'教学构造：48 条训练、20 条验证',fault,comparison,conclusion:'单位造成的数值尺度差异会改变距离与近邻；预处理只在训练部分拟合。'}};
  }
  window.KNNPuzzle={makeData,data:DATA,fit,query,evaluate,controlledPair,normalize,checkPair};
})();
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


 global.LeakagePuzzle={defaultConfig:clone(DEFAULT),fields:clone(FIELDS),train:clone(TRAIN),validation:clone(VALIDATION),evaluate,issues,fitScaler,signature,freshState,checkSubmission};
})(window);
