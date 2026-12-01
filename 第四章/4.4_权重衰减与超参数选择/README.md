# 4.4 权重衰减与超参数选择

[返回整章阅读](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section4)

- [互动一：正则化选择](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.4_%E6%9D%83%E9%87%8D%E8%A1%B0%E5%87%8F%E4%B8%8E%E8%B6%85%E5%8F%82%E6%95%B0%E9%80%89%E6%8B%A9/%E4%BA%92%E5%8A%A8/01_%E6%AD%A3%E5%88%99%E5%8C%96%E9%80%89%E6%8B%A9.html)
- [互动二：权重与阈值](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.4_%E6%9D%83%E9%87%8D%E8%A1%B0%E5%87%8F%E4%B8%8E%E8%B6%85%E5%8F%82%E6%95%B0%E9%80%89%E6%8B%A9/%E4%BA%92%E5%8A%A8/02_%E6%9D%83%E9%87%8D%E4%B8%8E%E9%98%88%E5%80%BC.html)
- [Notebook：正则化与错误取舍](实验/正则化与错误取舍.ipynb)

先读正文对应的机制与比较条件，再操作互动或从干净内核运行 Notebook。实验路径相对于本节的“实验”目录；输入来自共享开发数据，保留测试不参加选择。

权重衰减实验使用 CPU 版 PyTorch 线性分类与无动量 SGD；weight_decay 只作用于系数，不作用于截距。筛查权重和阈值实验继续使用原基线流程。

正则化页面将六组真实模型的训练过程、指标、像素系数和逐样本预测联动显示；阈值页面支持连续调整、ROC 与错误取舍图、代价和改判记录，并可固定 A/B 方案比较。改变类别权重选择不同的已训练模型，改变阈值只重新判定已有概率。

Notebook 的必做部分是读懂数字对照图与筛查错误取舍；第 2 部分完整更新式核对标为选做，可以连同其下一代码单元跳过。结果保存到本节“结果”目录中的 `Notebook_` 文件，保留测试仍不参加选择。

[运行记录](结果/Notebook_运行记录.json) 保存本次干净执行的环境、输入数据与结果 SHA-256；结果与原稿数值一致，跳过选做核对也得到相同结果。
