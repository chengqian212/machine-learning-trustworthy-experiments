'use strict';
const $=id=>document.getElementById(id),W=Workshop,D=CHAPTER5_DELIVERY,V=D.validation,engine=VaccineRuntime();
const labels=['意愿 MAE','疫苗 1 AUC','疫苗 2 AUC','最差组 AUC'];
const lower=D.references.lower,organizer=D.references.organizerBetter;
const keys=Object.keys(V.versions),cache=new Map();
let scoreRecord=null,scoreMode='actual',bias=0,residualRows=[],selectedIndex=null;
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
function actualMetrics(key){
  if(cache.has(key))return cache.get(key);
  const p=V.versions[key].p;
  const groups=[...new Set(V.groups)].map(g=>V.groups.map((name,i)=>name===g?i:-1).filter(i=>i>=0));
  const values=[mean(V.y.map((y,i)=>Math.abs(y[0]-p[i][0]))),engine.auc(V.y.map(y=>y[1]),p.map(r=>r[1])),engine.auc(V.y.map(y=>y[2]),p.map(r=>r[2])),Math.min(...groups.map(ix=>engine.auc(ix.map(i=>V.y[i][1]),ix.map(i=>p[i][1]))))];
  cache.set(key,values);return values;
}
function num(id){const s=$(id).value.trim();return s===''?NaN:Number(s);}
function chosenBetter(){
  return organizer.map((u,i)=>$('use-participant').checked?(i===0?Math.min(u,num('participant-'+i)):Math.max(u,num('participant-'+i))):u);
}
function normalized(m,u,i){
  const fraction=i===0?(lower[i]-m)/(lower[i]-u):(m-lower[i])/(u-lower[i]);
  return 100*Math.max(0,Math.min(1,fraction));
}
function loadMetrics(){
  const values=actualMetrics($('score-version').value);values.forEach((v,i)=>$('metric-'+i).value=String(v));
  scoreMode='actual';renderScores();
}
function renderScores(){
  const values=labels.map((_,i)=>num('metric-'+i)),participants=labels.map((_,i)=>num('participant-'+i)),use=$('use-participant').checked;
  const bad=values.some((v,i)=>!Number.isFinite(v)||v<0||v>(i===0?10:1))||(use&&participants.some((v,i)=>!Number.isFinite(v)||v<0||v>(i===0?10:1)));
  labels.forEach((_,i)=>$('participant-'+i).disabled=!use);
  $('score-origin').textContent=scoreMode==='actual'?'四项输入从 '+V.versions[$('score-version').value].name+' 的全部 2 587 条验证预测重新计算。参照设置可以继续改变。':'当前输入已被改动，显示的是换算练习；原模型的实测值不变。';
  if(bad){scoreRecord=null;$('score-result').hidden=true;$('score-status').className='status error';$('score-status').textContent='请填完整且有限的数值：MAE 在 0—10，AUC 在 0—1。无效输入不会沿用旧结果。';return;}
  $('score-result').hidden=false;$('score-status').className='status';
  const upper=chosenBetter(),scores=values.map((m,i)=>normalized(m,upper[i],i)),tasks=[scores[0],(scores[1]+scores[2])/2,scores[3]],final=mean(tasks);
  scoreRecord={mode:scoreMode,version:$('score-version').value,rawMetrics:values,worseReference:lower,organizerBetter:organizer,participantBetter:use?participants:null,usedBetter:upper,normalized:scores,tasks,final,wrongFourWayMean:mean(scores),sourceHashes:D.sourceHashes,scope:'固定参照与参赛者最佳输入的课堂换算，不是平台最终成绩'};
  $('score-bars').innerHTML=labels.map((label,i)=>'<div class="result-row"><span>'+label+'</span><div><div class="bar"><i style="width:'+scores[i]+'%"></i></div><small class="ref">较差 '+lower[i]+' → 较好 '+W.format(upper[i],4)+'</small></div><b>'+W.format(scores[i],3)+'</b></div>').join('');
  $('task-metrics').innerHTML=tasks.map((v,i)=>'<div class="metric '+(['','orange','green'][i])+'"><small>'+['意愿任务','接种合成任务','分组任务'][i]+'</small><b>'+W.format(v,3)+'</b></div>').join('');
  $('final-score').textContent=W.format(final,6);
  $('wrong-average').textContent='若误作四项等权平均：'+W.format(mean(scores),6)+'，与三任务平均相差 '+W.format(mean(scores)-final,6)+'。';
  $('score-status').textContent='原始指标先分别归一化，再按三个任务汇总。'+(use?'已结合输入的参赛者最佳确定较好参照。':'当前仅使用文件给出的组织者参考。');
  renderScoreCurve();
}
function renderScoreCurve(){
  if(!scoreRecord)return;const i=Number($('score-focus').value),m=scoreRecord.rawMetrics[i],u=scoreRecord.usedBetter[i],xMax=i===0?Math.max(1,lower[i]*1.2,m*1.1):1;
  const points=Array.from({length:201},(_,j)=>{const x=xMax*j/200;return [x,normalized(x,u,i)];});
  $('score-curve').innerHTML=W.plot({title:labels[i]+' 与归一化分',xLabel:labels[i]+' 原始值',yLabel:'归一化分',xMax,yMax:100,series:[{points,color:'#286dad'}],point:[m,scoreRecord.normalized[i]]});
  $('score-equation').textContent='100 × clip( '+(i===0?'('+lower[i]+' − '+W.format(m,6)+') / ('+lower[i]+' − '+u+')':'('+W.format(m,6)+' − '+lower[i]+') / ('+u+' − '+lower[i]+')')+', 0, 1 ) = '+W.format(scoreRecord.normalized[i],6);
}
function residualSelection(){
  const p=V.versions[$('residual-version').value].p,group=$('residual-group').value;
  return V.ids.map((id,i)=>({id,i,group:V.groups[i],y:V.y[i][0],original:p[i][0],prediction:p[i][0]+bias,residual:V.y[i][0]-p[i][0]-bias})).filter(r=>group==='all'||r.group===group);
}
function renderResidual(){
  residualRows=residualSelection();const r=residualRows,average=mean(r.map(x=>x.residual)),mae=mean(r.map(x=>Math.abs(x.residual))),worst=Math.max(...r.map(x=>Math.abs(x.residual)));
  $('offset-value').textContent=W.format(bias,6);
  $('residual-note').textContent=bias===0?'当前显示 '+V.versions[$('residual-version').value].name+' 的原始验证预测。':'当前是预测偏移练习：每条意愿预测增加 '+W.format(bias,6)+'。原 CSV 未修改；这里的偏移不用于生成最终提交。';
  $('residual-metrics').innerHTML=[['当前记录数',String(r.length),''],['平均残差',W.format(average,6),'orange'],['MAE',W.format(mae,6),'green'],['最大绝对残差',W.format(worst,6),'purple']].map(([name,value,color])=>'<div class="metric '+color+'"><small>'+name+'</small><b>'+value+'</b></div>').join('');
  const ranked=r.slice().sort((a,b)=>Math.abs(b.residual)-Math.abs(a.residual));
  if(!r.some(x=>x.i===selectedIndex))selectedIndex=ranked[0].i;
  $('residual-table').innerHTML='<thead><tr>'+['编号（可定位）','年龄组','真实意愿','原预测','偏移后预测','当前残差'].map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+ranked.slice(0,10).map(x=>'<tr><td><button class="quiet" data-index="'+x.i+'">'+x.id+'</button></td><td>'+x.group+'</td><td>'+W.format(x.y,6)+'</td><td>'+W.format(x.original,6)+'</td><td>'+W.format(x.prediction,6)+'</td><td>'+W.format(x.residual,6)+'</td></tr>').join('')+'</tbody>';
  $('residual-table').querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>{selectedIndex=Number(b.dataset.index);renderResidualPlot();});
  renderResidualPlot();
}
function renderResidualPlot(){
  const rows=residualRows,w=930,h=340,l=70,r=24,t=22,b=45,xMin=Math.min(0,...rows.map(x=>x.prediction)),xMax=Math.max(10,...rows.map(x=>x.prediction)),maxR=Math.max(.2,...rows.map(x=>Math.abs(x.residual)))*1.08;
  const px=x=>l+(x-xMin)/(xMax-xMin)*(w-l-r),py=y=>t+(maxR-y)/(maxR*2)*(h-t-b);
  let svg='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="全部当前范围记录的真实残差散点图"><title>残差为真实意愿减去偏移后预测</title>';
  for(let i=0;i<=4;i++){const y=-maxR+2*maxR*i/4,x=xMin+(xMax-xMin)*i/4;svg+='<line x1="'+l+'" x2="'+(w-r)+'" y1="'+py(y)+'" y2="'+py(y)+'" stroke="#e2ebf4"/><text x="'+(l-8)+'" y="'+(py(y)+4)+'" text-anchor="end" font-size="12" fill="#61758a">'+W.format(y,2)+'</text><text x="'+px(x)+'" y="'+(h-b+20)+'" text-anchor="middle" font-size="12" fill="#61758a">'+W.format(x,1)+'</text>';}
  svg+='<line x1="'+l+'" x2="'+(w-r)+'" y1="'+py(0)+'" y2="'+py(0)+'" stroke="#df8a31" stroke-width="2"/>';
  svg+=rows.map(x=>'<circle data-index="'+x.i+'" cx="'+px(x.prediction).toFixed(2)+'" cy="'+py(x.residual).toFixed(2)+'" r="'+(x.i===selectedIndex?6:2.6)+'" fill="'+(x.i===selectedIndex?'#8263b1':'#286dad')+'" opacity="'+(x.i===selectedIndex?1:.3)+'"><title>'+x.id+'：残差 '+W.format(x.residual,6)+'</title></circle>').join('');
  const selected=rows.find(x=>x.i===selectedIndex);if(selected)svg+='<circle cx="'+px(selected.prediction)+'" cy="'+py(selected.residual)+'" r="7" fill="none" stroke="#8263b1" stroke-width="2"/>';
  svg+='<text x="'+(w/2)+'" y="'+(h-5)+'" text-anchor="middle" font-size="13" fill="#173a5c">当前意愿预测</text><text transform="translate(18 '+(h/2)+') rotate(-90)" text-anchor="middle" font-size="13" fill="#173a5c">残差：真实值 − 预测值</text></svg>';
  $('residual-svg').innerHTML=svg;$('residual-svg').querySelector('svg').onclick=e=>{const n=e.target.dataset.index;if(n!==undefined){selectedIndex=Number(n);renderResidualPlot();}};
  $('selected-detail').textContent=selected?selected.id+' · '+selected.group+'：'+W.format(selected.y,6)+' − '+W.format(selected.prediction,6)+' = '+W.format(selected.residual,6)+'。'+(selected.residual>0?'当前预测偏低。':selected.residual<0?'当前预测偏高。':'本条偏差为零。'):'';
}
function init(){
  const options=keys.map(key=>'<option value="'+key+'">'+V.versions[key].name+'</option>').join('');
  $('score-version').innerHTML=options;$('residual-version').innerHTML=options;
  $('score-inputs').innerHTML=labels.map((label,i)=>'<div><h3>'+label+'</h3><label for="metric-'+i+'">原始指标</label><input id="metric-'+i+'" type="number" min="0" max="'+(i===0?10:1)+'" step="any"><label for="participant-'+i+'">参赛者最佳（试填）</label><input id="participant-'+i+'" type="number" min="0" max="'+(i===0?10:1)+'" step="any" value="'+organizer[i]+'" disabled><span class="ref">较差 '+lower[i]+'；组织者较好 '+organizer[i]+'</span></div>').join('');
  labels.forEach((_,i)=>{$('metric-'+i).oninput=()=>{scoreMode='manual';renderScores();};$('participant-'+i).oninput=renderScores;});
  $('score-version').onchange=loadMetrics;$('restore-score').onclick=loadMetrics;$('use-participant').onchange=renderScores;$('score-focus').onchange=renderScoreCurve;
  $('set-worse').onclick=()=>{lower.forEach((v,i)=>$('metric-'+i).value=v);scoreMode='worse-boundary';renderScores();};
  $('set-better').onclick=()=>{const upper=chosenBetter();upper.forEach((v,i)=>$('metric-'+i).value=v);scoreMode='better-boundary';renderScores();};
  $('reset-score').onclick=()=>{$('score-version').value=keys[0];$('use-participant').checked=false;$('score-focus').value='0';organizer.forEach((v,i)=>$('participant-'+i).value=v);loadMetrics();};
  $('download-score').onclick=()=>{if(scoreRecord)W.download(JSON.stringify(scoreRecord,null,2),'评分换算记录.json','application/json;charset=utf-8');};
  $('residual-version').onchange=()=>{selectedIndex=null;renderResidual();};$('residual-group').onchange=()=>{selectedIndex=null;renderResidual();};
  $('offset').oninput=()=>{bias=Number($('offset').value);renderResidual();};
  $('zero-mean').onclick=()=>{const selected=residualSelection(),offset=mean(selected.map(x=>x.y-x.original));bias=Math.max(-1,Math.min(1,offset));$('offset').value=String(bias);renderResidual();$('residual-note').textContent+=' 归零按钮按未舍入均值计算；平均残差归零后，MAE 仍由每条偏差决定。';};
  $('reset-residual').onclick=()=>{bias=0;selectedIndex=null;$('offset').value='0';$('residual-version').value=keys[0];$('residual-group').value='all';renderResidual();};
  $('download-residual').onclick=()=>{const rows=residualRows.map(x=>[x.id,x.group,x.y,x.original,bias,x.prediction,x.residual].join(','));W.download('ID,age_tier,willingness_score,original_prediction,offset,exercise_prediction,residual\r\n'+rows.join('\r\n')+'\r\n','残差诊断练习.csv','text/csv;charset=utf-8');};
  for(const tab of ['score','residual'])$('tab-'+tab).onclick=()=>{for(const name of ['score','residual']){$(name+'-stage').hidden=name!==tab;$('tab-'+name).setAttribute('aria-selected',String(name===tab));}};
  loadMetrics();renderResidual();
}
init();
