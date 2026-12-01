/* 本章疫苗实验引擎。真实使用共享数据拟合，不读取预存模型或预存预测。
   浏览器线性模型采用全批 Adam；它与 Notebook 的 sklearn 求解器不同。
   所有辅助函数均封装在 VaccineRuntime 内，可原样装入离线 Blob Worker。 */
function VaccineRuntime() {
  "use strict";
  let data, pos, devRows, valRows;
  const completed = new Map();
  let frozenKey = null;
  const preparedDevelopment = new Map();
  const defaults = {
    model: "linear", impute: "median", missingIndicator: true,
    keepAttitudes: true, keepRecommendations: true,
    epochs: 120, regularization: 0.001
  };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const median = a => {
    const b = Array.from(a).sort((x, y) => x - y), n = b.length;
    return n ? (b[(n - 1) >> 1] + b[n >> 1]) / 2 : 0;
  };
  const sigmoid = z => z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z));
  const safeLogit = p => Math.log(clamp(p, 1e-7, 1-1e-7) / (1-clamp(p, 1e-7, 1-1e-7)));
  const isMissing = v => v === null || v === undefined || v === "";
  function normalizeConfig(c) {
    const q = {...defaults, ...c};
    if (!["linear", "constant"].includes(q.model)) throw new Error("请选择常量基线或线性模型。");
    if (!["median", "zero"].includes(q.impute)) throw new Error("数值缺失值只能选择训练中位数或零。");
    for (const k of ["missingIndicator", "keepAttitudes", "keepRecommendations"])
      if (typeof q[k] !== "boolean") throw new Error(k + " 必须为布尔值。");
    if (!Number.isInteger(q.epochs) || q.epochs < 1 || q.epochs > 400)
      throw new Error("训练轮数须为 1–400 的整数。");
    if (!Number.isFinite(q.regularization) || q.regularization < 0 || q.regularization > 1)
      throw new Error("正则化系数须在 0–1 内。");
    return Object.fromEntries(Object.keys(defaults).map(k => [k, q[k]]));
  }
  const keyOf = c => JSON.stringify(normalizeConfig(c));
  const preparationKey = c => JSON.stringify([c.impute,c.missingIndicator,c.keepAttitudes,c.keepRecommendations]);
  function init(input) {
    if (!input || !Array.isArray(input.train) || !input.train.length || !input.test.length)
      throw new Error("疫苗数据包未载入。");
    data = input; pos = Object.fromEntries(data.columns.map((c, i) => [c, i]));
    for (const c of ["ID", ...data.config.features, ...data.config.targets])
      if (pos[c] === undefined) throw new Error("缺少字段：" + c);
    if (data.split.length !== data.train.length) throw new Error("划分与训练表行数不一致。");
    devRows = []; valRows = [];
    data.train.forEach((r, i) => {
      if (data.split[i] === "train") devRows.push(r);
      else if (data.split[i] === "validation") valRows.push(r);
      else throw new Error("遇到未知数据职责。");
    });
    const trainIds = new Set(data.train.map(r => r[pos.ID]));
    const testIds = new Set(data.test.map(r => r[pos.ID]));
    if (trainIds.size !== data.train.length || testIds.size !== data.test.length)
      throw new Error("数据编号不唯一。");
    if (data.templateIds.length !== data.test.length || new Set(data.templateIds).size !== data.templateIds.length ||
        data.templateIds.some(id => !testIds.has(id)))
      throw new Error("提交模板编号与 Test 不一致。");
    if (data.test.some(r => data.config.targets.some(c => !isMissing(r[pos[c]]))))
      throw new Error("Test 必须没有真实标签。");
    if (data.test.some(r => trainIds.has(r[pos.ID]))) throw new Error("Train 与 Test 编号发生重叠。");
    if (!devRows.length || !valRows.length) throw new Error("训练或验证职责为空。");
    completed.clear(); frozenKey = null; preparedDevelopment.clear();
    return {train: devRows.length, validation: valRows.length, allTrain: data.train.length, test: data.test.length};
  }
  function featuresFor(c) {
    const exclude = new Set([
      ...(!c.keepAttitudes ? data.config.feature_blocks.attitudes : []),
      ...(!c.keepRecommendations ? data.config.feature_blocks.recommendations : [])
    ]);
    return data.config.features.filter(f => !exclude.has(f));
  }
  function fitPreprocess(rows, config) {
    const selected = featuresFor(config), features = [], names = [];
    for (const name of selected) {
      const j = pos[name], numeric = data.config.numeric_features.includes(name);
      if (numeric) {
        const observed = rows.map(r => r[j]).filter(v => !isMissing(v));
        if (observed.some(v => !Number.isFinite(v))) throw new Error("数值字段有非有限值：" + name);
        const fill = config.impute === "median" ? median(observed) : 0;
        const values = rows.map(r => isMissing(r[j]) ? fill : r[j]);
        const mu = mean(values);
        const sigma = Math.sqrt(mean(values.map(v => (v-mu)**2))) || 1;
        const index = names.length; names.push(name);
        const f = {name, inputIndex:j, numeric:true, fill, mean:mu, std:sigma, index,
          missingCount:rows.length-observed.length, observedCount:observed.length, indicator:null};
        if (config.missingIndicator && observed.length < rows.length) {
          const rate = (rows.length-observed.length)/rows.length;
          f.indicator = {index:names.length, mean:rate, std:Math.sqrt(rate*(1-rate)) || 1};
          names.push(name+"__missing");
        }
        features.push(f);
      } else {
        const categories = Array.from(new Set(rows.map(r => isMissing(r[j]) ? "missing" : String(r[j])))).sort();
        const offset = names.length;
        categories.forEach(k => names.push(name+"="+k));
        features.push({name, inputIndex:j, numeric:false, categories, offset,
          lookup:Object.fromEntries(categories.map((k, i) => [k, offset+i])),
          missingCount:rows.reduce((n,r) => n+isMissing(r[j]),0)});
      }
    }
    return {features, names, selected, width:names.length, fitRows:rows.length};
  }
  function transform(rows, prep) {
    // CSR: numerical values and active category columns only. Intercepts stay separate.
    const indices = [], values = [], rowPtr = new Int32Array(rows.length+1);
    for (let i=0; i<rows.length; ++i) {
      rowPtr[i] = indices.length;
      for (const f of prep.features) {
        const raw = rows[i][f.inputIndex], missing = isMissing(raw);
        if (f.numeric) {
          const v = ((missing ? f.fill : raw)-f.mean)/f.std;
          if (v !== 0) { indices.push(f.index); values.push(v); }
          if (f.indicator) {
            const z = ((missing ? 1:0)-f.indicator.mean)/f.indicator.std;
            if (z !== 0) { indices.push(f.indicator.index); values.push(z); }
          }
        } else {
          const k = missing ? "missing" : String(raw);
          if (Object.prototype.hasOwnProperty.call(f.lookup,k)) { indices.push(f.lookup[k]); values.push(1); }
        }
      }
    }
    rowPtr[rows.length] = indices.length;
    return {rowPtr, indices:Int32Array.from(indices), values:Float64Array.from(values), n:rows.length, p:prep.width};
  }
  const labels = rows => rows.map(r => data.config.targets.map(c => r[pos[c]]));
  function predictMatrix(matrix, model, clipOutput = true) {
    const result = new Array(matrix.n), w=model.weights, b=model.bias;
    if (model.constant) {
      for (let i=0; i<matrix.n; ++i) result[i]=model.constant.slice();
      return result;
    }
    for (let i=0; i<matrix.n; ++i) {
      let z0=b[0], z1=b[1], z2=b[2];
      for (let t=matrix.rowPtr[i]; t<matrix.rowPtr[i+1]; ++t) {
        const j=matrix.indices[t]*3, x=matrix.values[t];
        z0 += w[j]*x; z1 += w[j+1]*x; z2 += w[j+2]*x;
      }
      result[i]=[clipOutput ? clamp(z0,0,10):z0,sigmoid(z1),sigmoid(z2)];
    }
    return result;
  }
  function losses(y, p) {
    const sum=[0,0,0];
    for (let i=0;i<y.length;++i) {
      sum[0] += (y[i][0]-p[i][0])**2;
      for(let k=1;k<3;++k) {
        const prob=clamp(p[i][k],1e-15,1-1e-15);
        sum[k] -= y[i][k]*Math.log(prob)+(1-y[i][k])*Math.log(1-prob);
      }
    }
    return sum.map(v=>v/y.length);
  }
  function auc(y,p) {
    if (y.length !== p.length || !y.length) throw new Error("AUC 输入长度不合法。");
    const nPos = y.reduce((s,v)=>s+(v===1),0), nNeg=y.length-nPos;
    if(!nPos || !nNeg) return 0.5;
    const order = Array.from(y,(_,i)=>i).sort((a,b)=>p[a]-p[b]);
    let rankSum=0;
    for(let s=0;s<order.length;) {
      let e=s+1; while(e<order.length && p[order[e]]===p[order[s]]) ++e;
      const rank=(s+1+e)/2;
      for(let k=s;k<e;++k) if(y[order[k]]===1) rankSum += rank;
      s=e;
    }
    return (rankSum-nPos*(nPos+1)/2)/(nPos*nNeg);
  }
  function evaluate(rows,y,p) {
    const groups=[];
    for(const group of Object.keys(data.config.age_mapping).sort()) {
      const ix=[]; rows.forEach((r,i)=>{if(r[pos.age_tier]===group) ix.push(i);});
      if(!ix.length) continue;
      const gy=ix.map(i=>y[i][1]), gp=ix.map(i=>p[i][1]);
      groups.push({group,n:ix.length,positives:gy.reduce((a,b)=>a+b,0),
        negatives:ix.length-gy.reduce((a,b)=>a+b,0),auc:auc(gy,gp)});
    }
    return {metrics:{
      mae: mean(y.map((r,i)=>Math.abs(r[0]-p[i][0]))),
      auc1: auc(y.map(r=>r[1]),p.map(r=>r[1])),
      auc2: auc(y.map(r=>r[2]),p.map(r=>r[2])),
      minGroupAuc: Math.min(...groups.map(g=>g.auc))
    },groups};
  }
  function trainModel(matrix,y,validationMatrix,validationY,config,onProgress,phase) {
    const n=matrix.n, d=matrix.p, b=new Float64Array(3), w=new Float64Array(d*3), curve=[];
    const means=[0,1,2].map(k=>mean(y.map(r=>r[k])));
    const model={weights:w,bias:b};
    function record(epoch) {
      const trainLoss=losses(y,predictMatrix(matrix,model,false));
      const validationLoss=validationMatrix ? losses(validationY,predictMatrix(validationMatrix,model,false)):null;
      curve.push({epoch,train:trainLoss,validation:validationLoss});
      onProgress({phase,epoch,total:config.model==="constant"?0:config.epochs,
        trainLoss,validationLoss});
    }
    if(config.model==="constant") {
      model.constant=[median(y.map(r=>r[0])),means[1],means[2]];
      record(0); return {model,curve};
    }
    b[0]=means[0]; b[1]=safeLogit(means[1]); b[2]=safeLogit(means[2]);
    const m=new Float64Array(w.length),v=new Float64Array(w.length),
      mb=new Float64Array(3),vb=new Float64Array(3),g=new Float64Array(w.length),gb=new Float64Array(3);
    record(0);
    const lr=.035, beta1=.9, beta2=.999;
    let power1=1,power2=1;
    for(let epoch=1;epoch<=config.epochs;++epoch) {
      g.fill(0);gb.fill(0);
      for(let i=0;i<n;++i) {
        let z0=b[0],z1=b[1],z2=b[2];
        const from=matrix.rowPtr[i],to=matrix.rowPtr[i+1];
        for(let t=from;t<to;++t) {
          const j=matrix.indices[t]*3,x=matrix.values[t];
          z0+=w[j]*x;z1+=w[j+1]*x;z2+=w[j+2]*x;
        }
        const e0=z0-y[i][0],e1=sigmoid(z1)-y[i][1],e2=sigmoid(z2)-y[i][2];
        gb[0]+=e0;gb[1]+=e1;gb[2]+=e2;
        for(let t=from;t<to;++t) {
          const j=matrix.indices[t]*3,x=matrix.values[t];
          g[j]+=e0*x;g[j+1]+=e1*x;g[j+2]+=e2*x;
        }
      }
      power1*=beta1;power2*=beta2;
      for(let j=0;j<w.length;++j) {
        const gj=g[j]/n+config.regularization*w[j];
        m[j]=beta1*m[j]+(1-beta1)*gj;v[j]=beta2*v[j]+(1-beta2)*gj*gj;
        w[j]-=lr*(m[j]/(1-power1))/(Math.sqrt(v[j]/(1-power2))+1e-8);
      }
      for(let k=0;k<3;++k) {
        const gj=gb[k]/n;
        mb[k]=beta1*mb[k]+(1-beta1)*gj;vb[k]=beta2*vb[k]+(1-beta2)*gj*gj;
        b[k]-=lr*(mb[k]/(1-power1))/(Math.sqrt(vb[k]/(1-power2))+1e-8);
      }
      if(epoch%5===0 || epoch===config.epochs) record(epoch);
      else onProgress({phase,epoch,total:config.epochs});
    }
    return {model,curve};
  }
  function prepSummary(prep) {
    return {fitRows:prep.fitRows,originalFeatures:prep.selected.length,outputFeatures:prep.width,
      outputCount:prep.width,schema:prep.features.map(f=>({
        feature:f.name,type:f.numeric?"numeric":"categorical",missing:f.missingCount,
        fill:f.numeric?f.fill:"missing",mean:f.numeric?f.mean:null,std:f.numeric?f.std:null,
        categories:f.numeric?null:f.categories,
        outputCount:f.numeric?(f.indicator?2:1):f.categories.length
      })),
      selected:prep.selected,names:prep.names,
      numeric:prep.features.filter(f=>f.numeric).map(f=>({name:f.name,fill:f.fill,mean:f.mean,std:f.std,
        missingCount:f.missingCount,indicator:f.indicator!==null})),
      categorical:prep.features.filter(f=>!f.numeric).map(f=>({name:f.name,categories:f.categories,
        missingCount:f.missingCount})),
      unknownCategory:"全零（使用训练部分确定的输出列）",
      fitScope:prep.fitRows===data.train.length?"全部有标签记录":"固定训练部分"
    };
  }
  function describe(config={}) {
    if(!data) throw new Error("请先初始化疫苗数据。");
    const c=normalizeConfig(config),prep=fitPreprocess(devRows,c), selected=new Set(prep.selected);
    preparedDevelopment.set(preparationKey(c),prep);
    const summary=prepSummary(prep);
    const schema=data.config.features.map(name=>({
      name,feature:name,type:data.config.numeric_features.includes(name)?"numeric":"categorical",
      kind:data.config.numeric_features.includes(name)?"numeric":"categorical",
      selected:selected.has(name),missing:devRows.reduce((n,r)=>n+isMissing(r[pos[name]]),0),
      block:data.config.feature_blocks.attitudes.includes(name)?"attitudes":
        data.config.feature_blocks.recommendations.includes(name)?"recommendations":"other",
      fill:null,mean:null,std:null,categories:null,outputCount:0,
      ...summary.schema.find(f=>f.feature===name)
    }));
    const examples=devRows.slice(0,5).map(r=>Object.fromEntries(data.columns.map((k,j)=>[k,r[j]])));
    const groups=Object.keys(data.config.age_mapping).sort().map(group=>({
      group,train:devRows.filter(r=>r[pos.age_tier]===group).length,
      validation:valRows.filter(r=>r[pos.age_tier]===group).length,
      test:data.test.filter(r=>r[pos.age_tier]===group).length
    }));
    const matrix=transform(devRows.slice(0,3),prep);
    const transformedExamples=devRows.slice(0,3).map((r,i)=>({
      id:r[pos.ID],values:Array.from({length:matrix.rowPtr[i+1]-matrix.rowPtr[i]},(_,k)=>{
        const t=matrix.rowPtr[i]+k;return {name:prep.names[matrix.indices[t]],value:matrix.values[t]};
      })
    }));
    return {config:c,counts:{train:devRows.length,validation:valRows.length,allTrain:data.train.length,
      test:data.test.length,features:prep.selected.length,encodedFeatures:prep.width},
      features:prep.selected,outputCount:prep.width,schema,examples,transformedExamples,groups,preprocessing:summary,
      targets:data.config.targets,submissionColumns:data.config.submission_columns,meta:data.meta};
  }
  function train(config={},onProgress=()=>{},scope="development",reusePrepared=false) {
    if(!data) throw new Error("请先初始化疫苗数据。");
    if(scope!=="development") throw new Error("请用定型流程执行全部 Train 的重拟合。");
    const c=normalizeConfig(config),start=Date.now();
    onProgress({phase:"preprocessing",epoch:0,total:c.epochs});
    const reused=!!reusePrepared&&preparedDevelopment.has(preparationKey(c));
    const prep=reused?preparedDevelopment.get(preparationKey(c)):fitPreprocess(devRows,c);
    preparedDevelopment.set(preparationKey(c),prep);
    const matrix=transform(devRows,prep),validationMatrix=transform(valRows,prep);
    const y=labels(devRows),vy=labels(valRows);
    const {model,curve}=trainModel(matrix,y,validationMatrix,vy,c,onProgress,"training");
    const p=predictMatrix(matrix,model),vp=predictMatrix(validationMatrix,model);
    const {metrics,groups}=evaluate(valRows,vy,vp);
    const result={config:c,key:keyOf(c),method:c.model==="constant"?"训练中位数与类别比例":"全批 Adam 线性回归 + 两个逻辑回归",
      features:prep.selected,outputCount:prep.width,
      trainRows:devRows.length,validationRows:valRows.length,preprocessing:prepSummary(prep),
      trainMetrics:evaluate(devRows,y,p).metrics,metrics,groups,curve,
      validation:valRows.map((r,i)=>({id:r[pos.ID],group:r[pos.age_tier],y:vy[i],p:vp[i]})),
      elapsedMs:Date.now()-start,seed:data.config.seed,meta:{...data.meta,
        algorithm:c.model==="constant"?"median-prior":"linear-logistic-full-batch-adam",engineVersion:"1.0.1",preprocessingReused:reused,
        seed:data.config.seed,learningRate:c.model==="constant"?null:.035},
      boundary:"本页实际训练所得；求解器与 Notebook 不同，成绩须分别记录。"};
    completed.set(result.key,{config:c,metrics:{...metrics},trainedAt:Date.now()});
    // Running any new development experiment invalidates the previous freeze.
    frozenKey=null;
    onProgress({phase:"complete",epoch:c.epochs,total:c.epochs});
    return result;
  }
  function freeze(config) {
    const c=normalizeConfig(config),key=keyOf(c);
    if(!completed.has(key)) throw new Error("该配置尚未完成验证训练，不能定型。");
    frozenKey=key;
    return {key,config:c,validationMetrics:completed.get(key).metrics};
  }
  function finalize(config,onProgress=()=>{}) {
    const c=normalizeConfig(config),key=keyOf(c);
    if(frozenKey!==key || !completed.has(key)) throw new Error("请先选中已验证的实验并冻结配置。");
    const start=Date.now();
    onProgress({phase:"final-preprocessing",epoch:0,total:c.epochs});
    const prep=fitPreprocess(data.train,c),matrix=transform(data.train,prep);
    const {model,curve}=trainModel(matrix,labels(data.train),null,null,c,onProgress,"final-training");
    onProgress({phase:"predicting",epoch:c.epochs,total:c.epochs});
    const p=predictMatrix(transform(data.test,prep),model);
    const byId=new Map(data.test.map((r,i)=>[r[pos.ID],{row:r,p:p[i]}]));
    const rows=data.templateIds.map(id=>{
      const {row,p:prediction}=byId.get(id),age=data.config.age_mapping[row[pos.age_tier]];
      if(age===undefined) throw new Error("出现未定义年龄组。");
      return [id,age,prediction[0],prediction[1],prediction[2],prediction[1]];
    });
    const columns=data.config.submission_columns.slice();
    const checks={
      expectedRows:data.templateIds.length,rowCount:rows.length,columnCount:columns.length,
      uniqueIds:new Set(rows.map(r=>r[0])).size===rows.length,
      templateOrder:rows.every((r,i)=>r[0]===data.templateIds[i]),
      finite:rows.every(r=>r.slice(1).every(Number.isFinite)),
      willingnessRange:rows.every(r=>r[2]>=0&&r[2]<=10),
      probabilityRange:rows.every(r=>r.slice(3).every(p=>p>=0&&p<=1)),
      fairnessMatchesV1:rows.every(r=>r[3]===r[5]),
      ageMapping:rows.every(r=>Number.isInteger(r[1])&&r[1]>=0&&r[1]<=4),
      fitRows:data.train.length,testHasNoLabels:true
    };
    checks.passed=checks.rowCount===checks.expectedRows&&checks.columnCount===6&&
      ["uniqueIds","templateOrder","finite","willingnessRange","probabilityRange","fairnessMatchesV1","ageMapping"].every(k=>checks[k]);
    if(!checks.passed) throw new Error("提交文件检查未通过。");
    // Full numeric precision; joins use IDs rather than positional concatenation.
    const csv=columns.join(",")+"\r\n"+rows.map(r=>r.join(",")).join("\r\n")+"\r\n";
    onProgress({phase:"final-complete",epoch:c.epochs,total:c.epochs});
    return {config:c,key,rows:rows.length,columns,csv,preview:rows.slice(0,10),checks,
      preprocessing:prepSummary(prep),curve,elapsedMs:Date.now()-start,
      validationMetrics:completed.get(key).metrics,
      validationScope:"定型前、固定训练划分的验证成绩；最终模型已重新使用全部有标签记录。",
      testMetrics:null};
  }
  function roc(validation,target=1) {
    if(target!==1&&target!==2) throw new Error("ROC 仅用于两个分类目标。");
    const sorted=validation.slice().sort((a,b)=>b.p[target]-a.p[target]);
    const positives=sorted.reduce((n,r)=>n+r.y[target],0),negatives=sorted.length-positives;
    if(!positives||!negatives) return {points:[],auc:0.5,positives,negatives};
    const points=[{fpr:0,tpr:0,threshold:Infinity,tp:0,fp:0}];let tp=0,fp=0;
    for(let i=0;i<sorted.length;) {
      const threshold=sorted[i].p[target];let j=i;
      while(j<sorted.length&&sorted[j].p[target]===threshold) {
        sorted[j].y[target]===1?++tp:++fp;++j;
      }
      points.push({fpr:fp/negatives,tpr:tp/positives,threshold,tp,fp});i=j;
    }
    return {points,auc:auc(sorted.map(r=>r.y[target]),sorted.map(r=>r.p[target])),positives,negatives};
  }
  function threshold(validation,t=.5,target=1) {
    if(!Number.isFinite(t)||t<0||t>1) throw new Error("阈值应在 0–1 内。");
    let tp=0,fp=0,tn=0,fn=0;
    for(const r of validation) {
      const positive=r.p[target]>=t;
      if(positive)r.y[target]===1?++tp:++fp;
      else r.y[target]===1?++fn:++tn;
    }
    return {threshold:t,tp,fp,tn,fn,tpr:tp/(tp+fn)||0,fpr:fp/(fp+tn)||0,
      accuracy:(tp+tn)/validation.length,precision:tp/(tp+fp)||0,recall:tp/(tp+fn)||0};
  }
  return {init,describe,train,freeze,finalize,auc,roc,threshold,normalizeConfig};
}
if (typeof module !== "undefined" && module.exports) module.exports = VaccineRuntime;
