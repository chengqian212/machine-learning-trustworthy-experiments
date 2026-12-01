# 回归评价与误差分析

本节对应第三章 3.2 节。先阅读正文，再用两个互动页追踪“单条误差 → 汇总指标 → 模型选择”，最后运行实验 Notebook。

- [误差与四指标](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.2_%E5%9B%9E%E5%BD%92%E8%AF%84%E4%BB%B7%E6%8C%87%E6%A0%87%E4%B8%8E%E8%AF%AF%E5%B7%AE%E5%88%86%E6%9E%90/%E4%BA%92%E5%8A%A8/01_%E8%AF%AF%E5%B7%AE%E4%B8%8E%E5%9B%9B%E6%8C%87%E6%A0%87.html)：从实验的 30 条价格验证记录出发，拖动预测点、用方向键或数值框修改预测，也可以调整整条直线的斜率 a 与截距 b。四指标、竖向误差、单条贡献与评价均值参照同步更新。先保存原方案，再让最大误差的那条记录预测正确，比较 MAE 与 MSE 的变化；再按品类切换评价集合，检查 n 和 R² 分母的变化。
- [大误差与模型排序](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.2_%E5%9B%9E%E5%BD%92%E8%AF%84%E4%BB%B7%E6%8C%87%E6%A0%87%E4%B8%8E%E8%AF%AF%E5%B7%AE%E5%88%86%E6%9E%90/%E4%BA%92%E5%8A%A8/02_%E5%A4%A7%E8%AF%AF%E5%B7%AE%E4%B8%8E%E6%A8%A1%E5%9E%8B%E6%8E%92%E5%BA%8F.html)：使用 20～60 条构造记录上的给定误差练习。调节记录数、大误差条数与大小、乙的均匀误差，寻找 MAE 与 MSE 选择不同方案的区间。切换绝对误差与平方误差的逐条贡献；仅改变真实价格跨度，观察前三个指标不变而 R² 改变。真实值全部相同的按钮展示 R² 未定义的边界。
- [实验 Notebook](实验/回归评价与误差分析.ipynb)：输入、过程与输出见开头说明，已保存一轮成功运行结果。
- [返回正文](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section2)。

互动页自含数据、样式和脚本，可直接离线打开，不需要安装软件或联网。第一项活动使用本节 [价格验证预测](结果/价格验证预测.csv) 的副本作为起点，页面操作不会修改 CSV 或实验结果。调整预测时已经查看了验证真实值，因此这些操作只用于计算练习，不是独立验证或模型改进证据。第二项活动的数值均为教学构造，不代表实测模型。

两个页面中的 n 均指当前被评价的记录数；MAE 和 RMSE 的单位为元，MSE 的单位为元²。R² 的参照均值来自当前评价真实值，仅用于事后计分；不能替代从训练标签学习的预测基线。同一批真实值不全相同的记录上，MSE、RMSE 与 R² 的优劣排序一致；MAE 可以给出不同选择。

Notebook 在“实验”目录顺序执行，读取 ../../共享数据，结果保存在本节“结果”目录。依赖 Python、numpy、pandas、matplotlib、scikit-learn、Jupyter 及 ipykernel；不需要 GPU 或联网下载数据。已保存运行结果所用的 scikit-learn 版本为 1.9.1。

模型仅在训练部分学习，验证用于本节分析；本节不计算测试分数。已经观察过的课堂样本不作为独立盲测证据。
