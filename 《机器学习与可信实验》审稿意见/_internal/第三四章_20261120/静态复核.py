from pathlib import Path
import hashlib, json, math

base = Path(__file__).resolve().parent
root = base.parents[2]
checks = []
def check(name, actual, expected, tol=0.0001):
    ok = abs(actual - expected) <= tol
    checks.append(dict(item=name, actual=actual, expected=expected, tolerance=tol, passed=ok))
    assert ok, name

# 只用正文明确给出的数值复算，不读取或运行实验、CSV、Notebook、HTML。
check('C3 每条验证记录百分点', 100/30, 3.333333)
check('C3 IR026平方误差', 4.802**2, 23.059, .001)
check('C3 IR026平方误差占比', 23.059/103.465*100, 22.3, .05)
check('C3 MSE', 103.465/30, 3.449, .001)
check('C3 RMSE', math.sqrt(103.465/30), 1.857, .001)
for label, errors, mae, mse in [('A',[1,1,1,1,6],2,8),('B',[3]*5,3,9),('C',[1,1,1,1,8],2.4,13.6)]:
    check('C3 MAE练习'+label, sum(errors)/5, mae)
    check('C3 MSE练习'+label, sum(e*e for e in errors)/5, mse)
check('C3 R2练习',1-2/8,.75)
check('C3 负R2',1-108/8,-12.5)
check('C3 实测R2',1-103.465/787.759,.869,.001)
check('C3 Accuracy',3023/5000,.6046)
check('C3 Precision',646/1032,.6260)
check('C3 Recall',646/2237,.2888)
check('C3 F1',1292/(1292+386+1591),.3952)
for threshold,tp,fp,fn,p,r in [(.7,62,19,2175,.7654,.0277),(.5,646,386,1591,.6260,.2888),(.35,2112,2449,125,.4631,.9441)]:
    check('C3 阈值Precision'+str(threshold),tp/(tp+fp),p)
    check('C3 阈值Recall'+str(threshold),tp/(tp+fn),r)
check('C3 不均衡F1',2*.9*.1/(.9+.1),.18)
check('C3 原阈值代价',386+2*1591,3568)
check('C3 降阈值代价',2449+2*125,2699)
check('C3 F1代价例',386+1591,1977)
for label,probs,ce in [('A',[.51,.51,.49,.49],.6733),('B',[.9,.9,.1,.1],.1054),('C',[.99,.99,.01,.51],.1859)]:
    loss=-(math.log(probs[0])+math.log(probs[1])+math.log(1-probs[2])+math.log(1-probs[3]))/4
    check('C3 交叉熵方案'+label,loss,ce)
check('C3 ROC配对',9/16,.5625)
check('C3 ROC面积',.25*(.25+.5+.5+1),.5625)
check('C3 并列对反例',.5*(1+0)*(1-0),.5)
check('C3 三条交叉熵',-sum(map(math.log,[.7,.5,.1]))/3,1.117,.001)
check('C3 保留测试代价',2469+2*121,2711)
check('C4 数字准确率',349/360*100,96.94,.005)
check('C4 消息准确率',830/1000,.83)
check('C4 U召回率',200/250,.8)
check('C4 U精确率',200/240,.8333)
check('C4 U漏到N代价',20*100,2000)
check('C4 U漏到S代价',30*20,600)
check('C4 比例变化消息精确率',560/(560+180+280),.5490)
check('C4 全阴性准确率',516/560*100,92.14,.005)
check('C4 筛查准确率',(25+513)/560*100,96.07,.005)
check('C4 筛查召回率',25/44*100,56.82,.005)
check('C4 筛查精确率',25/28*100,89.29,.005)
check('C4 深度6训练错误率',179/1077*100,16.62,.005)
check('C4 深度6验证错误率',88/360*100,24.44,.005)
check('C4 深度10训练错误率',16/1077*100,1.49,.005)
check('C4 深度10验证错误率',58/360*100,16.11,.005)
check('C4 无限深验证错误率',62/360*100,17.22,.005)
check('C4 均值表示准确率',322/360*100,89.44,.005)
check('C4 配对总数',319+30+3+8,360)
check('C4 配对原错误数',3+8,11)
check('C4 配对新错误数',30+8,38)
check('C4 配对净增错误',30-3,27)
check('C4 T3缺失比例',466/2240*100,20.80,.005)
check('C4 MinMax新输入',(40-10)/(30-10),1.5)
check('C4 权重衰减',(1-.1*.5)*2-.1*.4,1.86)
check('C4 衰减叠加增大',-.1+.15,.05)
for errors,pct in [(16,95.56),(13,96.39),(27,92.50),(42,88.33)]:
    check('C4 正则化错误条数'+str(errors),(360-errors)/360*100,pct,.005)
check('C4 右移正确数',159/360*100,44.17,.005)
check('C4 左移正确数',81/360*100,22.50,.005)
r,q=25/44,3/516
check('C4 1%阳性精确率',.01*r/(.01*r+.99*q)*100,49.68,.02)
pi=44/560
check('C4 原比例恢复精确率',pi*r/(pi*r+(1-pi)*q),25/28)
check('C4 1%期望真阳性',10000*.01*r,56.8,.05)
check('C4 1%期望假阳性',10000*.99*q,57.6,.05)

original=json.loads((base/'输入版本.json').read_text(encoding='utf-8-sig'))
for entry in original:
    assert hashlib.sha256(Path(entry['path']).read_bytes()).hexdigest()==entry['sha256'], entry['path']
manifest=json.loads((base/'图像引用清单.json').read_text(encoding='utf-8-sig'))
assert len(manifest)==83
assert all(entry['exists'] for entry in manifest)
for chapter,count in [('第三章',3),('第四章',1)]:
    report=root/'审稿意见-新'/f'{chapter}_审读意见_20261120.md'
    txt=report.read_text(encoding='utf-8')
    assert txt.count('\n## ')==count
    assert all(x not in txt for x in ['## 一、总体意见','范围、方法与证据边界','内部评分'])
(base/'算例复核结果.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2),encoding='utf-8')
print(f'{len(checks)} arithmetic checks passed; 10 input hashes unchanged; 83 image references exist; 2 reports verified.')
