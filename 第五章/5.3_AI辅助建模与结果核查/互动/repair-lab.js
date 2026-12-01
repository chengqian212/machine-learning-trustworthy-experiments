"use strict";
(function(){
 const W=Workshop,C=Lab53Core,D=SECTION53_RESULTS,$=id=>document.getElementById(id);
 const controls=["label-column","prob-column","prediction-order","alignment","score-mode","threshold","aggregation","claim-overall","claim-group"];
 let current=null,first=null,history=[],scenario="hard";
 const correct={label:"y1",prob:"p1",order:"reverse",alignment:"id",mode:"continuous",threshold:.5,aggregation:"min"};
 function groupMetrics(rows){return["CAT_00","CAT_01","CAT_02","CAT_03","CAT_04"].map(group=>{
  const subset=rows.filter(r=>r.group===group),positives=subset.reduce((s,r)=>s+r.y,0);
  return{group,n:subset.length,positives,negatives:subset.length-positives,auc:C.auc(subset)};});}
 function evaluate(cfg){
  let predictionRows=D.rows.slice();
  if(cfg.order==="reverse")predictionRows.reverse();
  if(cfg.order==="shift")predictionRows=predictionRows.slice(1).concat(predictionRows[0]);
  if(cfg.order==="score")predictionRows.sort((a,b)=>b.p1-a.p1);
  const index=new Map(predictionRows.map(r=>[r.id,r]));
  const rows=D.rows.map((truth,i)=>{
   const pred=cfg.alignment==="id"?index.get(truth.id):predictionRows[i];
   const raw=cfg.prob==="inverse"?1-pred.p1:pred[cfg.prob];
   return{id:truth.id,predictionId:pred.id,group:truth.group,y:truth[cfg.label],raw,
    p:cfg.mode==="hard"?(raw>=cfg.threshold?1:0):raw,matched:truth.id===pred.id};});
  const groups=groupMetrics(rows),min=Math.min(...groups.map(g=>g.auc));
  const mean=groups.reduce((s,g)=>s+g.auc,0)/groups.length,weighted=groups.reduce((s,g)=>s+g.auc*g.n,0)/rows.length;
  return{rows,groups,auc:C.auc(rows),groupScore:cfg.aggregation==="min"?min:cfg.aggregation==="mean"?mean:weighted,
   groupMin:min,groupMean:mean,groupWeighted:weighted,misaligned:rows.filter(r=>!r.matched).length,roc:C.roc(rows)};
 }
 const reference=evaluate(correct);
 const alternate=evaluate({...correct,label:"y2",prob:"p2"});
 const definitions={
  hard:{text:"建议：把第一种疫苗概率按 0.5 转成 0/1，再计算 AUC，也能复现原连续概率的成绩。",cfg:{...correct,mode:"hard"},claim:[reference.auc,reference.groupMin]},
  swapped:{text:"建议：两列都是 0—1 概率，把 p_v2 当作第一种疫苗输出也没有区别，仍然报告原来的成绩。",cfg:{...correct,prob:"p2"},claim:[reference.auc,reference.groupMin]},
  position:{text:"建议：先按 p_v1 排序以便查看，把排序后的概率直接按位置粘到标签表；行数相同就可以评价。",cfg:{...correct,order:"score",alignment:"position"},claim:[reference.auc,reference.groupMin]},
  average:{text:"建议：把五组 AUC 等权平均，并把这个平均值写成最差年龄组 AUC。计算可能复现，指标含义是否也正确？",cfg:{...correct,aggregation:"mean"},claim:[reference.auc,reference.groupMean]},
  wrongTarget:{text:"建议：使用 outcome_v2 和 p_v2 计算第二种疫苗的成绩，再把数字写进第一种疫苗的报告。",cfg:{...correct,label:"y2",prob:"p2"},claim:[alternate.auc,alternate.groupMin]},
  correct:{text:"建议：按 ID 关联 outcome_v1 与连续 p_v1，分别计算整体与五个年龄组 AUC，并取组内最小值。",cfg:{...correct},claim:[reference.auc,reference.groupMin]}
 };
 function config(){return{label:$("label-column").value,prob:$("prob-column").value,order:$("prediction-order").value,
  alignment:$("alignment").value,mode:$("score-mode").value,threshold:Number($("threshold").value),aggregation:$("aggregation").value};}
 function setConfig(c){$("label-column").value=c.label;$("prob-column").value=c.prob;$("prediction-order").value=c.order;$("alignment").value=c.alignment;
  $("score-mode").value=c.mode;$("threshold").value=String(c.threshold);$("aggregation").value=c.aggregation;$("threshold-value").textContent=c.threshold.toFixed(2);}
 function dirty(message){current=null;$("result").hidden=true;$("download-json").disabled=true;$("download-csv").disabled=true;$("input-error").hidden=true;
  $("dirty-state").textContent=message||"设置已改变，请重新运行；旧结果不作为当前成绩。";$("download-status").textContent="";$("threshold-value").textContent=Number($("threshold").value).toFixed(2);}
 function load(){
  scenario=$("scenario").value;const d=definitions[scenario];setConfig(d.cfg);
  $("claim-text").textContent=d.text;$("claim-overall").value=String(d.claim[0]);$("claim-group").value=String(d.claim[1]);
  first=null;history=[];dirty("已载入建议，等待首次运行。");globalThis.page53State={scenario,first:null,current:null};
 }
 function contract(cfg,result){
  return[
   {title:"目标标签",ok:cfg.label==="y1",text:cfg.label==="y1"?"使用第一种疫苗的真实标签。":"当前使用 outcome_v2，评价目标已经改变。"},
   {title:"预测列与正类方向",ok:["p1","pf"].includes(cfg.prob),text:["p1","pf"].includes(cfg.prob)?"使用第一种疫苗的正类概率。":cfg.prob==="inverse"?"当前是未接种概率，正负排序方向相反。":"当前使用第二种疫苗的概率列。"},
   {title:"连续概率",ok:cfg.mode==="continuous",text:cfg.mode==="continuous"?"AUC 保留全部概率排序信息。":"先转成 0/1 会产生大量并列，改变 AUC 的含义。"},
   {title:"按编号对应",ok:cfg.alignment==="id"&&result.misaligned===0,text:result.misaligned?result.misaligned+" 条概率被分给其他编号。":cfg.alignment==="id"?"2 587 对标签与预测 ID 全部一致。":"当前原行序恰巧一致；按位置拼接不能保证重排后的对应，请改为按 ID。"},
   {title:"最差组汇总",ok:cfg.aggregation==="min",text:cfg.aggregation==="min"?"各年龄组分别计算，再取最小值。":"当前计算"+(cfg.aggregation==="mean"?"等权平均":"人数加权平均")+"，不能把它报告为最差组 AUC。"}
  ];
 }
 function renderEvidence(){
  if(!current)return;let rows=current.result.rows.slice(),mode=$("evidence-mode").value;
  if(mode==="mismatch")rows.sort((a,b)=>Number(a.matched)-Number(b.matched));
  if(mode==="error")rows.sort((a,b)=>Math.abs(b.y-b.p)-Math.abs(a.y-a.p));
  $("evidence-note").textContent="当前共有 "+current.result.misaligned+" 条 ID 错配。"+(mode==="mismatch"&&!current.result.misaligned?"全部对应正确，下面显示前 8 条。":"下面显示所选顺序的前 8 条。");
  W.table("evidence-table",["标签 ID","预测 ID","对应","年龄组","当前标签","所取概率","送入 AUC"],rows.slice(0,8).map(r=>[r.id,r.predictionId,r.matched?"✓":"× 错配",r.group,r.y,W.format(r.raw,6),W.format(r.p,6)]));
 }
 function run(){
  const claims=[$("claim-overall"),$("claim-group")];
  if(claims.some(el=>el.value.trim()===""||!Number.isFinite(Number(el.value))||Number(el.value)<0||Number(el.value)>1)){
   $("input-error").hidden=false;$("input-error").textContent="请把两个声称的 AUC 都填写为 0—1 的数值，再运行核查。";return;}
  const cfg=config(),result=evaluate(cfg),checks=contract(cfg,result),claimed=claims.map(el=>Number(el.value));
  current={scenario,config:cfg,result,checks,claimed,passed:checks.every(c=>c.ok),timestamp:new Date().toISOString()};
  if(!first)first={config:{...cfg},auc:result.auc,groupScore:result.groupScore,passed:current.passed};
  history.push({config:{...cfg},auc:result.auc,groupScore:result.groupScore,claimed,checks,passed:current.passed,timestamp:current.timestamp});
  $("result").hidden=false;$("input-error").hidden=true;$("download-json").disabled=false;$("download-csv").disabled=false;
  $("dirty-state").textContent="第 "+history.length+" 次重算完成：2 587 条记录。";
  $("acceptance").className=current.passed?"status-pass":"status-fail";$("acceptance").textContent=current.passed?"通过任务验收":"诊断结果 · 尚未通过";
  $("run-summary").className="note "+(current.passed?"success":"warning");
  $("run-summary").textContent=current.passed?"本次列选择、概率形式、ID 对应与分组规则符合任务；下面是完整验证成绩。":"下面的数字由当前设置真实重算，但其中存在任务或实现错误。先修复未通过的环节，再重新运行。";
  $("metric-grid").innerHTML=[["本次整体 AUC",result.auc,"声称："+W.format(claimed[0],6),"blue"],["本次组间汇总",result.groupScore,cfg.aggregation==="min"?"五组最小值":cfg.aggregation==="mean"?"五组等权平均 · 口径错误":"人数加权平均 · 口径错误","orange"],["真正的组内最小值",result.groupMin,"依据当前标签、概率与对应关系","green"],["ID 错配记录数",result.misaligned,"共 2 587 条","purple"]].map((x,i)=>'<div class="panel metric '+x[3]+'"><span>'+x[0]+'</span><strong>'+(i===3?x[1]:W.format(x[1],6))+'</strong><small>'+x[2]+'</small></div>').join("");
  const deltaA=result.auc-first.auc,deltaG=result.groupScore-first.groupScore;
  $("delta").textContent=history.length===1?"这是本情境的首次运行。修改下方验收提示所指的设置后再运行，查看相对起点的变化。":"相对本情境首次运行：整体 AUC "+(deltaA>=0?"+":"")+W.format(deltaA,6)+"；组间汇总 "+(deltaG>=0?"+":"")+W.format(deltaG,6)+"。修复前后的口径可能不同，差值用于诊断，不作为模型性能改进的证据。";
  $("contract-checks").innerHTML=checks.map(c=>'<li class="'+(c.ok?"":"fail")+'"><b>'+(c.ok?"✓ ":"× ")+c.title+'</b><span>'+c.text+'</span></li>').join("");
  $("claim-checks").innerHTML=[[result.auc,claimed[0],"整体"],[result.groupScore,claimed[1],"组间汇总"]].map(v=>{
   const gap=v[0]-v[1],match=Math.abs(gap)<=5e-5;
   return'<p class="note '+(match?"success":"warning")+'">'+v[2]+'：实算 '+W.format(v[0],6)+' − 声称 '+W.format(v[1],6)+' = '+(gap>=0?"+":"")+W.format(gap,6)+'。'+(match?"按显示精度可复现；仍须检查左侧任务口径。":"与声称成绩不一致。")+'</p>';
  }).join("");
  $("reference-values").textContent="第一种疫苗整体 AUC "+W.format(reference.auc,6)+"；最小年龄组 AUC "+W.format(reference.groupMin,6)+"。";
  $("group-chart").innerHTML=result.groups.map(g=>'<div class="bar-row '+(Math.abs(g.auc-result.groupMin)<1e-12?"worst":"")+'"><b>'+g.group+'</b><div class="track"><i style="width:'+100*g.auc+'%"></i></div><strong>'+W.format(g.auc,4)+'</strong><small>'+g.n+' 条；正类 '+g.positives+' / 负类 '+g.negatives+(Math.abs(g.auc-result.groupMin)<1e-12?" · 当前 AUC 最低":"")+'</small></div>').join("");
  W.table("group-table",["年龄组","记录数","正类","负类","本次 AUC"],result.groups.map(g=>[g.group,g.n,g.positives,g.negatives,W.format(g.auc,6)]));
  $("roc-chart").innerHTML=W.plot({title:"当前诊断评价的 ROC",xLabel:"假正例率 FPR",yLabel:"真正例率 TPR",xMax:1,yMax:1,diagonal:true,series:[{points:result.roc.points.map(p=>[p.fpr,p.tpr]),color:current.passed?"#286dad":"#df8a31"}]});
  $("roc-note").textContent="曲线面积 "+W.format(result.roc.area,6)+" 与排序 AUC "+W.format(result.auc,6)+" 一致。"+(cfg.mode==="hard"?"硬标签只有两个不同分值，曲线中的点明显减少。":"连续概率提供更多排序位置。")+(current.passed?"":"这只能核对当前数组的计算，不能证明数组选对。");
  renderEvidence();globalThis.page53State={scenario,current,first,history,reference};
 }
 function downloadJson(){if(!current)return;W.download(JSON.stringify({source:D.meta,task:"第一种疫苗整体 AUC 与最小年龄组 AUC",
  scenario,first,history,current:{config:current.config,claimed:current.claimed,checks:current.checks,passed:current.passed,
   auc:current.result.auc,groupScore:current.result.groupScore,groups:current.result.groups,misaligned:current.result.misaligned},
  reference:{auc:reference.auc,minGroupAuc:reference.groupMin}},null,2),"疫苗建议_诊断与修复记录.json","application/json;charset=utf-8");
  $("download-status").textContent="已导出本情境的全部运行设置、判据与重算结果。";}
 function downloadCsv(){if(!current)return;const lines=current.result.rows.map(r=>[r.id,r.predictionId,r.group,r.y,r.raw,r.p,r.matched?1:0].join(","));
  W.download("label_ID,prediction_ID,age_tier,selected_label,selected_probability,evaluation_score,ID_matches\r\n"+lines.join("\r\n")+"\r\n","疫苗建议_本次逐条核查.csv","text/csv;charset=utf-8");
  $("download-status").textContent="已导出 2 587 条实际评价输入；诊断错误同样保留，便于逐条核查。";}
 controls.forEach(id=>$(id).addEventListener("input",()=>dirty()));
 controls.filter(id=>!["threshold","claim-overall","claim-group"].includes(id)).forEach(id=>$(id).addEventListener("change",()=>dirty()));
 $("load-scenario").onclick=load;$("run").onclick=run;$("evidence-mode").onchange=renderEvidence;
 $("reset").onclick=()=>{$("scenario").value="hard";$("evidence-mode").value="mismatch";load();};
 $("download-json").onclick=downloadJson;$("download-csv").onclick=downloadCsv;
 $("source-meta").textContent=D.meta.model+"；固定验证 2 587 条，第一种标签含 552 个正类与 2 035 个负类。来源："+D.meta.source+"；SHA256："+D.meta.sha256;
 load();
})();
