# 4.3 特征表示与数据预处理

[返回整章阅读](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section3)

- [互动一：表示编辑与信息碰撞](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.3_%E7%89%B9%E5%BE%81%E8%A1%A8%E7%A4%BA%E4%B8%8E%E6%95%B0%E6%8D%AE%E9%A2%84%E5%A4%84%E7%90%86/%E4%BA%92%E5%8A%A8/01_%E5%83%8F%E7%B4%A0%E4%B8%8E%E8%A1%8C%E5%88%97%E7%BB%9F%E8%AE%A1.html)
- [互动二：归一化与训练内拟合](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.3_%E7%89%B9%E5%BE%81%E8%A1%A8%E7%A4%BA%E4%B8%8E%E6%95%B0%E6%8D%AE%E9%A2%84%E5%A4%84%E7%90%86/%E4%BA%92%E5%8A%A8/02_%E8%AE%AD%E7%BB%83%E5%86%85%E9%A2%84%E5%A4%84%E7%90%86.html)
- [Notebook：特征表示与预处理](实验/特征表示与预处理.ipynb)

先读正文对应的机制与比较条件，再操作互动或从干净内核运行 Notebook。实验路径相对于本节的“实验”目录；输入来自共享开发数据，保留测试不参加选择。

表示页面支持修改单个像素，并构造行列均值相同而像素布局不同的图像。预处理页面可选择原值、Min-Max 归一化、标准化，联动查看缩放参数、坐标、距离贡献与近邻预测；用极端值、常数列和验证数据参与拟合的演示核查边界条件。Notebook 实际复算三种缩放的数字分类结果。

训练内预处理互动默认包含 24 条二维构造训练记录，可编辑为 20～60 条；两幅坐标图与逐列距离贡献同步更新。页面同时保留本节 360 条真实数字验证记录的独立实验结果，不把构造近邻示例的结论当作真实模型成绩。
