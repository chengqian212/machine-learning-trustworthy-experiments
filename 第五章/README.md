# 第五章：实验证据、模型改进与竞赛交付

以疫苗问卷贯穿任务解析、基线、消融、建议核查、预测交付与实验复盘。三个训练数据分布图展示意愿与接种标签、输入缺失，以及专业推荐回答与接种比例，均按固定训练子集统计。

- [阅读预览](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html)：离线阅读正文、公式与图表。
- [疫苗机器学习实验台](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/%E4%BA%92%E5%8A%A8/%E7%96%AB%E8%8B%97%E6%9C%BA%E5%99%A8%E5%AD%A6%E4%B9%A0%E5%AE%9E%E9%AA%8C%E5%8F%B0.html)：用完整疫苗数据实际处理、训练、验证、消融、重训并导出预测。
- [整章 Markdown](第五章.md)：唯一正文源。
- [插图总览](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/%E6%8F%92%E5%9B%BE%E6%80%BB%E8%A7%88.html)：逐图查看当前正文配图。

| 小节 | 互动学习 | Notebook 实验 |
|---|---|---|
| 5.1 疫苗任务解析与可复现基线 | [问卷预处理工坊](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.1_%E7%96%AB%E8%8B%97%E4%BB%BB%E5%8A%A1%E8%A7%A3%E6%9E%90%E4%B8%8E%E5%8F%AF%E5%A4%8D%E7%8E%B0%E5%9F%BA%E7%BA%BF/%E4%BA%92%E5%8A%A8/01_%E9%97%AE%E5%8D%B7%E9%A2%84%E5%A4%84%E7%90%86%E5%B7%A5%E5%9D%8A.html)；[基线训练与分组诊断](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.1_%E7%96%AB%E8%8B%97%E4%BB%BB%E5%8A%A1%E8%A7%A3%E6%9E%90%E4%B8%8E%E5%8F%AF%E5%A4%8D%E7%8E%B0%E5%9F%BA%E7%BA%BF/%E4%BA%92%E5%8A%A8/02_%E5%9F%BA%E7%BA%BF%E8%AE%AD%E7%BB%83%E4%B8%8E%E5%88%86%E7%BB%84%E8%AF%8A%E6%96%AD.html) | [疫苗任务解析与可复现基线](5.1_疫苗任务解析与可复现基线/实验/疫苗任务解析与可复现基线.ipynb) |
| 5.2 控制变量与消融实验 | [单因素对照设计与运行](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.2_%E6%8E%A7%E5%88%B6%E5%8F%98%E9%87%8F%E4%B8%8E%E6%B6%88%E8%9E%8D%E5%AE%9E%E9%AA%8C/%E4%BA%92%E5%8A%A8/01_%E5%8D%95%E5%9B%A0%E7%B4%A0%E5%AF%B9%E7%85%A7%E8%AE%BE%E8%AE%A1%E4%B8%8E%E8%BF%90%E8%A1%8C.html)；[四格消融与条件贡献](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.2_%E6%8E%A7%E5%88%B6%E5%8F%98%E9%87%8F%E4%B8%8E%E6%B6%88%E8%9E%8D%E5%AE%9E%E9%AA%8C/%E4%BA%92%E5%8A%A8/02_%E5%9B%9B%E6%A0%BC%E6%B6%88%E8%9E%8D%E4%B8%8E%E6%9D%A1%E4%BB%B6%E8%B4%A1%E7%8C%AE.html) | [控制变量与消融实验](5.2_控制变量与消融实验/实验/控制变量与消融实验.ipynb) |
| 5.3 AI 辅助建模与结果核查 | [概率排序与 AUC 核查](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.3_AI%E8%BE%85%E5%8A%A9%E5%BB%BA%E6%A8%A1%E4%B8%8E%E7%BB%93%E6%9E%9C%E6%A0%B8%E6%9F%A5/%E4%BA%92%E5%8A%A8/01_%E6%A6%82%E7%8E%87%E6%8E%92%E5%BA%8F%E4%B8%8EAUC%E6%A0%B8%E6%9F%A5.html)；[建议修复与证据复核](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.3_AI%E8%BE%85%E5%8A%A9%E5%BB%BA%E6%A8%A1%E4%B8%8E%E7%BB%93%E6%9E%9C%E6%A0%B8%E6%9F%A5/%E4%BA%92%E5%8A%A8/02_%E5%BB%BA%E8%AE%AE%E4%BF%AE%E5%A4%8D%E4%B8%8E%E8%AF%81%E6%8D%AE%E5%A4%8D%E6%A0%B8.html) | [建议审查与指标复核](5.3_AI辅助建模与结果核查/实验/建议审查与指标复核.ipynb) |
| 5.4 模型定型、预测交付与实验复盘 | [预测组装与提交自检](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.4_%E6%A8%A1%E5%9E%8B%E5%AE%9A%E5%9E%8B%E9%A2%84%E6%B5%8B%E4%BA%A4%E4%BB%98%E4%B8%8E%E5%AE%9E%E9%AA%8C%E5%A4%8D%E7%9B%98/%E4%BA%92%E5%8A%A8/01_%E9%A2%84%E6%B5%8B%E7%BB%84%E8%A3%85%E4%B8%8E%E6%8F%90%E4%BA%A4%E8%87%AA%E6%A3%80.html)；[评分换算与残差复盘](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%94%E7%AB%A0/5.4_%E6%A8%A1%E5%9E%8B%E5%AE%9A%E5%9E%8B%E9%A2%84%E6%B5%8B%E4%BA%A4%E4%BB%98%E4%B8%8E%E5%AE%9E%E9%AA%8C%E5%A4%8D%E7%9B%98/%E4%BA%92%E5%8A%A8/02_%E8%AF%84%E5%88%86%E6%8D%A2%E7%AE%97%E4%B8%8E%E6%AE%8B%E5%B7%AE%E5%A4%8D%E7%9B%98.html) | [模型定型与提交自检](5.4_模型定型预测交付与实验复盘/实验/模型定型与提交自检.ipynb)；[实验复盘与证据报告](5.4_模型定型预测交付与实验复盘/实验/实验复盘与证据报告.ipynb) |

## 阅读与运行

章末以 8 个知识词条整理本章最重要的判断。全章共 4 节，每节 2 个独立互动 HTML，共 8 个；另保留 1 个贯通六步的离线实验台和 5 个 Notebook。分节互动可直接打开，完整流程也可连续运行。将整章解压后，在现代浏览器中打开实验台；保留同目录的 JS 和 CSS 文件，无需安装 Python 或联网。页面刷新会清空会话记录，结束前下载实验记录。

分节互动用于练习具体判断；完整实验台按以下顺序运行：

1. 查看训练、验证与无标签记录，切换字段检查缺失情况。
2. 选择填补方式和输入字段，点击拟合处理规则，查看编码列数。
3. 先训练常数参照，再使用线性方案；只改模型、轮数或正则化时重新训练，改输入字段或处理方法时先重新拟合处理规则。
4. 检查四项指标、ROC、五个年龄组和逐条误差，移动阈值观察分类判断。
5. 写下假设与主要判据，运行四格消融；四个版本分别重新拟合。
6. 选择已验证版本并填写依据，定型后用全部标签重训，下载六列 `submission.csv`、实验记录 JSON，也可下载逐条验证预测。

浏览器线性方案采用全批 Adam 优化；正文及 Notebook 使用 sklearn 求解器，并保留森林对照。两种实现的结果分别记录，实验台不会用正文保存的分数冒充本次训练结果。

建议 Python 3.12。按 `requirements.txt` 安装依赖，用 Jupyter 或支持 Notebook 的编辑器打开实验文件，以各 Notebook 所在目录为工作目录，从干净内核顺序运行。数据已随章提供，路径均相对于本章目录。

先运行 5.1 基线，再运行 5.2 模型对照和四格消融：必做先解释一对 MAE，再展开四格与年龄组；完整循环和符号核对为选读。删除代价统一以正数表示退步。5.3 的 Notebook 从保存的真实预测抽取四条记录手算；互动页将其扩展为 24 条、144 个正负配对，并复核完整指标。5.4 的主实验重新拟合三个最终模型，扩展实验复核开发阶段的预测并生成报告。

## 事实与边界

有标签数据 12934 条，固定划分为 10347 条训练、2587 条验证；无标签记录 12954 条。三项目标共用固定划分，数值填补、编码和模型在对应训练部分拟合。模型和字段配置见[任务配置](共享数据/任务配置.json)。

正文线性方案的四项验证指标均优于本章指定配置的森林；消融比较反映这些配置对输入信息的依赖。正文图表可追溯至 Notebook 保存的逐条预测，实验台的指标由本次训练产生；两者都不能直接解释为现实因果作用。

最终全量拟合包含原验证记录，因此开发期指标属于定型前的验证模型。本章没有未知测试标签，不报告未知测试成绩；预测文件已在本地生成并核查，未上传平台。

- [实际六列预测](5.4_模型定型预测交付与实验复盘/结果/submission.csv)
- [定型记录](5.4_模型定型预测交付与实验复盘/结果/定型记录.json)
- [复盘报告](5.4_模型定型预测交付与实验复盘/结果/复盘报告.md)

[数据集附录](附录_数据集说明.md) · [图片与数据来源](图片与数据来源.md)
