# 3.4 概率评价、阈值与结果可靠性

[返回第三章阅读预览](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section4)

1. [互动一：概率排序与确信程度](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.4_%E6%A6%82%E7%8E%87%E8%AF%84%E4%BB%B7%E3%80%81%E9%98%88%E5%80%BC%E4%B8%8E%E7%BB%93%E6%9E%9C%E5%8F%AF%E9%9D%A0%E6%80%A7/%E4%BA%92%E5%8A%A8/%E6%A6%82%E7%8E%87%E6%8E%92%E5%BA%8F%E4%B8%8E%E7%A1%AE%E4%BF%A1%E7%A8%8B%E5%BA%A6.html)：在 24 条构造记录上调节确信程度或单条概率，联动查看概率分布、144 格正负配对矩阵和损失柱图；解释 AUC、Accuracy 与 Log loss 保留的信息有何不同。
2. [互动二：验证阈值与冻结测试](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.4_%E6%A6%82%E7%8E%87%E8%AF%84%E4%BB%B7%E3%80%81%E9%98%88%E5%80%BC%E4%B8%8E%E7%BB%93%E6%9E%9C%E5%8F%AF%E9%9D%A0%E6%80%A7/%E4%BA%92%E5%8A%A8/%E9%AA%8C%E8%AF%81%E9%98%88%E5%80%BC%E4%B8%8E%E5%86%BB%E7%BB%93%E6%B5%8B%E8%AF%95.html)：比较评价目标及结果的变化。
3. [Notebook：概率评价实验](实验/概率评价实验.ipynb)：从本地数据运行完整分析，图表与输出已保存。

Notebook需要Python、numpy、pandas、matplotlib和scikit-learn，请在`实验`目录中从上到下运行。数据通过`../../共享数据`读取，结果保存到本节`结果`目录。编号只用于记录对应，正类为命中，分类采用概率大于或等于阈值；零分母按正文约定处理。

当前模型和划分用于课堂评价，不能把小样本满分、单次分数或给定错误代价解释为真实应用中的保证。图片包含正文新绘图的PNG及可编辑SVG。
