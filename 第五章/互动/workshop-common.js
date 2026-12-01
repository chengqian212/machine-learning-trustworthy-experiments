/* 第五章各节互动共用的离线界面与计算工具。 */
(function(global){
  'use strict';
  const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const format=(x,d=4)=>Number.isFinite(x)?x.toFixed(d):'—';
  function download(text,name,mime='text/plain;charset=utf-8'){
    const url=URL.createObjectURL(new Blob([text],{type:mime})),a=document.createElement('a');
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  function table(element,headers,rows){
    const el=typeof element==='string'?document.getElementById(element):element;
    el.innerHTML='<thead><tr>'+headers.map(x=>'<th>'+escape(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+escape(x)+'</td>').join('')+'</tr>').join('')+'</tbody>';
  }
  function createRunner(onProgress=()=>{}){
    let worker,seq=0;const jobs=new Map();
    const api={ready:null,call,cancel,dispose};
    function call(method,...args){const id=++seq;return new Promise((resolve,reject)=>{jobs.set(id,{resolve,reject});worker.postMessage({id,method,args});});}
    function boot(){
      const code='const engine=('+global.VaccineRuntime.toString()+')();onmessage=e=>{const {id,method,args}=e.data;try{let result;if(method==="train"||method==="finalize")result=engine[method](args[0],progress=>postMessage({id,progress}));else result=engine[method](...args);postMessage({id,result});}catch(error){postMessage({id,error:error.message});}};';
      const url=URL.createObjectURL(new Blob([code],{type:'application/javascript'}));worker=new Worker(url);URL.revokeObjectURL(url);
      worker.onmessage=e=>{const {id,result,error,progress}=e.data;if(progress){onProgress(progress);return;}const j=jobs.get(id);if(!j)return;jobs.delete(id);error?j.reject(new Error(error)):j.resolve(result);};
      worker.onerror=e=>{for(const j of jobs.values())j.reject(new Error(e.message||'计算线程错误'));jobs.clear();};
      api.ready=call('init',global.VACCINE_DATA);return api.ready;
    }
    function dispose(){if(worker)worker.terminate();for(const j of jobs.values())j.reject(new Error('计算已停止'));jobs.clear();}
    function cancel(){dispose();return boot();}
    boot();return api;
  }
  function plot({title='',xLabel='',yLabel='',series=[],xMax=1,yMax=1,diagonal=false,point=null}){
    const w=560,h=310,l=64,r=18,t=20,b=46,pw=w-l-r,ph=h-t-b;
    xMax=Math.max(xMax,1e-9);yMax=Math.max(yMax,1e-9);
    const px=x=>l+x/xMax*pw,py=y=>h-b-y/yMax*ph;
    let s='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+escape(title)+'"><title>'+escape(title)+'</title>';
    for(let i=0;i<=4;i++){let y=yMax*i/4,x=xMax*i/4;s+='<line x1="'+l+'" y1="'+py(y)+'" x2="'+(w-r)+'" y2="'+py(y)+'" stroke="#e2ebf4"/><text x="'+(l-8)+'" y="'+(py(y)+4)+'" text-anchor="end" font-size="11" fill="#61758a">'+format(y,yMax<.1?3:2)+'</text><text x="'+px(x)+'" y="'+(h-b+18)+'" text-anchor="middle" font-size="11" fill="#61758a">'+(xMax>10?Math.round(x):format(x,2))+'</text>';}
    if(diagonal)s+='<path d="M'+px(0)+','+py(0)+' L'+px(1)+','+py(1)+'" fill="none" stroke="#a6b8ca" stroke-dasharray="5 5"/>';
    s+='<path d="M'+l+','+t+' V'+(h-b)+' H'+(w-r)+'" stroke="#8ca4bb" fill="none"/>';
    for(const line of series){if(!line.points?.length)continue;s+='<polyline points="'+line.points.map(p=>px(p[0]).toFixed(2)+','+py(p[1]).toFixed(2)).join(' ')+'" stroke="'+(line.color||'#286dad')+'" stroke-width="2.4" fill="none"/>';if(line.points.length===1)s+='<circle cx="'+px(line.points[0][0])+'" cy="'+py(line.points[0][1])+'" r="4" fill="'+(line.color||'#286dad')+'"/>';}
    if(point)s+='<circle cx="'+px(point[0])+'" cy="'+py(point[1])+'" r="5" fill="#df8a31" stroke="white" stroke-width="2"/>';
    return s+'<text x="'+(l+pw/2)+'" y="'+(h-6)+'" text-anchor="middle" fill="#173a5c" font-size="12">'+escape(xLabel)+'</text><text transform="translate(15 '+(t+ph/2)+') rotate(-90)" text-anchor="middle" fill="#173a5c" font-size="12">'+escape(yLabel)+'</text></svg>';
  }
  global.Workshop={escape,format,download,table,plot,createRunner,defaults:{model:'linear',impute:'median',missingIndicator:true,keepAttitudes:true,keepRecommendations:true,epochs:120,regularization:.001}};
})(globalThis);
