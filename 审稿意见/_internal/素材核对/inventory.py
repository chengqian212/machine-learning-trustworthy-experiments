from pathlib import Path
import re, json, html, urllib.parse, hashlib
from PIL import Image, ImageDraw, ImageFont
import fitz

ROOT=Path(__file__).resolve().parents[3]
OUT=Path(__file__).resolve().parent
CHAPTERS=['第一章','第二章','第三章','第四章','第五章']
images=[]; links=[]; htmlpages=[]; errors=[]
def target(base, raw):
    raw=html.unescape(raw.strip().strip('<>'))
    u=urllib.parse.urlsplit(raw)
    if u.scheme in ['http','https','data','mailto','javascript']: return None
    return (base / urllib.parse.unquote(u.path.replace('\\','/'))).resolve() if u.path else base
def refs(text):
    found=[]
    for m in re.finditer(r'!?\[([^\]\n]*)\]\((<[^>]+>|[^\s)]+)(?:\s+[^)]*)?\)', text):
        found.append((m.start(),m.group(2).strip('<>'),text[m.start()]=='!',m.group(1)))
    for m in re.finditer(r'<(?:img|a|video|source|iframe|script|link)\b[^>]*?\b(?:src|href)=["\']([^"\']+)["\'][^>]*>',text,re.I):
        found.append((m.start(),m.group(1),bool(re.match(r'<img\b',m.group(),re.I)),m.group()))
    return sorted(found)
for ci,ch in enumerate(CHAPTERS,1):
    src=ROOT/ch/(ch+'.md'); body=src.read_text(encoding='utf-8-sig')
    for pos,raw,img,label in refs(body):
        p=target(src.parent,raw); line=body.count('\n',0,pos)+1
        item=dict(chapter=ci,source=str(src.relative_to(ROOT)),line=line,raw=raw,label=label,path=str(p) if p else None)
        links.append(item)
        if img:
            item=dict(item,id=f'{ci}-{sum(x["chapter"]==ci for x in images)+1:02d}')
            images.append(item)
        if p and p.suffix.lower()=='.html' and p.is_file():
            htmlpages.append(dict(item))
    for md in (ROOT/ch).rglob('*.md'):
        if md==src: continue
        # source and navigation references, excluding unused reference galleries and output reports
        if '图片' in md.relative_to(ROOT/ch).parts or '结果' in md.relative_to(ROOT/ch).parts: continue
        txt=md.read_text(encoding='utf-8-sig')
        for pos,raw,img,label in refs(txt):
            p=target(md.parent,raw)
            links.append(dict(chapter=ci,source=str(md.relative_to(ROOT)),line=txt.count('\n',0,pos)+1,raw=raw,label=label,path=str(p) if p else None))

for item in links:
    if item['path'] and not Path(item['path']).exists(): errors.append(item)
font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',23)
small=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',18)
for item in images:
    p=Path(item['path']) if item['path'] else None
    if not p or not p.is_file(): item['render_error']='missing or remote'; continue
    try:
        if p.suffix.lower()=='.svg':
            # Prefer exact SVG rendering; image-only, no document scripts executed.
            d=fitz.open(p); page=d[0]; pix=page.get_pixmap(matrix=fitz.Matrix(1.8,1.8)); im=Image.frombytes('RGB',[pix.width,pix.height],pix.samples)
        else:
            im=Image.open(p).convert('RGB')
        item['size']=list(im.size)
        im.thumbnail((1500,1050))
        preview=OUT/(item['id']+'.png'); im.save(preview)
        item['preview']=str(preview)
    except Exception as e: item['render_error']=str(e)

for ci,ch in enumerate(CHAPTERS,1):
    arr=[x for x in images if x['chapter']==ci]
    for k in range(0,len(arr),4):
        canvas=Image.new('RGB',(2000,1480),'#d9dfe5'); draw=ImageDraw.Draw(canvas)
        for j,it in enumerate(arr[k:k+4]):
            x=(j%2)*1000;y=(j//2)*740
            draw.rectangle((x+5,y+5,x+995,y+735),fill='white')
            draw.text((x+15,y+10),it['id']+'  L'+str(it['line']),font=font,fill='black')
            label=it['label']
            draw.text((x+15,y+42),label[:40],font=small,fill='black')
            if it.get('preview'):
                im=Image.open(it['preview']); im.thumbnail((970,645));canvas.paste(im,(x+(1000-im.width)//2,y+83+(645-im.height)//2))
            else: draw.text((x+20,y+120),it.get('render_error','unknown'),font=small,fill='red')
        canvas.save(OUT/f'sheet_{ci}_{k//4+1:02d}.jpg',quality=93)

seen=set()
for it in htmlpages:
    p=Path(it['path'])
    if p in seen: continue
    seen.add(p)
    txt=p.read_text(encoding='utf-8-sig')
    static=re.sub(r'<(?:script|style)\b[^>]*>.*?</(?:script|style)>','',txt,flags=re.S|re.I)
    static=html.unescape(re.sub('<[^>]+>',' ',static))
    static=re.sub(r'[ \t]+',' ',static)
    (OUT/('html_'+str(it['chapter'])+'_'+p.stem+'.txt')).write_text(static,encoding='utf-8')
    it['title']=re.findall(r'<title[^>]*>(.*?)</title>',txt,flags=re.S|re.I)
    for pos,raw,img,label in refs(txt):
        t=target(p.parent,raw)
        if t and not t.exists(): errors.append(dict(source=str(p.relative_to(ROOT)),line=txt.count('\n',0,pos)+1,raw=raw,path=str(t),chapter=it['chapter']))

(OUT/'inventory.json').write_text(json.dumps(dict(images=images,links=links,htmlpages=htmlpages,errors=errors),ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(dict(images=len(images),by_chapter={ch:sum(x['chapter']==i for x in images) for i,ch in enumerate(CHAPTERS,1)},html=len(seen),render_errors=[x for x in images if x.get('render_error')],broken=errors),ensure_ascii=False,indent=2))
