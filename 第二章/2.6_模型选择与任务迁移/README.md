# 2.6 模型选择与任务迁移

[阅读本节正文](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section6)

先阅读整章正文中本节的机制和例子，再依次完成两个离线互动与Notebook。

- [候选模型证据比较](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.6_%E6%A8%A1%E5%9E%8B%E9%80%89%E6%8B%A9%E4%B8%8E%E4%BB%BB%E5%8A%A1%E8%BF%81%E7%A7%BB/%E4%BA%92%E5%8A%A8/01_%E5%80%99%E9%80%89%E6%A8%A1%E5%9E%8B%E8%AF%81%E6%8D%AE%E6%AF%94%E8%BE%83.html)：选择两个候选，对照准确率、两类错误与训练和预测时间。
- [约束下的模型选择](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%BA%8C%E7%AB%A0/2.6_%E6%A8%A1%E5%9E%8B%E9%80%89%E6%8B%A9%E4%B8%8E%E4%BB%BB%E5%8A%A1%E8%BF%81%E7%A7%BB/%E4%BA%92%E5%8A%A8/02_%E7%BA%A6%E6%9D%9F%E4%B8%8B%E7%9A%84%E6%A8%A1%E5%9E%8B%E9%80%89%E6%8B%A9.html)：设置预测时间预算及两类错误代价，在预算区域图和成本分解条图中观察哪些候选可用、哪类错误影响了选择。
- [Notebook实验](实验/2.6_模型选择与课堂提交.ipynb)：开头给出任务输入、算法过程和输出，按顺序运行。

Notebook在实验目录运行，数据通过相对路径读取第二章共享数据。依赖Python、numpy、pandas、matplotlib、scikit-learn和Jupyter；绘图中文字体可按本机字体调整。配套已保存一轮执行结果，重新运行后时间值会随设备变化。

图片目录保存正文PNG与SVG；结果目录保存正文实验证据及Notebook输出。固定训练/验证划分不随模型改变，保留记录不用于本节选模。实验预期是解释机制、比较证据，不要求某个模型在所有任务中胜出。
