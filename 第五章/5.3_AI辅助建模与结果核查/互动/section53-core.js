"use strict";
globalThis.Lab53Core=(function(){
  function auc(rows){
    const nPos=rows.reduce((s,r)=>s+r.y,0),nNeg=rows.length-nPos;
    if(!nPos||!nNeg)return .5;
    const a=rows.slice().sort((a,b)=>a.p-b.p);let rankSum=0;
    for(let i=0;i<a.length;){let j=i+1;while(j<a.length&&a[j].p===a[i].p)j++;
      for(let k=i;k<j;k++)if(a[k].y===1)rankSum+=(i+1+j)/2;i=j;}
    return(rankSum-nPos*(nPos+1)/2)/(nPos*nNeg);
  }
  function roc(rows){
    const positives=rows.reduce((s,r)=>s+r.y,0),negatives=rows.length-positives;
    if(!positives||!negatives)return{points:[],area:.5,positives,negatives};
    const a=rows.slice().sort((a,b)=>b.p-a.p),points=[{fpr:0,tpr:0,threshold:null,tp:0,fp:0}];
    let tp=0,fp=0;
    for(let i=0;i<a.length;){let j=i;const threshold=a[i].p;
      while(j<a.length&&a[j].p===threshold){a[j].y===1?tp++:fp++;j++;}
      points.push({fpr:fp/negatives,tpr:tp/positives,threshold,tp,fp});i=j;}
    let area=0;
    for(let i=1;i<points.length;i++)area+=(points[i].fpr-points[i-1].fpr)*(points[i].tpr+points[i-1].tpr)/2;
    return{points,area,positives,negatives};
  }
  function confusion(rows,threshold){
    let tp=0,fp=0,tn=0,fn=0;
    rows.forEach(r=>{if(r.p>=threshold)r.y===1?tp++:fp++;else r.y===1?fn++:tn++;});
    return{tp,fp,tn,fn,tpr:tp/(tp+fn)||0,fpr:fp/(fp+tn)||0,accuracy:(tp+tn)/rows.length};
  }
  function pairs(rows){
    const positives=rows.filter(r=>r.y===1),negatives=rows.filter(r=>r.y===0),values=[];
    let wins=0,ties=0,losses=0;
    positives.forEach(p=>negatives.forEach(n=>{const score=p.p>n.p?1:p.p===n.p?.5:0;
      if(score===1)wins++;else if(score===.5)ties++;else losses++;
      values.push({positive:p.id,negative:n.id,positiveP:p.p,negativeP:n.p,score});}));
    return{positives,negatives,values,wins,ties,losses,total:values.length,auc:(wins+.5*ties)/values.length};
  }
  return{auc,roc,confusion,pairs};
})();
if(typeof module!=="undefined")module.exports=globalThis.Lab53Core;
