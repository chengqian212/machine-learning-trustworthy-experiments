/* 本章真实数据的可操作图解；不改变数据、训练或评价规则。 */
'use strict';
globalThis.Chapter5Visuals=(()=>{
 const esc=x=>Workshop.escape(String(x));
 const svg=(title,content,w=720,h=340)=>`<svg role="img" aria-label="${esc(title)}" viewBox="0 0 ${w} ${h}" style="display:block;width:100%;height:auto;font:13px Microsoft YaHei,sans-serif;color:#213547"><title>${esc(title)}</title>${content}</svg>`;
 function distribution(D,positions,s,value,edited,numeric){
  const col=D.columns.indexOf(s.feature),isMissing=v=>v===null||v===undefined||v==='';
  const vals=role=>positions[role].map(i=>edited&&i===s.rowIndex?value:D.train[i][col]);
  const train=vals('train'),valid=vals('validation'),all=train.concat(valid).filter(v=>!isMissing(v));
  let labels=[],bin;
  if(numeric){
   // 固定使用原记录范围，避免一次极端输入压扁全部柱形；越界值单列。
   const base=D.train.map(r=>r[col]).filter(v=>!isMissing(v)).map(Number),lo=Math.min(...base),hi=Math.max(...base),step=(hi-lo||1)/8;
   labels=Array.from({length:8},(_,i)=>`${(lo+i*step).toFixed(1)}–${(lo+(i+1)*step).toFixed(1)}`).concat(['越界','缺失']);
   bin=v=>isMissing(v)?9:Number(v)<lo||Number(v)>hi?8:Math.min(7,Math.floor((Number(v)-lo)/step));
  }else{
   labels=[...new Set(all.map(String))].sort();labels.push('缺失');
   bin=v=>isMissing(v)?labels.length-1:labels.indexOf(String(v));
  }
  const a=Array(labels.length).fill(0),b=a.slice();train.forEach(v=>a[bin(v)]++);valid.forEach(v=>b[bin(v)]++);
  const width=620/labels.length,max=Math.max(.05,...a.map(n=>n/train.length),...b.map(n=>n/valid.length)),current=bin(value);
  let content='<text x="44" y="23" font-weight="700">同一字段在训练与验证部分的分布</text><text x="44" y="45" fill="#286dad">■ 训练部分</text><text x="175" y="45" fill="#df8a31">■ 验证部分</text><text x="310" y="45">紫框：当前输入所在组</text>';
  for(let j=0;j<=4;j++){const y=265-j*46;content+=`<line x1="44" y1="${y}" x2="674" y2="${y}" stroke="#dce5ee"/><text x="38" y="${y+4}" text-anchor="end" font-size="11">${Math.round(j*max*25)}%</text>`;}
  labels.forEach((label,i)=>{const x=48+i*width,h1=a[i]/train.length/max*184,h2=b[i]/valid.length/max*184;
   if(i===current)content+=`<rect x="${x-2}" y="72" width="${width-3}" height="198" rx="4" fill="#8263b1" fill-opacity=".07" stroke="#8263b1"/>`;
   content+=`<rect x="${x+width*.08}" y="${265-h1}" width="${width*.32}" height="${h1}" fill="#286dad"><title>训练 ${esc(label)}：${a[i]} / ${train.length}</title></rect><rect x="${x+width*.44}" y="${265-h2}" width="${width*.32}" height="${h2}" fill="#df8a31"><title>验证 ${esc(label)}：${b[i]} / ${valid.length}</title></rect><text x="${x+width*.43}" y="286" font-size="${labels.length>8?10:12}" text-anchor="middle">${esc(label)}</text>`;
  });
  content+=`<text x="44" y="315">训练 ${train.length.toLocaleString()} 条 · 验证 ${valid.length.toLocaleString()} 条；柱高为各自范围内占比。</text>`;
  document.getElementById('distribution').innerHTML=svg('所选字段的训练与验证分布',content);
  document.getElementById('distribution-note').textContent=`当前 ${s.row[D.columns.indexOf('ID')]} 落在“${labels[current]}”组。该组训练 ${a[current]} 条、验证 ${b[current]} 条。${edited?'图中计入本次单字段练习副本；处理规则是否变化仍取决于修改发生在训练还是验证部分。':'切换字段、记录或应用练习值，比较紫框、柱形与上方拟合统计。'}`;
 }
 function alignment(source,template,method){
  const n=24,shown=template.slice(0,n),byId=new Map(source.map((r,i)=>[r[0],{r,i}]));
  const target=method==='id'?shown.map(id=>byId.get(id)):source.slice(0,n).map((r,i)=>({r,i}));
  let content='<text x="18" y="24" font-weight="700">模板中的受访者</text><text x="438" y="24" font-weight="700">实际取到的预测及来源行</text>';
  let correct=0;
  shown.forEach((id,i)=>{const y=48+i*22,t=target[i],ok=t.r[0]===id;if(ok)correct++;const color=ok?'#286dad':'#df8a31';
   content+=`<rect x="12" y="${y-13}" width="146" height="20" rx="4" fill="#edf4fa"/><text x="22" y="${y+1}" font-size="12">${esc(id)}</text><path d="M160 ${y-4} C245 ${y-4} 333 ${y-4} 426 ${y-4}" fill="none" stroke="${color}" stroke-width="1.6" ${ok?'':'stroke-dasharray="5 3"'}/><text x="292" y="${y}" text-anchor="middle" fill="${color}" stroke="white" stroke-width="4" paint-order="stroke">${ok?'✓ 同一编号':'× 编号错配'}</text><rect x="432" y="${y-13}" width="268" height="20" rx="4" fill="${ok?'#edf4fa':'#fff1e2'}"/><text x="442" y="${y+1}" font-size="12">${esc(t.r[0])} · 来源第 ${t.i+1} 行</text>`;
  });
  document.getElementById('alignment-graph').innerHTML=svg('24 条实际记录的编号对应关系',content,720,590);
  document.getElementById('alignment-note').textContent=`示意图追踪模板前 ${n} 条真实记录：当前方法找对 ${correct} 条、错配 ${n-correct} 条。下方组装及检查仍处理全部 12 954 条。按 ID 关联允许来源行号改变，受访者与预测的对应关系应保持不变。`;
 }
 function design(configs,isAB){
  const titles=isAB?['方案 A','方案 B']:['完整','去态度','去推荐','两组都去'];
  let c='<text x="18" y="25" font-weight="700">相同记录 → 分别处理与训练 → 相同验证编号</text>';
  const w=isAB?330:165;
  configs.forEach((cfg,i)=>{const x=18+i*w,fields=27+(cfg.keepAttitudes?6:0)+(cfg.keepRecommendations?2:0);c+=`<rect x="${x}" y="48" width="${w-14}" height="200" rx="10" fill="#f1f6fb" stroke="#d2e1ee"/><text x="${x+13}" y="72" font-weight="700" fill="${['#286dad','#df8a31','#288d7d','#8263b1'][i]}">${titles[i]}</text><text x="${x+13}" y="100">${fields} 个输入字段</text><rect x="${x+13}" y="114" width="${(w-40)*27/35}" height="16" fill="#286dad"/>${cfg.keepAttitudes?`<rect x="${x+13+(w-40)*27/35}" y="114" width="${(w-40)*6/35}" height="16" fill="#df8a31"/>`:''}${cfg.keepRecommendations?`<rect x="${x+13+(w-40)*(cfg.keepAttitudes?33:27)/35}" y="114" width="${(w-40)*2/35}" height="16" fill="#288d7d"/>`:''}<text x="${x+13}" y="155">↓ 重新拟合处理</text><text x="${x+13}" y="184">${cfg.model==='constant'?'常量参照':'线性方案'}</text><text x="${x+13}" y="219">↓ 四项验证指标</text>`;});
  c+='<text x="18" y="280" fill="#286dad">■ 其他 27 项</text><text x="182" y="280" fill="#df8a31">■ 态度 6 项</text><text x="338" y="280" fill="#288d7d">■ 推荐 2 项</text><text x="18" y="312">图中展示当前设计；保存计划并运行后才会产生本次实验结果。</text>';
  document.getElementById('design-graph').innerHTML=svg('当前实验设计与特征组',c);
 }
 function frequency(D,rows,field){
  const j=D.columns.indexOf(field),numeric=D.config.numeric_features.includes(field),missing=v=>v===null||v===undefined||v==='';
  const values=rows.map(r=>r[j]),observed=values.filter(v=>!missing(v));let labels,bin;
  if(numeric){const lo=Math.min(...observed),hi=Math.max(...observed),step=(hi-lo||1)/8;labels=Array.from({length:8},(_,i)=>`${(lo+i*step).toFixed(1)}–${(lo+(i+1)*step).toFixed(1)}`).concat('缺失');bin=v=>missing(v)?8:Math.min(7,Math.floor((v-lo)/step));}
  else{labels=[...new Set(observed.map(String))].sort().concat('缺失');bin=v=>missing(v)?labels.length-1:labels.indexOf(String(v));}
  const counts=Array(labels.length).fill(0);values.forEach(v=>counts[bin(v)]++);const max=Math.max(...counts,1),w=630/labels.length;
  let g=`<text x="40" y="24" font-weight="700">${esc(field)} · 当前范围全部 ${rows.length.toLocaleString()} 条记录</text><text x="40" y="47">横轴：取值组；纵轴：记录条数；缺失值单独计数。</text>`;
  for(let k=0;k<=4;k++){const y=250-k*42;g+=`<line x1="40" y1="${y}" x2="680" y2="${y}" stroke="#dce5ee"/><text x="34" y="${y+4}" text-anchor="end" font-size="10">${Math.round(max*k/4)}</text>`;}
  counts.forEach((n,i)=>{const x=45+i*w,h=n/max*168;g+=`<rect x="${x+w*.12}" y="${250-h}" width="${w*.7}" height="${h}" rx="3" fill="${i===counts.length-1?'#df8a31':'#286dad'}"><title>${esc(labels[i])}：${n} 条</title></rect><text x="${x+w*.47}" y="${242-h}" text-anchor="middle" font-size="11">${n}</text><text x="${x+w*.47}" y="273" text-anchor="middle" font-size="10">${esc(labels[i])}</text>`;});
  g+='<text x="40" y="310">切换范围或字段，图与下方真实样本表同步更新。</text>';document.getElementById('field-distribution').innerHTML=svg('当前数据范围的字段分布',g);
 }
 return {distribution,alignment,design,frequency};
})();
