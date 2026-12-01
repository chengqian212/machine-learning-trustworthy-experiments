from pathlib import Path
import re,json,html
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]; OUT=Path(__file__).resolve().parent
inv=json.loads((OUT/'inventory.json').read_text(encoding='utf-8'))
extra=json.loads((OUT/'extra.json').read_text(encoding='utf-8'))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='C:/Users/Qian Cheng/AppData/Local/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-win64/chrome-headless-shell.exe',headless=True)
 c=b.new_context(java_script_enabled=False); c.route(re.compile(r'^https?://'),lambda route:route.abort());page=c.new_page()
 for k,it in enumerate(extra,1):
  p=Path(it['path']);s=p.read_text(encoding='utf-8-sig'); assert '<script' not in s.lower()
  root=re.search(r'<svg\b[^>]*>',s).group();dims={}
  for key in ['width','height']:
   m=re.search(key+r'=["\']([\d.]+)',root);dims[key]=int(float(m[1])) if m else 1200
  page.set_viewport_size(dims);page.goto(p.as_uri()); page.screenshot(path=str(OUT/f'extra_{k}.png'),full_page=True)
 b.close()
for ch in ['第一章','第二章','第三章','第四章','第五章']:
 p=ROOT/ch/(ch+'.md');s=p.read_text(encoding='utf-8-sig')
 for m in re.finditer(r'\]\(([^\s)]+)\)',s):
  u=urlsplit(html.unescape(m[1]));
  if u.scheme or not u.fragment:continue
  target=(p.parent/unquote(u.path)).resolve()
  if target.suffix=='.html':
   ts=target.read_text(encoding='utf-8-sig');ids=re.findall(r'\b(?:id|name)=["\']([^"\']+)',ts)
   if unquote(u.fragment) not in ids:print('MISSING ANCHOR',ch,s.count('\n',0,m.start())+1,m[1])
seen=set()
for it in inv['htmlpages']:
 p=Path(it['path'])
 if p in seen:continue
 seen.add(p);s=p.read_text(encoding='utf-8-sig')
 for m in re.finditer(r'\b(?:src|href|poster|data-src|xlink:href)=["\']([^"\']+)',s,re.I):
  raw=html.unescape(m[1]);u=urlsplit(raw)
  if u.scheme or not u.path:continue
  t=(p.parent/unquote(u.path)).resolve()
  if not t.exists():print('MISSING ASSET',p.relative_to(ROOT),s.count('\n',0,m.start())+1,raw)
 for m in re.finditer(r'<(?:video|iframe)\b[^>]*>|https?://[^\s"\'<>]*(?:bilibili|youtube)[^\s"\'<>]*',s,re.I):print('MEDIA',p.relative_to(ROOT),m[0])
 if p.name in ['阅读预览.html','参考插图浏览.html']:continue
 static=re.sub(r'<(?:script|style)\b[^>]*>.*?</(?:script|style)>','',s,flags=re.S|re.I)
 static=html.unescape(re.sub('<[^>]+>',' ',static));static=re.sub(r'\s+',' ',static)
 print('\nPAGE',p.relative_to(ROOT),'\n',static)

