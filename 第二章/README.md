# 第二章配套学习导航

从[阅读预览](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html)开始，也可直接编辑整章正文[第二章.md](第二章.md)。阅读与互动均可离线打开；Notebook 需要本地 Python 环境。移动材料时，请保留整个“第二章”文件夹的结构。

本章沿着“提出假设—理解模型—训练与预测—核对证据”学习六类模型。先阅读当前小节，再操作相应互动，最后从头运行 Notebook；用输出解释算法的行为，而不只记录分数。

## 分节学习入口

| 小节 | 互动与 Notebook | 学习任务 |
|---|---|---|
| [2.1 预测问题、基线与线性回归](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section1) | [01_直线与损失工作台](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.1_%E9%A2%84%E6%B5%8B%E9%97%AE%E9%A2%98%E3%80%81%E5%9F%BA%E7%BA%BF%E4%B8%8E%E7%BA%BF%E6%80%A7%E5%9B%9E%E5%BD%92/%E4%BA%92%E5%8A%A8/01_%E7%9B%B4%E7%BA%BF%E4%B8%8E%E6%8D%9F%E5%A4%B1%E5%B7%A5%E4%BD%9C%E5%8F%B0.html)<br>[02_参数下降实验](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.1_%E9%A2%84%E6%B5%8B%E9%97%AE%E9%A2%98%E3%80%81%E5%9F%BA%E7%BA%BF%E4%B8%8E%E7%BA%BF%E6%80%A7%E5%9B%9E%E5%BD%92/%E4%BA%92%E5%8A%A8/02_%E5%8F%82%E6%95%B0%E4%B8%8B%E9%99%8D%E5%AE%9E%E9%AA%8C.html)<br>[线性回归与基线](2.1_预测问题、基线与线性回归/实验/线性回归与基线.ipynb) | 逐步查看梯度下降中的参数、预测直线与损失轨迹，再比较学习率及验证表现。 |
| [2.2 逻辑回归与二分类](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section2) | [01_概率与阈值工作台](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.2_%E9%80%BB%E8%BE%91%E5%9B%9E%E5%BD%92%E4%B8%8E%E4%BA%8C%E5%88%86%E7%B1%BB/%E4%BA%92%E5%8A%A8/01_%E6%A6%82%E7%8E%87%E4%B8%8E%E9%98%88%E5%80%BC%E5%B7%A5%E4%BD%9C%E5%8F%B0.html)<br>[02_交叉熵实验](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.2_%E9%80%BB%E8%BE%91%E5%9B%9E%E5%BD%92%E4%B8%8E%E4%BA%8C%E5%88%86%E7%B1%BB/%E4%BA%92%E5%8A%A8/02_%E4%BA%A4%E5%8F%89%E7%86%B5%E5%AE%9E%E9%AA%8C.html)<br>[交叉熵与有限最优点](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.2_%E9%80%BB%E8%BE%91%E5%9B%9E%E5%BD%92%E4%B8%8E%E4%BA%8C%E5%88%86%E7%B1%BB/%E4%BA%92%E5%8A%A8/03_%E4%BA%A4%E5%8F%89%E7%86%B5%E4%B8%8E%E6%9C%89%E9%99%90%E6%9C%80%E4%BC%98%E7%82%B9.html)<br>[逻辑回归与二分类](2.2_逻辑回归与二分类/实验/逻辑回归与二分类.ipynb) | 从错误率梯度停滞理解概率与交叉熵，再区分概率和类别。 |
| [2.3 KNN 算法与距离度量](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section3) | [01_移动样本观察近邻投票](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.3_KNN%E7%AE%97%E6%B3%95%E4%B8%8E%E8%B7%9D%E7%A6%BB%E5%BA%A6%E9%87%8F/%E4%BA%92%E5%8A%A8/01_%E7%A7%BB%E5%8A%A8%E6%A0%B7%E6%9C%AC%E8%A7%82%E5%AF%9F%E8%BF%91%E9%82%BB%E6%8A%95%E7%A5%A8.html)<br>[02_尺度与 K 值对照实验](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.3_KNN%E7%AE%97%E6%B3%95%E4%B8%8E%E8%B7%9D%E7%A6%BB%E5%BA%A6%E9%87%8F/%E4%BA%92%E5%8A%A8/02_%E5%B0%BA%E5%BA%A6%E4%B8%8EK%E5%80%BC%E5%AF%B9%E7%85%A7%E5%AE%9E%E9%AA%8C.html)<br>[等距近邻与遍历顺序](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.3_KNN%E7%AE%97%E6%B3%95%E4%B8%8E%E8%B7%9D%E7%A6%BB%E5%BA%A6%E9%87%8F/%E4%BA%92%E5%8A%A8/03_%E7%AD%89%E8%B7%9D%E8%BF%91%E9%82%BB%E4%B8%8E%E9%81%8D%E5%8E%86%E9%A1%BA%E5%BA%8F.html)<br>[2.3_KNN 距离与投票](2.3_KNN算法与距离度量/实验/2.3_KNN距离与投票.ipynb) | 寻找近邻并投票，解释尺度、K 值与预测代价。 |
| [2.4 决策树的原理与复杂度控制](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section4) | [01_移动阈值观察节点纯度](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.4_%E5%86%B3%E7%AD%96%E6%A0%91%E7%9A%84%E5%8E%9F%E7%90%86%E4%B8%8E%E5%A4%8D%E6%9D%82%E5%BA%A6%E6%8E%A7%E5%88%B6/%E4%BA%92%E5%8A%A8/01_%E7%A7%BB%E5%8A%A8%E9%98%88%E5%80%BC%E8%A7%82%E5%AF%9F%E8%8A%82%E7%82%B9%E7%BA%AF%E5%BA%A6.html)<br>[02_沿决策路径比较树深](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.4_%E5%86%B3%E7%AD%96%E6%A0%91%E7%9A%84%E5%8E%9F%E7%90%86%E4%B8%8E%E5%A4%8D%E6%9D%82%E5%BA%A6%E6%8E%A7%E5%88%B6/%E4%BA%92%E5%8A%A8/02_%E6%B2%BF%E5%86%B3%E7%AD%96%E8%B7%AF%E5%BE%84%E6%AF%94%E8%BE%83%E6%A0%91%E6%B7%B1.html)<br>[XOR 与贪心划分](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.4_%E5%86%B3%E7%AD%96%E6%A0%91%E7%9A%84%E5%8E%9F%E7%90%86%E4%B8%8E%E5%A4%8D%E6%9D%82%E5%BA%A6%E6%8E%A7%E5%88%B6/%E4%BA%92%E5%8A%A8/03_XOR%E4%B8%8E%E8%B4%AA%E5%BF%83%E5%88%92%E5%88%86.html)<br>[2.4_决策树规则与复杂度](2.4_决策树的原理与复杂度控制/实验/2.4_决策树规则与复杂度.ipynb) | 逐步计算信息熵与信息增益、建立树，再追踪预测路径并比较复杂度限制。 |
| [2.5 随机森林与梯度提升](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section5) | [01_多树概率组合](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.5_%E9%9A%8F%E6%9C%BA%E6%A3%AE%E6%9E%97%E4%B8%8E%E6%A2%AF%E5%BA%A6%E6%8F%90%E5%8D%87/%E4%BA%92%E5%8A%A8/01_%E5%A4%9A%E6%A0%91%E6%A6%82%E7%8E%87%E7%BB%84%E5%90%88.html)<br>[02_残差逐轮叠加](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.5_%E9%9A%8F%E6%9C%BA%E6%A3%AE%E6%9E%97%E4%B8%8E%E6%A2%AF%E5%BA%A6%E6%8F%90%E5%8D%87/%E4%BA%92%E5%8A%A8/02_%E6%AE%8B%E5%B7%AE%E9%80%90%E8%BD%AE%E5%8F%A0%E5%8A%A0.html)<br>[2.5_集成学习与残差实验](2.5_随机森林与梯度提升/实验/2.5_集成学习与残差实验.ipynb) | 用鸢尾花逐步建立三分类随机森林、比较单树与集成，再观察价格残差的逐轮修正。 |
| [2.6 模型选择与任务迁移](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section6) | [01_候选模型证据比较](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.6_%E6%A8%A1%E5%9E%8B%E9%80%89%E6%8B%A9%E4%B8%8E%E4%BB%BB%E5%8A%A1%E8%BF%81%E7%A7%BB/%E4%BA%92%E5%8A%A8/01_%E5%80%99%E9%80%89%E6%A8%A1%E5%9E%8B%E8%AF%81%E6%8D%AE%E6%AF%94%E8%BE%83.html)<br>[02_约束下的模型选择](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.6_%E6%A8%A1%E5%9E%8B%E9%80%89%E6%8B%A9%E4%B8%8E%E4%BB%BB%E5%8A%A1%E8%BF%81%E7%A7%BB/%E4%BA%92%E5%8A%A8/02_%E7%BA%A6%E6%9D%9F%E4%B8%8B%E7%9A%84%E6%A8%A1%E5%9E%8B%E9%80%89%E6%8B%A9.html)<br>[2.6_模型选择与课堂提交](2.6_模型选择与任务迁移/实验/2.6_模型选择与课堂提交.ipynb) | 在同一投篮任务中比较六个候选方案并生成本地预测提交。 |

## 运行 Notebook

推荐使用 Python 3.12，在 JupyterLab、Jupyter Notebook 或支持 Notebook 的编辑器中选择安装了本章依赖的 Python 内核。首次准备环境时，可在“第二章”目录运行：

```bash
python -m pip install -r requirements.txt
```

随后打开相应的`实验/*.ipynb`，执行“重启内核并运行全部单元”。每个 Notebook 开头列出任务、输入、算法过程和输出，代码按教学步骤拆分；图、表和预测结果随执行展示。本章不需要 GPU。

为复现实验，数据记录与划分均已保存。不要仅打乱 CSV 行序后按位置拼接标签；按样本编号对齐。本章训练部分拟合预处理，验证部分用于课堂比较，保留的课堂测试记录不参与选择模型。具体字段与解释范围见[数据集附录](附录_数据集说明.md)。

已保存的图表使用本章固定实验设置。重新运行后的时间会随机器、负载和软件环境改变；时间用于理解开销，不能当作算法的固定排名。Notebook 生成的练习输出写在相应小节的结果目录。

## 阅读辅助

[图片素材库](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/%E5%9B%BE%E7%89%87/%E5%8F%82%E8%80%83%E6%8F%92%E5%9B%BE%E6%B5%8F%E8%A7%88.html)保留 100 张备用参考原位图；其中 REF046、REF050 的构图参考重绘为正文图 2-3-4，原位图未直接采用；可按使用状态、小节和标题检索，来源页码见[插图索引](图片/参考插图索引.md)。

- [插图总览](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/%E6%8F%92%E5%9B%BE%E6%80%BB%E8%A7%88.html)：按正文顺序查看坐标图、机制示意和真实场景照片。
- [图片与数据来源](图片与数据来源.md)：资料定位、照片作者与许可、改编说明。
- [附录：数据集说明](附录_数据集说明.md)：输入字段、样本划分与数据背景。
- [运行依赖](requirements.txt)：本章实际验证使用的 Python 包版本。

正文中的“停一下，想一想”适合先独立思考，再与互动或 Notebook 输出对照。章末的思维导图帮助梳理模型之间的关系，12 张知识卡片用于复习最重要的概念。
