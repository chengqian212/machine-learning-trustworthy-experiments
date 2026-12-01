# 1.1 机器学习任务的定义

先读[正文](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%80%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section1)，再选一项互动进入实验；本节提供2个互动HTML和1个完整Notebook。

| 材料 | 操作与产出 |
|---|---|
| [任务判断工作台](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%80%E7%AB%A0/1.1_%E6%9C%BA%E5%99%A8%E5%AD%A6%E4%B9%A0%E4%BB%BB%E5%8A%A1%E7%9A%84%E5%AE%9A%E4%B9%89/%E4%BA%92%E5%8A%A8/01_%E4%BB%BB%E5%8A%A1%E5%88%A4%E6%96%AD%E5%B7%A5%E4%BD%9C%E5%8F%B0.html) | 在五个情境中选择起点，解释使用规则或数据的理由 |
| [预测时刻与输入检查](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%80%E7%AB%A0/1.1_%E6%9C%BA%E5%99%A8%E5%AD%A6%E4%B9%A0%E4%BB%BB%E5%8A%A1%E7%9A%84%E5%AE%9A%E4%B9%89/%E4%BA%92%E5%8A%A8/02_%E9%A2%84%E6%B5%8B%E6%97%B6%E5%88%BB%E4%B8%8E%E8%BE%93%E5%85%A5%E6%A3%80%E6%9F%A5.html) | 改变预测时刻和输入列，找出未来信息 |
| [任务说明与经验范围](实验/01_任务说明与经验范围.ipynb) | 写任务卡、核查输入、观察价格、说明经验范围 |

建议先在“任务判断工作台”比较圆形花圃与花卉估价，再在时间检查页主动勾选成交价，说明为什么它不能成为售前预测的输入。两页开头均给出操作、观察点和应形成的解释。

HTML可离线打开。Notebook使用pandas、matplotlib和随书共享数据，重启Python 3内核后按顺序运行；已保存一次完整输出。完整安装与路径要求见[本章导航](../README.md)。本节不训练价格模型，1.4节将用统一划分建立回归基线。

提交：三类任务辨析表、一张任务说明卡，以及一句现有经验尚不能支持的结论。

任务判断工作台提供五种情境示意图，切换情境或做法时同步标出对象、已知信息与所选路径。情境题不作为数据集样本数。
