# 5.2 控制变量与消融实验

[返回正文](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section2) · [本章导航](../README.md)

用固定条件检验一个改动，再通过四格删块识别输入的条件贡献。

| 配套 | 学习动作 |
|---|---|
| [单因素对照设计与运行](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.2_%E6%8E%A7%E5%88%B6%E5%8F%98%E9%87%8F%E4%B8%8E%E6%B6%88%E8%9E%8D%E5%AE%9E%E9%AA%8C/%E4%BA%92%E5%8A%A8/01_%E5%8D%95%E5%9B%A0%E7%B4%A0%E5%AF%B9%E7%85%A7%E8%AE%BE%E8%AE%A1%E4%B8%8E%E8%BF%90%E8%A1%8C.html) | 亲手配置 A/B 方案，辨认改变的因素，真实训练后比较指标差值。 |
| [四格消融与条件贡献](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.2_%E6%8E%A7%E5%88%B6%E5%8F%98%E9%87%8F%E4%B8%8E%E6%B6%88%E8%9E%8D%E5%AE%9E%E9%AA%8C/%E4%BA%92%E5%8A%A8/02_%E5%9B%9B%E6%A0%BC%E6%B6%88%E8%9E%8D%E4%B8%8E%E6%9D%A1%E4%BB%B6%E8%B4%A1%E7%8C%AE.html) | 先写假设与判据，再重训四种字段组合；先读完整与去态度的一对 MAE，再展开四格。完整执行步骤可选读。 |
| [可运行Notebook](实验/控制变量与消融实验.ipynb) | 独立训练线性与四个森林版本，核查逐条预测，绘制对照、消融和分组图。 |

两页互动可独立离线打开。A/B 页检查改动是否单一；四格页使用完整数据，按 35、29、33、27 个字段分别重新拟合处理规则与模型，并保存事前假设和实验记录。正文的森林版本由 Notebook 运行，不能将两种模型的差值混为一组。Notebook 可独立运行，从当前“实验”目录按顺序执行，依赖见[本章 requirements.txt](../requirements.txt)。

输入来自[共享数据](../共享数据/)；与 5.1 使用同一划分和预处理约定。六项态度与两项推荐构成两组消融输入，每次移除之后重新训练，四个森林配置完全相同，不额外搜索参数。

输出在“结果”目录。完整森林的四项验证指标均弱于线性基线，这一失败对照应保留；消融发现可用于解释输入贡献，但不代表最终必须采用森林。删块引起的预测变化不能写成现实中的因果效果。

必做是顺序运行实验并解释一对 MAE、四格及年龄组结果；逐行追踪正文表 5-2-1 的完整循环属于选读。Notebook 和互动的删除代价统一为正数表示退步：MAE 取删除减保留，AUC 取保留减删除。比较背景不同，单组贡献可能不同，也可能未观察到变化，须按本次数值判断。
