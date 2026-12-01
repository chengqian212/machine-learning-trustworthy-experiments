# 数据划分与可信比较

本节配套对应第三章正文。先读正文中的同分布假设与数据职责，再完成两个互动实验，最后运行实验 Notebook。

- [划分与类别覆盖](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.1_%E6%95%B0%E6%8D%AE%E5%88%92%E5%88%86%E4%B8%8E%E5%8F%AF%E4%BF%A1%E6%AF%94%E8%BE%83/%E4%BA%92%E5%8A%A8/01_%E5%88%92%E5%88%86%E4%B8%8E%E7%B1%BB%E5%88%AB%E8%A6%86%E7%9B%96.html)：在 150 条真实鸢尾花测量上比较分层随机、整体随机与按花瓣长排序划分；点选样本或按编号选择并移动其职责，联动检查类别计数、花瓣长范围与超出训练范围的记录数。保存一个方案再修改，比较样本身份、条数和均值，说明为什么固定比例不等于固定比较对象。
- [信息使用边界](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/3.1_%E6%95%B0%E6%8D%AE%E5%88%92%E5%88%86%E4%B8%8E%E5%8F%AF%E4%BF%A1%E6%AF%94%E8%BE%83/%E4%BA%92%E5%8A%A8/02_%E4%BF%A1%E6%81%AF%E4%BD%BF%E7%94%A8%E8%BE%B9%E7%95%8C.html)：用 30 条固定教学记录（训练 18、验证 6、测试 6）配置输入字段、标准化拟合范围、候选选择和测试用途，查看随拟合范围更新的样本职责图，以及实时计算的均值、标准差、逐条预测与准确率。载入待修流程并逐项修复，解释为什么分数没变也可能发生越界；冻结方案后再揭示测试成绩。
- [实验 Notebook](实验/数据划分与可信比较.ipynb)：核验正式固定划分，复现训练内预处理与越界对照。输入、过程与输出见开头说明，已保存一轮成功运行结果。
- [返回正文](https://chengqian212.github.io/machine-learning-trustworthy-experiments/%E7%AC%AC%E4%B8%89%E7%AB%A0/%E9%98%85%E8%AF%BB%E9%A2%84%E8%A7%88.html#section1)。

两个互动页可直接离线打开，数据与脚本均嵌在页面中，无需安装依赖。它们不会修改共享数据、正式划分或 Notebook 结果。第一个页面不训练模型，第二个页面使用明确标注的人为构造数据，其分数不能替代正文的实测结果。随机划分和类别覆盖不能证明未来同分布；测试已经影响选择后，也不能靠重置按钮恢复成真实研究中的未见数据。

Notebook 在“实验”目录顺序执行，读取 ../../共享数据，结果保存在本节“结果”目录。依赖 Python、numpy、pandas、matplotlib、scikit-learn、Jupyter 及 ipykernel；不需要 GPU 或联网下载数据。本次已保存运行的 scikit-learn 版本为 1.9.1。

模型仅在训练部分学习，验证用于本节分析；Notebook 不计算测试分数。已经观察过的课堂样本不作为独立盲测证据。
