from pathlib import Path
import json,re
from PIL import Image,ImageDraw,ImageFont
from playwright.sync_api import sync_playwright
OUT=Path(__file__).resolve().parent
data=json.loads((OUT/'inventory.json').read_text(encoding='utf-8'))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='C:/Users/Qian Cheng/AppData/Local/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-win64/chrome-headless-shell.exe',headless=True,args=['--disable-gpu'])
    context=browser.new_context(java_script_enabled=False,device_scale_factor=1)
    context.route(re.compile(r'^https?://'),lambda route:route.abort())
    page=context.new_page()
    for it in data['images']:
        p=Path(it['path'])
        if p.suffix.lower()!='.svg':continue
        source=p.read_text(encoding='utf-8-sig')
        assert not re.search(r'<script\b',source,re.I),str(p)
        root=source.split('>')[0]
        def dim(name,default):
            m=re.search(r'\b'+name+r'=["\']([\d.]+)',root)
            return min(3500,max(100,int(float(m.group(1))))) if m else default
        page.set_viewport_size(dict(width=dim('width',1400),height=dim('height',900)))
        page.goto(p.as_uri(),wait_until='load')
        page.screenshot(path=it['preview'],full_page=False,timeout=15000,animations='disabled')
    browser.close()
font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',23)
small=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',18)
for ci in range(1,6):
    arr=[x for x in data['images'] if x['chapter']==ci]
    for k in range(0,len(arr),4):
        canvas=Image.new('RGB',(2000,1480),'#d9dfe5');draw=ImageDraw.Draw(canvas)
        for j,it in enumerate(arr[k:k+4]):
            x=j%2*1000;y=j//2*740
            draw.rectangle((x+5,y+5,x+995,y+735),fill='white')
            draw.text((x+15,y+10),it['id']+' L'+str(it['line']),font=font,fill='black')
            draw.text((x+15,y+42),it['label'][:40],font=small,fill='black')
            im=Image.open(it['preview']).convert('RGB');im.thumbnail((970,645));canvas.paste(im,(x+(1000-im.width)//2,y+83+(645-im.height)//2))
        canvas.save(OUT/f'sheet_{ci}_{k//4+1:02d}.jpg',quality=93)
print('SVG rendered with browser scripts disabled; all contact sheets refreshed.')
