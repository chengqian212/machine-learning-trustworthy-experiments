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
  window.LabLevels=window.LabLevels||{};
  window.LabLevels[2]={mount};

  function mount(root,api) {
    const fresh=()=>({version:1,config:{k:3,unit:'um',standard:false},runs:[],active:null,selected:0,inspected:null,pair:null,hint:0,done:false});
    let state=fresh();
    try { const stored=api.load(); if(stored&&stored.version===1) state={...state,...stored,config:normalize(stored.config)}; } catch (_) {}
    state.runs=(Array.isArray(state.runs)?state.runs:[]).filter(r=>r&&r.config).slice(-30);
    state.selected=Math.max(0,Math.min(19,Number(state.selected)||0));
    let message='',messageType='',neighborFocus=null;
    const save=()=>api.save(state);
    const resultOf=run=>run?evaluate(run.config):null;
    const currentRun=()=>state.runs.find(r=>r.id===state.active)||null;
    const faultRun=()=>state.runs.find(r=>r.config.unit==='um'&&!r.config.standard)||null;
    const fmt=n=>Number.isInteger(n)?String(n):n<.001?n.toExponential(2):n.toFixed(3);
    const percent=n=>(n*100).toFixed(0)+'%';
    const configText=c=>'K = '+c.k+' · 花萼宽度 '+(c.unit==='um'?'μm':'cm')+' · '+(c.standard?'标准化':'原始数值');
    const setMessage=(text,type='')=>{message=text;messageType=type;};
    const log=(type,data)=>{if(api.log)api.log(type,data);};
    function changed() { state.active=null;neighborFocus=null;save();setMessage('设置已改变。运行一次识别，留下这次设置的实验记录。');render(); }
    function runExperiment() {
      if(!faultRun()&&(state.config.standard||state.config.unit!=='um')) {
        setMessage('先保留故障现场：使用“μm + 原始数值”运行一次，之后才能公平比较修复效果。','warn');render();return;
      }
      const result=evaluate(state.config), id='K'+String(state.runs.length+1).padStart(2,'0')+'-'+Date.now().toString(36);
      const run={id,config:{...state.config},accuracy:result.accuracy,correct:result.correct,total:result.total};
      state.runs.push(run);if(state.runs.length>30)state.runs.splice(1,1);state.active=id;neighborFocus=null;
      if(state.runs.length===1) state.selected=Math.max(0,result.results.findIndex(r=>r.prediction!==r.label));
      log('knn-experiment',run);save();
      setMessage('本次实际识别正确 '+result.correct+' / '+result.total+' 株。'+(result.correct<result.total?'点选红框错例，检查模型究竟找到了谁。':'查看与故障记录的差别，保留只改变一个条件的修复证据。'), result.correct===result.total?'good':'');render();
    }
    function inspect() {
      const run=currentRun(),result=resultOf(run),r=result&&result.results[state.selected];
      if(!run||!r){setMessage('先运行一次识别，再检查错例。','warn');render();return;}
      if(run.config.standard||run.config.unit!=='um'||r.prediction===r.label) {setMessage('请选择故障记录里的一个错例，再把它的距离拆解收入证据。','warn');render();return;}
      state.inspected={runId:run.id,sample:r.id,share:r.share,neighbors:r.neighbors.map(n=>n.id)};save();log('knn-distance-evidence',state.inspected);
      setMessage('证据已保存：'+r.id+' 的近邻距离平方中，花萼宽度贡献了 '+percent(r.share)+'。单位改变了数值尺度，也改变了投票者。','good');render();
    }
    function capturePair() {
      const run=currentRun(),base=faultRun();
      if(!state.inspected){setMessage('还缺少故障线索：回到故障记录，选中错例并保存距离拆解。','warn');render();return;}
      if(!run||!base||run.id===base.id){setMessage('先运行修复后的方案，再保存前后对照。','warn');render();return;}
      const paired=state.runs.find(r=>r.config.unit==='um'&&!r.config.standard&&controlledPair(r,run));
      if(!paired){setMessage('这次比较改变了多个条件。保持 K 和另一项设置不变，只改变单位换算或标准化，再运行。','warn');render();return;}
      const before=resultOf(paired),after=resultOf(run);
      if(after.accuracy<.9||after.correct<=before.correct){setMessage('这组修复还未达到目标：验证正确至少 18 / 20，而且要优于同 K 的故障记录。再检查距离尺度。','warn');render();return;}
      const index=DATA.validation.findIndex(p=>p.id===state.inspected.sample);
      if(index<0||before.results[index].prediction===before.results[index].label||after.results[index].prediction!==after.results[index].label){setMessage('对照中需要同一株花从识别错误变为正确。请回放这个 K 的故障记录，重新保存一个错例。','warn');render();return;}
      state.pair={before:paired.id,after:run.id,configBefore:{...paired.config},configAfter:{...run.config},from:before.correct,to:after.correct,changed:paired.config.unit!==run.config.unit?'单位换算':'标准化',sample:state.inspected.sample};
      state.pair.faultSnapshot=checkPair(state.pair).evidence.fault;
      state.done=false;save();log('knn-controlled-comparison',state.pair);
      setMessage('对照成立：只改变'+state.pair.changed+'，正确数从 '+before.correct+' 增至 '+after.correct+'。已保存故障样本的修复证据。','good');render();
    }
    function complete() {
      const checked=checkPair(state.pair);
      if(!checked.ok){setMessage(checked.error,'warn');render();return;}
      state.done=true;save();
      api.complete(checked.evidence);setMessage('已保存的修复对照验收通过：'+configText(state.pair.configAfter)+'。你用一个受控实验解释了识别器的故障，第三关将检验另一份看起来过于完美的成绩。','good');render();
    }
    function plot(result) {
      const p=DATA.validation[state.selected], selected=result&&result.results[state.selected];
      const X=x=>52+(x-1.5)/4.5*540,Y=y=>330-(y-1.2)/2.6*280;
      const shape=(x,y,label,size,extra='')=>label===0?'<circle cx="'+x+'" cy="'+y+'" r="'+size+'" '+extra+'/>':'<path d="M '+x+' '+(y-size-1)+' L '+(x+size+1)+' '+(y+size)+' L '+(x-size-1)+' '+(y+size)+' Z" '+extra+'/>';
      const neighbors=selected?new Set(selected.neighbors.map(n=>n.id)):new Set();
      let svg='<svg id="knn-plot" viewBox="0 0 640 385" role="img" aria-label="训练样本与所选验证花卉的近邻关系，图轴统一为厘米">';
      [2,3,4,5,6].forEach(x=>{svg+='<line x1="'+X(x)+'" y1="35" x2="'+X(x)+'" y2="330" stroke="#edf0f5"/><text x="'+X(x)+'" y="352" text-anchor="middle">'+x+'</text>';});
      [1.5,2,2.5,3,3.5].forEach(y=>{svg+='<line x1="52" y1="'+Y(y)+'" x2="592" y2="'+Y(y)+'" stroke="#edf0f5"/><text x="42" y="'+(Y(y)+4)+'" text-anchor="end">'+y+'</text>';});
      svg+='<path d="M 52 30 V 330 H 603" fill="none" stroke="#bdcbd8"/><text x="329" y="379" text-anchor="middle">花瓣长度 / cm</text><text x="54" y="19">花萼宽度 / cm</text>';
      if(selected) selected.neighbors.forEach(n=>{svg+='<line x1="'+X(p.x[0])+'" y1="'+Y(p.x[1])+'" x2="'+X(n.x[0])+'" y2="'+Y(n.x[1])+'" stroke="'+COLORS[n.label]+'" stroke-width="'+(neighborFocus===n.id?4:2)+'" stroke-dasharray="5 4" opacity=".66"/>';});
      DATA.train.forEach(n=>{svg+=shape(X(n.x[0]),Y(n.x[1]),n.label,neighbors.has(n.id)?7:4.8,'fill="'+COLORS[n.label]+'" opacity="'+(selected&&!neighbors.has(n.id)?'.28':'.85')+'" stroke="'+(neighbors.has(n.id)?'#fff':'none')+'" stroke-width="2"');});
      svg+='<circle cx="'+X(p.x[0])+'" cy="'+Y(p.x[1])+'" r="14" fill="white" stroke="#172d4c" stroke-width="2.5"/>'+shape(X(p.x[0]),Y(p.x[1]),p.label,7,'fill="'+COLORS[p.label]+'"')+'<text x="'+(X(p.x[0])+18)+'" y="'+(Y(p.x[1])-11)+'" font-weight="700">'+p.id+'</text></svg>';
      return svg;
    }
    function render() {
      const run=currentRun(),result=resultOf(run),p=DATA.validation[state.selected],q=result&&result.results[state.selected],base=faultRun();
      const selectedNeighbors=q?q.neighbors:[],hasFault=!!base;
      const pairBase=state.pair&&state.runs.find(r=>r.id===state.pair.before),pairAfter=state.pair&&state.runs.find(r=>r.id===state.pair.after);
      const pairBeforeLabel=pairBase?'实验 '+(state.runs.indexOf(pairBase)+1):'故障存档';
      const pairAfterLabel=pairAfter?'实验 '+(state.runs.indexOf(pairAfter)+1):'修复存档';
      root.innerHTML='<div class="level-two"><style>'+styles+'</style>'+
        '<div class="stage-head"><div><p class="eyebrow">委托 02 / 温室识别站</p><h2>近邻修复</h2><p class="lead">换了一台测量仪，花卉识别器突然认错了。找到变动的线索，让它至少正确识别 <b>18 / 20</b> 株。</p></div><span class="tag">KNN · 特征尺度</span></div>'+
        '<div class="progress-steps knn-steps"><span class="'+(hasFault?'done':'active')+'">① 留下故障记录</span><span class="'+(state.inspected?'done':hasFault?'active':'')+'">② 拆解一个错例</span><span class="'+(state.pair?'done':state.inspected?'active':'')+'">③ 只改一个条件</span><span class="'+(state.done?'done':state.pair?'active':'')+'">④ 提交修复证据</span></div>'+
        '<div class="workspace-grid"><div class="workbench"><section class="panel"><div class="panel-head"><h3>识别现场</h3><span class="chip">48 株训练 · 20 株验证</span></div>'+
        '<div class="knn-legend"><span><i class="circle"></i>青岚</span><span><i class="triangle"></i>暖橙</span><span>大圆环 = 当前验证花卉</span></div>'+plot(result)+
        '<p class="note">图轴统一为 cm，保持真实几何位置。识别器按下方设置计算距离；虚线连接实际投票的近邻。</p>'+
        '<div class="knn-samples" role="group" aria-label="选择验证花卉">'+DATA.validation.map((n,i)=>{const r=result&&result.results[i],wrong=r&&r.prediction!==r.label;return '<button type="button" data-sample="'+i+'" class="knn-sample '+(i===state.selected?'selected ':'')+(wrong?'wrong':'')+'" aria-pressed="'+(i===state.selected)+'" aria-label="'+n.id+'，'+(r?(wrong?'预测错误':'预测正确'):'尚未预测')+'">'+n.id+(r?'<small>'+(wrong?'×':'✓')+'</small>':'')+'</button>';}).join('')+'</div>'+
        '<p class="note">点选任一编号检查近邻。红框 × 是当前方案的错例，✓ 是识别正确。</p></section>'+
        '<section class="panel"><div class="panel-head"><h3>'+p.id+' · 距离解剖</h3><span class="chip">实际品种：'+NAMES[p.label]+'</span></div>'+
        '<div class="knn-observation"><span>花瓣长度 <b>'+p.x[0].toFixed(3)+' cm</b></span><span>花萼宽度 <b>'+p.x[1].toFixed(3)+' cm</b></span></div>'+
        (q?'<div class="knn-vote"><span>近邻投票</span><b style="color:'+COLORS[q.prediction]+'">'+NAMES[q.prediction]+'</b><span>青岚 '+q.votes[0]+' : '+q.votes[1]+' 暖橙</span><em class="'+(q.prediction===p.label?'correct':'incorrect')+'">'+(q.prediction===p.label?'识别正确':'识别错误')+'</em></div>'+
        '<p class="note">每条距离平方 = 花瓣差值² + 花萼差值²。点选近邻行，定位它的连接线。</p><div class="table-wrap"><table class="knn-neighbors"><thead><tr><th>近邻</th><th>品种</th><th>花瓣贡献</th><th>花萼贡献</th><th>距离</th></tr></thead><tbody>'+selectedNeighbors.map(n=>'<tr data-neighbor="'+n.id+'" class="'+(neighborFocus===n.id?'focus':'')+'"><td><button type="button" class="ghost" data-focus="'+n.id+'">'+n.id+'</button></td><td>'+NAMES[n.label]+'</td><td>'+fmt(n.contributions[0])+'</td><td>'+fmt(n.contributions[1])+'</td><td>'+fmt(n.distance)+'</td></tr>').join('')+'</tbody></table></div>'+
        '<div class="knn-share"><div><span>近邻距离平方的累计贡献</span><b>花萼 '+percent(q.share)+'</b></div><div class="knn-share-bar"><i style="width:'+((1-q.share)*100)+'%;background:#315fea"></i><i style="width:'+(q.share*100)+'%;background:#eaa34a"></i></div><small>蓝：花瓣长度　橙：花萼宽度</small></div>'+
        '<button id="knn-inspect" class="secondary" type="button">保存这个错例的距离证据</button>':'<div class="knn-empty">先运行识别，距离、近邻与投票会出现在这里。</div>')+'</section></div>'+
        '<aside class="knn-sidebar"><section class="panel"><div class="panel-head"><h3>修复工作台</h3><span class="tag">控制变量</span></div><p class="knn-brief">花卉没有变，测量仪换新了。先检查错例的投票者，再决定该修复哪一个环节。</p><details class="knn-device"><summary>翻查测量仪的交接记录</summary><p>旧设备记录花萼宽度的单位是 cm，新设备输出 μm。同一段长度的数字放大了 10 000 倍；花瓣长度仍用 cm。</p></details>'+
        '<label class="knn-field" for="knn-unit">花萼宽度的输入单位<select id="knn-unit"><option value="um" '+(state.config.unit==='um'?'selected':'')+'>μm · 保留传感器原值</option><option value="cm" '+(state.config.unit==='cm'?'selected':'')+'>cm · 先换算为厘米</option></select></label>'+
        '<label class="knn-switch"><input id="knn-standard" type="checkbox" '+(state.config.standard?'checked':'')+'><span><b>标准化两个特征</b><small>只用训练集的均值、标准差</small></span></label>'+
        '<label class="knn-field" for="knn-k">参与投票的近邻数 K <output>'+state.config.k+'</output><input id="knn-k" type="range" min="1" max="9" step="2" value="'+state.config.k+'"></label>'+
        '<button id="knn-run" type="button" class="btn">'+(hasFault?'运行识别并保存实验':'运行故障识别器')+'</button>'+
        '<div class="metric-grid knn-metrics"><div class="metric"><span class="label">本次正确</span><strong class="value">'+(result?result.correct+' / 20':'—')+'</strong></div><div class="metric"><span class="label">目标正确</span><strong class="value">≥ 18</strong></div></div>'+
        '<p class="note">KNN 在此保存训练样本，预测时计算距离并投票。所有方案始终使用同一批验证记录。</p></section>'+
        '<section class="panel"><div class="panel-head"><h3>侦查线索</h3><span class="chip">'+(state.inspected?'已发现':'待调查')+'</span></div>'+
        '<div class="knn-clues"><p class="'+(hasFault?'checked':'')+'">'+(hasFault?'✓':'○')+' 保存原始故障成绩</p><p class="'+(state.inspected?'checked':'')+'">'+(state.inspected?'✓':'○')+' 在错例中找到尺度证据</p><p class="'+(state.pair?'checked':'')+'">'+(state.pair?'✓':'○')+' 用单因素对照修复识别</p></div>'+
        (state.inspected?'<p class="note">已保存 '+state.inspected.sample+'：花萼贡献 '+percent(state.inspected.share)+'。</p>':'')+
        '<button id="knn-hint" class="ghost" type="button">'+(state.hint?'再给一点提示':'需要一条线索')+'</button>'+
        (state.hint?'<div class="knn-hint">'+(state.hint===1?'观察错例连出的虚线：近邻在花萼宽度上很接近，花瓣长度却可能差得很远。为什么？':'先保留故障配置的 K，只改变“标准化”或“单位换算”其中一项，再运行。比较的是同一批花，变化才有解释力。')+'</div>':'')+'</section></aside></div>'+
        '<section class="panel knn-history"><div class="panel-head"><h3>对照实验台</h3><span class="chip">'+state.runs.length+' 次实验</span></div>'+
        (state.runs.length?'<div class="table-wrap"><table><thead><tr><th>版本</th><th>固定划分上的设置</th><th>正确 / 总数</th><th>观察</th></tr></thead><tbody>'+state.runs.map((r,i)=>'<tr class="'+(r.id===state.active?'active-run':'')+'"><td>实验 '+(i+1)+'</td><td>'+configText(r.config)+'</td><td><b>'+r.correct+' / '+r.total+'</b></td><td><button type="button" class="ghost" data-load="'+r.id+'">回放</button></td></tr>').join('')+'</tbody></table></div>':'<p class="note">运行一次识别后，在这里比较设置与实际结果。</p>')+
        '<div class="controls"><button id="knn-pair" type="button" class="secondary">保存当前方案与故障记录的对照</button></div>'+
        (state.pair?'<div class="knn-comparison"><b>'+state.pair.from+' / 20</b><span>只改变'+state.pair.changed+' →</span><b>'+state.pair.to+' / 20</b><span>'+state.pair.sample+' 已恢复正确</span></div><p class="note"><b>提交对象已固定：</b>'+pairBeforeLabel+'（'+configText(state.pair.configBefore)+'）→ '+pairAfterLabel+'（'+configText(state.pair.configAfter)+'）。对应错例 '+state.pair.sample+' 的距离证据一起保存。继续尝试新设置不会更换这份对照；要替换，请重新点击“保存当前方案与故障记录的对照”。</p>':'')+'</section>'+
        '<div class="feedback '+messageType+'" role="status" aria-live="polite">'+(message||'先运行故障识别器，把可疑的错例留在实验台上。')+'</div>'+
        '<div class="challenge-footer"><div><button id="knn-submit" type="button" class="btn">提交已保存的修复对照</button>'+(state.done?'<button id="knn-next" type="button" class="secondary">进入可疑高分调查 →</button>':'')+'</div><button id="knn-reset" type="button" class="ghost">重置本关实验</button></div>'+
        (state.done?'<div class="knn-takeaway"><b>你带走的能力</b><p>距离依赖表示方式。标准化使用训练数据确定尺度，再对新样本应用同一变换；公平对照让你知道修复究竟来自哪里。</p></div>':'')+
        '<p class="note knn-source">教学构造数据：两种花卉的测量用于展示单位与距离，不代表真实品种实验。分数来自本次真实 KNN 计算；这 20 株是可反复观察的验证集，不是独立盲测。标准化采用训练集总体标准差。</p></div>';
      root.querySelector('#knn-unit').onchange=e=>{state.config.unit=e.target.value;changed();};
      root.querySelector('#knn-standard').onchange=e=>{state.config.standard=e.target.checked;changed();};
      root.querySelector('#knn-k').oninput=e=>{state.config.k=Number(e.target.value);const out=e.target.parentElement.querySelector('output');out.textContent=state.config.k;};
      root.querySelector('#knn-k').onchange=changed;
      root.querySelector('#knn-run').onclick=runExperiment;
      root.querySelectorAll('[data-sample]').forEach(el=>el.onclick=()=>{state.selected=Number(el.dataset.sample);neighborFocus=null;save();render();});
      root.querySelectorAll('[data-focus]').forEach(el=>el.onclick=()=>{neighborFocus=el.dataset.focus;render();});
      const inspectButton=root.querySelector('#knn-inspect');if(inspectButton)inspectButton.onclick=inspect;
      root.querySelector('#knn-pair').onclick=capturePair;
      root.querySelector('#knn-submit').onclick=complete;
      root.querySelector('#knn-hint').onclick=()=>{state.hint=Math.min(2,state.hint+1);save();render();};
      root.querySelectorAll('[data-load]').forEach(el=>el.onclick=()=>{const chosen=state.runs.find(r=>r.id===el.dataset.load);state.active=chosen.id;state.config={...chosen.config};neighborFocus=null;save();setMessage('已回放 '+configText(chosen.config)+'。所有数值按该设置重新计算。');render();});
      root.querySelector('#knn-reset').onclick=()=>{state=fresh();save();setMessage('本关已重置。再次从故障现场开始调查。');render();};
      const next=root.querySelector('#knn-next');if(next)next.onclick=()=>api.next();
    }
    render();
    return ()=>{};
  }
  const styles = `
  .level-two .workbench{padding:0;background:transparent;border:0;box-shadow:none}
  .level-two .knn-device{font-size:12px;margin:10px 0;padding:10px 12px;background:#f6f4ed;border-radius:9px;color:#7b6847}.level-two .knn-device summary{cursor:pointer;font-weight:600}.level-two .knn-device p{line-height:1.8;margin:8px 0 0}
  .level-two h2{margin:0 0 10px}.level-two h3{margin:0}.level-two .knn-steps{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0}.level-two .knn-steps span{font-size:12px;background:#edf1f7;padding:7px 11px;border-radius:30px;color:#63758c}.level-two .knn-steps .active{background:#e9efff;color:#315fea}.level-two .knn-steps .done{background:#e1f4ef;color:#087a70}.level-two .workbench,.level-two .knn-sidebar{min-width:0}.level-two .knn-sidebar .panel{margin-bottom:16px}.level-two #knn-plot{display:block;width:100%;height:auto;max-height:410px;margin:9px 0}.level-two #knn-plot text{font:12px inherit;fill:#62758c}.level-two .knn-legend{display:flex;gap:18px;flex-wrap:wrap;font-size:12px;color:#607389}.level-two .knn-legend span{display:flex;align-items:center;gap:6px}.level-two .circle{width:9px;height:9px;border-radius:50%;background:#315fea}.level-two .triangle{width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-bottom:10px solid #d98b26}.level-two .knn-samples{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:5px}.level-two .knn-sample{padding:8px 2px!important;font-size:11px!important;position:relative;background:#f5f8fc!important;color:#4d657e!important;border:1px solid #dce5ef!important;box-shadow:none!important}.level-two .knn-sample small{display:block;font-size:11px}.level-two .knn-sample.wrong{border-color:#ce766b!important;background:#fff3f0!important;color:#a64334!important}.level-two .knn-sample.selected{outline:2px solid #315fea;outline-offset:1px}.level-two .knn-observation{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;padding:13px 0;color:#61758a}.level-two .knn-observation b{display:inline-block;margin-left:6px;color:#203d5b}.level-two .knn-vote{display:flex;align-items:center;gap:13px;flex-wrap:wrap;padding:12px 14px;border-radius:10px;background:#f1f5fc;font-size:13px}.level-two .knn-vote b{font-size:19px}.level-two .knn-vote em{font-style:normal;margin-left:auto;font-size:12px}.level-two .correct{color:#008d86}.level-two .incorrect{color:#b94e3b}.level-two .knn-neighbors .focus{background:#fff5df}.level-two table{width:100%;border-collapse:collapse;font-size:12px}.level-two th,.level-two td{text-align:left;padding:10px 8px;border-bottom:1px solid #e7edf3;white-space:nowrap}.level-two th{color:#6d7f94;font-weight:500}.level-two td button{font-size:12px!important;padding:4px 8px!important}.level-two .table-wrap{overflow-x:auto}.level-two .knn-share{padding:15px 0}.level-two .knn-share>div:first-child{display:flex;justify-content:space-between;gap:10px;font-size:12px}.level-two .knn-share-bar{display:flex;height:9px;border-radius:8px;overflow:hidden;margin:9px 0}.level-two .knn-share-bar i{height:100%}.level-two .knn-share small{font-size:11px;color:#74869a}.level-two .knn-field{display:block;font-size:12px;font-weight:600;margin:18px 0;color:#526c85}.level-two .knn-field select{display:block;width:100%;margin-top:8px;padding:10px 9px;border:1px solid #d5dfeb;border-radius:9px;font:inherit;background:white;color:#203d5b}.level-two .knn-field input[type=range]{display:block;width:100%;accent-color:#315fea;margin:13px 0;cursor:pointer}.level-two .knn-field output{float:right;color:#315fea}.level-two .knn-switch{display:flex;gap:9px;font-size:12px;align-items:flex-start;padding:12px;border:1px solid #dbe5ee;border-radius:10px;cursor:pointer}.level-two .knn-switch input{accent-color:#315fea;width:17px;height:17px;margin:1px 0}.level-two .knn-switch small{display:block;color:#76899e;font-size:11px;margin-top:4px}.level-two #knn-run{width:100%;margin:4px 0 13px}.level-two .knn-brief{font-size:13px;line-height:1.7;color:#63758b}.level-two .knn-metrics{grid-template-columns:1fr 1fr}.level-two .knn-metrics .value{display:block;font-size:25px}.level-two .knn-clues p{font-size:12px;line-height:1.7;color:#8190a0}.level-two .knn-clues .checked{color:#008d86}.level-two .knn-hint{padding:12px;background:#fff5e3;color:#7f642d;font-size:12px;line-height:1.75;border-radius:8px;margin-top:10px}.level-two .knn-history{margin-top:18px}.level-two .knn-history .controls{margin-top:14px}.level-two .active-run{background:#f0f5ff}.level-two .knn-comparison{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:16px;background:#edf8f5;margin-top:14px;border-radius:10px;font-size:12px;color:#527c74}.level-two .knn-comparison b{font-size:24px;color:#087f75}.level-two .feedback{margin:16px 0;min-height:45px;line-height:1.8;font-size:13px}.level-two .knn-empty{padding:26px 16px;background:#f4f7fb;color:#7b8b9b;border-radius:10px;font-size:13px;margin:8px 0}.level-two .challenge-footer>div{display:flex;gap:9px;flex-wrap:wrap}.level-two .knn-takeaway{padding:18px;background:#eaf5f2;border-radius:13px;color:#147e75;margin-top:18px;font-size:13px}.level-two .knn-takeaway p{margin:8px 0 0;line-height:1.8}.level-two .knn-source{margin-top:20px;font-size:11px;line-height:1.8}.level-two button:focus-visible,.level-two select:focus-visible,.level-two input:focus-visible{outline:3px solid #eaa34a;outline-offset:3px}.level-two .warn{color:#9c5d27}.level-two .good{color:#087f75}@media(max-width:600px){.level-two .knn-samples{grid-template-columns:repeat(5,minmax(0,1fr))}.level-two .knn-legend{gap:10px}.level-two .knn-vote{gap:8px}.level-two .knn-vote em{margin-left:0}.level-two .knn-neighbors{font-size:11px}.level-two th,.level-two td{padding:9px 5px}.level-two .knn-steps span{font-size:11px}.level-two #knn-plot{min-height:200px}.level-two .challenge-footer{align-items:stretch;gap:12px}.level-two .knn-observation{gap:6px}}
  `;
})();
