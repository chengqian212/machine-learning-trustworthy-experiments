# 4.5 模型诊断与后续实验设计

[返回整章阅读](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section5)

- [互动一：平移扰动与预测](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.5_%E6%A8%A1%E5%9E%8B%E8%AF%8A%E6%96%AD%E4%B8%8E%E5%90%8E%E7%BB%AD%E5%AE%9E%E9%AA%8C%E8%AE%BE%E8%AE%A1/%E4%BA%92%E5%8A%A8/01_%E5%B9%B3%E7%A7%BB%E6%89%B0%E5%8A%A8%E4%B8%8E%E9%A2%84%E6%B5%8B.html)
- [互动二：诊断与实验选择](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E5%9B%9B%E7%AB%A0/4.5_%E6%A8%A1%E5%9E%8B%E8%AF%8A%E6%96%AD%E4%B8%8E%E5%90%8E%E7%BB%AD%E5%AE%9E%E9%AA%8C%E8%AE%BE%E8%AE%A1/%E4%BA%92%E5%8A%A8/02_%E8%AF%8A%E6%96%AD%E4%B8%8E%E5%AE%9E%E9%AA%8C%E9%80%89%E6%8B%A9.html)：在 A/B 分支示意图中检查固定条件，先作预测，再揭示同一验证集上的实际结果。
- [Notebook：诊断与最小实验](实验/诊断与最小实验.ipynb)

先读正文对应的机制与比较条件，再操作互动或从干净内核运行 Notebook。实验路径相对于本节的“实验”目录；输入来自共享开发数据，保留测试不参加选择。

平移页面显示原图、移位图、裁切像素、预测概率及配对错误。实验设计页面按候选原因选择 A/B 实验、锁定比较条件、先作预测再揭示实际证据，并支持保存证据板。人工扰动与真实部署变化的解释范围分别注明。
