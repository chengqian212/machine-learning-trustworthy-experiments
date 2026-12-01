from pathlib import Path
import re,json,hashlib
from PIL import Image,ImageOps,ImageDraw,ImageFont
here=Path(__file__).resolve().parent
root=here.parents[2]
chapter=root/'第五章'
text=(chapter/'第五章.md').read_text(encoding='utf-8')
items=[]
for n,line in enumerate(text.splitlines(),1):
    paths=re.findall(r'!\[[^\]]*\]\(([^)]+)\)|<img[^>]+src="([^"]+)"',line)
    for pair in paths:
        rel=next(x for x in pair if x)
        p=chapter/rel
        preview=p.with_suffix('.png') if p.suffix=='.svg' and p.with_suffix('.png').exists() else p
        items.append(dict(line=n,path=str(p),preview=str(preview),exists=p.exists()))
(here/'图像引用清单.json').write_text(json.dumps(items,ensure_ascii=False,indent=2),encoding='utf-8')
files=[chapter/'第五章.md',chapter/'附录_数据集说明.md',chapter/'图片与数据来源.md',chapter/'README.md',chapter/'图片/精选插图索引.md']
(here/'输入版本.json').write_text(json.dumps([dict(path=str(p),sha256=hashlib.sha256(p.read_bytes()).hexdigest()) for p in files],ensure_ascii=False,indent=2),encoding='utf-8')
font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',19)
for start in range(0,len(items),6):
    sheet=Image.new('RGB',(2000,2100),'#ddd');draw=ImageDraw.Draw(sheet)
    for k,item in enumerate(items[start:start+6]):
        x,y=k%2*1000,k//2*700
        draw.rectangle((x+3,y+3,x+997,y+697),fill='white')
        draw.text((x+10,y+10),f'#{start+k+1} L{item["line"]} {Path(item["path"]).stem}'[:50],fill='black',font=font)
        p=Path(item['preview'])
        if p.suffix=='.svg':continue
        im=ImageOps.contain(Image.open(p).convert('RGB'),(970,630))
        sheet.paste(im,(x+(1000-im.width)//2,y+55+(630-im.height)//2))
    sheet.save(here/f'第五章_{start//6+1:02}.jpg',quality=90)
print(len(items),'images;',sum(not x['exists'] for x in items),'missing')
print('SVG without PNG:',[x['path'] for x in items if x['preview'].endswith('.svg')])
