'use strict';
const $=id=>document.getElementById(id),W=Workshop,D=CHAPTER5_DELIVERY;
const original=D.submission.rows,columns=D.submission.columns;
const originalById=new Map(original.map(r=>[r[0],r]));
const ageById=new Map(D.template.ids.map((id,i)=>[id,D.template.ages[i]]));
let output=null,outputColumns=columns.slice(),origin='',audit=null,actions=[];
function ordered(){
  const rows=original.map(r=>r.slice()),order=$('source-order').value;
  if(order==='reverse')rows.reverse();
  if(order==='probability')rows.sort((a,b)=>b[3]-a[3]||a[0].localeCompare(b[0]));
  if(order==='id')rows.sort((a,b)=>a[0].localeCompare(b[0]));
  return rows;
}
function showRows(id,headers,rows){
  W.table(id,headers,rows.slice(0,7).map(r=>r.map((v,i)=>i<2?v:v===null?'空值':Number.isFinite(v)?W.format(v,6):String(v))));
}
function clearOutput(message){
  output=null;audit=null;origin='';outputColumns=columns.slice();actions=[];
  $('output-panel').hidden=true;$('inject').disabled=true;$('repair').disabled=true;$('download').disabled=true;
  $('status').textContent=message;
}
function renderSource(){
  showRows('source-preview',columns,ordered());
  Chapter5Visuals.alignment(ordered(),D.template.ids,$('join-method').value);
  const order=$('source-order').value,join=$('join-method').value;
  $('ordering-note').textContent='预览当前预测表的前 7 行。'+(order==='original'?'当前恰好与模板同序；这时两种办法可能得到相同结果。':'当前顺序已改变。')+(join==='id'?'所选方法将根据 ID 找回每一条预测。':'所选方法把第 i 条预测直接放到模板第 i 行，请观察编号与数值是否仍对应。');
}
function assemble(forceId=false){
  const source=ordered(),byId=new Map(source.map(r=>[r[0],r]));
  const method=forceId?'id':$('join-method').value;
  output=D.template.ids.map((id,i)=>method==='id'?byId.get(id).slice():[id,...source[i].slice(1)]);
  outputColumns=columns.slice();origin='exercise';
  actions.push({action:forceId?'从原预测按 ID 修复':'组装',order:$('source-order').value,method,time:new Date().toISOString()});
  check();$('status').textContent=forceId?'已按编号从原预测重新组装，扰动已撤销。':'已组装全部记录并计算检查结果。';
}
function checks(){
  const list=[];const add=(label,pass,detail,type='format')=>list.push({label,pass,detail,type});
  const ids=output.map(r=>r[0]),unique=new Set(ids),finite=output.every(r=>r.length===6&&r.slice(1).every(v=>typeof v==='number'&&Number.isFinite(v)));
  add('六列名称与顺序',outputColumns.join(',')===columns.join(','),outputColumns.join(', '));
  add('行数与模板一致',output.length===D.template.ids.length,output.length+' / '+D.template.ids.length+' 行');
  add('ID 唯一',unique.size===ids.length,unique.size+' 个不同编号');
  add('模板编号完整',unique.size===D.template.ids.length&&D.template.ids.every(id=>unique.has(id)),'核对集合，不只核对行数');
  add('按模板顺序排列',ids.length===D.template.ids.length&&ids.every((id,i)=>id===D.template.ids[i]),'逐行比较模板编号');
  add('所有数值有限且无缺失',finite,'空值、文字、NaN、Infinity 均不能作为预测');
  add('意愿在 0—10',output.every(r=>typeof r[2]==='number'&&Number.isFinite(r[2])&&r[2]>=0&&r[2]<=10),'不把空单元格当成 0');
  add('三列概率在 0—1',output.every(r=>r.slice(3).length===3&&r.slice(3).every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1)),'范围正确不保证目标对应正确');
  add('年龄组与 ID 对应',output.every(r=>ageById.has(r[0])&&r[1]===ageById.get(r[0])),'用 Test 中的年龄组按 ID 核对');
  const matches=output.reduce((n,r)=>{const src=originalById.get(r[0]);return n+(src&&r.length===6&&r.slice(2).every((v,i)=>Number.isFinite(v)&&Math.abs(v-src[i+2])<1e-10)?1:0);},0);
  if(origin==='exercise')add('与本页原模型预测对应',matches===output.length&&output.length===original.length,matches+' / '+output.length+' 行仍与原模型对应','semantic');
  const fairness=output.every(r=>Number.isFinite(r[3])&&r[3]===r[5]);
  add('本章复用概率约定',fairness,'outcome_v1fairness 与 outcome_v1 一致','convention');
  return {checks:list,formatPassed:list.filter(c=>c.type==='format').every(c=>c.pass),modelCorrespondence:origin==='exercise'?matches===output.length:null,conventionPassed:fairness,rows:output.length,origin,actions:actions.slice(),sourceHashes:D.sourceHashes,testScore:null};
}
function check(){
  audit=checks();$('output-panel').hidden=false;$('inject').disabled=false;$('repair').disabled=false;$('download').disabled=false;
  $('output-origin').textContent=origin==='exercise'?'当前是本章预测的练习副本。格式检查之外，还能与已保存的原模型预测逐编号核对。':'当前是导入的本地 CSV。这里只报告可核对的结构、编号与范围，不把不同模型的数值差异判成错误。';
  $('checks').innerHTML=audit.checks.map(c=>'<div class="check '+(c.pass?'':'bad')+'"><b>'+(c.pass?'✓ ':'× ')+W.escape(c.label)+'</b><span>'+W.escape(c.detail)+'</span></div>').join('');
  const bad=audit.checks.filter(c=>!c.pass);
  $('semantic-note').className='note '+(bad.length?'warn':'good');
  $('semantic-note').textContent=bad.length?'发现 '+bad.length+' 项需要解释或修复：'+bad.map(c=>c.label).join('、')+'。':'当前检查通过。文件完整、数值合理，仍不能说明未知 Test 标签上的准确程度。';
  if(origin==='uploaded')$('semantic-note').textContent+=' 公平性概率复用是本章方案约定；其他独立公平性模型需另外说明来源。';
  showRows('output-preview',outputColumns,output);
  const suspects=output.filter(r=>{const src=originalById.get(r[0]);return !src||r.slice(1).some((v,i)=>v!==src[i+1]);}).slice(0,20).map(r=>r[0]);
  const options=[...new Set([...suspects,...output.slice(0,12).map(r=>r[0])])];
  $('inspect-id').innerHTML=options.map(id=>'<option value="'+W.escape(id)+'">'+W.escape(id)+'</option>').join('');
  trace();
}
function trace(){
  if(!output)return;const id=$('inspect-id').value,rows=output.filter(r=>r[0]===id),src=originalById.get(id);
  const shown=[];
  if(src)shown.push(['正文原模型',...src.slice(1)]);
  for(let i=0;i<Math.min(rows.length,3);i++)shown.push(['当前输出 '+(i+1),...rows[i].slice(1)]);
  W.table('trace-table',['记录 '+id,...columns.slice(1)],shown.map(r=>r.map((v,i)=>i<2?v:typeof v==='number'?W.format(v,6):String(v??'空值'))));
  $('trace-note').textContent=origin==='exercise'?'原模型的预测属于此 ID。即使排序改变，也应能找回同一组数值。当前输出中此编号出现 '+rows.length+' 次。':'这里可比较数值，但新模型允许产生不同预测；没有 Test 标签，不能据差异判断哪一个更准。';
}
function inject(){
  if(!output)return;const kind=$('fault').value;
  if(kind==='swap-targets')output.forEach(r=>{const p=r[3];r[3]=r[4];r[4]=p;});
  if(kind==='duplicate-id'&&output.length>1)output[1][0]=output[0][0];
  if(kind==='wrong-age')output[0][1]=(Number(output[0][1])+1)%5;
  if(kind==='missing')output[0][2]=null;
  if(kind==='out-of-range')output[0][3]=1.2;
  if(kind==='drop-row')output.pop();
  if(kind==='wrong-header')outputColumns[3]='outcome_1';
  if(kind==='hard-labels')output.forEach(r=>{for(let j=3;j<6;j++)r[j]=Number(r[j]>=.5);});
  actions.push({action:'扰动',kind,time:new Date().toISOString()});check();
  $('status').textContent='当前副本已施加扰动；查看失败项，再按编号追查或重新组装。';
}
function csvCell(x){const s=x==null?'':String(x);return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}
function csvText(){return [outputColumns,...output].map(r=>r.map(csvCell).join(',')).join('\r\n')+'\r\n';}
function parseCsv(text){
  const rows=[];let row=[],cell='',quoted=false;
  text=text.replace(/^\uFEFF/,'');
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
    else if(c===','&&!quoted){row.push(cell);cell='';}
    else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x!==''))rows.push(row);row=[];cell='';}
    else cell+=c;
  }
  if(quoted)throw new Error('CSV 引号未闭合。');
  if(cell!==''||row.length){row.push(cell);rows.push(row);}
  if(rows.length<2)throw new Error('CSV 至少需要表头与一条数据。');
  return rows;
}
$('assemble').onclick=()=>assemble();$('repair').onclick=()=>assemble(true);$('inject').onclick=inject;$('inspect-id').onchange=trace;
for(const id of ['source-order','join-method'])$(id).onchange=()=>{clearOutput('组装条件已改变，请重新组装；旧输出已清除。');renderSource();};
$('download').onclick=()=>{if(output){const clean=audit.formatPassed&&(origin==='uploaded'||audit.modelCorrespondence);W.download(csvText(),clean?'submission.csv':'练习_待修复预测.csv','text/csv;charset=utf-8');}};
$('download-audit').onclick=()=>{if(audit)W.download(JSON.stringify(audit,null,2),'提交检查记录.json','application/json;charset=utf-8');};
$('upload').onchange=async()=>{
  const file=$('upload').files[0];if(!file)return;clearOutput('正在读取本地 CSV…');
  try{
    const parsed=parseCsv(await file.text());outputColumns=parsed[0].map(x=>x.trim());
    output=parsed.slice(1).map(r=>r.map((v,i)=>i===0?v.trim():v.trim()===''?null:Number(v.trim())));
    origin='uploaded';actions=[{action:'导入本地 CSV',name:file.name}];check();$('status').textContent='本地文件已读入并检查，未上传。';
  }catch(e){clearOutput('文件未能读入：'+e.message);}
};
$('reset').onclick=()=>{$('source-order').value='original';$('join-method').value='id';$('fault').value='swap-targets';$('upload').value='';clearOutput('已恢复初始状态。先选择顺序与拼接办法，再组装。');renderSource();};
renderSource();
