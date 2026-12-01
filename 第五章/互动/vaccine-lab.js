/* 离线疫苗实验台：界面状态与每次真实训练的配置绑定。 */
"use strict";
const $ = id => document.getElementById(id);
const DATA = globalThis.VACCINE_DATA;
const defaults = {model:"linear",impute:"median",missingIndicator:true,keepAttitudes:true,keepRecommendations:true,epochs:120,regularization:.001};
const METRICS = {mae:"意愿 MAE",auc1:"疫苗 1 AUC",auc2:"疫苗 2 AUC",minGroupAuc:"最差组 AUC"};
const configInputs = ["keep-attitudes","keep-recommendations","impute","missing-indicator","model","epochs","regularization"];
const state = {ready:false,busy:false,prepared:null,history:[],active:null,ablation:null,ablationHistory:[],frozen:null,delivery:null,page:0,worker:null,workerKnown:new Set(),generation:0};
const pending = new Map();
let nextJob = 0;
const metricRuntime = VaccineRuntime();
const escapeHTML = x => String(x ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const format = (x,d=4) => Number.isFinite(x) ? x.toFixed(d) : "—";
const keyOf = c => JSON.stringify(c);
const preparationKey = c => JSON.stringify([c.impute,c.missingIndicator,c.keepAttitudes,c.keepRecommendations]);
const backgroundKey = c => keyOf({...c,keepAttitudes:true,keepRecommendations:true});
const countFeatures = c => 27+(c.keepAttitudes?6:0)+(c.keepRecommendations?2:0);
const configName = c => `${c.model==="linear"?"线性方案":"常数参照"} · ${countFeatures(c)} 字段`;
const currentResult = () => state.history.find(r=>r.id===state.active);
function config() {
  return {model:$("model").value,impute:$("impute").value,missingIndicator:$("missing-indicator").checked,
    keepAttitudes:$("keep-attitudes").checked,keepRecommendations:$("keep-recommendations").checked,
    epochs:Number($("epochs").value),regularization:Number($("regularization").value)};
}
function applyConfig(c) {
  $("model").value=c.model;$("impute").value=c.impute;$("missing-indicator").checked=c.missingIndicator;
  $("keep-attitudes").checked=c.keepAttitudes;$("keep-recommendations").checked=c.keepRecommendations;
  $("epochs").value=String(c.epochs);$("regularization").value=String(c.regularization);
}
function status(title,detail="") {$("status-title").textContent=title;$("status-detail").textContent=detail;}
function selectStep() {
  const target=location.hash.slice(1), name=["data","prepare","train","review","ablation","delivery"].includes(target)?target:"data";
  document.querySelectorAll(".stage").forEach(e=>e.hidden=e.id!==name);
  document.querySelectorAll("[data-step]").forEach(e=>{e.classList.toggle("active",e.dataset.step===name);if(e.dataset.step===name)e.setAttribute("aria-current","step");else e.removeAttribute("aria-current");});
}
function runWorker(method,args=[]) {
  const id=++nextJob;
  return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});state.worker.postMessage({id,method,args});});
}
async function initWorker() {
  if(state.worker)state.worker.terminate();
  for(const p of pending.values())p.reject(new Error("计算已停止"));pending.clear();
  state.workerKnown.clear();
  const source=`const runtime=(${VaccineRuntime.toString()})();onmessage=function(e){const {id,method,args}=e.data;try{let result;if(method==="train"||method==="finalize"){result=method==="train"?runtime.train(args[0],p=>postMessage({id,progress:p}),"development",args[1]===true):runtime.finalize(args[0],p=>postMessage({id,progress:p}));}else{result=runtime[method](...args);}postMessage({id,result});}catch(error){postMessage({id,error:error.message});}};`;
  const url=URL.createObjectURL(new Blob([source],{type:"application/javascript"}));
  state.worker=new Worker(url);URL.revokeObjectURL(url);
  state.worker.onmessage=e=>{
    const {id,progress,result,error}=e.data;
    if(progress){showProgress(progress);return;}
    const p=pending.get(id);if(!p)return;pending.delete(id);
    error?p.reject(new Error(error)):p.resolve(result);
  };
  state.worker.onerror=e=>{for(const p of pending.values())p.reject(new Error(e.message||"浏览器计算线程出错"));pending.clear();};
  return runWorker("init",[DATA]);
}
function showProgress(p) {
  const phase={"preprocessing":"拟合训练部分的处理规则","training":"训练模型","complete":"计算验证指标",
    "final-preprocessing":"在全部 Train 上重新拟合处理","final-training":"在全部 Train 上重训","predicting":"按模板编号生成预测","final-complete":"检查预测文件"}[p.phase]||p.phase;
  $("progress").value=Math.min(100,100*(p.epoch||0)/(p.total||1));
  $("progress-label").textContent=`${state.progressPrefix||""}${phase}${p.total?` · ${p.epoch} / ${p.total} 轮`:""}`;
  if(p.phase==="training"&&p.trainLoss){
    if(p.epoch===0)state.liveCurve=[];
    state.liveCurve.push({epoch:p.epoch,train:p.trainLoss,validation:p.validationLoss});
    renderLearning();
  }
}
async function perform(label,fn) {
  if(state.busy||!state.ready)return;
  const generation=state.generation;state.busy=true;$("running").hidden=false;$("progress").value=0;
  $("progress-label").textContent=label;status(label,"计算在本机进行");syncControls();
  try {await fn();} catch(e) {if(generation===state.generation){status("本次计算未完成",e.message);}}
  finally {if(generation===state.generation){state.busy=false;state.progressPrefix="";$("running").hidden=true;syncControls();}}
}
function syncControls() {
  const c=config(),r=currentResult(),valid=!!r&&keyOf(r.config)===keyOf(c),prepared=state.prepared&&state.prepared.key===preparationKey(c);
  configInputs.forEach(id=>$(id).disabled=state.busy||!state.ready);
  $("prepare-button").disabled=state.busy||!state.ready;
  $("train-button").disabled=state.busy||!prepared;
  $("ablation-button").disabled=state.busy||!valid;
  $("chosen-run").disabled=state.busy||!state.history.length;
  $("decision").disabled=state.busy;
  $("freeze-button").disabled=state.busy||!state.history.length||!$("chosen-run").value||!$("decision").value.trim();
  $("finalize-button").disabled=state.busy||!state.frozen;
  $("download-submission").disabled=state.busy||!state.delivery||!state.frozen;
  $("download-validation").disabled=state.busy||!valid;
  $("download-log").disabled=state.busy||!state.history.length;
  $("ablation-metric").disabled=state.busy;$("hypothesis").disabled=state.busy;
  document.querySelectorAll("[data-load-run]").forEach(b=>b.disabled=state.busy);
  $("optimizer-controls").hidden=c.model==="constant";
  $("feature-count").textContent=countFeatures(c);
  $("training-config").textContent=`${countFeatures(c)} 个原字段；固定 10 347 条训练、2 587 条验证。${c.model==="constant"?"常数参照只学习三个总体统计量。":`${c.epochs} 轮；权重惩罚 ${c.regularization}。`}`;
  $("train-hint").textContent=prepared?"处理规则已拟合，可以开始训练。训练后可改一个条件再比较。":"先到第 2 步拟合当前配置的处理规则。";
  $("ablation-fixed").textContent=`固定：${c.model==="linear"?"线性回归 + 逻辑回归":"常数参照"}，${c.impute==="median"?"中位数":"零"}填补，${c.missingIndicator?"保留":"不加"}缺失指示，${c.model==="linear"?`${c.epochs} 轮、惩罚 ${c.regularization}`:"训练中位数与正类比例"}。`;
  const labels={data:"已载入",prepare:prepared?"已处理":"待处理",train:valid?"已训练":"待训练",review:valid?"可核查":"待验证",ablation:state.ablation?"已比较":"待比较",delivery:state.delivery?"已生成":state.frozen?"已定型":"待定型"};
  document.querySelectorAll("[data-step]").forEach(e=>e.querySelector(".step-state").textContent=state.ready?labels[e.dataset.step]:"载入中");
}
function clearDelivery() {
  state.frozen=null;state.delivery=null;$("frozen-summary").hidden=true;$("delivery-result").hidden=true;
}
function configChanged() {
  const keepPreparation=!!state.prepared&&state.prepared.key===preparationKey(config());
  state.active=null;state.ablation=null;state.liveCurve=null;clearDelivery();
  if(!keepPreparation){
    state.prepared=null;$("preparation-result").className="empty";
    $("preparation-result").textContent="输入或处理方法已改变，请重新拟合处理规则。";$("schema-table").innerHTML="";
  }
  $("ablation-result").hidden=true;renderHistory();renderReview();renderLearning();syncControls();
  status("配置已改变",keepPreparation?"输入和处理方法不变，已拟合的处理规则仍可使用；旧模型结果已隐藏，请重新训练。":"旧实验保留在记录中；当前输入或处理方法需重新拟合，再训练。");
}
function table(id,headers,rows) {
  $(id).innerHTML="<thead><tr>"+headers.map(h=>`<th>${escapeHTML(h)}</th>`).join("")+"</tr></thead><tbody>"+
    rows.map(row=>"<tr>"+row.map(x=>`<td>${escapeHTML(x)}</td>`).join("")+"</tr>").join("")+"</tbody>";
}
function dataRows() {
  const scope=$("data-scope").value;
  return scope==="test"?DATA.test:DATA.train.filter((_,i)=>DATA.split[i]===scope);
}
function renderData() {
  const rows=dataRows(),field=$("inspect-field").value,j=DATA.columns.indexOf(field),pos=Object.fromEntries(DATA.columns.map((c,i)=>[c,i]));
  const missing=rows.reduce((n,r)=>n+(r[j]==null||r[j]===""?1:0),0),numeric=DATA.config.numeric_features.includes(field);
  let extra;
  if(numeric){const values=rows.map(r=>r[j]).filter(v=>v!=null&&v!=="");extra=`已观测范围 ${Math.min(...values)}—${Math.max(...values)}`;}
  else extra=`已观测 ${new Set(rows.map(r=>r[j]).filter(v=>v!=null&&v!=="")).size} 个类别`;
  $("field-summary").textContent=`${field} · ${numeric?"数值":"类别"}字段 · 当前范围缺失 ${missing} / ${rows.length}（${(missing/rows.length*100).toFixed(1)}%） · ${extra}`;
  Chapter5Visuals.frequency(DATA,rows,field);
  const start=state.page*6,selected=rows.slice(start,start+6);
  const val=(r,col)=>r[pos[col]]==null?"未知":typeof r[pos[col]]==="number"&&col==="willingness_score"?format(r[pos[col]]):r[pos[col]];
  table("sample-table",["ID","年龄组",field,"意愿真值","接种 1 真值","接种 2 真值"],selected.map(r=>[val(r,"ID"),val(r,"age_tier"),r[j]==null?"缺失":r[j],val(r,"willingness_score"),val(r,"outcome_v1"),val(r,"outcome_v2")]));
  $("sample-range").textContent=`第 ${start+1}—${Math.min(start+6,rows.length)} 条 / ${rows.length} 条`;
  $("previous-rows").disabled=state.page===0;$("next-rows").disabled=start+6>=rows.length;
}
function renderPreparation(desc) {
  $("preparation-result").className="note success";
  $("preparation-result").textContent=`只用 ${desc.counts.train} 条训练记录拟合：${desc.features.length} 个原字段 → ${desc.outputCount} 个数值输入列。验证与 Test 不参与这里的填充值、均值和类别表计算。`;
  table("schema-table",["字段","训练缺失","处理规则","输出列"],desc.schema.filter(f=>f.selected).map(f=>[f.feature,f.missing,f.type==="numeric"?`填 ${format(f.fill,2)}；均值 ${format(f.mean,3)}；标准差 ${format(f.std,3)}`:`${f.categories.length} 类：${f.categories.slice(0,6).join("、")}${f.categories.length>6?"…":""}`,f.outputCount]));
}
async function prepare() {
  await perform("拟合当前输入处理",async()=>{
    const c=config(),desc=await runWorker("describe",[c]);state.prepared={key:preparationKey(c),description:desc};
    renderPreparation(desc);status("处理规则已就绪",`${desc.features.length} 个原字段转换为 ${desc.outputCount} 列。`);
  });
}
function addRun(result,label="") {
  const run={...result,id:"R"+String(state.history.length+1).padStart(2,"0"),label:label||configName(result.config),createdAt:new Date().toISOString()};
  state.history.push(run);state.workerKnown.add(keyOf(run.config));return run;
}
function activate(run) {
  if(state.ablation&&backgroundKey(state.ablation.baseConfig)!==backgroundKey(run.config)){
    state.ablation=null;$("ablation-result").hidden=true;
  }
  applyConfig(run.config);state.active=run.id;state.liveCurve=null;clearDelivery();
  state.prepared={key:preparationKey(run.config),description:null};
  const prep=run.preprocessing;
  renderPreparation({counts:{train:run.trainRows},features:run.features,outputCount:run.outputCount,
    schema:prep.schema.map(f=>({...f,selected:true}))});
  renderHistory();renderReview();renderLearning();$("chosen-run").value=run.id;renderChosen();syncControls();
}
async function train() {
  await perform("训练三个预测目标",async()=>{
    const c=config();clearDelivery();state.liveCurve=null;
    const result=await runWorker("train",[c,true]);const run=addRun(result);activate(run);
    status(`${run.id} 训练完成`,`${format(result.elapsedMs/1000,2)} 秒 · 2 587 条验证预测已生成。`);
  });
}
function renderHistory() {
  if(!state.history.length){$("history-table").innerHTML="<tbody><tr><td>还没有实验。先拟合处理规则，再开始训练。</td></tr></tbody>";$("chosen-run").innerHTML='<option value="">尚无训练结果</option>';renderChosen();return;}
  $("history-table").innerHTML="<thead><tr>"+["版本","方案与配置","MAE ↓","AUC 1 ↑","AUC 2 ↑","最差组 ↑","操作"].map(x=>`<th>${x}</th>`).join("")+"</tr></thead><tbody>"+
    state.history.map(r=>`<tr class="${r.id===state.active?"selected":""}"><td>${r.id}${r.id===state.active?" · 当前":""}</td><td>${escapeHTML(r.label)}<br><small>${r.config.impute==="median"?"中位数":"填零"} / ${r.config.model==="linear"?r.config.epochs+" 轮 / 惩罚 "+r.config.regularization:"中位数与正类比例"}</small></td>${Object.keys(METRICS).map(k=>`<td>${format(r.metrics[k])}</td>`).join("")}<td><button type="button" class="quiet" data-load-run="${r.id}">载入</button></td></tr>`).join("")+"</tbody>";
  const chosen=$("chosen-run").value;
  $("chosen-run").innerHTML=state.history.map(r=>`<option value="${r.id}">${r.id} · ${escapeHTML(r.label)} · MAE ${format(r.metrics.mae)}</option>`).join("");
  $("chosen-run").value=state.history.some(r=>r.id===chosen)?chosen:(state.active||state.history.at(-1).id);
  document.querySelectorAll("[data-load-run]").forEach(b=>b.onclick=()=>{const r=state.history.find(x=>x.id===b.dataset.loadRun);activate(r);status(`已载入 ${r.id}`,`${r.label}；可查看验证或定型。`);});
  renderChosen();
}
function plot({title,xLabel,yLabel,series,xMax=1,yMax=1,diagonal=false,point=null}) {
  const w=540,h=305,l=58,r=18,t=20,b=48,pw=w-l-r,ph=h-t-b;
  const px=x=>l+x/xMax*pw,py=y=>h-b-y/yMax*ph;
  let svg=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHTML(title)}"><title>${escapeHTML(title)}</title>`;
  for(let i=0;i<=4;i++){const yy=yMax*i/4,xx=xMax*i/4;svg+=`<line x1="${l}" y1="${py(yy)}" x2="${w-r}" y2="${py(yy)}" stroke="#e1eaf3"/><text x="${l-9}" y="${py(yy)+4}" text-anchor="end" fill="#617c96" font-size="11">${yy<.1?yy.toFixed(3):yy.toFixed(2)}</text><text x="${px(xx)}" y="${h-b+20}" text-anchor="middle" fill="#617c96" font-size="11">${xMax>1?Math.round(xx):xx.toFixed(2)}</text>`;}
  if(diagonal)svg+=`<path d="M${px(0)},${py(0)} L${px(1)},${py(1)}" fill="none" stroke="#9eafbf" stroke-dasharray="5 5"/>`;
  svg+=`<path d="M${l},${t} V${h-b} H${w-r}" fill="none" stroke="#90a9bf"/>`;
  for(const s of series){if(!s.points.length)continue;svg+=`<polyline points="${s.points.map(p=>`${px(p[0]).toFixed(2)},${py(p[1]).toFixed(2)}`).join(" ")}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linejoin="round"/>`;if(s.points.length===1)svg+=`<circle cx="${px(s.points[0][0])}" cy="${py(s.points[0][1])}" r="4" fill="${s.color}"/>`;}
  if(point)svg+=`<circle cx="${px(point[0])}" cy="${py(point[1])}" r="5" fill="#df8a31" stroke="#fff" stroke-width="2"/>`;
  return svg+`<text x="${l+pw/2}" y="${h-6}" text-anchor="middle" font-size="12" fill="#173a5c">${escapeHTML(xLabel)}</text><text transform="translate(14 ${t+ph/2}) rotate(-90)" text-anchor="middle" font-size="12" fill="#173a5c">${escapeHTML(yLabel)}</text></svg>`;
}
function renderLearning() {
  const run=currentResult(),curve=state.liveCurve||run?.curve||[],k=Number($("loss-task").value);
  if(!curve.length){$("learning-chart").className="chart empty";$("learning-chart").textContent="尚未训练。曲线将由本次运行的预测误差生成。";return;}
  $("learning-chart").className="chart";
  const train=curve.map(p=>[p.epoch,p.train[k]]),validation=curve.filter(p=>p.validation).map(p=>[p.epoch,p.validation[k]]);
  const ymax=Math.max(...train.map(p=>p[1]),...validation.map(p=>p[1]),.001)*1.08;
  $("learning-chart").innerHTML=plot({title:"本次运行的训练与验证损失",xLabel:"训练轮数",yLabel:k===0?"均方误差":"交叉熵",xMax:Math.max(...curve.map(p=>p.epoch),1),yMax:ymax,series:[{points:train,color:"#286dad"},{points:validation,color:"#df8a31"}]});
}
function renderReview() {
  const r=currentResult();$("review-empty").hidden=!!r;$("review-content").hidden=!r;
  if(!r)return;
  $("review-version").textContent=`当前 ${r.id} · ${r.label} · 10 347 条训练 / 2 587 条验证 · 本次浏览器实际计算`;
  $("metric-cards").innerHTML=Object.keys(METRICS).map(k=>`<div class="metric-card"><small>${METRICS[k]} ${k==="mae"?"↓":"↑"}</small><div class="value">${format(r.metrics[k])}</div><small>训练：${format(r.trainMetrics[k])}　验证：上方数值</small></div>`).join("");
  $("group-chart").innerHTML=r.groups.map(g=>{
    const name=g.group||g.age_tier,n=g.n||g.count,pos=g.positive??g.positives;
    return `<div class="bar-row ${Math.abs(g.auc-r.metrics.minGroupAuc)<1e-10?"worst":""}"><b>${escapeHTML(name)}</b><div class="bar-track"><i style="width:${100*g.auc}%"></i></div><strong>${format(g.auc)}</strong><span class="group-count">${n} 条 / 正类 ${pos} 条${Math.abs(g.auc-r.metrics.minGroupAuc)<1e-10?" · AUC 最低":""}</span></div>`;
  }).join("");
  renderThreshold();renderErrors();
}
function renderThreshold() {
  const r=currentResult();if(!r)return;
  const target=Number($("roc-task").value),t=Number($("threshold").value),cm=metricRuntime.threshold(r.validation,t,target),roc=metricRuntime.roc(r.validation,target);
  $("threshold-value").textContent=t.toFixed(2);
  $("roc-chart").innerHTML=plot({title:`${r.id} 疫苗 ${target} 验证 ROC，AUC ${format(roc.auc)}`,xLabel:"假正例率 FPR",yLabel:"真正例率 TPR",diagonal:true,point:[cm.fpr,cm.tpr],series:[{points:roc.points.map(p=>[p.fpr,p.tpr]),color:"#286dad"}]});
  $("confusion").innerHTML=`<div class="confusion"><div><span>TP · 真接种 / 判接种</span><b>${cm.tp}</b></div><div class="error"><span>FP · 未接种 / 判接种</span><b>${cm.fp}</b></div><div class="error"><span>FN · 真接种 / 判未接种</span><b>${cm.fn}</b></div><div><span>TN · 未接种 / 判未接种</span><b>${cm.tn}</b></div></div>`;
  const hardAuc=metricRuntime.auc(r.validation.map(v=>v.y[target]),r.validation.map(v=>v.p[target]>=t?1:0));
  $("threshold-note").textContent=`连续概率 AUC ${format(roc.auc)}；阈值化后 AUC ${format(hardAuc)}。当前 TPR ${format(cm.tpr)}，FPR ${format(cm.fpr)}，准确率 ${format(cm.accuracy)}。`;
  $("threshold-note").dataset.auc=String(roc.auc);$("confusion").dataset.threshold=String(t);
}
function renderErrors() {
  const r=currentResult();if(!r)return;
  const mode=$("error-sort").value,k=mode==="residual"?0:mode==="v1"?1:2;
  const rows=r.validation.slice().sort((a,b)=>Math.abs(b.y[k]-b.p[k])-Math.abs(a.y[k]-a.p[k])).slice(0,8);
  table("error-table",["ID","年龄组","意愿真值","意愿预测","残差","接种 1 / 概率","接种 2 / 概率"],rows.map(v=>[v.id,v.group,format(v.y[0]),format(v.p[0]),format(v.y[0]-v.p[0]),v.y[1]+" / "+format(v.p[1]),v.y[2]+" / "+format(v.p[2])]));
}
async function runAblation() {
  if(!$("hypothesis").value.trim()){status("先写下实验假设","说明准备移除什么，以及预期观察到的变化。");$("hypothesis").focus();return;}
  await perform("开始四格消融",async()=>{
    const base=config(),runs=[],hypothesis=$("hypothesis").value.trim(),primaryMetric=$("ablation-metric").value;
    clearDelivery();
    const variants=[[true,true,"完整输入"],[false,true,"移除态度"],[true,false,"移除推荐"],[false,false,"两块都移除"]];
    for(let i=0;i<variants.length;i++){
      const [a,b,label]=variants[i];state.progressPrefix=`${i+1} / 4 · ${label} · `;
      const c={...base,keepAttitudes:a,keepRecommendations:b},result=await runWorker("train",[c]);
      runs.push(addRun(result,label));renderHistory();
    }
    state.ablation={runs:runs.map(r=>r.id),baseConfig:base,hypothesis,primaryMetric,completedAt:new Date().toISOString()};
    state.ablationHistory.push(state.ablation);
    activate(runs[0]);renderAblation();status("四格消融完成","四个版本均已重新拟合处理规则和模型，可逐项比较差值。");
  });
}
function renderAblation() {
  if(!state.ablation){$("ablation-result").hidden=true;return;}
  const runs=state.ablation.runs.map(id=>state.history.find(r=>r.id===id)),metric=$("ablation-metric").value;
  $("ablation-result").hidden=false;
  $("ablation-record").textContent=`本组实验的事前假设：${state.ablation.hypothesis}　主要判据：${METRICS[state.ablation.primaryMetric]}。`;
  $("ablation-grid").innerHTML=runs.map(r=>`<article class="ablation-cell"><h3>${r.id} · ${escapeHTML(r.label)}</h3><span class="caption">${r.features.length} 个原字段 → ${r.outputCount} 列；独立重训 ${format(r.elapsedMs/1000,2)} 秒</span><div class="mini-metrics">${Object.keys(METRICS).map(k=>`<span class="${k===metric?"selected-metric":""}">${METRICS[k]}<b>${format(r.metrics[k])}</b></span>`).join("")}</div><button type="button" class="quiet" data-load-run="${r.id}">载入此版本</button></article>`).join("");
  $("ablation-grid").querySelectorAll("[data-load-run]").forEach(b=>b.onclick=()=>{activate(state.history.find(r=>r.id===b.dataset.loadRun));status(`已载入 ${b.dataset.loadRun}`,"可以核查该版本，或在交付页选择它。");});
  const block=$("ablation-block").value,keep=$("ablation-background").value==="keep";
  const before=block==="attitudes"?(keep?runs[0]:runs[2]):(keep?runs[0]:runs[1]);
  const after=block==="attitudes"?(keep?runs[1]:runs[3]):(keep?runs[2]:runs[3]);
  const delta=after.metrics[metric]-before.metrics[metric];
  const worse=metric==="mae"?delta>0:delta<0;
  $("ablation-delta").textContent=`${METRICS[metric]}：${format(after.metrics[metric],6)} − ${format(before.metrics[metric],6)} = ${delta>=0?"+":""}${format(delta,6)}`;
  $("ablation-interpretation").textContent=`${before.id} → ${after.id}，只移除${block==="attitudes"?"六项态度":"两项推荐"}，${keep?"保留":"移除"}另一块输入。${Math.abs(delta)<1e-12?"该指标没有变化。":`移除后该指标${worse?"变差":"改善"}。`}${before.config.model==="constant"?"常数参照不读取输入字段，所以四格相同；这不能说明这些字段没有预测信息。":""}主要判据在运行前记录为 ${METRICS[state.ablation.primaryMetric]}；其他指标仍需一起核查。`;
  $("ablation-delta").dataset.delta=String(delta);
}
function renderChosen() {
  const r=state.history.find(x=>x.id===$("chosen-run").value);
  $("chosen-summary").textContent=r?`${r.id} · ${r.label}；MAE ${format(r.metrics.mae)}，AUC 1 ${format(r.metrics.auc1)}，AUC 2 ${format(r.metrics.auc2)}，最差组 ${format(r.metrics.minGroupAuc)}。`:"先训练并比较方案。";
}
async function freeze() {
  const r=state.history.find(x=>x.id===$("chosen-run").value);if(!r||!$("decision").value.trim())return;
  const decision=$("decision").value.trim();
  await perform("固定方案与选择依据",async()=>{
    // 停止计算会重建 Worker；必要时重跑所选配置以恢复引擎内的完成凭据。
    if(!state.workerKnown.has(keyOf(r.config))){await runWorker("train",[r.config]);state.workerKnown.add(keyOf(r.config));}
    await runWorker("freeze",[r.config]);activate(r);
    state.frozen={id:r.id,config:{...r.config},decision,metrics:{...r.metrics},frozenAt:new Date().toISOString()};
    $("decision").value=decision;$("frozen-summary").hidden=false;
    $("frozen-summary").textContent=`已固定 ${r.id}：${r.label}。依据：${decision}`;
    status(`${r.id} 已定型`,"下一步重新拟合全部有标签数据并预测 Test。");
  });
}
async function finalize() {
  if(!state.frozen)return;
  await perform("全量重训与预测",async()=>{
    const result=await runWorker("finalize",[state.frozen.config]);state.delivery=result;
    $("delivery-result").hidden=false;
    const checks=[["行数 12 954",result.rows===12954],["六列顺序",result.columns.join(",")===DATA.config.submission_columns.join(",")],["编号唯一",result.checks.uniqueIds],["模板编号顺序",result.checks.templateOrder],["年龄映射",result.checks.ageMapping],["数值有限且无缺失",result.checks.finite],["意愿 0—10",result.checks.willingnessRange],["概率 0—1",result.checks.probabilityRange],["公平性列对应",result.checks.fairnessMatchesV1]];
    $("delivery-checks").innerHTML='<div class="checks">'+checks.map(([name,ok])=>`<span class="${ok?"":"failed"}">${ok?"✓":"×"} ${name}</span>`).join("")+"</div>";
    table("prediction-table",result.columns,result.preview.map(row=>row.map((v,i)=>i<2?v:format(v,6))));
    $("delivery-note").textContent=`${state.frozen.id} 的配置在 ${result.preprocessing.fitRows} 条有标签记录上重新拟合，生成 ${result.rows} 条预测，用时 ${format(result.elapsedMs/1000,2)} 秒。表中显示前 ${result.preview.length} 行与 6 位小数，CSV 保存完整数值精度。`;
    status("预测文件已通过检查","可以下载本次 submission.csv 与实验记录。");
  });
}
function download(content,name,type="text/plain;charset=utf-8") {
  const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function exportLog() {
  const log={title:"疫苗机器学习实验记录",createdAt:new Date().toISOString(),dataVersion:DATA.meta,
    split:{train:10347,validation:2587,test:12954},engine:"浏览器线性回归与逻辑回归；全批 Adam，与正文 sklearn 结果分别记录",
    runs:state.history.map(r=>({id:r.id,label:r.label,createdAt:r.createdAt,config:r.config,features:r.features,outputCount:r.outputCount,preprocessing:r.preprocessing,
      metrics:r.metrics,trainMetrics:r.trainMetrics,groups:r.groups,curve:r.curve,elapsedMs:r.elapsedMs,meta:r.meta})),
    ablation:state.ablation,ablationHistory:state.ablationHistory,frozen:state.frozen,delivery:state.delivery?{rows:state.delivery.rows,columns:state.delivery.columns,checks:state.delivery.checks,
      preprocessing:state.delivery.preprocessing,elapsedMs:state.delivery.elapsedMs,testMetrics:null,validationScope:state.delivery.validationScope}:null};
  download(JSON.stringify(log,null,2),"疫苗实验记录.json","application/json;charset=utf-8");
}
async function cancel() {
  state.generation++;state.busy=false;state.ready=false;clearDelivery();state.prepared=null;state.active=null;state.ablation=null;state.liveCurve=null;
  $("running").hidden=true;$("ablation-result").hidden=true;renderReview();renderLearning();syncControls();
  try{await initWorker();state.ready=true;status("本次计算已停止","已完成实验仍保留；请载入一个版本，或重新拟合当前处理规则。");}
  catch(e){status("计算线程未能恢复",e.message);}syncControls();
}
async function reset() {
  state.generation++;state.busy=false;state.ready=false;state.prepared=null;state.history=[];state.active=null;state.ablation=null;state.ablationHistory=[];state.liveCurve=null;state.page=0;clearDelivery();
  applyConfig(defaults);$("decision").value="";$("threshold").value=".5";$("roc-task").value="1";$("error-sort").value="residual";$("loss-task").value="0";
  $("ablation-metric").value="mae";$("ablation-block").value="attitudes";$("ablation-background").value="keep";
  $("hypothesis").value="在保留推荐信息时，移除六项态度会使意愿 MAE 增大。";
  $("data-scope").value="train";$("inspect-field").value="insurance_status";
  $("preparation-result").className="empty";$("preparation-result").textContent="点击左侧按钮，查看训练部分确定的填充值、编码类别和输出维度。";$("schema-table").innerHTML="";
  $("ablation-result").hidden=true;$("running").hidden=true;renderData();renderHistory();renderReview();renderLearning();location.hash="data";syncControls();
  try{await initWorker();state.ready=true;status("本章完整数据已载入","先查看问卷，再依次处理、训练、验证和交付。");}
  catch(e){status("数据或计算线程未能载入",e.message);}syncControls();
}
function bind() {
  $("inspect-field").innerHTML=DATA.config.features.map(f=>`<option value="${f}">${f}</option>`).join("");$("inspect-field").value="insurance_status";
  for(const id of configInputs)$(id).addEventListener("change",configChanged);
  for(const id of ["data-scope","inspect-field"])$(id).onchange=()=>{state.page=0;renderData();};
  $("next-rows").onclick=()=>{state.page++;renderData();};$("previous-rows").onclick=()=>{state.page--;renderData();};
  $("prepare-button").onclick=prepare;$("train-button").onclick=train;$("ablation-button").onclick=runAblation;
  $("loss-task").onchange=renderLearning;$("threshold").oninput=renderThreshold;$("roc-task").onchange=renderThreshold;$("error-sort").onchange=renderErrors;
  ["ablation-metric","ablation-block","ablation-background"].forEach(id=>$(id).onchange=renderAblation);
  $("chosen-run").onchange=()=>{clearDelivery();renderChosen();syncControls();};
  $("decision").oninput=()=>{clearDelivery();syncControls();};
  $("freeze-button").onclick=freeze;$("finalize-button").onclick=finalize;
  $("download-submission").onclick=()=>{if(state.delivery&&state.frozen)download(state.delivery.csv,"submission.csv","text/csv;charset=utf-8");};
  $("download-log").onclick=exportLog;
  $("download-validation").onclick=()=>{const r=currentResult();if(!r)return;const lines=r.validation.map(v=>[v.id,v.group,...v.y,...v.p,v.p[1]].join(","));download("ID,age_tier,willingness_score,outcome_v1,outcome_v2,p_willingness,p_v1,p_v2,p_fairness\r\n"+lines.join("\r\n")+"\r\n",`${r.id}_验证预测.csv`,"text/csv;charset=utf-8");};
  $("reset").onclick=reset;$("cancel").onclick=cancel;addEventListener("hashchange",selectStep);
}
async function start() {
  try{
    if(!DATA)throw new Error("未找到同目录 vaccine-data.js；请保留完整互动文件夹。");
    bind();renderData();renderHistory();renderLearning();selectStep();syncControls();
    await initWorker();state.ready=true;status("本章完整数据已载入","可以从第 1 步开始，所有计算都在本机完成。");syncControls();
  }catch(e){status("实验台未能启动",e.message);}
}
start();
