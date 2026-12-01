/* 知行岛：逐幕解谜。绘图、游戏状态与实际机器学习计算分离。 */
(() => {
'use strict';
const $=s=>document.querySelector(s), K=window.KMeansPuzzle,N=window.KNNPuzzle,L=window.LeakagePuzzle;
const KEY='zhixing-island-adventure-v2',COLORS=['#83cfff','#9ce6c2','#f3c878'];
const names=['','花卉温室','近邻识别站','满分档案室'];
const clone=x=>JSON.parse(JSON.stringify(x)),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fresh=()=>({version:2,screen:'home',level:0,done:[],events:[],i:0,hint:0,pending:null,message:'',tone:'',centers:[],labels:null,rounds:0,evidence:{},config:{features:['petalLength','petalWidth','afterResult'],split:'overlap',scope:'all'}});
let s=fresh();try{const a=JSON.parse(localStorage.getItem(KEY));if(a?.version===2&&typeof a.screen==='string'&&Array.isArray(a.done))s={...fresh(),...a};}catch{}
s.xp=Number.isFinite(s.xp)?s.xp:0;s.rewardKeys=Array.isArray(s.rewardKeys)?s.rewardKeys:[];s.fieldJudgments=s.fieldJudgments||{};s.contentVersion=3;
let effectTimer=null,suppressClick=false;
function save(){try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}}
function record(action,data={}){s.events.push({at:new Date().toISOString(),level:s.level,scene:s.screen,action,data:clone(data)});s.events=s.events.slice(-180);}
function clearEffect(){clearTimeout(effectTimer);$('#feedback-fx').innerHTML='';}
function go(screen,data={}){clearEffect();s={...s,...data,screen,pending:null,message:'',tone:'',hint:0};save();render();}
function effects(kind,label,amount=0){clearEffect();const layer=$('#feedback-fx');layer.innerHTML=`<div class="reward-burst ${kind}" aria-hidden="true">${Array.from({length:kind==='badge'?26:14},(_,i)=>`<i style="--angle:${i*137.5}deg;--travel:${65+(i%5)*23}px;--delay:${i%4*35}ms;--color:${COLORS[i%3]}"></i>`).join('')}<span class="reward-wave"></span><span class="reward-check">${kind==='badge'?'✦':'✓'}</span></div><div class="reward-toast ${kind}"><strong>${esc(label)}</strong><span>${amount?`+${amount} 探索点`:'已掌握 · 再次验证成功'}</span></div>`;effectTimer=setTimeout(()=>{layer.innerHTML='';},kind==='badge'?2600:1700);}
function award(key,amount,label,kind='step'){let added=0;if(!s.rewardKeys.includes(key)){s.rewardKeys.push(key);s.xp+=amount;added=amount;record('获得奖励',{key,amount,label});save();}$('#xp-count').textContent=s.xp;effects(kind,label,added);}
function wrong(text){s.message=text;s.tone='wrong';record('重试',{reason:text});save();render();$('#announcement').textContent=text;}
function passed(text,next,data={}){const key=`${s.level}:${s.screen}:${s.i}:${s.rounds}:${s.screen==='l3-field-detail'?s.field:''}`;s.message=text;s.tone='right';s.pending={screen:next,...clone(data)};record('操作正确',{next,...data});save();render();award(key,10,'机关解开');$('#announcement').textContent=text;}
function startLevel(n){if(n>1&&!s.done.includes(n-1))return;if(s.returnScreen&&s.level===n&&!s.done.includes(n)){const screen=s.returnScreen;s.returnScreen=null;go(screen);return;}record('进入关卡',{level:n});if(n===1)go('l1-intro',{level:1,centers:[],labels:null,rounds:0,i:0,manual:0,assignmentFlash:null});if(n===2)go('l2-intro',{level:2,baseline:null,repair:null,repairConfig:null,lastTrial:null});if(n===3)go('l3-intro',{level:3,config:clone(L.defaultConfig),evidence:{},original:null,latest:null,field:null,fieldJudgments:{}});}
function complete(n,evidence){if(!s.done.includes(n))s.done.push(n);record('关卡完成',evidence);go('victory',{level:n,victoryEvidence:clone(evidence)});award('badge:'+n,50,['','聚类探索徽章','模型修复徽章','可信实验徽章'][n],'badge');}
function meanOptions(){const m=K.means(K.points,s.labels)[s.i],correct=(s.i+1+s.rounds)%3,others=[[m[0]-1.1,m[1]],[m[0]+1.1,m[1]]];return [0,1,2].map(j=>j===correct?m:others.shift());}
function equalZone(x,y,w,h,label){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" class="work-zone"/>${txt(x+w/2,y+24,label,'gold-text',13)}`;}
const attr=(action,label,extra='')=>`class="interactive" role="button" tabindex="0" data-action="${action}" aria-label="${label}" ${extra}`;
const txt=(x,y,text,cls='light-text',size=16,anchor='middle')=>`<text x="${x}" y="${y}" class="${cls}" font-size="${size}" text-anchor="${anchor}">${esc(text)}</text>`;
const rrect=(x,y,w,h,fill='#254e56',stroke='#66948b',r=15)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
function spotlight(x,y,label='点这里',r=33){return `<g pointer-events="none" class="glow-target"><circle class="soft-ring" cx="${x}" cy="${y}" r="${r+8}"/><circle class="pulse-ring" cx="${x}" cy="${y}" r="${r}"/><g class="float-arrow"><path d="M${x} ${y-r-43}v21m-7-7 7 7 7-7" fill="none" stroke="#ffe2a3" stroke-width="3"/>${txt(x,y-r-52,label,'click-label',14)}</g></g>`;}
function flower(x,y,color='#b3b9ae',scale=1,label=''){return `<g transform="translate(${x} ${y}) scale(${scale})"><ellipse cx="0" cy="11" rx="16" ry="5" fill="#0b293238"/><path d="M-12 0h24l-4 13H-8z" fill="#bc8e66" stroke="#e2b78a" stroke-width="1.4"/><path d="M0 0v-22M0-8q-15-13-16-1 8 8 16 1M0-14q14-12 16-1-8 7-16 1" fill="#76b89e" stroke="#4e937f" stroke-width="1.4"/>${[0,72,144,216,288].map(a=>`<ellipse cx="0" cy="-32" rx="5" ry="9" fill="${color}" transform="rotate(${a} 0 -25)"/>`).join('')}<circle cy="-25" r="4.5" fill="#ffe3a0"/>${label?txt(19,-21,label,'light-text',11,'start'):''}</g>`;}
function foliage(x,y,flip=1){return `<g transform="translate(${x} ${y}) scale(${flip} 1)" opacity=".85"><path d="M0 40Q-5-40 30-135" fill="none" stroke="#548d74" stroke-width="6"/>${[0,1,2,3,4].map(i=>`<path d="M${i*6} ${25-i*30}q-70-45-47-66 50-1 47 66M${i*6} ${12-i*30}q62-31 52-50-40-10-52 50" fill="${i%2?'#347b69':'#286452'}" stroke="#58917a" stroke-width="1"/>`).join('')}<path d="M-40 31h80l-12 55H-27z" fill="#53716b" stroke="#71958a" stroke-width="3"/></g>`;}
function room(kind='greenhouse'){
 let str=`<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#152d42"/><stop offset="1" stop-color="#386765"/></linearGradient><linearGradient id="glass" x2="0" y2="1"><stop stop-color="#3e7b7e" stop-opacity=".5"/><stop offset="1" stop-color="#193f4b" stop-opacity=".8"/></linearGradient><linearGradient id="floor" x2="0" y2="1"><stop stop-color="#375b53"/><stop offset="1" stop-color="#152f3b"/></linearGradient><radialGradient id="light"><stop stop-color="#f9d180" stop-opacity=".4"/><stop offset="1" stop-color="#f9d180" stop-opacity="0"/></radialGradient><filter id="shadow"><feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#092733" flood-opacity=".4"/></filter></defs><rect width="1200" height="640" fill="url(#sky)"/>`;
 for(let i=0;i<34;i++)str+=`<circle class="star" cx="${(i*157+31)%1200}" cy="${(i*43+19)%290}" r="${i%3?1.3:2.2}" fill="#c4d9c4" opacity=".7" style="animation-delay:${i%5}s"/>`;
 str+=`<circle cx="1040" cy="95" r="39" fill="#f5dea4"/><circle cx="1053" cy="83" r="33" fill="#1d3949"/><path d="M0 305Q140 220 310 300T650 278T1000 260T1250 300V640H0Z" fill="#214b4c"/><path d="M0 365Q210 280 440 352T860 324T1250 340V640H0Z" fill="#193f42"/><path d="M0 470Q600 410 1200 470V640H0Z" fill="url(#floor)"/>`;
 if(kind==='outside'){
  str+=`<ellipse cx="785" cy="533" rx="300" ry="66" fill="#102c3655"/><path d="M530 456V225Q790-25 1050 225V456Z" fill="url(#glass)" stroke="#90b4a1" stroke-width="6"/><path d="M530 225H1050M555 340H1025M650 130V456M790 84V456M930 130V456" fill="none" stroke="#709f9266" stroke-width="4"/><path d="M740 456V300q50-55 100 0v156" fill="#d4c99440" stroke="#c5ca9c" stroke-width="4"/><path d="M780 300V456" stroke="#c5ca9c" stroke-width="3"/><path d="M740 456 680 640H980L840 456Z" fill="#ad9e7648"/>`;
  [580,650,890,980].forEach((x,i)=>str+=flower(x,440,i%2?'#e7c26c':'#87c2d8',1.6));str+=foliage(520,450,-1)+foliage(1090,460,1);
 }else{
  str+=`<path d="M110 560V190Q600-110 1090 190V560" fill="url(#glass)" stroke="#5d9288" stroke-width="6"/><path d="M110 190H1090M110 330H1090M300 85V560M600 40V560M900 85V560" stroke="#76a39535" stroke-width="4" fill="none"/><path d="M150 515H1050L1150 640H50Z" fill="#527b6635"/>`;
  if(kind==='archive')for(let a=0;a<2;a++){const x=a?1035:38;str+=rrect(x,170,125,350,'#28454c','#56716b',8);for(let j=0;j<4;j++){str+=`<path d="M${x} ${240+j*75}h125" stroke="#a38d67" stroke-width="8"/>`;for(let k=0;k<5;k++)str+=rrect(x+9+k*22,195+j*75,16,42,['#9b8965','#668f84','#a5ad84'][k%3],'#bcb08a',2);}}
  str+=foliage(65,510)+foliage(1135,510,-1);
 }
 str+=`<path d="M30 90Q600 185 1170 90" fill="none" stroke="#254a4c" stroke-width="3"/>`;
 [170,380,600,820,1030].forEach((x,i)=>{const y=95+Math.sin((x/1200)*Math.PI)*40;str+=`<circle cx="${x}" cy="${y+25}" r="65" fill="url(#light)"/><path d="M${x} ${y}v18" stroke="#91a18b" stroke-width="2"/><path d="M${x-10} ${y+17}h20l5 16h-30z" fill="#e8c889"/><ellipse cx="${x}" cy="${y+35}" rx="13" ry="4" fill="#ffe4a2"/>`;});
 for(let i=0;i<8;i++)str+=`<circle class="firefly" cx="${(i*173+55)%1200}" cy="${410+(i*41)%160}" r="2.5" fill="#e2df9a" style="animation-delay:${i*.7}s"/>`;
 return str;
}
function board(){return rrect(205,135,790,440,'#234b50','#71978a',22)+`<rect x="222" y="150" width="756" height="406" rx="14" fill="#7aa18312"/>${[0,1,2,3,4,5,6,7,8,9,10].map(i=>`<path d="M${245+i*68} 160V534" stroke="#97c4b916"/>`).join('')}${[0,1,2,3,4,5,6,7,8,9].map(i=>`<path d="M235 ${510-i*38}H960" stroke="#97c4b916"/>`).join('')}`;}
const px=p=>245+p[0]*68,py=p=>510-p[1]*38;
function potMap(){let out=board();K.points.forEach((p,i)=>{const color=s.labels?COLORS[s.labels[i]]:'#b6c1ac',focus=s.screen==='l1-assign'&&i===K.keyPoints[s.i];if(focus&&!s.pending){out+=`<g id="assignment-token" ${attr('flower-token','拖动当前花卉到一个中心',`data-drag="flower"`)} transform="translate(${px(p)} ${py(p)})">${flower(0,0,color,1.1,String.fromCharCode(65+i))}</g>${spotlight(px(p),py(p)-18,'拖动这盆花',23)}`;}else out+=flower(px(p),py(p),color,.9,String.fromCharCode(65+i));});return out;}
function center(x,y,n,active=false){return `<circle class="focus-ring" cx="${x}" cy="${y}" r="23" fill="#143c47" stroke="${COLORS[n]}" stroke-width="3"/>${txt(x,y+7,n+1,'white-text',19)}${active?`<circle class="pulse-ring" cx="${x}" cy="${y}" r="32"/>`:''}`;}
function showCenters(clickable=false){return s.centers.map((p,i)=>`<g ${clickable&&!s.pending?attr('assign',`选择中心 ${i+1}`,`data-center="${i}"`):''}>${center(px(p),py(p)-15,i,clickable&&!s.pending)}</g>`).join('');}
function avatar(){return `<svg class="guide-avatar" viewBox="0 0 100 115" aria-hidden="true"><path d="M47 24Q29-7 14 7q-4 26 34 27M52 24Q70-5 86 8q2 24-34 27" fill="#6baf8e" stroke="#477e69" stroke-width="2"/><path d="M50 30V12" stroke="#447c65" stroke-width="4"/><path d="M18 66q-15 6-12 22M82 66q16 6 11 22" fill="none" stroke="#8aaca0" stroke-width="8" stroke-linecap="round"/><rect x="18" y="29" width="64" height="65" rx="26" fill="#aecbb7" stroke="#759e8b" stroke-width="3"/><rect x="25" y="40" width="50" height="34" rx="13" fill="#25565a"/><circle cx="38" cy="55" r="4" fill="#ffe5a1"/><circle cx="62" cy="55" r="4" fill="#ffe5a1"/><path d="M43 65q7 5 14 0" fill="none" stroke="#c0eccb" stroke-width="2"/><circle cx="50" cy="84" r="5" fill="#f2ca7d"/><path d="M31 92v12M69 92v12" stroke="#6d9986" stroke-width="10" stroke-linecap="round"/></svg>`;}
function shell(art,objective,step=''){return `<svg class="world" viewBox="0 0 1200 640" role="group" aria-label="${esc(objective||'夜色里的花卉温室')}">${art}</svg><div class="scene-overlay">${objective?`<div class="objective"><small>${s.level?`第 ${s.level} 关 · ${names[s.level]}`:'知行岛 · 温室谜案'}</small><strong>${esc(objective)}</strong></div>`:''}${step?`<span class="step-indicator">${step}</span>`:''}</div>`;}
function choices(items){return `<div class="choice-strip">${items.map(([id,icon,label,sub,extra=''])=>`<button class="action-card" data-action="${id}" ${extra}><b>${icon}</b>${label}${sub?`<small>${sub}</small>`:''}</button>`).join('')}</div>`;}
const message=(base)=>s.message||base;
function guide(text,buttons=[],sub='',hint=true){return avatar()+`<div class="speech"><div class="speaker">小芽 · 你的探索搭档 ${s.tone?`<span class="status ${s.tone==='wrong'?'wrong':''}">${s.tone==='wrong'?'再试一次':'操作正确'}</span>`:''}</div><p>${esc(message(text))}</p>${sub?`<span class="subtext">${esc(sub)}</span>`:''}</div><div class="dialogue-actions">${s.pending?'<button class="button primary" data-action="continue">继续 →</button>':buttons.map(([action,text,style='primary'])=>`<button class="button ${style}" data-action="${action}">${text}</button>`).join('')}${hint&&!s.pending?'<button class="button quiet" data-action="hint">✧ 提示</button>':''}</div>`;}
function knnMap(result,mode='fault'){
 const row=N.data.validation[1],q=result.results[1],X=x=>285+(x-1.5)/4.5*610,Y=y=>495-(y-1.2)/2.6*280;
 let out=rrect(205,145,790,420,'#224a53','#789d8b',22);
 q.neighbors.forEach(n=>out+=`<path d="M${X(row.x[0])} ${Y(row.x[1])}L${X(n.x[0])} ${Y(n.x[1])}" stroke="${mode==='fault'?'#f3bd72':'#a3e5bc'}" stroke-width="3" stroke-dasharray="8 7"/>`);
 const ids=new Set(q.neighbors.map(p=>p.id));N.data.train.forEach(p=>out+=flower(X(p.x[0]),Y(p.x[1]),p.label?'#f0bf73':'#8ed3ec',ids.has(p.id)?.8:.52));
 out+=`<g ${s.screen==='l2-observe'&&!s.pending?attr('inspect-wrong','检查发光的错例 V02'):''}>${flower(X(row.x[0]),Y(row.x[1]),'#e5c184',1.5)}${spotlight(X(row.x[0]),Y(row.x[1])-20,s.screen==='l2-observe'?'检查错例':'V02',32)}</g>`;
 out+=txt(600,185,'48 株训练花卉 · 同一批 20 株验证花卉','light-text',15)+txt(600,550,`当前正确 ${result.correct} / 20　　K = 3`,'gold-text',19);
 return out;
}
function render(){
 let art='',overlay='',objective='',step='',speech='',buttons=[],sub='',hint=true;
 const scene=s.screen;let bg=room(s.level===3?'archive':scene==='home'||scene==='map'||scene==='victory'||scene==='ending'?'outside':'greenhouse');
 if(scene==='home'){
  art=bg;overlay='<div class="splash-title"><small>A LITTLE MACHINE LEARNING ADVENTURE</small><h1>温室里的<br>三个谜题</h1><div class="title-rule"></div><p>拨开迷雾，让知识在指尖生长。</p></div>';
  speech='嗨，我是小芽！温室里发生了三件怪事。和我一起，用数据找出答案吧。';buttons=[['map','开始冒险 →']];hint=false;
 }else if(scene==='map'){
  art=bg;overlay='<div class="collection"><small>CHOOSE YOUR NEXT STOP</small><h1>今夜的探索路线</h1><p>完成当前委托，下一处灯火就会亮起。</p></div>';
  art+=`<path d="M300 440Q600 300 900 440" stroke="#d9ca8e55" stroke-width="3" stroke-dasharray="8 10" fill="none"/>`;
  [300,600,900].forEach((x,i)=>{art+=`<circle cx="${x}" cy="430" r="59" fill="#173c49" stroke="${s.done.includes(i+1)?'#98dcc2':'#9f9873'}" stroke-width="3"/>${txt(x,444,['✳','⌁','◇'][i],'gold-text',42)}`;});
  overlay+=choices([1,2,3].map(n=>['enter',s.done.includes(n)?'✓':n>1&&!s.done.includes(n-1)?'⌑':'0'+n,names[n],s.done.includes(n)?'已点亮 · 可以重玩':n>1&&!s.done.includes(n-1)?'完成前一关后解锁':'点此进入',`data-level="${n}" ${n>1&&!s.done.includes(n-1)?'disabled class="locked"':''}`]));
  speech='先进入花卉温室。每次只做一件事，跟着发光物体和我的提示走。';if(s.done.length) speech=s.done.length===3?'三处灯火都点亮了！你可以重玩任意关卡，或从菜单导出冒险记录。':`已经点亮 ${s.done.length} 处灯火。点击下一处已解锁的地点，继续探索。`;hint=false;
 }else if(scene==='l1-intro'){
  art=bg+potMap();objective='委托一：让相似的花找到同伴';step='出发';speech='21 盆花还没有名字。先放下 3 个中心，再让每盆花去找最近的中心。';buttons=[['l1-begin','走进温室 →']];sub='这一关，你会亲手完成 KMeans 的分配与均值更新。';
 }else if(scene==='l1-place'){
  art=bg+potMap()+showCenters();objective=`放置中心 ${s.i+1}：选择一处空地标`;step=`${s.i+1} / 3`;
  const slots=[[2,2],[8,2],[5,7]];
  if(!s.pending){slots.forEach((p,j)=>{if(s.centers.some(c=>K.distance2(c,p)<.01))return;art+=`<g ${attr('place','把中心放到地标 '+(j+1),`data-slot="${j}"`)}>${rrect(px(p)-29,py(p)-38,58,50,'#264f5355','#e8d291',12)}${txt(px(p),py(p)-5,'＋','gold-text',31)}<circle class="pulse-ring" cx="${px(p)}" cy="${py(p)-15}" r="39"/></g>`;});art+=`<g id="drag-token" ${attr('token','拖动中心标记到发光地标',`data-drag="center"`)} transform="translate(205 350)">${center(0,0,s.i,true)}${txt(0,53,'中心标记','gold-text',15)}</g>`;}
  speech=`把左边的中心 ${s.i+1} 标记拖进一个空地标，也可以直接点击地标。`;sub='发光的虚线圈就是当前可操作区域。';
 }else if(scene==='l1-assign'){
  const point=K.points[K.keyPoints[s.i]],letter=String.fromCharCode(65+K.keyPoints[s.i]);art=bg+potMap()+showCenters(true);
  objective=`花卉 ${letter} 应该交给哪个中心？`;step=`分配 ${s.i+1} / 3`;
  s.centers.forEach((c,i)=>{art+=`<path d="M${px(point)} ${py(point)-15}L${px(c)} ${py(c)-15}" stroke="${COLORS[i]}" stroke-width="1.5" stroke-dasharray="5 6" opacity=".55"/>${txt(px(c),py(c)+32,`距离² ${K.distance2(point,c).toFixed(1)}`,'light-text',13)}`;});
  speech=`拖动 ${letter} 盆花，交给你判断的中心。也可以点选中心进行尝试。`;sub='三个中心都可操作；观察连线和距离，再作判断。';
 }else if(scene==='l1-mean'){
  art=bg+potMap();const mean=K.means(K.points,s.labels)[s.i],members=K.points.filter((p,i)=>s.labels[i]===s.i);
  objective=`移动中心 ${s.i+1}：让它代表整组花`;step=`均值 ${s.i+1} / 3`;
  K.points.forEach((p,j)=>{if(s.labels[j]===s.i)art+=`<circle cx="${px(p)}" cy="${py(p)-15}" r="23" fill="none" stroke="${COLORS[s.i]}" opacity=".6"/>`;});
  art+=txt(600,188,`${members.length} 盆花：横坐标总和 ${members.reduce((a,p)=>a+p[0],0)}；纵坐标总和 ${members.reduce((a,p)=>a+p[1],0)}`,'gold-text',15);
  const opts=meanOptions();
  opts.forEach((p,j)=>{art+=`<g ${!s.pending?attr('mean','选择均值位置 '+(j+1),`data-option="${j}"`):''}><circle class="focus-ring" cx="${px(p)}" cy="${py(p)-15}" r="25" fill="#173c47" stroke="#edd391" stroke-width="2"/>${txt(px(p),py(p)-9,String.fromCharCode(65+j),'gold-text',19)}${txt(px(p),py(p)+35,`(${p[0].toFixed(2)}, ${p[1].toFixed(2)})`,'white-text',13)}${!s.pending?`<circle class="pulse-ring" cx="${px(p)}" cy="${py(p)-15}" r="32"/>`:''}</g>`;});
  if(!s.pending)art+=`<g id="mean-token" ${attr('mean-token','拖动中心到候选落点',`data-drag="mean"`)} transform="translate(205 350)">${center(0,0,s.i,true)}${txt(0,55,'待移动中心','gold-text',14)}</g>`;
  speech='拖动中心到一个候选位置，观察这次移动对整组花的距离有什么影响。';sub='三个位置同样可操作。坐标总和与成员数，是可用的计算线索。';
 }else if(scene==='l1-check'){
  art=bg+potMap()+showCenters();objective='中心已经移动，现在该检查什么？';step='稳定复查';
  if(!s.pending)overlay=choices([['check','↻','按最近中心重新分配','检查是否有花需要换组'],['stop-early','✓','直接宣布结束','中心已经完成了移动']]);
  speech='中心变了，有些花也许想换组。选择下一步，把“已经稳定”变成有依据的结论。';
 }else if(scene==='l2-intro'){
  art=bg+scanner('？','识别站等待启动');objective='委托二：识别站突然认错了';step='出发';speech='测量仪换新后，同样的花却频频被认错。先运行一次，保留故障现场。';buttons=[['fault-run','启动识别站 →']];sub='模型仍使用 K = 3。先找证据，再动手修复。';
 }else if(scene==='l2-observe'){
  art=bg+knnMap(s.baseline);objective='点击被认错的 V02，检查它找了谁';step='调查 1 / 3';speech='正确 11 / 20。看那盆发光的 V02：模型连出的 3 条线，真的连到了相似的花吗？';sub='点击发光的验证花卉，打开它的距离档案。';
 }else if(scene==='l2-distance'){
  const q=s.baseline.results[1],share=q.share;art=bg+rrect(270,200,660,310,'#203f4d','#82a99a',22)+txt(600,248,'V02 · 距离的秘密','gold-text',24)+txt(330,308,'花瓣长度贡献','light-text',16,'start')+txt(330,395,'花萼宽度贡献','light-text',16,'start')+rrect(330,325,Math.max(7,(1-share)*480),27,'#8bcde4','#adddec',6)+rrect(330,412,share*480,27,'#e8bb6d','#f5d49c',6)+txt(830,433,(share*100).toFixed(2)+'%','white-text',19,'start');
  objective='调查测量仪的交接记录';step='调查 2 / 3';
  if(!s.pending){art+=`<g ${attr('equipment','翻开测量仪交接记录')}>${rrect(490,480,220,55,'#5d7260','#e5cd91',9)}${txt(600,515,'▤ 设备交接记录','gold-text',18)}${spotlight(600,510,'翻开这份记录',43)}</g>`;}
  speech='几乎所有距离都由花萼宽度决定。点击发光的交接记录，看看测量单位发生了什么。';
 }else if(scene==='l2-record'){
  art=bg;objective='线索：同一个长度，数字为何变大了？';step='设备记录';overlay='<article class="record-paper"><h2>测量仪 · 交接记录</h2><div class="paper-line">旧设备：花萼宽度以 <b>cm</b> 记录</div><div class="paper-line">新设备：花萼宽度以 <b>μm</b> 输出</div><div class="paper-line"><b>1 cm = 10 000 μm</b></div><div class="paper-line">花瓣长度仍以 cm 记录。</div><span class="seal">温室<br>设备组</span></article>';
  speech='两台设备记录了同一个长度。把这份记录和刚才的距离拆解放在一起，提出你的修复想法。';buttons=[['repair-tools','去工具台试验 →']];
 }else if(scene==='l2-tools'){
  art=bg+repairWorkbench();objective='选一个模块，拖入实验槽测试';step='修复 3 / 3';
  speech='三种模块都可以试。每次只接入一件，用同一批花比较结果，再判断是否修复。';sub='没有试次惩罚；每次试验都会保留实际识别结果。';
 }else if(scene==='l2-compare'){
  art=bg+knnMap(s.repair,'fixed');objective='同一盆 V02，投票者已经变了';step='验证修复';
  speech=`固定 K = 3、固定验证花卉，正确数从 ${s.baseline.correct} / 20 变成 ${s.repair.correct} / 20。现在可以保存这次受控修复。`;buttons=[['save-repair','保存修复证据 →']];sub='这是课堂验证结果。标准化的均值与标准差只从训练部分计算。';
 }else if(scene==='l3-intro'){
  art=bg+scanner('100%','温室鉴别报告');objective='委托三：一份完美的成绩单';step='出发';speech='这份报告一次也没认错。高分可能合理，也可能有信息越界。先复算，再调查。';buttons=[['open-report','打开成绩单 →']];
 }else if(scene==='l3-fields'){
  art=bg;objective='阅读三份档案，判断各自应该去哪里';step=`档案 ${Object.keys(s.fieldJudgments).length} / 3`;
  [['petalLength','花瓣长度','尺'],['petalWidth','花瓣宽度','尺'],['afterResult','鉴定回执码','函']].forEach(([key,title,icon],i)=>{let x=260+i*270,done=key in s.fieldJudgments;art+=`<g ${!s.pending&&!done?attr('field','翻查'+title+'的采集时间',`data-field="${key}"`):''}>${rrect(x,230,220,240,done?'#8eaa92':'#d6c7a1','#f0dcab',13)}<path d="M${x+20} 265h180" stroke="#b0a485"/>${txt(x+110,322,done?'✓':icon,'dark-text',54)}${txt(x+110,382,title,'dark-text',21)}${txt(x+110,425,done?'已归类':'点击翻查','dark-text',14)}<rect class="focus-ring" x="${x}" y="230" width="220" height="240" rx="13" fill="none"/>${!s.pending&&!done?`<rect class="pulse-ring" x="${x-7}" y="223" width="234" height="254" rx="17"/>`:''}</g>`;});
  speech='打开一份档案，观察采集时间，再把它归入模型输入或归档区。';
 }else if(scene==='l3-field-detail'){
  const field=L.fields.find(f=>f.key===s.field);art=bg+fieldWorkbench(field);objective='观察记录，把档案拖入你判断的区域';step='字段档案';
  speech='左右两个区域都可以接收档案。比较预测时刻和数据产生时刻，再作决定。';sub='点击接收区也能完成同样的归类操作。';
 }else if(scene==='l3-overlap'){
  art=bg+trayWorkbench();objective='比较样本身份，整理训练托盘';step='调查 2 / 3';speech='三叠训练记录都可以移动。比较两侧编号，把你认为应移出的那一叠拖入隔离区。';sub='验证托盘固定保留；编号表示样本身份。';
 }else if(scene==='l3-scope'){
  art=bg+rrect(445,220,310,270,'#284e57','#a7b7a0',25)+txt(600,265,'尺度校准仪','gold-text',24)+txt(600,312,'正在确定均值与标准差','light-text',15);
  const mean=s.config.scope==='train'?L.fitScaler(L.train,['petalLength']).petalLength.mean:L.fitScaler(L.train.concat(L.validation),['petalLength']).petalLength.mean;
  art+=txt(600,391,mean.toFixed(4),'white-text',48)+txt(600,426,'花瓣长度均值','tiny',14);
  art+=`<path d="M200 350H445" stroke="#91cfb5" stroke-width="16"/><path d="M755 350H1000" stroke="${s.pending?'#3d6668':'#e4b67d'}" stroke-width="16" ${s.pending?'stroke-dasharray="12 16"':''}/>`;
  art+=plug('train',220,350,'训练部分','24 条')+plug('validation',980,350,'验证部分',s.pending?'已断开':'12 条')+equalZone(495,520,210,63,'停用插槽');
  objective='这把尺子应从哪些记录中学习？';step='调查 3 / 3';speech='两个接头都可移动。观察数据来源，把你判断不应参与校准的接头拖到停用插槽。';sub='均值与标准差也来自数据；验证对象始终固定。';
 }else if(scene==='l3-submit'){
  const result=L.evaluate(s.config);art=bg+rrect(250,190,300,255,'#4d6158','#e2ca8e',17)+rrect(650,190,300,255,'#315b59','#8ac5aa',17)+txt(400,241,'接手的原报告','gold-text',20)+txt(400,328,'100%','white-text',58)+txt(400,388,'含 3 处信息越界','light-text',16)+txt(800,241,'修复后的报告','gold-text',20)+txt(800,328,(result.accuracy*100).toFixed(0)+'%','white-text',58)+txt(800,388,'同一批验证 · 边界正确','light-text',16);
  objective='分数改变了，你会交付哪个方案？';step='交付';if(!s.pending)overlay=choices([['submit-clean','◇','提交当前方案','保留当前流程与记录'],['restore-leak','↶','恢复接手方案','使用原来的配置']]);
  speech=`现在是 ${result.correct} / ${result.total}。把三次调查得到的证据放在一起，再作交付决定。`;sub='成绩和实验过程，需要一起解释。';
 }else if(scene==='victory'){
  art=room('outside');const title=['','你找到了花卉的分组','识别站恢复正常了','满分档案的谜底揭开了'][s.level];
  overlay=`<div class="victory-tag"><small>CHAPTER COMPLETE</small><h1>${title}</h1><div class="badge-big">${['','✳','⌁','◇'][s.level]}</div><p>${['','最近中心分配 → 均值更新 → 稳定复查。你亲手走过了一轮聚类。','固定 K 和验证对象，只改变尺度处理。修复由对照实验证明。','分数可以下降，信息边界必须正确。你交付了一份有证据的报告。'][s.level]}</p></div>`;
  speech=['','第一盏灯亮了！花卉还没有物种标签，测量相近只是分组的依据。','第二盏灯亮了！下一份满分报告，需要你刚学会的实验判断。','三盏灯都亮了！你学会了分组、修复模型，也学会了检查分数的来路。'][s.level];buttons=[[s.level===3?'ending':'map',s.level===3?'完成这段冒险 →':'返回地图，继续探索 →']];hint=false;
 }else if(scene==='ending'){
  art=room('outside');overlay='<div class="victory-tag"><small>TO BE CONTINUED</small><h1>知识，已经成为你的工具</h1><div class="badge-big">✦</div><p>花卉温室 · 近邻识别站 · 满分档案室<br>三个委托，三份属于你的实验证据。</p></div>';speech='这段旅程结束了。你可以从菜单导出冒险记录，或回到地图重玩。';buttons=[['map','回到探索地图 →']];hint=false;
 }else{go('home');return;}
 if(s.pending)overlay='';
 let mobile=[];
 if(!s.pending){
  if(scene==='l1-place')mobile=[[0,'左下地标'],[1,'右下地标'],[2,'上方地标']].filter(([i])=>!s.centers.some(c=>K.distance2(c,[[2,2],[8,2],[5,7]][i])<.01)).map(([i,label])=>['place',label,`data-slot="${i}"`]);
  if(scene==='l1-assign')mobile=s.centers.map((c,i)=>['assign',`中心 ${i+1} · 距离² ${K.distance2(K.points[K.keyPoints[s.i]],c).toFixed(1)}`,`data-center="${i}"`]);
  if(scene==='l1-mean'){const m=K.means(K.points,s.labels)[s.i],correct=(s.i+1+s.rounds)%3,others=[[m[0]-1.1,m[1]],[m[0]+1.1,m[1]]];mobile=[0,1,2].map(i=>{const p=i===correct?m:others.shift();return ['mean',`${String.fromCharCode(65+i)} (${p[0].toFixed(2)}, ${p[1].toFixed(2)})`,`data-option="${i}"`];});const members=K.points.filter((p,i)=>s.labels[i]===s.i);sub=`${members.length} 盆：横坐标总和 ${members.reduce((a,p)=>a+p[0],0)}，纵坐标总和 ${members.reduce((a,p)=>a+p[1],0)}；各自除以 ${members.length}。`;}
  if(scene==='l2-observe')mobile=[['inspect-wrong','检查发光的 V02','']];
  if(scene==='l2-distance')mobile=[['equipment','翻查设备交接记录','']];
  if(scene==='l2-tools')mobile=[['repair-unit','单位转换器',''],['repair-standard','标准化模块',''],['repair-k','邻居扩展器','']];
  if(scene==='l3-fields')mobile=[['petalLength','花瓣长度'],['petalWidth','花瓣宽度'],['afterResult','鉴定回执码']].filter(([key])=>!(key in s.fieldJudgments)).map(([key,label])=>['field',label,`data-field="${key}"`]);
  if(scene==='l3-field-detail')mobile=[['field-keep','模型输入',''],['field-store','归档区','']];
  if(scene==='l3-overlap')mobile=[['trainA','T01–T12'],['validation','V01–V12'],['trainB','T13–T24']].map(([key,label])=>['tray-move',label,`data-bundle="${key}"`]);
  if(scene==='l3-scope')mobile=[['unplug-train','训练接头',''],['unplug-validation','验证接头','']];
 }
 const compact=mobile.length?`<div class="mobile-choices">${mobile.map(([action,label,extra])=>`<button class="button dark" data-action="mobile" data-target="${action}" ${extra}>${esc(label)}</button>`).join('')}</div>`:'';
 art+=mascotScene();
 $('#scene').innerHTML=shell(art,objective,step)+`<div class="scene-overlay">${overlay}${compact}</div>`;
 $('#scene').classList.toggle('scene-pass',!!s.pending);
 $('#scene').classList.toggle('attempt-wrong',s.tone==='wrong');
 $('#xp-count').textContent=s.xp;
 $('#dialogue').innerHTML=guide(speech,buttons,sub,hint);
 $('#journey').innerHTML=[1,2,3].map(n=>`<span class="${s.done.includes(n)?'done':s.level===n?'current':''}"><i>${s.done.includes(n)?'✓':n}</i><em>${['','温室','识别站','档案室'][n]}</em></span>`).join('');
 save();
}
function scanner(score,label){return `<g filter="url(#shadow)">${rrect(350,180,500,345,'#2b5057','#a8b39b',28)}${rrect(385,213,430,215,'#173b49','#6b968c',14)}${txt(600,268,label,'gold-text',20)}${txt(600,362,score,'white-text',68)}<circle cx="445" cy="474" r="14" fill="#83c5a7"/><circle cx="490" cy="474" r="9" fill="#d0b376"/><path d="M560 476h200" stroke="#567e77" stroke-width="8" stroke-linecap="round"/></g>`;}
function repairWorkbench(){
 let out=rrect(380,170,440,235,'#284c55','#84a795',24)+txt(600,215,'模块试验台','gold-text',23);
 out+=equalZone(498,248,204,115,'实验槽')+txt(600,309,s.pending?'✓':'◇','gold-text',36)+txt(600,346,s.lastTrial?`${s.lastTrial.correct} / 20`:'等待接入','white-text',21);
 if(s.lastTrial)out+=txt(600,385,`上次试验：${s.lastTrial.name}`,'light-text',13);
 const tools=[['repair-unit','↔','单位转换器'],['repair-standard','⚖','标准化模块'],['repair-k','＋','邻居扩展器']];
 tools.forEach(([action,icon,label],i)=>{const x=325+i*275;if(!s.pending)out+=`<g id="tool-${i}" ${attr(action,label,`data-drag="tool" data-tool="${action}"`)} transform="translate(${x} 490)">${rrect(-105,-55,210,110,'#42645e','#e8cf95',16)}${txt(0,-8,icon,'gold-text',35)}${txt(0,28,label,'white-text',17)}<rect class="pulse-ring" x="-113" y="-63" width="226" height="126" rx="22"/></g>`;});
 return out;
}
function fieldWorkbench(field){
 let out=equalZone(135,290,200,155,'模型输入')+equalZone(865,290,200,155,'归档区');
 out+=`<g ${!s.pending?attr('field-keep','放入模型输入'):''}>${rrect(145,326,180,107,'#3d645d','#dcce9b',12)}${txt(235,384,'＋ 输入','white-text',24)}</g><g ${!s.pending?attr('field-store','放入归档区'):''}>${rrect(875,326,180,107,'#3d645d','#dcce9b',12)}${txt(965,384,'▤ 归档','white-text',24)}</g>`;
 out+=`<g id="field-token" ${!s.pending?attr('field-token','拖动当前档案到接收区',`data-drag="field"`):''} transform="translate(600 335)">${rrect(-185,-120,370,240,'#e4d8b6','#f8e7bc',12)}${txt(0,-70,field.name,'dark-text',23)}<path d="M-155-45H155" stroke="#ad9b79"/>${txt(0,-9,'预测：人工鉴定之前','dark-text',17)}${txt(0,33,field.when,'dark-text',17)}${txt(0,88,s.pending?'✓ 已归类':'拖动这份档案','dark-text',15)}</g>`;return out;
}
function trayWorkbench(){
 let out=rrect(205,195,350,355,'#284f55','#7da693',20)+rrect(650,195,350,230,'#284f55','#7da693',20)+txt(380,235,'训练托盘','gold-text',22)+txt(825,235,'验证托盘','gold-text',22);
 out+=rrect(690,280,270,95,'#617362','#d6cf9d',10)+txt(825,320,'V01 — V12','white-text',25)+txt(825,353,'固定保留','light-text',14)+equalZone(690,460,270,103,'隔离区');
 [['trainA','T01 — T12'],['validation','V01 — V12'],['trainB','T13 — T24']].forEach(([key,label],i)=>{if(s.pending&&key==='validation')return;out+=`<g id="bundle-${key}" ${!s.pending?attr('tray-move','移动记录 '+label,`data-bundle="${key}" data-drag="bundle"`):''} transform="translate(380 ${290+i*91})">${rrect(-135,-31,270,63,'#59715e','#d7cf9e',10)}${txt(0,8,label,'white-text',22)}${!s.pending?'<rect class="pulse-ring" x="-141" y="-37" width="282" height="75" rx="14"/>':''}</g>`;});return out;
}
function plug(key,x,y,title,detail){return `<g id="plug-${key}" ${!s.pending?attr('unplug-'+key,title+'的数据接头',`data-drag="plug" data-plug="${key}"`):''} transform="translate(${x} ${y})">${rrect(-70,-42,140,84,'#617464','#e3d199',12)}${txt(0,-5,title,'white-text',17)}${txt(0,23,detail,'gold-text',14)}${!s.pending?'<rect class="pulse-ring" x="-79" y="-51" width="158" height="102" rx="18"/>':''}</g>`;}
function mascotScene(){
 const happy=s.tone==='right'||s.screen==='victory',mood=happy?'happy':s.tone==='wrong'?'thinking':'idle';
 let out=`<g class="scene-companion ${mood}" transform="translate(1090 470)"><ellipse cx="27" cy="98" rx="39" ry="10" fill="#0b293555"/><g class="companion-body"><path d="M5 17Q-23-22-35-10q-3 26 40 36M22 14q27-37 42-25 0 31-42 36" fill="#86bb91" stroke="#5b916f" stroke-width="3"/><rect x="-16" y="11" width="89" height="78" rx="32" fill="#b8d2ae" stroke="#729c83" stroke-width="3"/><rect x="-6" y="25" width="69" height="43" rx="18" fill="#29545a"/><g class="mascot-eyes"><circle cx="13" cy="44" r="5" fill="#ffe5a5"/><circle cx="45" cy="44" r="5" fill="#ffe5a5"/></g><path d="${happy?'M13 56q16 15 32 0':mood==='thinking'?'M20 60q8-5 16 0':'M20 56q8 7 16 0'}" fill="none" stroke="#b8ecc4" stroke-width="3" stroke-linecap="round"/><circle cx="29" cy="77" r="5" fill="#efcf8a"/><path d="M-16 52q-18 0-18 ${happy?'-20':'10'}M73 52q19 0 20 ${happy?'-20':'10'}" fill="none" stroke="#92b69a" stroke-width="10" stroke-linecap="round"/><path d="M5 88v12M52 88v12" stroke="#8cab91" stroke-width="11" stroke-linecap="round"/></g>${txt(29,-38,happy?'耶！':mood==='thinking'?'唔…再观察一下':'小芽陪你探索','light-text',14)}</g>`;
 if(s.level===3){out+=`<g class="archive-owl" transform="translate(110 545)"><ellipse cy="39" rx="36" ry="9" fill="#0c293344"/><path d="M-29 7-35-35-10-25Q2-34 13-25L37-35 30 10q-1 33-30 33T-29 7" fill="#b8a786" stroke="#e2cc9c" stroke-width="2"/><path d="M-25 10Q0-12 25 10L0 36Z" fill="#dfc99f"/><g class="mascot-eyes"><circle cx="-13" cy="-6" r="13" fill="#f4e8c9"/><circle cx="14" cy="-6" r="13" fill="#f4e8c9"/><circle cx="-11" cy="-5" r="5" fill="#30545b"/><circle cx="12" cy="-5" r="5" fill="#30545b"/></g><path d="M-4 6h8l-4 9z" fill="#c7874f"/><path d="M-17 42h10m14 0h10" stroke="#d8b779" stroke-width="4" stroke-linecap="round"/></g>`;}
 else out+=`<g class="sprout-pal" transform="translate(98 555)"><ellipse cy="31" rx="31" ry="8" fill="#0c293344"/><path d="M0-27q-30-30-40-11 6 24 40 22M0-27q28-29 37-10-4 20-37 21" fill="#7db997"/><rect x="-26" y="-13" width="52" height="45" rx="17" fill="#c99b72" stroke="#e4bc88" stroke-width="2"/><circle cx="-9" cy="4" r="3" fill="#34565c"/><circle cx="9" cy="4" r="3" fill="#34565c"/><path d="M-7 16q7 6 14 0" fill="none" stroke="#805c4b" stroke-width="2"/></g>`;
 out+=`<g class="firefly-pal" transform="translate(1055 205)"><ellipse cx="-7" cy="-5" rx="10" ry="6" fill="#b8e4dd77" transform="rotate(25)"/><ellipse cx="8" cy="-5" rx="10" ry="6" fill="#b8e4dd77" transform="rotate(-25)"/><circle cy="4" r="11" fill="#f3d785"/><circle cx="-3" cy="2" r="1.5" fill="#4e6559"/><circle cx="3" cy="2" r="1.5" fill="#4e6559"/></g>`;
 return out;
}
function hint(){
 s.hint=Math.min(2,s.hint+1);s.tone='';
 const clues={
  'l1-intro':'最近中心分配和均值更新会反复进行，直到分配不再改变。',
  'l1-place':'点选带虚线圈的“＋”地标，就能把当前中心放下。三个地标各放一个中心。',
  'l1-assign':s.hint===1?'距离平方能衡量一盆花与中心的差异。比较三个候选的数值。':'试着把花交给一个中心，观察反馈，再用同一条距离规则检验你的想法。',
  'l1-mean':s.hint===1?'一个中心需要代表整组成员，而不只是其中一盆花。':'把横、纵坐标的总和分别除以成员数，再与候选坐标比较；也可以先尝试一个位置观察距离变化。',
  'l1-check':'更新中心后，重新检查每盆花最近的中心。只有分配不再变化，才有稳定的证据。',
  'l2-intro':'先运行原方案。修复之后，才能和同一批验证花卉上的故障成绩比较。',
  'l2-observe':'点击带光圈的大盆栽 V02。它是验证样本，三条连线指向实际参与投票的训练近邻。',
  'l2-distance':'点击下方发光的“设备交接记录”。看看两个特征是否使用了相同的数值尺度。',
  'l2-record':'厘米和微米可以描述同一个长度，但直接拿原数字算距离会放大某个特征的作用。',
  'l2-tools':s.hint===1?'把模块的作用与设备记录、距离贡献放在一起比较，先提出一个可以检验的想法。':'观察一件模块是否改变了距离的计算，还是只改变了投票者数量。保留同一批验证对象作比较。',
  'l2-compare':'修复改变了尺度处理，没有改变 K、训练花卉或验证花卉。',
  'l3-intro':'100% 是调查线索。是否可信要检查信息来自哪里、什么时候可以取得。',
  'l3-fields':'每份档案都记录了产生时间。用同一个预测时刻检查全部字段。',
  'l3-field-detail':'想象你正站在预测发生的那一刻：手边是否已经能拿到这份数据？',
  'l3-overlap':s.hint===1?'编号代表同一株花的身份。比较两侧的集合是否有交集。':'改变训练托盘前，先检查你选择的那一叠记录与验证托盘是否包含同一批对象。',
  'l3-scope':'均值与标准差也是从数据学到的。比较两个数据来源的职责，判断哪些记录可以参与这次学习。',
  'l3-submit':'选择信息边界正确的报告。分数降低也可以是一次成功的修复。'
 };
 s.message=clues[s.screen]||'跟着当前发光区域操作；完成当前任务后，继续按钮才会出现。';record('查看提示',{tier:s.hint});save();render();
}
function handle(action,el){
 if(s.pending&&action!=='continue')return;
 if(action==='mobile'){handle(el.dataset.target,el);return;}
 if(action==='continue'){if(!s.pending)return;const data=clone(s.pending),screen=data.screen;delete data.screen;go(screen,data);return;}
 if(action==='hint'){hint();return;}
 if(action==='map'){go('map');return;}
 if(action==='enter'){const n=Number(el.dataset.level);if(s.returnScreen&&s.level===n&&!s.done.includes(n)){const screen=s.returnScreen,pending=s.returnPending;s.returnScreen=null;s.returnPending=null;go(screen);s.pending=pending;save();render();}else startLevel(n);return;}
 if(action==='l1-begin'&&s.screen==='l1-intro'){go('l1-place',{i:0});return;}
 if(action==='token'){wrong('拖动这个标记到空地标后松开；也可以直接点击带“＋”的地标。');return;}
 if(action==='flower-token'||action==='mean-token'||action==='field-token'){s.message='把这个物体拖到你判断的位置，再松开。光圈标出的是可操作区。';s.tone='';save();render();return;}
 if(action==='place'&&s.screen==='l1-place'){
  const slots=[[2,2],[8,2],[5,7]],p=slots[Number(el.dataset.slot)];if(!p)return;
  if(s.centers.some(c=>K.distance2(c,p)<.01)){wrong('这里已经有中心了。选择另一个空地标。');return;}
  s.centers.push(p.slice());record('放置中心',{number:s.i+1,position:p});
  passed(`中心 ${s.i+1} 放好了。${s.i===2?'三个中心准备就绪，接下来由你分配花卉。':'下一幕，再放下一个中心。'}`,s.i===2?'l1-assign':'l1-place',{i:s.i===2?0:s.i+1});return;
 }
 if(action==='assign'&&s.screen==='l1-assign'){
  const index=K.keyPoints[s.i],expected=K.assign([K.points[index]],s.centers)[0],chosen=+el.dataset.center;
  if(chosen!==expected){wrong(`中心 ${chosen+1} 的距离平方为 ${K.distance2(K.points[index],s.centers[chosen]).toFixed(1)}。再找找有没有更近的中心。`);return;}
  s.assignmentFlash={sample:index,center:chosen};record('手动分配',{sample:String.fromCharCode(65+index),center:chosen+1});
  if(s.i===2){s.labels=K.assign(K.points,s.centers);s.manual=3;passed('三盆关键花卉都分对了！其余花卉也按同一条最近中心规则完成分配。','l1-mean',{i:0});}
  else passed('选对了！分组依据是到中心的距离。下一幕再分配一盆。','l1-assign',{i:s.i+1});return;
 }
 if(action==='mean'&&s.screen==='l1-mean'){
  if(+el.dataset.option!==(s.i+1+s.rounds)%3){const candidate=meanOptions()[+el.dataset.option],trial=clone(s.centers);trial[s.i]=candidate;const objective=K.objective(K.points,trial,s.labels);record('均值位置试验',{candidate,objective});wrong(`这次候选位置的距离平方和为 ${objective.toFixed(2)}。还能让中心更好地代表整组花吗？`);return;}
  const before=K.objective(K.points,s.centers,s.labels),means=K.means(K.points,s.labels);s.centers[s.i]=means[s.i];const after=K.objective(K.points,s.centers,s.labels);
  record('均值更新',{center:s.i+1,before,after});if(s.i===2)s.rounds++;
  passed(`中心 ${s.i+1} 已移到本簇均值。距离平方和：${before.toFixed(2)} → ${after.toFixed(2)}。`,s.i===2?'l1-check':'l1-mean',{i:s.i===2?0:s.i+1});return;
 }
 if(action==='stop-early'&&s.screen==='l1-check'){wrong('中心移动过，还不能确认成员是否需要换组。先按最近中心规则复查一次。');return;}
 if(action==='check'&&s.screen==='l1-check'){
  const next=K.assign(K.points,s.centers),changes=next.filter((v,i)=>v!==s.labels[i]).length;s.labels=next;
  if(changes){passed(`${changes} 盆花换了组。成员改变后，还要重新计算各簇均值。`,'l1-mean',{i:0});return;}
  const objective=K.objective(K.points,s.centers,s.labels);
  if(objective>30){wrong('分组虽然稳定，距离平方和仍超过目标。请从菜单重新开始本关，尝试更分散的初始中心。');return;}
  complete(1,{centers:s.centers,objective,rounds:s.rounds,manualAssignments:s.manual,stable:K.isStable(K.points,s.centers,s.labels)});return;
 }
 if(action==='fault-run'&&s.screen==='l2-intro'){const baseline=N.evaluate({k:3,unit:'um',standard:false});record('故障基线',{correct:baseline.correct,total:baseline.total});go('l2-observe',{baseline});return;}
 if(action==='inspect-wrong'&&s.screen==='l2-observe'){record('调查错例',{sample:'V02',neighbors:s.baseline.results[1].neighbors.map(r=>r.id)});go('l2-distance');award('clue:neighbors',5,'近邻线索入册');return;}
 if(action==='equipment'&&s.screen==='l2-distance'){record('翻查设备记录',{from:'cm',to:'μm',factor:10000});go('l2-record');award('clue:equipment',5,'设备线索入册');return;}
 if(action==='repair-tools'&&s.screen==='l2-record'){go('l2-tools');return;}
 if(['repair-unit','repair-standard','repair-k'].includes(action)&&s.screen==='l2-tools'){
  const c={k:3,unit:'um',standard:false};if(action==='repair-unit')c.unit='cm';else if(action==='repair-standard')c.standard=true;else c.k=9;
  const result=N.evaluate(c);s.lastTrial={config:c,correct:result.correct,name:action==='repair-unit'?'单位转换器':action==='repair-standard'?'标准化模块':'邻居扩展器'};record('修复尝试',{config:c,correct:result.correct,total:result.total});
  if(action==='repair-k'){wrong(`这次实际正确 ${result.correct} / 20，故障基线是 ${s.baseline.correct} / 20。投票规模改变后，主导距离的因素改变了吗？`);return;}
  if(result.correct<18||!N.controlledPair(s.baseline.config,c)){wrong('这次还没有构成有效修复，再检查尺度和比较条件。');return;}
  const row=s.baseline.results[1],fixed=result.results[1];if(row.prediction===row.label||fixed.prediction!==fixed.label){wrong('V02 仍未修复。继续检查距离尺度。');return;}
  s.repair=result;s.repairConfig=c;passed(`识别结果：${s.baseline.correct} / 20 → ${result.correct} / 20。只改变了${c.standard?'标准化':'单位换算'}，去看看 V02 的新近邻。`,'l2-compare');return;
 }
 if(action==='save-repair'&&s.screen==='l2-compare'){
  const pair={before:'故障现场',after:'修复实验',configBefore:s.baseline.config,configAfter:s.repairConfig,sample:'V02'};const check=N.checkPair(pair);
  if(!check.ok){wrong(check.error);return;}complete(2,check.evidence);return;
 }
 if(action==='open-report'&&s.screen==='l3-intro'){const original=L.evaluate(L.defaultConfig);record('复算原报告',{accuracy:original.accuracy});go('l3-fields',{original});return;}
 if(action==='field'&&s.screen==='l3-fields'){if(s.fieldJudgments[el.dataset.field]!==undefined)return;go('l3-field-detail',{field:el.dataset.field});record('检查字段采集时间',{field:s.field});return;}
 if(['field-keep','field-store'].includes(action)&&s.screen==='l3-field-detail'){
  const field=L.fields.find(f=>f.key===s.field),keep=action==='field-keep';
  if(keep!==field.safe){wrong(keep?'这份记录产生时，预测已经发生。再比较一次两个时刻。':'这项测量在预测发生前已经取得。重新检查你希望模型使用的信息。');return;}
  s.fieldJudgments[s.field]=keep;if(!keep){s.config.features=s.config.features.filter(f=>f!==s.field);s.evidence.post=true;}
  record('字段归类',{field:s.field,keep});const count=Object.keys(s.fieldJudgments).length;
  if(count===3){const r=L.evaluate(s.config);passed(`三份档案已归类。按保留字段重算为 ${r.correct} / ${r.total}；接下来检查样本身份。`,'l3-overlap');}
  else passed(`档案归类成立，已完成 ${count} / 3。把同一个时间规则用于其余记录。`,'l3-fields');return;
 }
 if(action==='tray-move'&&s.screen==='l3-overlap'){
  if(el.dataset.bundle!=='validation'){wrong('这叠记录与验证托盘没有相同的样本编号。观察两侧身份交集，再作整理。');return;}
  s.config.split='clean';s.evidence.overlap=true;const r=L.evaluate(s.config);record('移出验证副本',{accuracy:r.accuracy});passed(`V01—V12 已从训练中移出，验证托盘保持不变。重算结果：${r.correct} / ${r.total}。最后再检查预处理。`,'l3-scope');return;
 }
 if(action==='unplug-train'&&s.screen==='l3-scope'){wrong('这次断开后，校准仪失去了用于学习的记录。比较两个托盘在实验中的职责，再试一次。');return;}
 if(action==='unplug-validation'&&s.screen==='l3-scope'){
  s.config.scope='train';s.evidence.scope=true;s.latest=L.evaluate(s.config);record('修复训练内拟合',{accuracy:s.latest.accuracy});passed(`尺子已只用 24 条训练记录校准。重算正确 ${s.latest.correct} / ${s.latest.total}；即使分数不变，边界也必须修复。`,'l3-submit');return;
 }
 if(action==='restore-leak'&&s.screen==='l3-submit'){wrong('把答案放回去可以制造高分，却无法说明对新对象的能力。请交付信息边界正确的方案。');return;}
 if(action==='submit-clean'&&s.screen==='l3-submit'){
  const result=L.evaluate(s.config);if(!result.legal||!['post','overlap','scope'].every(k=>s.evidence[k])){wrong('还有未修复的信息越界。请重新检查当前委托。');return;}
  complete(3,{before:s.original.accuracy,after:result.accuracy,config:s.config,checked:s.evidence,validationIds:L.validation.map(r=>r.id)});return;
 }
 if(action==='ending'){go('ending');return;}
}
function pause(){
 const root=$('#pause-actions');root.innerHTML=`${s.level&&s.screen!=='map'&&s.screen!=='home'?'<button class="button dark" data-menu="map">回到旅程地图</button><button class="button dark" data-menu="restart">重新开始本关</button>':''}<button class="button dark" data-menu="export">导出冒险记录</button><div class="menu-note">对应教材：1.3 KMeans、2.3 KNN、3.1 可信验证。<br>确定性的教学构造数据，在本机实际计算；课堂验证不代表独立盲测。</div>`;$('#pause-dialog').showModal();
}
$('#pause').onclick=pause;$('#brand').onclick=e=>{e.preventDefault();pause();};$('#close-pause').onclick=()=>$('#pause-dialog').close();
$('#pause-dialog').addEventListener('click',e=>{const b=e.target.closest('[data-menu]');if(!b)return;const a=b.dataset.menu;
 if(a==='map'){const screen=s.screen,pending=s.pending;s.returnScreen=screen;s.returnPending=pending;$('#pause-dialog').close();go('map');}
 else if(a==='restart'){$('#pause-dialog').close();s.returnScreen=null;startLevel(s.level);}
 else if(a==='export'){const output={title:'知行岛·温室谜案',...s,note:'教学构造数据与课堂验证；由实际计算产生的操作记录。'};const url=URL.createObjectURL(new Blob([JSON.stringify(output,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=`知行岛_冒险记录_${new Date().toLocaleDateString('sv-SE')}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
});
$('#game').addEventListener('click',e=>{if(suppressClick)return;const el=e.target.closest('[data-action]');if(el)handle(el.dataset.action,el);});
$('#scene').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('[role="button"]')){e.preventDefault();const el=e.target.closest('[data-action]');if(el)handle(el.dataset.action,el);}});
let drag=null;
function worldPoint(event){const svg=$('#scene svg');const point=svg.createSVGPoint();point.x=event.clientX;point.y=event.clientY;return point.matrixTransform(svg.getScreenCTM().inverse());}
$('#scene').addEventListener('pointerdown',e=>{const el=e.target.closest('[data-drag]');if(!el||s.pending)return;const p=worldPoint(e);drag={id:e.pointerId,el,kind:el.dataset.drag,original:el.getAttribute('transform')||'',x:p.x,y:p.y,startX:p.x,startY:p.y,moved:false};$('#scene').setPointerCapture(e.pointerId);el.classList.add('dragging');e.preventDefault();});
$('#scene').addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const p=worldPoint(e);drag.x=p.x;drag.y=p.y;if(Math.hypot(p.x-drag.startX,p.y-drag.startY)<6&&!drag.moved)return;drag.moved=true;drag.el.setAttribute('transform',`${drag.original} translate(${p.x-drag.startX} ${p.y-drag.startY})`);});
function endDrag(e){
 if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;d.el.classList.remove('dragging');try{$('#scene').releasePointerCapture(e.pointerId);}catch{}
 if(!d.moved)return;suppressClick=true;setTimeout(()=>{suppressClick=false;},180);
 let action=null,data={},points=[];
 if(d.kind==='center'){points=[[2,2],[8,2],[5,7]].map(p=>({x:px(p),y:py(p)-15}));action='place';}
 if(d.kind==='flower'){points=s.centers.map(p=>({x:px(p),y:py(p)-15}));action='assign';}
 if(d.kind==='mean'){points=meanOptions().map(p=>({x:px(p),y:py(p)-15}));action='mean';}
 if(points.length){const distances=points.map(p=>Math.hypot(d.x-p.x,d.y-p.y)),index=distances.indexOf(Math.min(...distances));if(distances[index]<(d.kind==='center'?85:65))data[d.kind==='center'?'slot':d.kind==='flower'?'center':'option']=String(index);else action=null;}
 if(d.kind==='tool'&&Math.abs(d.x-600)<125&&Math.abs(d.y-305)<90)action=d.el.dataset.tool;
 if(d.kind==='field'&&Math.abs(d.y-380)<115){if(Math.abs(d.x-235)<125)action='field-keep';else if(Math.abs(d.x-965)<125)action='field-store';}
 if(d.kind==='bundle'&&Math.abs(d.x-825)<150&&Math.abs(d.y-512)<80){action='tray-move';data.bundle=d.el.dataset.bundle;}
 if(d.kind==='plug'&&Math.abs(d.x-600)<135&&Math.abs(d.y-550)<75)action='unplug-'+d.el.dataset.plug;
 record('拖拽试验',{kind:d.kind,action:action||'未入槽'});
 if(action)handle(action,{dataset:data});else wrong('这个区域没有接收物体。观察发光的接收区，再调整你的落点。');
}
function cancelDrag(){if(!drag)return;drag=null;render();}
$('#scene').addEventListener('pointerup',endDrag);$('#scene').addEventListener('pointercancel',cancelDrag);$('#scene').addEventListener('lostpointercapture',cancelDrag);
render();
})();
