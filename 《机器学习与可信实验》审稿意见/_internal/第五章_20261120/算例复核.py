from pathlib import Path
import json,hashlib
here=Path(__file__).resolve().parent
checks=[]
def check(name,actual,expected,tol=1e-4):
    passed=abs(actual-expected)<=tol
    checks.append(dict(item=name,actual=actual,expected=expected,tolerance=tol,passed=passed))
    assert passed,name
check('有标签划分总数',10347+2587,12934)
check('第一目标验证人数',552+2035,2587)
check('TPR',280/552,.5072)
check('FPR',117/2035,.0575)
check('第一目标训练比例',2207/10347*100,21.3,.05)
check('第二目标训练比例',4846/10347*100,46.8,.05)
check('训练完整与缺失记录',7736+2611,10347)
check('原始字段总数',6+2+27,35)
check('去态度字段数',35-6,29)
check('去推荐字段数',35-2,33)
check('两组都去字段数',35-6-2,27)
check('森林模型总数',4*3,12)
check('删除态度MAE代价',.9821-.2139,.7682)
check('有推荐时态度AUC代价',.8561-.8097,.0464)
check('无推荐时态度AUC代价',.8271-.7480,.0791)
check('去推荐第一目标AUC代价',.8561-.8271,.0290)
check('去推荐第二目标AUC代价',.8387-.8227,.0160)
check('推荐组第一接种比例',1111/2131*100,52.1,.05)
check('未推荐组第一接种比例',1045/7453*100,14.0,.05)
check('第一推荐组人数',2131+7453+763,10347)
check('第一推荐组接种数',1111+1045+51,2207)
check('第二推荐组人数',3160+6424+763,10347)
check('第二推荐组接种数',2345+2230+271,4846)
groups=[(531,136,395),(371,75,296),(504,94,410),(667,147,520),(514,100,414)]
for i,(n,p,q) in enumerate(groups):check(f'年龄组{i}正负合计',p+q,n)
check('年龄组记录合计',sum(x[0] for x in groups),2587)
check('年龄组正类合计',sum(x[1] for x in groups),552)
check('年龄组负类合计',sum(x[2] for x in groups),2035)
probs=[.8496,.6202,.3574,.1101];labels=[1,0,1,0]
def auc(values):
    pos=[x for x,y in zip(values,labels) if y==1]
    neg=[x for x,y in zip(values,labels) if y==0]
    return sum((a>b)+.5*(a==b) for a in pos for b in neg)/(len(pos)*len(neg))
check('四条连续概率AUC',auc(probs),.75)
pred=[int(p>=.5) for p in probs]
check('四条阈值AUC',auc(pred),.5)
check('四条阈值准确率',sum(a==b for a,b in zip(pred,labels))/4,.5)
check('互动正负配对数',12*12,144)
check('两种接种换算分平均',(100+89.052)/2,94.526)
check('三任务汇总',(100+94.526+100)/3,98.175,.0005)
# 舍入指标只能支持对应舍入区间，不能据此验证原始精度或报告舍入错误。
lo=(.84865-.7894)/(.8560-.7894)*100
hi=(.84875-.7894)/(.8560-.7894)*100
assert lo<=89.052<=hi
check('示例残差舍入相容',5.2494-5.8234,-.5739,.00011)
check('零均值误差例一',sum([-1,1])/2,0)
check('零均值误差例二',sum([-5,5])/2,0)
check('例一MAE',sum(map(abs,[-1,1]))/2,1)
check('例二MAE',sum(map(abs,[-5,5]))/2,5)
for entry in json.loads((here/'输入版本.json').read_text(encoding='utf-8')):
    assert hashlib.sha256(Path(entry['path']).read_bytes()).hexdigest()==entry['sha256']
manifest=json.loads((here/'图像引用清单.json').read_text(encoding='utf-8'))
assert len(manifest)==34 and all(x['exists'] for x in manifest)
(here/'算例复核结果.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2),encoding='utf-8')
print(f'{len(checks)} arithmetic checks passed; rounded score compatible; 5 source hashes unchanged; 34 images exist.')
