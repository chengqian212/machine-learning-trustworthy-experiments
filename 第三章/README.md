# 第三章：评价指标与可信验证

从熟悉的鸢尾花与投篮任务出发，理解同分布假设与隐藏规律，学习数据划分、回归误差、分类指标和概率评价。建议先阅读正文，再完成相应互动与 Notebook，最后结合记录数和错误类型写出评价结论。

**必做：** 运行各节主实验，读懂计数、指标与图表，解释评价条件和结论边界。**选做：** 按需核对正文选读中的数学性质，以及 3.4 节的分层交叉验证扩展；跳过选做仍能完成验证选阈值、冻结方案和报告测试的主任务。

## 阅读与学习入口

- [阅读预览](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html)：离线阅读，包含图表、公式、思维导图与蓝底知识卡片。
- [第三章正文](第三章.md)：整章唯一正文文件。
- [正文插图总览](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/%E6%8F%92%E5%9B%BE%E6%80%BB%E8%A7%88.html)：按阅读顺序查看插图。
- [参考插图浏览页](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/%E5%9B%BE%E7%89%87/%E5%8F%82%E8%80%83%E6%8F%92%E5%9B%BE%E6%B5%8F%E8%A7%88.html)：查看候选素材及当前采用状态。

| 小节 | 两项互动 | 可运行实验 |
|---|---|---|
| 3.1 数据划分与可信比较 | [划分与类别覆盖](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.1_%E6%95%B0%E6%8D%AE%E5%88%92%E5%88%86%E4%B8%8E%E5%8F%AF%E4%BF%A1%E6%AF%94%E8%BE%83/%E4%BA%92%E5%8A%A8/01_%E5%88%92%E5%88%86%E4%B8%8E%E7%B1%BB%E5%88%AB%E8%A6%86%E7%9B%96.html)；[信息使用边界](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.1_%E6%95%B0%E6%8D%AE%E5%88%92%E5%88%86%E4%B8%8E%E5%8F%AF%E4%BF%A1%E6%AF%94%E8%BE%83/%E4%BA%92%E5%8A%A8/02_%E4%BF%A1%E6%81%AF%E4%BD%BF%E7%94%A8%E8%BE%B9%E7%95%8C.html) | [实验 Notebook](3.1_数据划分与可信比较/实验/数据划分与可信比较.ipynb) |
| 3.2 回归评价指标与误差分析 | [误差与四指标](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.2_%E5%9B%9E%E5%BD%92%E8%AF%84%E4%BB%B7%E6%8C%87%E6%A0%87%E4%B8%8E%E8%AF%AF%E5%B7%AE%E5%88%86%E6%9E%90/%E4%BA%92%E5%8A%A8/01_%E8%AF%AF%E5%B7%AE%E4%B8%8E%E5%9B%9B%E6%8C%87%E6%A0%87.html)；[大误差与模型排序](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.2_%E5%9B%9E%E5%BD%92%E8%AF%84%E4%BB%B7%E6%8C%87%E6%A0%87%E4%B8%8E%E8%AF%AF%E5%B7%AE%E5%88%86%E6%9E%90/%E4%BA%92%E5%8A%A8/02_%E5%A4%A7%E8%AF%AF%E5%B7%AE%E4%B8%8E%E6%A8%A1%E5%9E%8B%E6%8E%92%E5%BA%8F.html) | [实验 Notebook](3.2_回归评价指标与误差分析/实验/回归评价与误差分析.ipynb) |
| 3.3 分类评价指标与错误代价 | [混淆矩阵计数](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.3_%E5%88%86%E7%B1%BB%E8%AF%84%E4%BB%B7%E6%8C%87%E6%A0%87%E4%B8%8E%E9%94%99%E8%AF%AF%E4%BB%A3%E4%BB%B7/%E4%BA%92%E5%8A%A8/%E6%B7%B7%E6%B7%86%E7%9F%A9%E9%98%B5%E8%AE%A1%E6%95%B0.html)；[错误代价与指标选择](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.3_%E5%88%86%E7%B1%BB%E8%AF%84%E4%BB%B7%E6%8C%87%E6%A0%87%E4%B8%8E%E9%94%99%E8%AF%AF%E4%BB%A3%E4%BB%B7/%E4%BA%92%E5%8A%A8/%E9%94%99%E8%AF%AF%E4%BB%A3%E4%BB%B7%E4%B8%8E%E6%8C%87%E6%A0%87%E9%80%89%E6%8B%A9.html) | [分类评价实验](3.3_分类评价指标与错误代价/实验/分类评价实验.ipynb) |
| 3.4 概率评价、阈值与结果可靠性 | [概率排序与确信程度](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.4_%E6%A6%82%E7%8E%87%E8%AF%84%E4%BB%B7%E3%80%81%E9%98%88%E5%80%BC%E4%B8%8E%E7%BB%93%E6%9E%9C%E5%8F%AF%E9%9D%A0%E6%80%A7/%E4%BA%92%E5%8A%A8/%E6%A6%82%E7%8E%87%E6%8E%92%E5%BA%8F%E4%B8%8E%E7%A1%AE%E4%BF%A1%E7%A8%8B%E5%BA%A6.html)；[验证阈值与冻结测试](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.4_%E6%A6%82%E7%8E%87%E8%AF%84%E4%BB%B7%E3%80%81%E9%98%88%E5%80%BC%E4%B8%8E%E7%BB%93%E6%9E%9C%E5%8F%AF%E9%9D%A0%E6%80%A7/%E4%BA%92%E5%8A%A8/%E9%AA%8C%E8%AF%81%E9%98%88%E5%80%BC%E4%B8%8E%E5%86%BB%E7%BB%93%E6%B5%8B%E8%AF%95.html) | [概率评价实验](3.4_概率评价、阈值与结果可靠性/实验/概率评价实验.ipynb) |

### 互动学习建议

- **3.1 划分与信息边界：**切换划分方式，点选样本改变职责，保存前后方案比较类别组成与范围；再配置输入、预处理和选择流程，观察信息是否越界并修复问题。
- **3.2 误差与指标：**拖动预测点或调整直线，查看逐条误差与 MAE、MSE、RMSE、R²；再改变少数大误差，寻找不同指标给出不同排名的条件。
- **3.3 阈值与概率：**固定逻辑回归第 200 轮的验证概率，将阈值从 0 调到 1，观察 Precision、Recall、F1 与 Accuracy 的完整曲线及取舍，与图 3-3-8、图 3-3-9 对照；再编辑 24 条教学记录的概率，比较 loss 降低时 Accuracy 不变或下降的情况，并按错误代价解释方案选择。

每页均提供重置与即时反馈。真实记录、固定模型输出和给定练习数值在页内分别说明；互动修改不会覆盖原数据与正式实验结果。

## 运行 Notebook

互动 HTML 与阅读预览可直接用浏览器打开，无需联网。Notebook 从各节“实验”目录运行，按单元顺序执行；数据位于两级上方的“共享数据”，运行产生的图表和预测保存在本节“结果”目录。

建议使用 Python 3.12 环境，通过 `python -m pip install -r requirements.txt` 安装依赖，再使用 JupyterLab 或支持 Notebook 的编辑器打开文件。保持整个第三章文件夹结构，不单独移动 Notebook；本章不需要显卡。

每个 Notebook 开头说明输入、算法过程和输出，代码单元不超过 40 行。打开时可先阅读已保存的执行结果，再从干净内核重新运行核对；计算和绘图可能需要短暂等待。

3.1 核验划分和预处理边界；3.2 计算价格误差；3.3 按固定预测读混淆矩阵，并观察逻辑回归的逐轮 loss、Accuracy 与 F1；3.4 在验证集选阈值，冻结后检查保留测试结果。3.4 的交叉验证为选做，不能把前几节已经用于选择的数据重新称为独立盲测。

## 数据与图片说明

- [数据集说明](附录_数据集说明.md)：字段、来源、划分和课堂任务边界。
- [图片与数据来源](图片与数据来源.md)：照片作者、许可、参考图页码与原创计算图依据。
- [数据版本](共享数据/数据版本.json)：实际行数、字段与文件摘要。
- [参考插图索引](图片/参考插图索引.md)：101 张候选图片的用途与采用情况。
