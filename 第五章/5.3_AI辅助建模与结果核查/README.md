# 5.3 AI辅助建模与结果核查

先读整章[阅读预览](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html)，再用以下材料练习把建议转化为可核查的实验。

| 材料 | 学习动作 |
|---|---|
| [概率排序与 AUC 核查](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.3_AI%E8%BE%85%E5%8A%A9%E5%BB%BA%E6%A8%A1%E4%B8%8E%E7%BB%93%E6%9E%9C%E6%A0%B8%E6%9F%A5/%E4%BA%92%E5%8A%A8/01_%E6%A6%82%E7%8E%87%E6%8E%92%E5%BA%8F%E4%B8%8EAUC%E6%A0%B8%E6%9F%A5.html) | 编辑 24 条真实记录的预测概率，制造并列或反序，点击 144 格配对图追到编号，观察概率位置、ROC 与阈值结果。 |
| [建议修复与证据复核](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.3_AI%E8%BE%85%E5%8A%A9%E5%BB%BA%E6%A8%A1%E4%B8%8E%E7%BB%93%E6%9E%9C%E6%A0%B8%E6%9F%A5/%E4%BA%92%E5%8A%A8/02_%E5%BB%BA%E8%AE%AE%E4%BF%AE%E5%A4%8D%E4%B8%8E%E8%AF%81%E6%8D%AE%E5%A4%8D%E6%A0%B8.html) | 实际改变标签、概率列、编号关联和汇总规则，重算完整验证集，逐步修复错误建议。 |
| [建议审查与指标复核](实验/建议审查与指标复核.ipynb) | 用可核算例子检查指标，并重算真实验证预测 |

两页互动可独立打开。AUC 页编辑 24 条真实记录的预测练习值；修复页读取正文保存的 2587 条 sklearn 验证预测，真实重算所选评价过程，并区分诊断数值与有效成绩。Notebook 使用同章任务配置和 5.1 节保存的验证预测，不调用在线 AI，也不重新训练模型。

运行环境见章根目录的[依赖清单](../requirements.txt)。从本节“实验”目录打开Notebook，从头顺序执行；主要输出是指标表、概率排序图、年龄组图和“结果”目录中的审查表。

完成标志：能指出建议改变了哪个条件，区分程序运行成功与结论有效，并说明证据支持到哪里。
