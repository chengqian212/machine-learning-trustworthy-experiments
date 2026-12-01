# 4.1 错误样本分析与少数类识别

[返回整章阅读](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section1)

- [数字错例观察](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.1_%E9%94%99%E8%AF%AF%E6%A0%B7%E6%9C%AC%E5%88%86%E6%9E%90%E4%B8%8E%E5%B0%91%E6%95%B0%E7%B1%BB%E8%AF%86%E5%88%AB/%E4%BA%92%E5%8A%A8/01_%E6%95%B0%E5%AD%97%E9%94%99%E4%BE%8B%E8%A7%82%E5%AF%9F.html)
- [少数类与总体表现](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.1_%E9%94%99%E8%AF%AF%E6%A0%B7%E6%9C%AC%E5%88%86%E6%9E%90%E4%B8%8E%E5%B0%91%E6%95%B0%E7%B1%BB%E8%AF%86%E5%88%AB/%E4%BA%92%E5%8A%A8/02_%E5%B0%91%E6%95%B0%E7%B1%BB%E4%B8%8E%E6%80%BB%E4%BD%93%E8%A1%A8%E7%8E%B0.html)
- [配套Notebook](实验/错误样本分析与少数类识别.ipynb)

先读正文对应的机制与比较条件，再操作互动或从干净内核运行 Notebook。实验路径相对于本节的“实验”目录；输入来自共享开发数据，保留测试不参加选择。

数字页面把混淆矩阵、样本墙和十类预测概率联动起来，可以固定 A/B 样本比较。少数类页面分别提供真实筛查阈值实验和消息分诊的类别比例、错误代价演算；后者显示题设下的期望计数。
