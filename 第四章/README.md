# 第 4 章 模型问题诊断与改进方向

从手写数字与低阳性比例筛查的真实错例出发，结合消息分诊计算案例，学习用曲线、数据表示和权重衰减解释问题，并设计下一步实验。

- [阅读预览](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html)：离线阅读正文、公式、图表与知识卡。
- [整章 Markdown](第四章.md)：唯一正文源。
- [正文插图总览](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/%E6%8F%92%E5%9B%BE%E6%80%BB%E8%A7%88.html)：按正文顺序查看采用图。
- [参考图库](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/%E5%9B%BE%E7%89%87/%E5%8F%82%E8%80%83%E6%8F%92%E5%9B%BE%E6%B5%8F%E8%A7%88.html)：100 个既有候选条目与 24 个补充图像版本，重复关系另有登记。
- [三个指定来源的全部插图](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/%E5%9B%BE%E7%89%87/%E6%96%B0%E5%A2%9E%E5%8F%82%E8%80%83%E5%9B%BE/%E6%96%B0%E5%A2%9E%E5%8F%82%E8%80%83%E6%8F%92%E5%9B%BE%E6%B5%8F%E8%A7%88.html)：29 个出现位置对应 24 个图像版本，其中 4 个来源素材用于正文概念示意；参考回归数据曲线保留供查阅。

| 小节 | 互动与结果观察 | 可运行实验 |
|---|---|---|
| 4.1 错误样本分析与少数类识别 | [数字错例观察](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.1_%E9%94%99%E8%AF%AF%E6%A0%B7%E6%9C%AC%E5%88%86%E6%9E%90%E4%B8%8E%E5%B0%91%E6%95%B0%E7%B1%BB%E8%AF%86%E5%88%AB/%E4%BA%92%E5%8A%A8/01_%E6%95%B0%E5%AD%97%E9%94%99%E4%BE%8B%E8%A7%82%E5%AF%9F.html)；[少数类与总体表现](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.1_%E9%94%99%E8%AF%AF%E6%A0%B7%E6%9C%AC%E5%88%86%E6%9E%90%E4%B8%8E%E5%B0%91%E6%95%B0%E7%B1%BB%E8%AF%86%E5%88%AB/%E4%BA%92%E5%8A%A8/02_%E5%B0%91%E6%95%B0%E7%B1%BB%E4%B8%8E%E6%80%BB%E4%BD%93%E8%A1%A8%E7%8E%B0.html) | [配套Notebook](4.1_错误样本分析与少数类识别/实验/错误样本分析与少数类识别.ipynb) |
| 4.2 欠拟合、过拟合与两类曲线 | [必做观察：两类曲线与证据](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.2_%E6%AC%A0%E6%8B%9F%E5%90%88%E3%80%81%E8%BF%87%E6%8B%9F%E5%90%88%E4%B8%8E%E4%B8%A4%E7%B1%BB%E6%9B%B2%E7%BA%BF/%E4%BA%92%E5%8A%A8/00_%E4%B8%A4%E7%B1%BB%E6%9B%B2%E7%BA%BF%E4%B8%8E%E8%AF%81%E6%8D%AE.html)；[互动一：weight_decay 与全局最优点](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.2_%E6%AC%A0%E6%8B%9F%E5%90%88%E3%80%81%E8%BF%87%E6%8B%9F%E5%90%88%E4%B8%8E%E4%B8%A4%E7%B1%BB%E6%9B%B2%E7%BA%BF/%E4%BA%92%E5%8A%A8/01_weight_decay%E4%B8%8E%E5%85%A8%E5%B1%80%E6%9C%80%E4%BC%98%E7%82%B9.html)；[互动二：MLP 架构与分类边界](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.2_%E6%AC%A0%E6%8B%9F%E5%90%88%E3%80%81%E8%BF%87%E6%8B%9F%E5%90%88%E4%B8%8E%E4%B8%A4%E7%B1%BB%E6%9B%B2%E7%BA%BF/%E4%BA%92%E5%8A%A8/02_MLP%E6%9E%B6%E6%9E%84%E4%B8%8E%E5%88%86%E7%B1%BB%E8%BE%B9%E7%95%8C.html) | [Notebook：两类曲线与拟合诊断](4.2_欠拟合、过拟合与两类曲线/实验/两类曲线与拟合诊断.ipynb) |
| 4.3 特征表示与数据预处理 | [互动一：表示编辑与信息碰撞](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.3_%E7%89%B9%E5%BE%81%E8%A1%A8%E7%A4%BA%E4%B8%8E%E6%95%B0%E6%8D%AE%E9%A2%84%E5%A4%84%E7%90%86/%E4%BA%92%E5%8A%A8/01_%E5%83%8F%E7%B4%A0%E4%B8%8E%E8%A1%8C%E5%88%97%E7%BB%9F%E8%AE%A1.html)；[互动二：归一化与训练内拟合](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.3_%E7%89%B9%E5%BE%81%E8%A1%A8%E7%A4%BA%E4%B8%8E%E6%95%B0%E6%8D%AE%E9%A2%84%E5%A4%84%E7%90%86/%E4%BA%92%E5%8A%A8/02_%E8%AE%AD%E7%BB%83%E5%86%85%E9%A2%84%E5%A4%84%E7%90%86.html) | [Notebook：特征表示与预处理](4.3_特征表示与数据预处理/实验/特征表示与预处理.ipynb) |
| 4.4 权重衰减与超参数选择 | [互动一：正则化选择](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.4_%E6%9D%83%E9%87%8D%E8%A1%B0%E5%87%8F%E4%B8%8E%E8%B6%85%E5%8F%82%E6%95%B0%E9%80%89%E6%8B%A9/%E4%BA%92%E5%8A%A8/01_%E6%AD%A3%E5%88%99%E5%8C%96%E9%80%89%E6%8B%A9.html)；[互动二：权重与阈值](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.4_%E6%9D%83%E9%87%8D%E8%A1%B0%E5%87%8F%E4%B8%8E%E8%B6%85%E5%8F%82%E6%95%B0%E9%80%89%E6%8B%A9/%E4%BA%92%E5%8A%A8/02_%E6%9D%83%E9%87%8D%E4%B8%8E%E9%98%88%E5%80%BC.html) | [Notebook：正则化与错误取舍](4.4_权重衰减与超参数选择/实验/正则化与错误取舍.ipynb) |
| 4.5 模型诊断与后续实验设计 | [互动一：平移扰动与预测](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.5_%E6%A8%A1%E5%9E%8B%E8%AF%8A%E6%96%AD%E4%B8%8E%E5%90%8E%E7%BB%AD%E5%AE%9E%E9%AA%8C%E8%AE%BE%E8%AE%A1/%E4%BA%92%E5%8A%A8/01_%E5%B9%B3%E7%A7%BB%E6%89%B0%E5%8A%A8%E4%B8%8E%E9%A2%84%E6%B5%8B.html)；[互动二：诊断与实验选择](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.5_%E6%A8%A1%E5%9E%8B%E8%AF%8A%E6%96%AD%E4%B8%8E%E5%90%8E%E7%BB%AD%E5%AE%9E%E9%AA%8C%E8%AE%BE%E8%AE%A1/%E4%BA%92%E5%8A%A8/02_%E8%AF%8A%E6%96%AD%E4%B8%8E%E5%AE%9E%E9%AA%8C%E9%80%89%E6%8B%A9.html) | [Notebook：诊断与最小实验](4.5_模型诊断与后续实验设计/实验/诊断与最小实验.ipynb) |

## 运行方法

浏览器直接打开 HTML，公式、图片和互动无需联网。使用 Python 3.12，在安装依赖后，从各节“实验”目录打开 Notebook 并按顺序运行：

```powershell
python -m pip install -r requirements.txt
```

第 4.4 节使用 PyTorch 的线性层和普通 SGD，不需要显卡，也不需要 d2l 或 torchvision；其他章节实验继续使用 scikit-learn；4.2 的可选 MLP 复算源码使用 NumPy 与 SciPy。Notebook 已保存输出，代码单元不超过 40 行。数据随章保存，运行时无需重新下载；保留完整目录结构以保持相对路径有效。

## 互动实验

11 个页面均可离线操作，并支持多视图联动和方案比较。4.2 的主曲线页展示保存的树深与训练量实验记录；平方约束与 MLP 两页是选做拓展，用于观察复杂度和约束，不要求学习网络训练方法。该页面包含 40 种架构（无隐层及 1—3 个隐层，每层可独立选 2、8、16 个神经元），分别使用 weight_decay 为 0、0.0001、0.0005、0.005、0.05 的五档强度，共 200 个配置。每个配置使用 3 个固定初始化实际训练，在同一架构、同一强度内按训练目标选择展示运行，共保留 600 次训练摘要。默认锁定同一架构，A、B 可独立选择强度，并排比较边界、训练与验证错误率；五档强度的误差曲线提供整体对照。

页面读取随附训练结果，点击新输入时实时计算所选模型的预测；切换设置不在浏览器中重新训练，也不按验证成绩挑选初始化。训练记录保留纯交叉熵、系数范数、惩罚、迭代次数、梯度和停止条件。不同强度的总目标包含不同惩罚，不能直接用其大小选择强度。

4.3 增加 Min-Max 归一化与标准化的公式、参数和距离演示。真实数字任务在固定 C=1 时，原值、归一化、标准化分别错 20、12、11 条；这是本次受控比较，不能视为普遍排名。填补、编码和缩放只在训练部分拟合。

## 比较条件

数字任务训练 1077 条、验证 360 条；筛查训练 2240 条、验证 560 条。基线、树深比较和训练量比较沿用既定流程。权重衰减是固定初始化、学习率和 2000 步更新的独立线性分类实验，其分数不能与另一种求解器的基线直接比较为衰减收益。

训练内拟合填补、编码和缩放。模型设置或类别权重改变时重新训练；阈值改变时只对已有概率重新判定。学习曲线的五次范围是观察范围；人工平移和类别比例演算均按对应条件解释。数字和筛查实测图使用本章记录；二维分类边界、多项式学习曲线与拟合对照另作教学构造，图注明确区分。等高线是函数示意。

章末保留 13 张核心知识卡，用于回顾错误诊断、数据表示与实验选择。

- [图片与数据来源](图片与数据来源.md)
- [数据集附录](附录_数据集说明.md)
- [正文插图索引](图片/正文插图索引.md)
