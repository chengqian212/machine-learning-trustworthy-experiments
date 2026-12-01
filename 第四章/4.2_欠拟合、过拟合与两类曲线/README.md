# 4.2 欠拟合、过拟合与两类曲线

[返回整章阅读](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section2)

- [必做观察：两类曲线与证据](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.2_%E6%AC%A0%E6%8B%9F%E5%90%88%E3%80%81%E8%BF%87%E6%8B%9F%E5%90%88%E4%B8%8E%E4%B8%A4%E7%B1%BB%E6%9B%B2%E7%BA%BF/%E4%BA%92%E5%8A%A8/00_%E4%B8%A4%E7%B1%BB%E6%9B%B2%E7%BA%BF%E4%B8%8E%E8%AF%81%E6%8D%AE.html)
- [选做机制一：weight_decay 与全局最优点](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.2_%E6%AC%A0%E6%8B%9F%E5%90%88%E3%80%81%E8%BF%87%E6%8B%9F%E5%90%88%E4%B8%8E%E4%B8%A4%E7%B1%BB%E6%9B%B2%E7%BA%BF/%E4%BA%92%E5%8A%A8/01_weight_decay%E4%B8%8E%E5%85%A8%E5%B1%80%E6%9C%80%E4%BC%98%E7%82%B9.html)
- [选做机制二：MLP 架构与分类边界](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.2_%E6%AC%A0%E6%8B%9F%E5%90%88%E3%80%81%E8%BF%87%E6%8B%9F%E5%90%88%E4%B8%8E%E4%B8%A4%E7%B1%BB%E6%9B%B2%E7%BA%BF/%E4%BA%92%E5%8A%A8/02_MLP%E6%9E%B6%E6%9E%84%E4%B8%8E%E5%88%86%E7%B1%BB%E8%BE%B9%E7%95%8C.html)
- [Notebook：两类曲线与拟合诊断](实验/两类曲线与拟合诊断.ipynb)

先读正文对应的机制与比较条件，再操作互动或从干净内核运行 Notebook。实验路径相对于本节的“实验”目录；输入来自共享开发数据，保留测试不参加选择。

正文与 Notebook 的必做案例使用本章数字和筛查记录。主曲线页直接展示本节保存的树深比较与 5 次训练量记录，可以切换任务、指标和重复记录；它不在浏览器里重新训练。以下两页是独立的选做机制拓展，不把合成数据上的分数作为正文任务的结果。

先在严格凸二次目标中调整 weight_decay，观察解析全局最优点的移动；再进入 MLP 页面，锁定同一架构，只改变 A、B 的正则化强度，并排观察分类边界、训练错误率和验证错误率。默认使用一个隐层、8 个神经元，A 的强度为 0，B 为 0.005。五档强度的误差曲线支持点击选择 B；解除架构锁定后可比较不同层数与宽度。

两页使用不同模型：MLP 优化达到停止条件不构成全局最优证明。跨强度比较训练拟合可查看错误率和纯交叉熵；包含不同惩罚的训练总目标不能直接作为强度排名。树深与训练样本量的曲线可先在主曲线页观察，再用 Notebook 复现。

[可选：MLP 边界复算源码](实验/MLP边界复算.py)与页面采用相同数据、目标和优化规则。默认复算单隐层 8 个神经元、weight_decay=0.0005 的三个初始化；例如运行 `python MLP边界复算.py --hidden 8 --weight-decay 0.005` 复算默认 B，使用 `--help` 查看其他参数。
