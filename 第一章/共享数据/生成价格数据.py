"""离线重建教材的模拟价格列及绘图点表。

四项测量和品类来自本地Iris数据；价格为教学模拟值，不是真实成交价。
运行：python 生成价格数据.py
依赖：numpy、pandas。固定当前文件顺序、随机种子及公式后可以重复生成。
"""
from pathlib import Path
import hashlib
import json
import numpy as np
import pandas as pd

DATA = Path(__file__).resolve().parent
features = pd.read_csv(DATA / 'iris_features.csv')
labels = pd.read_csv(DATA / 'iris_labels.csv')
table = features.merge(labels, on='sample_id', validate='one_to_one', sort=False)
assert len(table) == 150 and table.sample_id.is_unique

# 保留真实测量；仅生成price_yuan列。品类差异和随机扰动是人为设定。
rng = np.random.default_rng(20261003)
base = table.species.map({'setosa': 12.0, 'versicolor': 18.0, 'virginica': 24.0})
length_center = table.groupby('species').petal_length_cm.transform('median')
width_center = table.groupby('species').petal_width_cm.transform('median')
price = (base + 2.8 * (table.petal_length_cm - length_center)
         + 1.5 * (table.petal_width_cm - width_center)
         + rng.normal(0, 1.2, len(table)))
table['price_yuan'] = np.round(np.maximum(3.0, price), 2)
table.to_csv(DATA / 'iris_with_price.csv', index=False, float_format='%.2f')
table[['sample_id', 'species', 'petal_length_cm', 'price_yuan']].to_csv(
    DATA / 'price_plot_points.csv', index=False, float_format='%.2f')

metadata_path = DATA / 'data_version.json'
if metadata_path.exists():
    meta = json.loads(metadata_path.read_text(encoding='utf-8'))
    for name in ['iris_with_price.csv', 'price_plot_points.csv']:
        meta['files'][name] = hashlib.sha256((DATA / name).read_bytes()).hexdigest()
    metadata_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding='utf-8')
print('已生成150条含模拟价格的记录及150条绘图坐标；价格单位：元/株。')
