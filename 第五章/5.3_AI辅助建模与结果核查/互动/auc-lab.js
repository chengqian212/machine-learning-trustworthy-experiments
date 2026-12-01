"use strict";
(function(){
 const W=Workshop,C=Lab53Core,D=SECTION53_RESULTS,$=id=>document.getElementById(id);
 const chosen=D.four.slice(),seen=new Set(chosen.map(r=>r.id));
 for(const y of [1,0])for(const r of D.rows){if(chosen.filter(r=>r.y1===y).length>=12)break;if(r.y1===y&&!seen.has(r.id)){chosen.push(r);seen.add(r.id);}}
 const original=chosen.map(r=>({id:r.id,group:r.group,y:r.y1,p:r.p1}));let last=null,selectedPair=[0,0];
 function pairMap(p){
  const cell=29,ox=64,oy=50;
  let g='<svg role="img" aria-label="12 乘 12 正负例配对得分图" viewBox="0 0 450 440" style="width:100%;height:auto;font:12px Microsoft YaHei,sans-serif"><text x="64" y="18">负例 N1–N12 →</text>';
  p.negatives.forEach((r,j)=>g+=`<text x="${ox+j*cell+13}" y="39" text-anchor="middle" font-size="10">N${j+1}</text>`);
  p.positives.forEach((a,i)=>{g+=`<text x="52" y="${oy+i*cell+18}" text-anchor="end">P${i+1}</text>`;p.negatives.forEach((b,j)=>{
   const score=a.p>b.p?1:a.p===b.p?.5:0,selected=i===selectedPair[0]&&j===selectedPair[1];
   g+=`<g role="button" tabindex="0" data-pair="${i},${j}" aria-label="${a.id} 与 ${b.id}，得分 ${score}"><rect x="${ox+j*cell}" y="${oy+i*cell}" width="27" height="27" rx="3" fill="${score===1?'#e2f2eb':score===.5?'#fff1cf':'#fbe3df'}" stroke="${selected?'#8263b1':'#cbd9e3'}" stroke-width="${selected?3:1}"/><text x="${ox+j*cell+13.5}" y="${oy+i*cell+18}" text-anchor="middle" fill="#213547" font-size="11">${score}</text></g>`;
  });});
  g+='<text x="64" y="424">1 胜出 · 0.5 并列 · 0 落后</text></svg>';
  $('pair-matrix').innerHTML=g;
  const detail=()=>{const a=p.positives[selectedPair[0]],b=p.negatives[selectedPair[1]],score=a.p>b.p?1:a.p===b.p?.5:0;$('pair-detail').textContent=`P${selectedPair[0]+1} ${a.id} 与 N${selectedPair[1]+1} ${b.id}：${comparison(a.p,b.p,score)}，本对得 ${score} 分。`;};
  $('pair-matrix').querySelectorAll('[data-pair]').forEach(el=>{const choose=()=>{selectedPair=el.dataset.pair.split(',').map(Number);pairMap(p);};el.onclick=choose;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}};});detail();
 }
 function probabilityMap(rows,t){
  let g='<svg role="img" aria-label="24 条记录的概率位置与判定阈值" viewBox="0 0 600 220" style="width:100%;height:auto;font:12px Microsoft YaHei,sans-serif">';
  for(let i=0;i<=5;i++){const x=76+i*94;g+=`<line x1="${x}" y1="35" x2="${x}" y2="175" stroke="#dce5ee"/><text x="${x}" y="196" text-anchor="middle">${(i/5).toFixed(1)}</text>`;}
  g+='<text x="8" y="74">正例 ●</text><text x="8" y="148">负例 ◆</text><text x="280" y="216">正类概率 p</text>';
  rows.forEach((r,i)=>{const x=76+r.p*470,y=(r.y?65:139)+(i%3-1)*13,title=`${r.id}：p = ${r.p.toFixed(4)}，标签 ${r.y}`;g+=r.y?`<circle cx="${x}" cy="${y}" r="6" fill="#286dad" stroke="white"><title>${title}</title></circle>`:`<path d="M${x},${y-7} l7,7 -7,7 -7,-7 Z" fill="#df8a31" stroke="white"><title>${title}</title></path>`;});
  const x=76+t*470;g+=`<line x1="${x}" y1="27" x2="${x}" y2="175" stroke="#8263b1" stroke-width="2" stroke-dasharray="5 4"/><text x="${Math.min(480,Math.max(80,x))}" y="20" fill="#8263b1">阈值 ${t.toFixed(2)}</text></svg>`;$('probability-map').innerHTML=g;
 }
 function comparison(a,b,score){
  const left=W.format(a,4),right=W.format(b,4);
  if(left===right&&score!==.5)return"显示近似相等；Δp = "+(a-b).toExponential(2);
  return left+(score===1?" > ":score===.5?" = ":" < ")+right;
 }
 function values(){return original.map((r,i)=>({...r,p:Number($("p"+i).value)}));}
 function valid(){return original.every((r,i)=>{const el=$("p"+i),v=Number(el.value);return el.value.trim()!==""&&Number.isFinite(v)&&v>=0&&v<=1;});}
 function setProbabilities(list){list.forEach((p,i)=>{$("p"+i).value=String(p);$("slider"+i).value=String(p);});render();}
 function render(){
  $("download-status").textContent="";
  const ok=valid();$("calculation").hidden=!ok;$("input-error").hidden=ok;$("download").disabled=!ok;
  if(!ok){last=null;$("input-error").textContent="请把 24 个概率都填写为 0—1 之间的数值。当前输入不完整，暂不显示或导出成绩。";return;}
  const rows=values(),t=Number($("threshold").value),p=C.pairs(rows),roc=C.roc(rows),cm=C.confusion(rows,t);
  const hard=rows.map(r=>({...r,p:r.p>=t?1:0})),hardPairs=C.pairs(hard),hardAuc=C.auc(hard);
  const changed=rows.some((r,i)=>r.p!==original[i].p);
  $("source-status").className="note "+(changed?"warning":"success");
  $("source-status").textContent=changed?"当前是编辑后的预测练习；24 条标签与编号保持不变。":"当前使用本章 24 条真实验证预测，正负各 12 条。连续概率 AUC = "+W.format(p.auc,4)+"；当前阈值化后 AUC = "+W.format(hardAuc,4)+"。";
  $("threshold-value").textContent=t.toFixed(2);
  $("metric-grid").innerHTML=[["连续概率 AUC",C.auc(rows),"全部 144 个正负配对的平均得分","blue"],["ROC 曲线面积",roc.area,"逐段梯形面积相加","green"],["阈值化后 AUC",hardAuc,"先转成 0/1，再比较排序","orange"],["当前准确率",cm.accuracy,"判对条数 ÷ 24","purple"]].map(x=>'<div class="panel metric '+x[3]+'"><span>'+x[0]+'</span><strong>'+W.format(x[1],4)+'</strong><small>'+x[2]+'</small></div>').join("");
  pairMap(p);probabilityMap(rows,t);
  $("pair-formula").textContent="AUC = ("+p.wins+" + ½ × "+p.ties+") / (12 × 12) = "+W.format(p.auc,4);
  $("pair-explanation").textContent=p.wins+" 对胜出、"+p.ties+" 对并列、"+p.losses+" 对落后。只要跨过一个正负配对的相等位置，配对分数就会改变；同一类别之间交换顺序不改变 AUC。";
  $("ranking").innerHTML=rows.slice().sort((a,b)=>b.p-a.p).map((r,i)=>'<div class="rank-row"><span class="rank">'+(i+1)+'</span><div><code>'+r.id+'</code> <span class="tag '+(r.y?"positive":"negative")+'">'+(r.y?"正例 1":"负例 0")+'</span><div class="prob-bar '+(r.y?"":"negative")+'"><i style="width:'+100*r.p+'%"></i></div></div><span class="p">'+W.format(r.p,4)+'</span></div>').join("");
  $("roc-chart").innerHTML=W.plot({title:"当前 24 条记录的 ROC 曲线",xLabel:"假正例率 FPR",yLabel:"真正例率 TPR",xMax:1,yMax:1,diagonal:true,point:[cm.fpr,cm.tpr],series:[{points:roc.points.map(p=>[p.fpr,p.tpr]),color:"#286dad"}]});
  $("area-note").textContent="ROC 面积 "+W.format(roc.area,4)+" = 配对 AUC "+W.format(p.auc,4)+"。橙点对应当前阈值；并列概率同时跨过阈值。";
  W.table("decision-table",["编号","真实标签","连续概率","阈值化预测","是否判对"],rows.map(r=>[r.id,r.y,W.format(r.p,6),r.p>=t?1:0,(r.p>=t?1:0)===r.y?"✓ 正确":"× 错误"]));
  $("threshold-note").textContent="TP "+cm.tp+"，FP "+cm.fp+"，FN "+cm.fn+"，TN "+cm.tn+"。硬标签形成 "+hardPairs.wins+" 胜 / "+hardPairs.ties+" 平 / "+hardPairs.losses+" 负，AUC = "+W.format(hardAuc,4)+"；准确率 = "+(cm.tp+cm.tn)+"/24 = "+W.format(cm.accuracy,4)+"。只移动阈值不会改变连续概率 AUC。";
  W.table("roc-table",["阈值","TP","FP","TPR","FPR"],roc.points.map(r=>[r.threshold===null?"高于全部概率":String(r.threshold),r.tp,r.fp,W.format(r.tpr,2),W.format(r.fpr,2)]));
  last={source:D.meta,scope:"保留正文 4 条，按验证顺序补齐到正负各 12 条；仅编辑预测的评价计算练习",edited:changed,rows,threshold:t,pairs:p.values,counts:{wins:p.wins,ties:p.ties,losses:p.losses},metrics:{auc:p.auc,rocArea:roc.area,hardAuc,accuracy:cm.accuracy},confusion:cm,roc:roc.points};
  globalThis.page53State=last;
 }
 $("edit-table").querySelector("tbody").innerHTML=original.map((r,i)=>'<tr class="'+(r.y?"row-positive":"row-negative")+'"><td><b>'+r.id+'</b><br><small>'+r.group+'</small></td><td><span class="tag '+(r.y?"positive":"negative")+'">'+(r.y?"1 · 已接种":"0 · 未接种")+'</span></td><td><input class="prob-input" id="p'+i+'" aria-label="'+r.id+' 的预测概率" type="number" min="0" max="1" step="any" value="'+r.p+'"></td><td><input id="slider'+i+'" aria-label="拖动 '+r.id+' 的预测概率" type="range" min="0" max="1" step="0.001" value="'+r.p+'"></td></tr>').join("");
 original.forEach((r,i)=>{$("p"+i).oninput=()=>{if($("p"+i).value!=="")$("slider"+i).value=$("p"+i).value;render();};$("slider"+i).oninput=()=>{$("p"+i).value=$("slider"+i).value;render();};});
 $("threshold").oninput=render;
 $("reset").onclick=()=>{$("threshold").value=".5";setProbabilities(original.map(r=>r.p));};
 $("tie-all").onclick=()=>setProbabilities(original.map(()=>.5));
 $("reverse").onclick=()=>{if(valid())setProbabilities(values().map(r=>1-r.p));};
 $("perfect").onclick=()=>setProbabilities(original.map(r=>r.y?.9:.1));
 $("copy-tie").onclick=()=>{if(valid()){const p=values().map(r=>r.p);p[0]=p[1];setProbabilities(p);}};
 $("download").onclick=()=>{if(last){W.download(JSON.stringify(last,null,2),"24条疫苗记录_AUC核查.json","application/json;charset=utf-8");$("download-status").textContent="已生成当前 24 条记录与计算证据的 JSON。";}};
 $("source-meta").textContent=D.meta.model+"；原文件："+D.meta.source+"；SHA256："+D.meta.sha256;
 render();
})();
