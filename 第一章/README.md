# 第一章：机器学习任务与建模基础

本章包括 1.1—1.5 五节。以同一批 150 条鸢尾花测量展开任务定义、数据表示、KMeans 分组、价格回归，再迁移到投篮分类的完整流程。每节配有离线互动 HTML 和 1 个可运行 Notebook；1.3 节提供 3 个互动，其余各节提供 2 个。

[完整 Markdown 正文](第一章.md) · [完整正文 Notebook](第一章.ipynb) · [图文阅读预览](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%80%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html) · [插图总览](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%80%E7%AB%A0/%E6%8F%92%E5%9B%BE%E6%80%BB%E8%A7%88.html)

完整正文 Notebook 按知识点、思考题和拓展阅读分为 Markdown 单元，保留正文图片、公式及学习入口，便于逐段阅读和批注。运行实验时，打开各节“学习入口”中的配套实验 Notebook。正文更新后，可从资料包根目录运行 `python 第一章/资源/生成正文Notebook.py` 重新生成阅读版（需要 nbformat；重新生成会覆盖阅读版中的手动批注）。

[图片素材库](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%80%E7%AB%A0/%E5%9B%BE%E7%89%87/%E5%8F%82%E8%80%83%E6%8F%92%E5%9B%BE%E6%B5%8F%E8%A7%88.html)收录 100 张参考插图，当前正文采用 5 项素材，其余保留备查；本章案例图、教学点集和课件示意分别按图注说明用途。[来源索引](图片/参考插图索引.md)与[图片及数据来源](图片与数据来源.md)集中说明出处。

| 小节 | 学习重点 | 配套入口 |
|---|---|---|
| [1.1 机器学习任务的定义](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%80%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section1) | 规则与学习、任务卡、训练与推理 | [2 互动＋1Notebook](1.1_机器学习任务的定义/README.md) |
| [1.2 鸢尾花数据与学习任务类型](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%80%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section2) | 真实数据前五行、字段角色、分类／回归／聚类 | [2 互动＋1Notebook](1.2_鸢尾花数据与学习任务类型/README.md) |
| [1.3 KMeans 聚类的基本原理](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%80%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section3) | 手推中心更新、四维聚类、事后对照花名 | [3 互动＋1Notebook](1.3_KMeans聚类的基本原理/README.md) |
| [1.4 鸢尾花价格预测与线性回归](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%80%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section4) | 数值预测、训练与推理、预测结果核对 | [2 互动＋1Notebook](1.4_鸢尾花价格预测与线性回归/README.md) |
| [1.5 投篮命中预测的完整流程](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%80%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section5) | 输入与标签、完整学习流程、预测结果核对 | [2 互动＋1Notebook](1.5_投篮命中预测的完整流程/README.md) |

## 使用方法

先读正文并预测实验现象，再操作互动或运行 Notebook，最后用图表说明发现与局限。HTML 的样式、脚本和必要数据已嵌入，可直接离线打开。Notebook 已经保留完整执行输出；修改实验时请重启内核，从第一格运行。保留整个第一章目录，数据与各节的相对位置不要改变。

150 条测量、标签、价格、监督划分映射和课堂提交材料见[共享数据说明](共享数据/README.md)。前面已观察过这些样本，本章的测试部分是流程演示，不称为独立的最终盲测。照片不是模型输入。

## 环境

验证使用 Python 3.12 及 requirements.txt 中的依赖。推荐独立环境，第一次安装需联网，之后教学运行无需下载数据。

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m jupyterlab
```

把当前目录设在本章目录，选择 Python 3 内核。Notebook 图需要可用中文字体，如微软雅黑、黑体或 Noto Sans CJK SC。1.4、1.5 运行后会更新各自“结果”目录中的教学输出，原始共享数据不会被覆盖。

## 学习产出

交付任务说明表、字段角色表、聚类记录、线性回归评价和投篮分类实验记录。完整要求见[本章小结](第一章.md#本章小结)。模型原理、评价方法和问题诊断将在后续章节逐步展开。本章每节设置 3 处“停一下，想一想”，帮助读者将概念与具体任务联系起来。

[本章思维导图](第一章.md#本章思维导图) · [知识总结卡片](第一章.md#知识总结) · [数据集附录](附录_数据集说明.md)

每份 Notebook 开头均列出输入、算法过程与输出。代码按步骤分成不超过 40 行的单元，函数列出参数类型与功能说明；读完说明、预测现象，再运行对应代码并解释图表。
