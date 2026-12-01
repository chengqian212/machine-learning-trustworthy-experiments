/* 5.2 两个可操作课堂实验。结果只来自 VaccineRuntime 的本次训练。 */
(() => {
"use strict";
const $=id=>document.getElementById(id),W=Workshop,esc=W.escape;
const isAB=document.body.dataset.workshop==="comparison";
const metricNames={mae:"意愿 MAE ↓",auc1:"第一种疫苗 AUC ↑",auc2:"第二种疫苗 AUC ↑",minGroupAuc:"最小年龄组 AUC ↑"};
const keys=Object.keys(metricNames),colors=["#286dad","#df8a31","#288d7d","#8263b1"];
const configNames={model:"模型",impute:"数值缺失填补",missingIndicator:"缺失标记",epochs:"训练轮数",regularization:"正则化系数",keepAttitudes:"六项态度",keepRecommendations:"两项推荐"};
const variantNames=isAB?["A","B"]:["完整","去态度","去推荐","两组都去"];
const validator=VaccineRuntime(),base={...W.defaults,epochs:80};
const state={ready:false,busy:false,plan:null,active:null,history:[],generation:0,batchIndex:0,trainingCalls:0};
const initialTexts={hypothesis:$("hypothesis").value,criterion:$("criterion").value};
const fmt=(v,d=4)=>W.format(v,d);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function status(text){$("status").textContent=text;}
function renderConfig(prefix,title,withBlocks=true){
 return `<div class="config-panel"><h3>${esc(title)}</h3><div class="config-fields">
 <label class="field">模型<select id="${prefix}-model" data-config><option value="linear">线性回归 + 两个逻辑回归</option><option value="constant">常量参照：中位数 + 类别比例</option></select></label>
 <label class="field">数值缺失填补<select id="${prefix}-impute" data-config><option value="median">仅训练部分的中位数</option><option value="zero">零填补</option></select></label>
 <label class="field">训练轮数（1–400）<input id="${prefix}-epochs" type="number" min="1" max="400" step="1" value="80" data-config></label>
 <label class="field">正则化系数（0–1）<input id="${prefix}-regularization" type="number" min="0" max="1" step="any" value="0.001" data-config></label></div>
 <label class="check"><input id="${prefix}-missing" type="checkbox" checked data-config>增加数值字段的缺失标记</label>
 ${withBlocks?`<label class="check"><input id="${prefix}-attitudes" type="checkbox" checked data-config>保留六项态度 A</label><label class="check"><input id="${prefix}-recommendations" type="checkbox" checked data-config>保留两项推荐 R</label>`:""}
 <p id="${prefix}-summary" class="budget-note"></p></div>`;
}
$("config-panels").innerHTML=isAB?renderConfig("a","配置 A")+renderConfig("b","配置 B"):renderConfig("shared","四格共同设置",false);
function applyConfig(prefix,c){
 $(prefix+"-model").value=c.model;$(prefix+"-impute").value=c.impute;
 $(prefix+"-epochs").value=c.epochs;$(prefix+"-regularization").value=c.regularization;
 $(prefix+"-missing").checked=c.missingIndicator;
 if($(prefix+"-attitudes")){$(prefix+"-attitudes").checked=c.keepAttitudes;$(prefix+"-recommendations").checked=c.keepRecommendations;}
}
function setDefaults(){
 if(isAB){applyConfig("a",{...base,model:"constant"});applyConfig("b",base);}else applyConfig("shared",base);
 $("hypothesis").value=initialTexts.hypothesis;$("criterion").value=initialTexts.criterion;
 if(isAB)$("curve-target").value="0";
 else{$("metric").value="mae";$("effect-block").value="A";$("effect-background").value="keep";}
}
setDefaults();
function readConfig(prefix){
 const ep=$(prefix+"-epochs"),reg=$(prefix+"-regularization");
 if(!ep.value.trim()||!reg.value.trim()||!ep.checkValidity()||!reg.checkValidity())throw new Error("训练轮数应为 1–400 的整数，正则化系数应为 0–1 的有限数值；两项都不能留空。");
 return validator.normalizeConfig({model:$(prefix+"-model").value,impute:$(prefix+"-impute").value,
  epochs:Number(ep.value),regularization:Number(reg.value),missingIndicator:$(prefix+"-missing").checked,
  keepAttitudes:$(prefix+"-attitudes")?$(prefix+"-attitudes").checked:true,
  keepRecommendations:$(prefix+"-recommendations")?$(prefix+"-recommendations").checked:true});
}
function readDraft(){
 const hypothesis=$("hypothesis").value.trim(),criterion=$("criterion").value.trim();
 let configs;if(isAB)configs=[readConfig("a"),readConfig("b")];
 else{const c=readConfig("shared");configs=[[true,true],[false,true],[true,false],[false,false]].map(([a,r])=>({...c,keepAttitudes:a,keepRecommendations:r}));}
 return {hypothesis,criterion,configs};
}
function difference(configs){return Object.keys(configNames).filter(k=>configs[0][k]!==configs[1][k]);}
function displayConfig(key,value){return typeof value==="boolean"?(value?"保留 / 开启":"移除 / 关闭"):key==="model"?(value==="linear"?"线性方案":"常量参照"):key==="impute"?(value==="median"?"训练中位数":"零"):String(value);}
function drawDesign(){
 try{
  const d=readDraft();
  Chapter5Visuals.design(d.configs,isAB);
  (isAB?["a","b"]:["shared"]).forEach((prefix,i)=>{
   const c=d.configs[i];$(prefix+"-summary").textContent=`${27+(c.keepAttitudes?6:0)+(c.keepRecommendations?2:0)} 个原始字段。`+(c.model==="constant"?"常量预测不使用字段、轮数或正则化；这些设置仍记录在计划中。":`${c.epochs} 轮；权重惩罚 ${c.regularization}。`);
  });
  if(isAB){
   const diff=difference(d.configs),count=diff.length;
   $("changes").dataset.count=count;$("changes").className="note "+(count>1?"warning":"success");
   $("changes").textContent=count===0?"主动改动 0 项：两个配置相同。本次可用于检查复现，不能检验改进因素。":count===1?`主动改动 1 项：${configNames[diff[0]]}。相同划分下可检验这一项配置变化。`:`主动改动 ${count} 项：${diff.map(k=>configNames[k]).join("、")}。可以比较两套方案，但不能把差值单独归因于某一项。`;
   const rows=Object.keys(configNames).map(k=>[configNames[k],displayConfig(k,d.configs[0][k]),displayConfig(k,d.configs[1][k]),diff.includes(k)?"改变":"固定"]);
   table("config-diff",["条件","A","B","对照状态"],rows);
   $("config-diff").querySelectorAll("tbody tr").forEach((tr,i)=>tr.classList.toggle("changed",diff.includes(Object.keys(configNames)[i])));
  }
 }catch(e){if(isAB){$("changes").className="note warning";$("changes").textContent=e.message;$("changes").dataset.count="invalid";}status(e.message);}
}
function invalidate(){
 if(state.busy)return;
 state.plan=null;state.active=null;$("results").hidden=true;$("plan-status").textContent="内容或配置已改变，请先重新保存假设与计划。";
 $("stale").hidden=!state.history.length;
 if(state.history.length)$("stale").textContent="当前计划已改变。旧配置的结果已隐藏，完整证据仍在实验日志中；请为当前配置重新训练。";
 status("配置或假设已改变。请先保存当前计划，再运行对应的实验。");
 if(!isAB)markSteps([],"设置已改变，需保存后重新运行四格。");
 drawDesign();sync();
}
function sync(){
 let draftOK=false;try{draftOK=!!state.plan&&same(readDraft(),state.plan.draft);}catch(e){}
 document.querySelectorAll("[data-config],#hypothesis,#criterion,#copy-a").forEach(e=>e.disabled=state.busy||!state.ready);
 $("save-plan").disabled=state.busy||!state.ready;$("run").disabled=state.busy||!state.ready||!draftOK;
 $("cancel").disabled=!state.busy;$("download-log").disabled=state.busy||!state.history.length;
 $("download-metrics").disabled=state.busy||!state.active;$("download-predictions").disabled=state.busy||!state.active;
 document.querySelectorAll("#metric,#effect-block,#effect-background,#curve-target").forEach(e=>e.disabled=state.busy||!state.active);
}
function markSteps(steps,text){
 if(isAB)return;
 document.querySelectorAll("#algorithm li").forEach(e=>{const step=Number(e.dataset.step);e.classList.toggle("active",steps.includes(step));e.classList.toggle("done",steps.length&&step<Math.min(...steps));});
 $("algorithm-status").textContent=text;
}
function onProgress(p){
 if(!state.busy)return;
 const n=isAB?2:4,label=variantNames[state.batchIndex],frac=p.phase==="complete"?1:p.phase==="preprocessing"?0:(p.epoch||0)/Math.max(1,p.total||1);
 $("progress").value=100*(state.batchIndex+frac)/n;
 const phase=p.phase==="preprocessing"?"重新拟合训练部分的处理规则":p.phase==="complete"?"计算验证指标":"重新训练三个目标";
 $("progress-label").textContent=`${state.batchIndex+1} / ${n} · ${label}：${phase}${p.total?`，${p.epoch} / ${p.total} 轮`:"（常量参照）"}`;
 if(!isAB)markSteps(p.phase==="preprocessing"?[4,5,7]:p.phase==="complete"?[9,10]:[6,8],`${label}：${phase}。相同验证编号保持不变。`);
}
const runner=W.createRunner(onProgress);
runner.ready.then(info=>{
 if(state.generation!==0)return;
 state.ready=true;const d=globalThis.VACCINE_DATA;
 $("data-counts").textContent=`完整数据：${d.train.length.toLocaleString()} 条有标签记录；固定 ${d.split.filter(x=>x==="train").length.toLocaleString()} 条训练、${d.split.filter(x=>x==="validation").length.toLocaleString()} 条验证。无标签 Test 不参与本页训练或评价。`;
 status("数据已就绪。先检查配置、填写假设并保存计划，再运行真实训练。");drawDesign();sync();
}).catch(e=>status("初始化失败："+e.message));
function savePlan(){
 try{const draft=readDraft();if(!draft.hypothesis||!draft.criterion)throw new Error("请先填写实验假设和判断依据，两项都不能留空。");
  state.plan={draft,savedAt:new Date().toISOString()};state.active=null;$("results").hidden=true;
  $("plan-status").textContent=`计划已保存：${new Date(state.plan.savedAt).toLocaleString("zh-CN")}。${isAB?`主动改动 ${difference(draft.configs).length} 项。`:"四格共用处理方法、训练配置及固定划分。"}`;
  status("计划已保存，可以开始训练。修改计划后必须重新保存。");if(!isAB)markSteps([1,2,3],"输入、共同条件与四格安排已记录；尚未开始训练。");sync();
 }catch(e){state.plan=null;status(e.message);sync();}
}
function summarize(r){return {config:r.config,method:r.method,features:r.features,outputCount:r.outputCount,
 trainRows:r.trainRows,validationRows:r.validationRows,trainMetrics:r.trainMetrics,metrics:r.metrics,groups:r.groups,
 curve:r.curve,elapsedMs:r.elapsedMs,seed:r.seed,meta:r.meta,boundary:r.boundary};}
async function run(){
 if(state.busy||!state.plan)return;
 let draft;try{draft=readDraft();}catch(e){status(e.message);return;}
 if(!same(draft,state.plan.draft)){invalidate();return;}
 const generation=state.generation,plan=JSON.parse(JSON.stringify(state.plan)),results=[],startedAt=new Date().toISOString();
 state.busy=true;state.active=null;$("results").hidden=true;$("progress-wrap").hidden=false;$("progress").value=0;$("stale").hidden=true;sync();
 status(isAB?"依次训练 A 与 B。每一侧都新建处理流程与模型。":"依次重新训练四个字段组合；全部完成后才能比较条件贡献。");
 try{
  for(let i=0;i<plan.draft.configs.length;i++){
   if(generation!==state.generation)return;state.batchIndex=i;state.trainingCalls++;
   const r=await runner.call("train",plan.draft.configs[i]);if(generation!==state.generation)return;
   if(r.trainRows!==10347||r.validationRows!==2587)throw new Error("训练或验证记录数不符合本章固定划分。");
   if(results.length&&r.validation.some((v,j)=>v.id!==results[0].validation[j].id||v.y.some((y,k)=>y!==results[0].validation[j].y[k])))throw new Error("各版本验证编号或真实标签未对齐。");
   results.push(r);
  }
  const entry={id:`E${String(state.history.length+1).padStart(3,"0")}`,kind:isAB?"A/B 受控对照":"四格消融",plan,startedAt,completedAt:new Date().toISOString(),results};
  state.history.push(entry);state.active=entry;$("results").hidden=false;$("progress").value=100;
  renderResults();renderHistory();status(`${entry.id} 已完成：${results.length} 个版本分别真实训练，验证编号与标签已逐条对齐。`);
  if(!isAB)markSteps([11,12],"四个版本均已重新训练；现在可以切换指标和背景计算条件贡献，或下载证据。");
 }catch(e){if(generation===state.generation)status("本次运行未完成："+e.message+"。未将不完整结果用于比较。");}
 finally{if(generation===state.generation){state.busy=false;$("progress-wrap").hidden=true;sync();}}
}
function table(el,heads,rows){const wrapper=$(el);wrapper.innerHTML="<table></table>";W.table(wrapper.firstElementChild,heads,rows);}
function renderResults(){
 const e=state.active;if(!e)return;const rs=e.results;
 $("result-context").textContent=`${e.id} · ${rs[0].trainRows.toLocaleString()} 条训练 / ${rs[0].validationRows.toLocaleString()} 条验证；${rs.map((r,i)=>`${variantNames[i]}：${r.features.length} 原字段 → ${r.outputCount} 编码列`).join("；")}。所有数字均来自本次运行。`;
 if(isAB)renderAB(rs,e);else renderAblation(rs);
}
function renderAB(rs,e){
 const diff=difference(e.plan.draft.configs),improvements=keys.filter(k=>k==="mae"?rs[1].metrics[k]<rs[0].metrics[k]:rs[1].metrics[k]>rs[0].metrics[k]);
 let conclusion=diff.length===0?"两侧配置相同：本次检验复现，差值不能解释为某项改进。":diff.length===1?`唯一声明改动为${configNames[diff[0]]}；结论仅限这批数据和这两套配置。`:`本次同时改变 ${diff.length} 项，只能比较整体方案，不能把差值归因于其中一个因素。`;
 conclusion+=` B 在 ${improvements.length} / 4 项指标上改善；其余指标与组别结果应一起解释。`;
 if(rs.every(r=>r.config.model==="constant"))conclusion+=" 两侧均为常量参照，不使用输入字段预测；即使处理列发生变化，三个预测常量也相同。";
 $("result-conclusion").textContent=conclusion;$("result-conclusion").className="note "+(diff.length>1?"warning":"success");
 table("metrics-table",["指标","A 实测","B 实测","B − A","B 相对 A"],keys.map(k=>{
  const a=rs[0].metrics[k],b=rs[1].metrics[k],d=b-a;
  return [metricNames[k],fmt(a,6),fmt(b,6),signed(d),Math.abs(d)<1e-12?"相同":(k==="mae"?d<0:d>0)?"改善":"退步"];
 }));
 table("groups-table",["年龄组 / 记录数","A AUC","B AUC","B − A"],rs[0].groups.map((g,i)=>[`${g.group} / ${g.n}`,fmt(g.auc),fmt(rs[1].groups[i].auc),signed(rs[1].groups[i].auc-g.auc)]));
 table("predictions-table",["编号","真实意愿","A 预测","B 预测"],rs[0].validation.slice(0,5).map((r,i)=>[r.id,fmt(r.y[0]),fmt(r.p[0]),fmt(rs[1].validation[i].p[0])]));
 renderCurve();
}
function renderCurve(){
 if(!state.active)return;const target=Number($("curve-target").value),rs=state.active.results;
 const series=rs.map((r,i)=>({points:r.curve.filter(p=>p.validation).map(p=>[p.epoch,p.validation[target]]),color:colors[i]}));
 const points=series.flatMap(s=>s.points),xMax=Math.max(1,...points.map(p=>p[0])),yMax=Math.max(.001,...points.map(p=>p[1]))*1.08;
 $("learning-chart").innerHTML=W.plot({title:["意愿验证 MSE","第一种疫苗验证交叉熵","第二种疫苗验证交叉熵"][target],xLabel:"训练轮数",yLabel:target===0?"MSE":"交叉熵",series,xMax,yMax});
}
function signed(x,d=6){return (x>=0?"+":"")+fmt(x,d);}
function effect(rs,metric,block,background){
 const pair=block==="A"?(background==="keep"?[0,1]:[2,3]):(background==="keep"?[0,2]:[1,3]);
 const kept=rs[pair[0]].metrics[metric],removed=rs[pair[1]].metrics[metric];
 return {metric,block,background,keptIndex:pair[0],removedIndex:pair[1],kept,removed,cost:metric==="mae"?removed-kept:kept-removed};
}
function renderAblation(rs){
 const cost=rs[1].metrics.mae-rs[0].metrics.mae;
 table("pair-table",["意愿预测版本","原始字段数","验证 MAE"],[["完整",rs[0].features.length,fmt(rs[0].metrics.mae,6)],["去态度",rs[1].features.length,fmt(rs[1].metrics.mae,6)]]);
 $("pair-calculation").textContent=`推荐保持存在时，态度的删除代价 = ${fmt(rs[1].metrics.mae,6)} − ${fmt(rs[0].metrics.mae,6)} = ${signed(cost)}。${contributionInterpretation(cost,cost,cost).outcome}。再展开四格，比较另一种背景。`;

 $("version-results").innerHTML=rs.map((r,i)=>`<div class="version-card"><b>${variantNames[i]}</b><strong>${r.features.length} 字段</strong><span>${r.outputCount} 编码列</span><span>${esc(r.config.model==="constant"?"常量参照":r.config.epochs+" 轮线性方案")}</span><span>用时 ${fmt(r.elapsedMs/1000,2)} 秒</span></div>`).join("");
 table("metrics-table",["实测指标",...variantNames],keys.map(k=>[metricNames[k],...rs.map(r=>fmt(r.metrics[k],6))]));
 table("groups-table",["年龄组 / 正类 / 负类",...variantNames],rs[0].groups.map((g,i)=>[`${g.group} / ${g.positives} / ${g.negatives}`,...rs.map(r=>fmt(r.groups[i].auc,4))]));
 $("groups-table").querySelectorAll("tbody tr").forEach((tr,i)=>{rs.forEach((r,j)=>{if(Math.abs(r.groups[i].auc-r.metrics.minGroupAuc)<1e-12)tr.children[j+1]?.classList.add("worst");});});
 renderEffects();
}
function barChart(values,metric){
 const max=metric==="mae"?Math.max(.1,...values)*1.1:1;
 return `<p class="caption">${esc(metricNames[metric])} · 条形统一从 0 开始，右端尺度为 ${fmt(max,3)}。</p>${values.map((v,i)=>`<div class="bar-row52"><span>${variantNames[i]}</span><div class="bar-track52"><i style="width:${100*v/max}%;background:${colors[i]}"></i></div><b>${fmt(v,6)}</b></div>`).join("")}`;
}
function contributionInterpretation(cost, firstCost, secondCost){
 const tolerance=1e-12*Math.max(1,Math.abs(cost),Math.abs(firstCost),Math.abs(secondCost));
 const gap=firstCost-secondCost;
 const outcome=Math.abs(cost)<=tolerance?"该项指标在数值容差内没有变化":cost>0?"移除该组后退步，支持它在当前背景下有预测价值":"移除该组后该项指标改善，应结合其他指标检查，而非自动认定该组无用";
 const comparison=Math.abs(gap)<=tolerance?"当前实验未观察到该指标上的背景依赖":gap>0?"保留另一组时的删除代价更大，两种背景下的作用不同":"移除另一组时的删除代价更大，两种背景下的作用不同";
 return {outcome,comparison,gap,tolerance};
}
function renderEffects(){
 if(!state.active)return;const rs=state.active.results,metric=$("metric").value,block=$("effect-block").value,bg=$("effect-background").value,other=block==="A"?"推荐":"态度";
 $("metrics-table").querySelectorAll("tbody tr").forEach((tr,i)=>tr.classList.toggle("metric-focus",keys[i]===metric));
 $("effect-chart").innerHTML=barChart(rs.map(r=>r.metrics[metric]),metric);
 const effects=["keep","drop"].map(background=>effect(rs,metric,block,background));
 $("effect-cards").innerHTML=effects.map(v=>`<div class="effect-card ${v.background===bg?"selected":""}"><b>${v.background==="keep"?"保留":"移除"}${other}时，删除${block==="A"?"态度":"推荐"}</b><strong>${signed(v.cost)}</strong><span>${variantNames[v.keptIndex]} → ${variantNames[v.removedIndex]}</span></div>`).join("");
 const e=effects.find(v=>v.background===bg),first=metric==="mae"?e.removed:e.kept,second=metric==="mae"?e.kept:e.removed;
 $("effect-detail").textContent=`删除代价 = ${metric==="mae"?"删除后 MAE − 保留时 MAE":"保留时 AUC − 删除后 AUC"} = ${fmt(first,6)} − ${fmt(second,6)} = ${signed(e.cost)}（按完整精度计算）`;
 const message=contributionInterpretation(e.cost,effects[0].cost,effects[1].cost);
 $("effect-interpretation").textContent=`${message.outcome}。保留另一组与移除另一组时的删除代价之差为 ${signed(message.gap)}；${message.comparison}。计算使用未舍入值，差异不能直接当作现实干预的因果效果。`;
 $("effect-detail").dataset.cost=e.cost;$("effect-detail").dataset.metric=metric;$("effect-detail").dataset.block=block;$("effect-detail").dataset.background=bg;
}
function renderHistory(){
 $("history").textContent=state.history.length?state.history.map(e=>`${e.id} · ${new Date(e.completedAt).toLocaleTimeString("zh-CN")} · ${e.results.length} 个版本已完成 · ${e.plan.draft.hypothesis}`).join("\n"):"还没有完成的实验。";
 $("history").style.whiteSpace="pre-line";
}
function csv(rows){return "\ufeff"+rows.map(row=>row.map(v=>{let s=String(v??"");if(typeof v==="string"&&/^[=+@-]/.test(s))s="'"+s;return /[\",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}).join(",")).join("\r\n")+"\r\n";}
function downloadMetrics(){
 const e=state.active;if(!e)return;let rows;
 if(isAB){rows=[["实验","指标","A","B","B-A","主动改动项数","假设","判据"],...keys.map(k=>[e.id,k,e.results[0].metrics[k],e.results[1].metrics[k],e.results[1].metrics[k]-e.results[0].metrics[k],difference(e.plan.draft.configs).length,e.plan.draft.hypothesis,e.plan.draft.criterion])];}
 else{rows=[["记录类型","实验","指标","版本或字段组","背景","保留值","删除值","删除代价或指标值","假设","判据"]];
  for(const k of keys){e.results.forEach((r,i)=>rows.push(["版本指标",e.id,k,variantNames[i],"", "","",r.metrics[k],e.plan.draft.hypothesis,e.plan.draft.criterion]));
   for(const block of ["A","R"])for(const bg of ["keep","drop"]){const v=effect(e.results,k,block,bg);rows.push(["条件贡献",e.id,k,block,bg,v.kept,v.removed,v.cost,e.plan.draft.hypothesis,e.plan.draft.criterion]);}}
 }
 W.download(csv(rows),`${isAB?"单因素对照":"四格消融"}_${e.id}_指标.csv`,"text/csv;charset=utf-8");
}
function downloadPredictions(){
 const e=state.active;if(!e)return;const heads=["ID","age_tier","true_willingness","true_v1","true_v2",...variantNames.flatMap(n=>[n+"_willingness",n+"_p_v1",n+"_p_v2"])];
 const rows=[heads,...e.results[0].validation.map((r,i)=>[r.id,r.group,...r.y,...e.results.flatMap(v=>v.validation[i].p)])];
 W.download(csv(rows),`${isAB?"单因素对照":"四格消融"}_${e.id}_验证预测.csv`,"text/csv;charset=utf-8");
}
function downloadLog(){
 const experiments=state.history.map(e=>({id:e.id,kind:e.kind,plan:e.plan,startedAt:e.startedAt,completedAt:e.completedAt,
  changedKeys:isAB?difference(e.plan.draft.configs):["keepAttitudes","keepRecommendations"],results:e.results.map(summarize),
  conditionalEffects:isAB?null:keys.flatMap(k=>["A","R"].flatMap(b=>["keep","drop"].map(bg=>effect(e.results,k,b,bg))))}));
 W.download(JSON.stringify({scope:"本章完整疫苗数据，固定训练/验证；浏览器求解器结果与正文森林分开",dataMeta:globalThis.VACCINE_DATA.meta,exportedAt:new Date().toISOString(),experiments},null,2),`${isAB?"单因素对照":"四格消融"}_实验日志.json`,"application/json;charset=utf-8");
}
async function stop(reset=false){
 state.generation++;state.busy=false;state.ready=false;state.active=null;$("results").hidden=true;$("progress-wrap").hidden=true;
 if(reset){state.plan=null;state.history=[];state.trainingCalls=0;setDefaults();renderHistory();$("stale").hidden=true;$("plan-status").textContent="尚未保存计划。";drawDesign();}
 else{if(!isAB)markSteps([],"本次运行已停止；未生成不完整的四格结论。");status("正在停止计算并重新准备数据……");}
 sync();
 try{await runner.cancel();state.ready=true;status(reset?"练习已重置。请重新保存假设与配置。":"本次运行已停止；部分结果没有用于比较。可以按已保存计划重新运行。");if(reset&&!isAB)markSteps([],"尚未运行。蓝色表示当前执行阶段；全部完成后才生成四格结论。");}
 catch(e){status("重新初始化失败："+e.message);}sync();
}
document.querySelectorAll("[data-config],#hypothesis,#criterion").forEach(e=>e.addEventListener("input",invalidate));
$("save-plan").addEventListener("click",savePlan);$("run").addEventListener("click",run);
$("reset").addEventListener("click",()=>stop(true));$("cancel").addEventListener("click",()=>stop(false));
$("download-metrics").addEventListener("click",downloadMetrics);$("download-predictions").addEventListener("click",downloadPredictions);$("download-log").addEventListener("click",downloadLog);
if(isAB){$("copy-a").addEventListener("click",()=>{try{applyConfig("b",readConfig("a"));invalidate();}catch(e){status(e.message);}});$("curve-target").addEventListener("change",renderCurve);}
else for(const id of ["metric","effect-block","effect-background"])$(id).addEventListener("change",renderEffects);
window.addEventListener("beforeunload",()=>runner.dispose());
// Inspectable counters and current results support local reproducibility checks, never feed the calculations.
globalThis.VaccineWorkshop52={snapshot:()=>({ready:state.ready,busy:state.busy,planned:!!state.plan,trainingCalls:state.trainingCalls,history:state.history.length,active:state.active?{id:state.active.id,results:state.active.results.map(summarize)}:null})};
drawDesign();sync();
})();
