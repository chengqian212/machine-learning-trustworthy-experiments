from pathlib import Path
import json
from PIL import Image, ImageOps, ImageDraw, ImageFont

HERE=Path(__file__).resolve().parent
items=json.loads((HERE/'图像引用清单.json').read_text(encoding='utf-8'))
font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',19)
for ch in ['第三章','第四章']:
    entries=[x for x in items if x['chapter']==ch]
    for start in range(0,len(entries),6):
        sheet=Image.new('RGB',(2000,2100),'#dddddd');draw=ImageDraw.Draw(sheet)
        for k,item in enumerate(entries[start:start+6]):
            x,y=k%2*1000,k//2*700
            draw.rectangle((x+3,y+3,x+997,y+697),fill='white')
            label=f'{ch} #{start+k+1} L{item["line"]} {Path(item["relative"]).stem}'
            draw.text((x+10,y+10),label[:49],fill='black',font=font)
            p=Path(item['preview'])
            if p.suffix=='.svg':
                draw.text((x+10,y+80),'原SVG另行渲染',fill='black',font=font);continue
            im=ImageOps.contain(Image.open(p).convert('RGB'),(970,630))
            sheet.paste(im,(x+(1000-im.width)//2,y+55+(630-im.height)//2))
        sheet.save(HERE/f'{ch}_{start//6+1:02}.jpg',quality=90)
print('图像检查页已生成')
