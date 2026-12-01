# 5.1 疫苗任务解析与可复现基线

[返回正文](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section1) · [本章导航](../README.md)

先明确三个目标与四项原始指标，再建立可复算的初始方案。

| 配套 | 学习动作 |
|---|---|
| [问卷预处理工坊](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.1_%E7%96%AB%E8%8B%97%E4%BB%BB%E5%8A%A1%E8%A7%A3%E6%9E%90%E4%B8%8E%E5%8F%AF%E5%A4%8D%E7%8E%B0%E5%9F%BA%E7%BA%BF/%E4%BA%92%E5%8A%A8/01_%E9%97%AE%E5%8D%B7%E9%A2%84%E5%A4%84%E7%90%86%E5%B7%A5%E5%9D%8A.html) | 修改记录副本与填补方式，联动查看全体训练与验证分布、训练统计、标准化和独热编码，比较训练与验证的职责。 |
| [基线训练与分组诊断](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.1_%E7%96%AB%E8%8B%97%E4%BB%BB%E5%8A%A1%E8%A7%A3%E6%9E%90%E4%B8%8E%E5%8F%AF%E5%A4%8D%E7%8E%B0%E5%9F%BA%E7%BA%BF/%E4%BA%92%E5%8A%A8/02_%E5%9F%BA%E7%BA%BF%E8%AE%AD%E7%BB%83%E4%B8%8E%E5%88%86%E7%BB%84%E8%AF%8A%E6%96%AD.html) | 实际训练两种基线，观察损失曲线、四项指标、年龄组与逐条预测，并导出证据。 |
| [可运行Notebook](实验/疫苗任务解析与可复现基线.ipynb) | 读取共享数据、训练两个基线、保存逐条预测、画指标图并重复训练核对结果。 |

两页互动可独立离线打开：工坊操作单条记录的副本，基线页实际重新训练完整数据。浏览器线性方案使用全批 Adam，结果以本次运行为准；正文采用 Notebook 的 sklearn 结果。Notebook 从当前“实验”目录顺序运行，依赖见[本章 requirements.txt](../requirements.txt)。

输入为[共享数据](../共享数据/)的Train.csv、划分.csv及任务配置.json；10347条训练、2587条验证固定不变。本节不读取Test，也不向外部平台提交。输出保存在“结果”文件夹，包括基线指标、年龄组表和逐条验证预测。

检查点：目标不进入输入；编号顺序一致；分类输出保留概率；最小年龄组AUC必须由同一预测的五个组计算。线性基线的MAE约0.1229，两种AUC约0.8678和0.8487，最小组AUC约0.8375；这些是本章固定划分的验证结果。
