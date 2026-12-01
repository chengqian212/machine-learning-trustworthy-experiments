"use strict";
(() => {
  const W=Workshop,D=VACCINE_DATA,$=id=>document.getElementById(id),index=Object.fromEntries(D.columns.map((x,i)=>[x,i]));
  const positions={train:[],validation:[]};D.split.forEach((role,i)=>positions[role].push(i));
  const originalRuntime=VaccineRuntime();originalRuntime.init(D);const cached=new Map();
  let edit={changed:false,value:null},snapshot=null;
  const missing=v=>v===null||v===undefined||v==="";
  const text=v=>missing(v)?"缺失":String(v);
  function cfg(){return {...W.defaults,impute:$("impute").value,missingIndicator:$("indicator").checked};}
  function selected(){const role=$("role").value,n=positions[role].length;const p=Math.max(1,Math.min(n,Math.trunc(Number($("record-index").value)||1)));$("record-index").value=p;$("record-index").max=n;const rowIndex=positions[role][p-1];return {role,p,n,rowIndex,row:D.train[rowIndex],feature:$("feature").value};}
  function resetEdit(){edit={changed:false,value:null};const s=selected(),raw=s.row[index[s.feature]];$("practice-value").value=missing(raw)?"":raw;render();}
  function render(){
    const s=selected(),c=cfg(),numeric=D.config.numeric_features.includes(s.feature),raw=s.row[index[s.feature]],value=edit.changed?edit.value:raw;
    const key=JSON.stringify(c);if(!cached.has(key))cached.set(key,originalRuntime.describe(c));const original=cached.get(key);
    let current=original;
    if(edit.changed){const rows=D.train.slice();rows[s.rowIndex]=s.row.slice();rows[s.rowIndex][index[s.feature]]=value;const r=VaccineRuntime();r.init({...D,train:rows});current=r.describe(c);}
    const before=original.preprocessing.schema.find(f=>f.feature===s.feature),after=current.preprocessing.schema.find(f=>f.feature===s.feature);
    $("record-id").textContent=`${s.row[index.ID]} · ${s.p} / ${s.n}`;$("previous").disabled=s.p===1;$("next").disabled=s.p===s.n;
    $("original").textContent=`原始 ${s.feature} = ${text(raw)}；字段按${numeric?"数值":"类别"}处理。`;
    $("value-help").textContent=numeric?"输入 −1000000 至 1000000 的有限数值（含 0）；空值请用“设为缺失”。这是单字段改值练习。":"按下方类别表中的原文本输入，也可试新类别。态度代码 3.0 表示不清楚；类别名没有大小顺序。";
    $("practice-value").inputMode=numeric?"decimal":"text";$("novel").hidden=numeric;
    $("practice-label").className="note "+(edit.changed?"practice":"original");
    $("practice-label").textContent=edit.changed?`练习输入：${text(raw)} → ${text(value)}。当前是修改后的${s.role==="train"?"训练":"验证"}记录副本。`:`当前使用原始${s.role==="train"?"训练":"验证"}记录，尚未改值。`;
    Chapter5Visuals.distribution(D,positions,s,value,edit.changed,numeric);
    let stats;
    if(numeric){stats=[["缺失条数",before.missing,after.missing],["填充值",W.format(before.fill,6),W.format(after.fill,6)],["训练均值",W.format(before.mean,6),W.format(after.mean,6)],["训练标准差",W.format(before.std,6),W.format(after.std,6)],["本字段输出列数",before.outputCount,after.outputCount]];}
    else{stats=[["缺失条数",before.missing,after.missing],["编码类别数",before.categories.length,after.categories.length],["类别表",before.categories.join(" / "),after.categories.join(" / ")],["本字段输出列数",before.outputCount,after.outputCount]];}
    W.table("statistics",["统计或规则","原训练部分","当前练习副本"],stats);$("dimension").textContent=current.outputCount;
    const equal=JSON.stringify(original.preprocessing)===JSON.stringify(current.preprocessing);
    $("rule-effect").textContent=!edit.changed?"先应用一个改值，再观察这两列。当前两套规则一致。":s.role==="validation"?`验证记录只应用规则：训练统计、类别表与 ${current.outputCount} 个输出列完全不变。`:`修改训练副本后重新拟合：${equal?"本次修改没有改变处理规则。":"处理规则发生了变化。"}${numeric?"中位数可能不变，仍需核对均值与标准差。":"新类别可以增加编码列；原有类别仍按训练集合决定。"}`;
    let vector,explanation,steps;
    if(numeric){
      const filled=missing(value)?after.fill:Number(value),scaled=(filled-after.mean)/after.std;
      vector=[[s.feature,W.format(scaled,6)]];
      if(after.outputCount===2){const rate=after.missing/current.counts.train,sd=Math.sqrt(rate*(1-rate))||1,flag=missing(value)?1:0;vector.push([s.feature+"__missing",W.format((flag-rate)/sd,6)]);explanation=`本字段有缺失指示列：原指示 ${flag}，训练缺失比例 ${W.format(rate,6)}，缩放后 ${W.format((flag-rate)/sd,6)}。`;}
      else explanation="训练部分这个字段没有缺失，或你关闭了缺失指示，因此没有额外指示列。";
      steps=[["原始 / 练习输入",text(value)],["填补后",W.format(filled,6)],["标准化后",W.format(scaled,6)]];
      explanation=`(${W.format(filled,6)} − ${W.format(after.mean,6)}) / ${W.format(after.std,6)} = ${W.format(scaled,6)}。`+explanation;
    }else{
      const category=missing(value)?"missing":String(value),seen=after.categories.includes(category);
      vector=after.categories.map(k=>[s.feature+"="+k,k===category?1:0]);
      steps=[["原始 / 练习输入",text(value)],["编码类别",category],["激活列数",seen?"1":"0"]];
      explanation=seen?`类别 ${category} 在训练类别表中，只将对应列设为 1。类别代码的字母和数字不表示大小顺序。`:`类别 ${category} 不在训练类别表中，因此沿用现有 ${after.categories.length} 列且全为 0，不用验证数据扩展类别表。`;
    }
    $("transformation").innerHTML='<div class="flow51">'+steps.map(([a,b])=>`<div><span>${W.escape(a)}</span><b>${W.escape(b)}</b></div>`).join("")+"</div>";
    W.table("vector",["输入列名","转换结果"],vector);$("explanation").textContent=explanation;
    $("status").textContent=edit.changed?"练习副本已重新计算；原始数据未更改。":"原始记录与训练统计已就绪。";
    snapshot={case:"疫苗问卷预处理单字段练习",id:s.row[index.ID],role:s.role,field:s.feature,practice:edit.changed,originalValue:raw,practiceValue:value,config:c,fitRows:current.counts.train,originalRule:before,currentRule:after,rulesUnchanged:equal,outputCount:current.outputCount,vector,sourceHashes:D.meta.sourceHashes,explanation};
  }
  $("feature").innerHTML=D.config.features.map(f=>`<option value="${W.escape(f)}">${W.escape(f)}</option>`).join("");$("feature").value="concern_level";
  for(const id of ["role","record-index","feature"])$(id).onchange=()=>{if(id==="role")$("record-index").value=1;resetEdit();};
  $("previous").onclick=()=>{$("record-index").value=Number($("record-index").value)-1;resetEdit();};$("next").onclick=()=>{$("record-index").value=Number($("record-index").value)+1;resetEdit();};
  $("apply").onclick=()=>{const s=selected(),v=$("practice-value").value.trim(),numeric=D.config.numeric_features.includes(s.feature);if(!v||(numeric&&(!Number.isFinite(Number(v))||Math.abs(Number(v))>1e6))){$("status").textContent="请输入有效值（数值范围 −1000000 至 1000000）；缺失值请点击“设为缺失”。";$("practice-value").focus();return;}edit={changed:true,value:numeric?Number(v):v};render();};
  $("missing").onclick=()=>{edit={changed:true,value:null};$("practice-value").value="";render();};$("novel").onclick=()=>{edit={changed:true,value:"NEW_CATEGORY"};$("practice-value").value="NEW_CATEGORY";render();};
  $("restore-record").onclick=resetEdit;$("impute").onchange=render;$("indicator").onchange=render;
  $("export").onclick=()=>W.download(JSON.stringify(snapshot,null,2),"问卷预处理对照.json","application/json;charset=utf-8");
  $("reset").onclick=()=>{$("role").value="validation";$("record-index").value=1;$("feature").value="concern_level";$("impute").value="median";$("indicator").checked=true;resetEdit();};
  resetEdit();
})();
