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
  window.LabLevels = window.LabLevels || {};
  window.LabLevels[1] = {mount};

  function initial() {
    return {version:1, centers:[null,null,null], selected:0, phase:'place', labels:null, manual:{}, manualPassed:false, rounds:0, traces:[], paths:[[],[],[]], changes:null, hint:0, submitted:false, message:'先为三张分组桌各放一个中心。点击坐标图，就能放下当前选中的中心。', tone:'', undo:[]};
  }
  function restore(raw) {
    if (!raw || raw.version !== 1 || !Array.isArray(raw.centers) || raw.centers.length !== 3) return initial();
    if (raw.centers.some(c => c !== null && (!Array.isArray(c) || c.length !== 2 || c.some(v => !Number.isFinite(v)) || c[0]<0 || c[0]>10 || c[1]<0 || c[1]>9))) return initial();
    if (!['place','manual','update','reassign','stable'].includes(raw.phase)) return initial();
    if (raw.phase !== 'place' && raw.centers.some(c => !c)) return initial();
    if (raw.labels !== null && (!Array.isArray(raw.labels) || raw.labels.length !== POINTS.length || raw.labels.some(v => !Number.isInteger(v) || v<0 || v>2))) return initial();
    if (['update','reassign','stable'].includes(raw.phase) && !raw.labels) return initial();
    const next = {...initial(), ...clone(raw)};
    next.undo = Array.isArray(next.undo) ? next.undo.slice(-20) : [];
    next.selected = [0,1,2].includes(next.selected) ? next.selected : 0;
    next.paths = Array.isArray(next.paths) && next.paths.length === 3 ? next.paths : [[],[],[]];
    next.traces = Array.isArray(next.traces) ? next.traces : [];
    next.manual = next.manual && typeof next.manual === 'object' ? next.manual : {};
    return next;
  }
  function mount(root, api) {
    let state = restore(api.load()), disposed = false, drag = null;
    const $ = selector => root.querySelector(selector);
    const name = i => String.fromCharCode(65+i);
    const fmt = (x, n=2) => Number(x).toFixed(n);
    const snapshot = () => { const result = clone(state); delete result.undo; return result; };
    function save() { api.save(clone(state)); }
    function remember() { state.undo.push(snapshot()); state.undo = state.undo.slice(-20); }
    function notify(text, tone='') { state.message=text; state.tone=tone; }
    function log(type, details={}) { api.log(type, {...details, level:1}); }
    function currentCost() { return state.labels ? objective(POINTS, state.centers, state.labels) : null; }
    function counts() { return [0,1,2].map(k => state.labels ? state.labels.filter(v => v===k).length : 0); }
    function refresh(focusId) { save(); render(); if (focusId) $('#'+focusId)?.focus({preventScroll:true}); }
    function setCenter(index, x, y, record=true, focusId) {
      if (state.phase !== 'place') return;
      if (record) remember();
      state.centers[index]=[Math.max(0,Math.min(10,x)), Math.max(0,Math.min(9,y))];
      state.selected=index;
      notify(`中心 ${index+1} 已放在 (${fmt(state.centers[index][0])}, ${fmt(state.centers[index][1])})。三个中心就位后，锁定位置开始分组。`);
      log('place-center', {center:index+1, position:state.centers[index]});
      refresh(focusId);
    }
    function lock() {
      if (state.centers.some(c => !c)) { notify('还没有放齐三个中心。可点击图中位置，也可填写右侧坐标。','warn'); refresh(); return; }
      if (state.centers.some((c,i) => state.centers.some((d,j) => j<i && distance2(c,d)<.04))) { notify('两个中心靠得太近了。请把它们稍微分开，才能观察不同分组。','warn'); refresh(); return; }
      remember(); state.phase='manual'; state.paths=state.centers.map(c=>[c.slice()]); state.manual={};
      notify('现在轮到你决定：E、K、R 应分别交给哪个中心？按距离平方最小的中心分配。');
      log('lock-centers'); refresh('km-check-assign');
    }
    function manualChoice(index, cluster) {
      if (state.phase !== 'manual') return;
      remember(); state.manual[index]=cluster;
      notify(`已把 ${name(index)} 交给中心 ${cluster+1}。完成三盆花的分配后，点击检验。`);
      refresh(`km-choice-${index}-${cluster}`);
    }
    function checkManual() {
      const missing=KEY_POINTS.filter(i=>state.manual[i]===undefined);
      if (missing.length) { notify(`还需要分配 ${missing.map(name).join('、')}。点选每行的一个中心。`,'warn'); refresh(); return; }
      const next=assign(POINTS,state.centers);
      const wrong=KEY_POINTS.filter(i=>state.manual[i]!==next[i]);
      if (wrong.length) {
        notify(`${wrong.map(name).join('、')} 的距离比较还不对。选中中心的距离平方必须最小；若完全相同，使用编号较小的中心。再试一次。`,'warn');
        log('manual-assignment-retry',{points:wrong.map(name)}); refresh(); return;
      }
      remember(); state.manualPassed=true; state.labels=next; state.phase='update'; state.changes=21;
      state.traces.push({label:'首次分配',value:currentCost()});
      const empty=counts().findIndex(n=>n===0);
      notify(empty<0?'三盆关键花都分对了！其余花也按同一规则分配。接下来，保持成员不变，把每个中心移到本组坐标的平均值。':`三盆关键花分对了，但中心 ${empty+1} 没有成员，无法求均值。请调整初始中心后重试。`, empty<0?'good':'warn');
      log('manual-assignment-passed',{count:3,sse:currentCost()}); refresh('km-update');
    }
    function updateMeans() {
      if (state.phase !== 'update') return;
      const next=means(POINTS,state.labels);
      if (next.some(c=>!c)) { notify('有一个空簇，不能求均值。请点击“调整初始中心”后重试。','warn'); refresh(); return; }
      remember(); const before=currentCost();
      state.centers=next; state.rounds++; next.forEach((c,i)=>state.paths[i].push(c.slice()));
      state.traces.push({label:`更新 ${state.rounds}`,value:currentCost()}); state.phase='reassign'; state.changes=null;
      notify(`成员未变，中心已移到各自均值。距离平方和由 ${fmt(before)} 变为 ${fmt(currentCost())}。现在重新检查：中心移动后，有没有花需要换组？`,'good');
      log('mean-update',{round:state.rounds,before,sse:currentCost()}); refresh('km-reassign');
    }
    function reassign() {
      if (state.phase !== 'reassign') return;
      remember(); const next=assign(POINTS,state.centers), changes=next.filter((v,i)=>v!==state.labels[i]).length;
      state.labels=next; state.changes=changes; state.traces.push({label:`复查 ${state.rounds}`,value:currentCost()});
      const stable=isStable(POINTS,state.centers,state.labels); state.phase=stable?'stable':'update';
      if (stable) notify(currentCost()<=LIMIT ? `复查后 0 盆换组，三个中心也都是本簇均值。分组已稳定，距离平方和 ${fmt(currentCost())} ≤ ${LIMIT}，可以提交。` : `分组已稳定，但距离平方和 ${fmt(currentCost())} 仍大于 ${LIMIT}。稳定只表示这次迭代不再改变；调整初始中心，再找一个更紧凑的分组。`, currentCost()<=LIMIT?'good':'warn');
      else notify(`有 ${changes} 盆花换了组。成员变化了，中心也需要重新求均值，再进行下一次复查。`);
      log('reassign',{changes,stable,sse:currentCost()}); refresh(stable?'km-submit':'km-update');
    }
    function adjust() {
      remember(); state.phase='place'; state.labels=null; state.manual={}; state.manualPassed=false; state.rounds=0; state.traces=[]; state.paths=[[],[],[]]; state.changes=null; state.submitted=false;
      notify('保留当前三个中心供你调整。重新锁定后，将开始一次新的分组尝试。'); log('retry-centers'); refresh();
    }
    function submit() {
      if (!qualifies(state)) return;
      state.submitted=true;
      const evidence={task:'KMeans 花卉分组',sse:Number(currentCost().toFixed(6)),target:LIMIT,rounds:state.rounds,manualAssignments:3,stable:true,counts:counts(),centers:clone(state.centers),data:'21 个教学构造点；簇不代表植物物种'};
      notify('关卡完成！你亲手执行了“最近中心分配 → 均值更新 → 稳定复查”。这套分组工具已加入你的实验室。','good');
      save(); api.complete(evidence); log('complete',evidence); render();
    }
    function hint() {
      state.hint=Math.min(2,state.hint+1); log('hint',{tier:state.hint}); refresh('km-hint');
    }
    function hintText() {
      if (!state.hint) return '';
      if (state.phase==='place') return state.hint===1?'先观察三片点云。让三个中心覆盖不同区域，通常比挤在同一片区域更容易得到紧凑分组。':'可以把中心分别放在左下、右下和上方，例如 (2, 2)、(8, 2)、(5, 7)。这只是一个可行起点，之后仍要完成分配、更新与复查。';
      if (state.phase==='manual') return state.hint===1?'对每盆关键花，比较三项距离平方；最小的一项就是应该选的中心。无需开平方。':KEY_POINTS.map(i=>`${name(i)} 到中心 1/2/3 的距离平方：${state.centers.map(c=>fmt(distance2(POINTS[i],c))).join(' / ')}`).join('；')+'。相同距离选编号较小者。';
      if (state.phase==='update') return state.hint===1?'先固定当前成员。一个中心的新横坐标是本组所有横坐标的平均值，纵坐标同理。':'右侧均值表展示本组样本数与坐标平均值。点击“把中心移到本簇均值”，只移动中心，不偷偷改变花的归属。';
      if (state.phase==='reassign') return '中心移动后，原来的分组不一定仍满足最近中心规则。执行一次重新分配；若有花换组，就再求均值。';
      return currentCost()<=LIMIT?'稳定已经通过实际复查确认。距离平方和也满足目标，可以提交你的分组方案。':'当前落在一个不够紧凑的稳定结果。点击“调整初始中心”，将中心分散到三片点云后重新尝试；无需追求或证明全局最优。';
    }
    function legendShape(k,x,y,r=6,extra='') {
      if(k===1) return `<path d="M${x},${y-r-1} L${x-r-1},${y+r} L${x+r+1},${y+r}Z" fill="${COLORS[k]}" ${extra}/>`;
      if(k===2) return `<rect x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}" rx="2" fill="${COLORS[k]}" ${extra}/>`;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${k===0?COLORS[0]:'#8797aa'}" ${extra}/>`;
    }
    function plot() {
      const X=x=>60+x*60,Y=y=>438-y*42;
      let html='<svg id="km-svg" viewBox="0 0 720 500" role="img" aria-labelledby="km-plot-title km-plot-desc"><title id="km-plot-title">21 盆教学花卉与三个可移动簇中心</title><desc id="km-plot-desc">横轴和纵轴是两个教学特征。分组用圆、三角、方形及颜色共同表示。可通过右侧坐标控件完成相同操作。</desc><rect x="60" y="60" width="600" height="378" rx="14" fill="#f7faff"/>';
      for(let x=0;x<=10;x++) html+=`<line x1="${X(x)}" y1="60" x2="${X(x)}" y2="438" stroke="#e5ecf6"/><text x="${X(x)}" y="462" text-anchor="middle" fill="#708196" font-size="13">${x}</text>`;
      for(let y=0;y<=9;y++) html+=`<line x1="60" y1="${Y(y)}" x2="660" y2="${Y(y)}" stroke="#e5ecf6"/><text x="43" y="${Y(y)+4}" text-anchor="middle" fill="#708196" font-size="13">${y}</text>`;
      html+='<text x="360" y="491" text-anchor="middle" fill="#536780" font-size="13">特征一 · 教学单位</text><text x="17" y="250" transform="rotate(-90 17 250)" text-anchor="middle" fill="#536780" font-size="13">特征二 · 教学单位</text>';
      state.paths.forEach((path,k)=>{if(path.length>1){html+=`<polyline points="${path.map(p=>X(p[0])+','+Y(p[1])).join(' ')}" fill="none" stroke="${COLORS[k]}" stroke-width="2" stroke-dasharray="5 4" opacity=".75"/>`;path.slice(0,-1).forEach(p=>{html+=`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4" fill="white" stroke="${COLORS[k]}"/>`;});}});
      POINTS.forEach((p,i)=>{const k=state.labels?state.labels[i]:state.manual[i];if(k!==undefined&&state.centers[k])html+=`<line x1="${X(p[0])}" y1="${Y(p[1])}" x2="${X(state.centers[k][0])}" y2="${Y(state.centers[k][1])}" stroke="${COLORS[k]}" opacity=".22" stroke-width="1.6"/>`;});
      POINTS.forEach((p,i)=>{
        const x=X(p[0]),y=Y(p[1]),k=state.labels?state.labels[i]:state.manual[i],key=KEY_POINTS.includes(i)&&state.phase==='manual';
        html+=`<g data-point="${i}"><title>花卉 ${name(i)}：(${p.join(', ')})${k!==undefined?'，簇 '+(k+1):''}</title>${key?`<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="#315fea" stroke-width="1.6" stroke-dasharray="3 3"/>`:''}${legendShape(k,x,y,key?7:6,'stroke="white" stroke-width="1.5"')}<text x="${x+11}" y="${y-9}" font-size="${key?15:12}" font-weight="${key?750:500}" fill="${key?'#17345b':'#50647d'}">${name(i)}</text></g>`;
      });
      state.centers.forEach((c,k)=>{if(!c)return;const x=X(c[0]),y=Y(c[1]);html+=`<g data-center="${k}" class="km-center${state.phase==='place'?' draggable':''}" transform="translate(${x} ${y})"><title>中心 ${k+1}：(${fmt(c[0])}, ${fmt(c[1])})${state.phase==='place'?'，可拖动':''}</title><circle r="20" fill="white" opacity=".92"/><circle r="17" fill="white" stroke="${COLORS[k]}" stroke-width="${state.selected===k&&state.phase==='place'?4:2.5}"/><path d="M-25 0H-19 M19 0H25 M0 -25V-19 M0 19V25" stroke="${COLORS[k]}" stroke-width="2"/><text y="6" text-anchor="middle" font-size="18" font-weight="800" fill="${COLORS[k]}">${k+1}</text></g>`;});
      html+='</svg>';return html;
    }
    function trend() {
      if(!state.traces.length) return '<p class="km-empty">第一次分配后，这里会记录每一步的距离平方和。</p>';
      const trace=state.traces.slice(-12),max=Math.max(30,...trace.map(v=>v.value)),X=i=>20+(trace.length===1?0:i*266/(trace.length-1)),Y=v=>76-v/max*56;
      return `<svg viewBox="0 0 310 102" role="img" aria-label="距离平方和随操作变化"><line x1="20" x2="286" y1="${Y(LIMIT)}" y2="${Y(LIMIT)}" stroke="#b2c2d7" stroke-dasharray="4 4"/><text x="288" y="${Y(LIMIT)-5}" text-anchor="end" font-size="10" fill="#63758c">目标 30</text><polyline points="${trace.map((v,i)=>X(i)+','+Y(v.value)).join(' ')}" stroke="#315fea" fill="none" stroke-width="2.5"/>${trace.map((v,i)=>`<circle cx="${X(i)}" cy="${Y(v.value)}" r="3.5" fill="#315fea"><title>${v.label}：${fmt(v.value)}</title></circle>`).join('')}<text x="20" y="97" font-size="10" fill="#63758c">${trace[0].label} ${fmt(trace[0].value)}</text><text x="286" y="97" text-anchor="end" font-size="10" fill="#63758c">${trace.at(-1).label} ${fmt(trace.at(-1).value)}</text></svg>`;
    }
    function controls() {
      if(state.phase==='place') {
        const c=state.centers[state.selected]||[5,4.5];
        return `<div class="km-center-tabs" role="group" aria-label="选择要放置的中心">${[0,1,2].map(k=>`<button id="km-center-${k}" class="btn secondary${state.selected===k?' active':''}" data-action="select-center" data-k="${k}" aria-pressed="${state.selected===k}"><span style="color:${COLORS[k]}">${['●','▲','■'][k]}</span> 中心 ${k+1}${state.centers[k]?' ✓':''}</button>`).join('')}</div><p class="note">点击图中位置放下中心；拖动编号圆环可微调。也可直接填坐标。</p><div class="km-coordinate"><label>横坐标 x<input id="km-x" type="number" min="0" max="10" step="0.1" value="${fmt(c[0],1)}"></label><label>纵坐标 y<input id="km-y" type="number" min="0" max="9" step="0.1" value="${fmt(c[1],1)}"></label><button id="km-apply" class="btn secondary" data-action="apply-coordinate">放置中心 ${state.selected+1}</button></div><div class="km-arrow-controls" role="group" aria-label="每次移动当前中心 0.2 单位"><button id="km-nudge-left" class="btn ghost" data-action="nudge" data-dx="-0.2" data-dy="0" aria-label="中心向左移动">←</button><button id="km-nudge-up" class="btn ghost" data-action="nudge" data-dx="0" data-dy="0.2" aria-label="中心向上移动">↑</button><button id="km-nudge-down" class="btn ghost" data-action="nudge" data-dx="0" data-dy="-0.2" aria-label="中心向下移动">↓</button><button id="km-nudge-right" class="btn ghost" data-action="nudge" data-dx="0.2" data-dy="0" aria-label="中心向右移动">→</button></div><button id="km-lock" class="btn km-wide" data-action="lock">锁定中心，开始分组 <span aria-hidden="true">→</span></button>`;
      }
      if(state.phase==='manual') return `<p class="note">请亲手分配图中带虚线圈的 3 盆花。每个按钮下方是距离平方。</p><div class="km-assignments">${KEY_POINTS.map(i=>`<div class="km-assignment"><strong>${name(i)} <small>(${POINTS[i].join(', ')})</small></strong><div role="group" aria-label="花卉 ${name(i)} 的所属簇">${state.centers.map((c,k)=>`<button id="km-choice-${i}-${k}" class="btn secondary${state.manual[i]===k?' active':''}" data-action="manual" data-i="${i}" data-k="${k}" aria-pressed="${state.manual[i]===k}">中心 ${k+1}<small>${fmt(distance2(POINTS[i],c))}</small></button>`).join('')}</div></div>`).join('')}</div><button id="km-check-assign" class="btn km-wide" data-action="check">检验，并分配其余花卉</button><p class="km-small">等距时选编号较小的中心；全部 21 盆使用同一规则。</p>`;
      const target=means(POINTS,state.labels);
      return `<div class="table-wrap"><table class="km-mean-table"><thead><tr><th>簇</th><th>花卉</th><th>坐标均值</th></tr></thead><tbody>${[0,1,2].map(k=>`<tr><td><span style="color:${COLORS[k]}">${['●','▲','■'][k]}</span> ${k+1}</td><td>${counts()[k]} 盆</td><td>${target[k]?`(${fmt(target[k][0])}, ${fmt(target[k][1])})`:'空簇'}</td></tr>`).join('')}</tbody></table></div>${state.phase==='update'?`<p class="note">成员保持不变，分别求横、纵坐标的平均值。</p><button id="km-update" class="btn km-wide" data-action="update" ${target.some(c=>!c)?'disabled':''}>把中心移到本簇均值</button>`:state.phase==='reassign'?'<p class="note">中心已经移动。现在检查每盆花是否仍然离自己的中心最近。</p><button id="km-reassign" class="btn km-wide" data-action="reassign">按最近中心重新分配</button>':`<div class="km-proof"><span class="km-proof-check">✓</span><div><strong>已通过稳定复查</strong><p>0 盆换组，中心等于本簇均值。</p></div></div><button id="km-submit" class="btn km-wide" data-action="submit" ${qualifies(state)&&!state.submitted?'':'disabled'}>${state.submitted?'已完成本关':qualifies(state)?'提交分组，完成关卡':'还需更紧凑的分组'}</button>`}`;
    }
    function render() {
      if(disposed)return;
      const cost=currentCost(), stageIndex={place:0,manual:1,update:2,reassign:3,stable:3}[state.phase], canPass=qualifies(state);
      root.innerHTML=`<div class="level-one"><style>
      .level-one{--km-ink:#17345b;--km-muted:#63758c;color:var(--km-ink)}.level-one .km-topline{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}.level-one .km-goal{display:inline-flex;gap:8px;align-items:center;background:#edf7f5;border:1px solid #d0e9e3;border-radius:10px;padding:10px 14px;color:#007c75;font-size:14px;font-weight:650}.level-one .km-layout{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(290px,1fr);gap:20px;align-items:start}.level-one .km-map-panel{padding:20px 18px 12px}.level-one .km-plot-host{width:100%;touch-action:none;user-select:none}.level-one .km-plot-host svg{display:block;width:100%;height:auto}.level-one .km-plot-host.placing{cursor:crosshair}.level-one .km-center.draggable{cursor:grab}.level-one .km-legend{display:flex;gap:18px;flex-wrap:wrap;font-size:12px;color:var(--km-muted);padding:0 12px 10px}.level-one .km-legend span{display:flex;align-items:center;gap:6px}.level-one .km-legend i{font-style:normal;font-size:16px}.level-one .km-caption{font-size:12px;line-height:1.7;color:var(--km-muted);border-top:1px solid #e6edf5;padding:12px 10px 0;margin:0}.level-one .km-side{display:grid;gap:16px}.level-one .km-action-panel{padding:20px}.level-one .km-action-panel h3{font-size:18px;margin:0 0 16px}.level-one .km-center-tabs{display:flex;gap:7px}.level-one .km-center-tabs button{flex:1;min-width:0;padding:9px 3px;font-size:12px}.level-one button.active{background:#eaf0ff!important;border-color:#315fea!important;color:#204cce!important;box-shadow:inset 0 0 0 1px #315fea}.level-one .km-coordinate{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0 4px}.level-one .km-coordinate label{font-size:12px;font-weight:600;color:#536780}.level-one .km-coordinate input{box-sizing:border-box;display:block;width:100%;min-width:0;border:1px solid #c7d5e5;border-radius:8px;padding:10px;font:inherit;font-size:15px;margin-top:5px;color:#17345b;background:white}.level-one .km-coordinate button{grid-column:1/-1}.level-one .km-arrow-controls{display:flex;gap:6px;margin:8px 0 16px}.level-one .km-arrow-controls button{flex:1;padding:6px;font-size:18px}.level-one .km-wide{width:100%;justify-content:center;min-height:45px;margin-top:8px}.level-one .km-metrics{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin:18px 0}.level-one .km-metrics .metric{min-width:0;padding:14px 16px}.level-one .km-metrics .value{font-size:25px;font-weight:750;letter-spacing:-.5px;display:block;line-height:1.35}.level-one .km-metrics .label{font-size:12px;color:var(--km-muted);display:block;margin-top:4px}.level-one .km-steps{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:18px 0 20px}.level-one .km-step{display:flex;gap:8px;align-items:center;border-radius:10px;background:#f1f5fa;color:#8290a3;padding:10px 12px;font-size:12px}.level-one .km-step b{width:23px;height:23px;border-radius:50%;display:grid;place-items:center;background:white;font-size:11px;flex-shrink:0}.level-one .km-step.current{background:#eaf0ff;color:#315fea;font-weight:700}.level-one .km-step.done{background:#eaf6f3;color:#008d86}.level-one .km-toolbar{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}.level-one .km-toolbar button{font-size:12px;padding:8px 10px}.level-one .km-feedback{margin:16px 0;min-height:48px;line-height:1.7;padding:13px 16px;border-radius:10px;background:#eef3ff;border-left:3px solid #315fea;font-size:14px}.level-one .km-feedback.good{background:#eef8f5;border-left-color:#008d86}.level-one .km-feedback.warn{background:#fff7e9;border-left-color:#d99634}.level-one .km-assignment{padding:11px 0;border-bottom:1px solid #e6edf5}.level-one .km-assignment>strong{display:block;margin-bottom:7px;font-size:15px}.level-one .km-assignment strong small{font-size:11px;font-weight:500;color:#63758c;margin-left:8px}.level-one .km-assignment>div{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.level-one .km-assignment button{display:block;padding:8px 3px;font-size:12px}.level-one .km-assignment button small{display:block;font-size:11px;opacity:.8;margin-top:4px}.level-one .km-small,.level-one .km-empty{color:#63758c;font-size:12px;line-height:1.7}.level-one .km-trend{padding:16px 20px}.level-one .km-trend h3{font-size:13px;margin:0}.level-one .km-trend svg{width:100%;display:block;margin-top:8px}.level-one .km-mean-table{width:100%;border-collapse:collapse;font-size:12px}.level-one .km-mean-table td,.level-one .km-mean-table th{padding:11px 5px;text-align:left;border-bottom:1px solid #e7edf5;white-space:nowrap}.level-one .km-mean-table th{font-weight:600;color:#63758c}.level-one .km-proof{display:flex;gap:12px;align-items:center;background:#edf8f4;border-radius:10px;padding:13px;margin:16px 0}.level-one .km-proof-check{background:#008d86;color:white;display:grid;place-items:center;width:30px;height:30px;flex-shrink:0;border-radius:50%;font-weight:800}.level-one .km-proof strong{font-size:13px}.level-one .km-proof p{font-size:11px;color:#53746d;margin:5px 0 0}.level-one .km-hint{background:#fff8e9;border:1px solid #efddb7;border-radius:10px;padding:13px 16px;color:#805a20;font-size:13px;line-height:1.8;margin-top:12px}.level-one .km-finish{margin-top:18px;padding:19px 22px;border:1px solid #c4e7dc;border-radius:14px;background:#edf8f3;display:flex;justify-content:space-between;gap:18px;align-items:center}.level-one .km-finish strong{font-size:17px}.level-one .km-finish p{font-size:13px;margin:6px 0;color:#4f706a}.level-one .km-finish button{white-space:nowrap}.level-one button:focus-visible,.level-one input:focus-visible{outline:3px solid #eaa34a;outline-offset:3px}.level-one button:disabled{opacity:.46;cursor:not-allowed}.level-one .note{line-height:1.75;font-size:12px}.level-one .km-panel-title{margin:0;font-size:15px}.level-one .km-plot-badge{font-size:11px;color:#63758c;background:#f1f5fa;padding:6px 9px;border-radius:7px}.level-one .km-footnote{margin:14px 0 0;font-size:12px;color:#63758c;line-height:1.8}
      @media(max-width:900px){.level-one .km-layout{grid-template-columns:1fr}.level-one .km-side{grid-template-columns:minmax(0,1fr) minmax(0,.8fr)}.level-one .km-plot-host{max-width:760px;margin:auto}.level-one .km-step{padding:9px 8px}}@media(max-width:600px){.level-one .km-side{grid-template-columns:1fr}.level-one .km-metrics{gap:6px}.level-one .km-metrics .metric{padding:12px 9px}.level-one .km-metrics .value{font-size:22px}.level-one .km-step{display:block;font-size:11px;padding:8px 6px;text-align:center}.level-one .km-step b{margin:0 auto 5px}.level-one .km-map-panel{padding:14px 6px 10px}.level-one .km-finish{display:block}.level-one .km-finish button{margin-top:12px}.level-one .km-goal{font-size:12px}.level-one .km-center-tabs button{font-size:12px}.level-one .km-plot-badge{display:none}}
      </style><header class="stage-head"><div class="km-topline"><div><p class="eyebrow">第 1 关 · 发现数据里的结构</p><h2>给花卉找到合适的分组</h2></div><span class="km-goal">目标：稳定分组，距离平方和 ≤ 30</span></div><p class="lead">园艺社团有 21 盆尚未挂名的花。用 3 个中心把相似的花放在一起，再验证分组是否已经稳定。</p></header>
      <div class="km-steps progress-steps">${['放置中心','亲手分配','移动到均值','复查与提交'].map((label,i)=>`<div class="km-step ${state.submitted||i<stageIndex?'done':i===stageIndex?'current':''}"><b>${state.submitted||i<stageIndex?'✓':i+1}</b><span>${label}</span></div>`).join('')}</div>
      <div class="km-metrics metric-grid"><div class="metric"><span class="value">${cost===null?'—':fmt(cost)}</span><span class="label">簇内距离平方和 · 越低越紧凑</span></div><div class="metric"><span class="value">${state.rounds}<small style="font-size:12px;font-weight:500"> 次</small></span><span class="label">已完成均值更新</span></div><div class="metric"><span class="value">${state.changes===null?'—':state.changes}<small style="font-size:12px;font-weight:500">${state.changes===null?'':' 盆'}</small></span><span class="label">${state.traces.length===1?'首次分配花卉':'上次重新分配时换组'}</span></div></div>
      <div class="km-layout workspace-grid"><div class="panel km-map-panel"><div class="panel-head km-topline" style="padding:0 10px"><h3 class="km-panel-title">花卉分组工作台</h3><span class="km-plot-badge">${state.phase==='place'?'点选位置 · 拖动中心':'实线：所属中心 · 虚线：中心轨迹'}</span></div><div id="km-map" class="km-plot-host ${state.phase==='place'?'placing':''}">${plot()}</div><div class="km-legend">${[0,1,2].map(k=>`<span><i style="color:${COLORS[k]}">${['●','▲','■'][k]}</i> 簇 ${k+1}</span>`).join('')}<span>◎ 编号圆环是中心</span></div><p class="km-caption">这 21 个点是教学构造数据。横、纵坐标代表两项测量；分成同一簇只说明测量相近，不代表同一物种。</p></div><aside class="km-side"><section class="panel km-action-panel"><h3>${{place:'① 先放下三个中心',manual:'② 你来分配关键花卉',update:'③ 让中心代表整组花',reassign:'④ 检查是否需要换组',stable:canPass?'分组已经达到目标':'稳定之后，再看紧凑度'}[state.phase]}</h3>${controls()}<div class="km-toolbar"><button id="km-undo" class="btn ghost" data-action="undo" ${state.undo.length?'':'disabled'}>撤销上一步</button><button id="km-hint" class="btn ghost" data-action="hint">提示 ${state.hint}/2</button>${state.phase!=='place'?'<button id="km-adjust" class="btn ghost" data-action="adjust">调整初始中心</button>':''}<button id="km-reset" class="btn ghost" data-action="reset">重新开始</button></div></section><section class="panel km-trend"><h3>每一步都留下证据</h3>${trend()}<p class="km-small">目标值 30 留有余量。无需证明全局最优，但必须亲手完成分配、均值更新和稳定复查。</p></section></aside></div>
      <div id="km-feedback" class="feedback km-feedback ${state.tone}" role="status" aria-live="polite">${state.message}</div>${state.hint?`<div class="km-hint"><strong>提示 ${state.hint}/2</strong> · ${hintText()}</div>`:''}
      ${state.submitted?'<div class="km-finish challenge-footer"><div><strong>分组工具已解锁</strong><p>已保存你的中心位置、迭代记录和分组证据。下一关将进入近邻识别，调查距离异常。</p></div><button id="km-next" class="btn" data-action="next">前往第 2 关 →</button></div>':''}<p class="km-footnote">同一数据可能因初始中心不同得到不同结果。一次稳定分组并不说明已经找到所有可能分组中的最佳结果。</p></div>`;
    }
    function action(event) {
      const button=event.target.closest('[data-action]'); if(!button||!root.contains(button)||button.disabled)return;
      const kind=button.dataset.action;
      if(kind==='select-center'){state.selected=+button.dataset.k;refresh(button.id);}
      else if(kind==='apply-coordinate'){
        const x=$('#km-x').value,y=$('#km-y').value;
        if(x.trim()===''||y.trim()===''||!Number.isFinite(+x)||!Number.isFinite(+y)||+x<0||+x>10||+y<0||+y>9){notify('请输入图内坐标：横坐标 0～10，纵坐标 0～9。','warn');refresh();return;}
        setCenter(state.selected,+x,+y);
      }else if(kind==='nudge'){const c=state.centers[state.selected]||[5,4.5];setCenter(state.selected,Number((c[0]+Number(button.dataset.dx)).toFixed(2)),Number((c[1]+Number(button.dataset.dy)).toFixed(2)),true,button.id);}
      else if(kind==='lock')lock();else if(kind==='manual')manualChoice(+button.dataset.i,+button.dataset.k);else if(kind==='check')checkManual();else if(kind==='update')updateMeans();else if(kind==='reassign')reassign();else if(kind==='submit')submit();else if(kind==='adjust')adjust();else if(kind==='hint')hint();
      else if(kind==='undo'){if(!state.undo.length)return;const history=state.undo,previous=history.pop();state={...previous,undo:history};notify('已撤销上一步，可以换一种操作重试。');log('undo');refresh();}
      else if(kind==='reset'){const previous=state;state=initial();state.undo=[{...clone(previous),undo:undefined}];notify('新一轮开始。先把三个中心放到你选择的位置。');log('reset');refresh();}
      else if(kind==='next')api.next();
    }
    function graphPoint(event) {
      const svg=$('#km-svg'),matrix=svg?.getScreenCTM();if(!matrix)return null;
      const point=svg.createSVGPoint();point.x=event.clientX;point.y=event.clientY;const local=point.matrixTransform(matrix.inverse());
      if(local.x<50||local.x>670||local.y<50||local.y>448)return null;
      return [Math.max(0,Math.min(10,(local.x-60)/60)),Math.max(0,Math.min(9,(438-local.y)/42))].map(v=>Math.round(v*10)/10);
    }
    function pointerDown(event) {
      if(state.phase!=='place'||event.button!==0||!event.target.closest('#km-map'))return;
      const p=graphPoint(event);if(!p)return;
      const center=event.target.closest('[data-center]');
      if(center){remember();state.selected=+center.dataset.center;drag={index:state.selected,pointer:event.pointerId};root.setPointerCapture(event.pointerId);event.preventDefault();}
      else {setCenter(state.selected,p[0],p[1]);const next=state.centers.findIndex(c=>!c);if(next>=0){state.selected=next;refresh();}event.preventDefault();}
    }
    function pointerMove(event) {
      if(!drag||drag.pointer!==event.pointerId)return;
      const p=graphPoint(event);if(!p)return;state.centers[drag.index]=p;
      $('#km-map').innerHTML=plot();
      if($('#km-x')){$('#km-x').value=fmt(p[0],1);$('#km-y').value=fmt(p[1],1);}
    }
    function pointerUp(event, repaint=true) {
      if(!drag||drag.pointer!==event.pointerId)return;
      const index=drag.index;drag=null;if(root.hasPointerCapture(event.pointerId))root.releasePointerCapture(event.pointerId);
      notify(`中心 ${index+1} 已移动到 (${state.centers[index].map(v=>fmt(v,1)).join(', ')})。`);log('drag-center',{center:index+1,position:state.centers[index],interrupted:event.type!=='pointerup'});if(repaint)refresh();else save();
    }
    root.addEventListener('click',action);root.addEventListener('pointerdown',pointerDown);root.addEventListener('pointermove',pointerMove);root.addEventListener('pointerup',pointerUp);root.addEventListener('pointercancel',pointerUp);root.addEventListener('lostpointercapture',pointerUp);
    render();
    return ()=>{if(drag)pointerUp({pointerId:drag.pointer,type:'unmount'},false);disposed=true;root.removeEventListener('click',action);root.removeEventListener('pointerdown',pointerDown);root.removeEventListener('pointermove',pointerMove);root.removeEventListener('pointerup',pointerUp);root.removeEventListener('pointercancel',pointerUp);root.removeEventListener('lostpointercapture',pointerUp);};
  }
})();
