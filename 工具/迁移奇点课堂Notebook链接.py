"""将课堂合集中的本地资源链接改为 GitHub / GitHub Pages 链接。

默认只生成报告；指定 --apply 才写入 Notebook。前三章的图片保持原样。
"""
import argparse
import csv
import json
import re
import shutil
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit, urlunsplit


ROOT = Path(__file__).resolve().parent.parent
CHAPTERS = ['第一章', '第二章', '第三章', '第四章', '第五章']
LINK = re.compile(
    r'(?P<image>!)?\[[^\]\n]*\]\((?P<markdown>[^\n]*?)\)'
    r'|<(?P<tag>a|img|link|iframe|source|video|audio|object|embed|image|script)(?=[\s/>])(?P<attrs>[^>]*?)>',
    re.DOTALL | re.IGNORECASE,
)
ATTRIBUTE = re.compile(r'\b(?P<name>src|href|poster)\s*=\s*(?P<q>[\"\x27])(?P<url>.*?)(?P=q)', re.DOTALL)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo-url', required=True, help='https://github.com/OWNER/REPO')
    parser.add_argument('--site-url', help='已验证的静态网站根地址，用于图片和可运行的 HTML')
    parser.add_argument('--branch', default='main')
    parser.add_argument('--apply', action='store_true')
    args = parser.parse_args()
    repo = args.repo_url.rstrip('/')
    if not re.fullmatch(r'https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+', repo):
        parser.error('--repo-url 必须是 GitHub 仓库地址')
    site = args.site_url.rstrip('/') if args.site_url else None
    if site and not site.startswith('https://'):
        parser.error('--site-url 必须使用 HTTPS')
    work = ROOT / 'output' / '奇点课堂GitHub迁移'
    backup = work / '原始Notebook备份'
    backup.mkdir(parents=True, exist_ok=True)
    records, pending = [], []
    notebooks = sorted((ROOT / '上传到奇点课堂的notebook合集').glob('*.ipynb'))
    if len(notebooks) != 5:
        raise ValueError('预期合集含 5 个 Notebook，请先检查目录')
    for notebook in notebooks:
        chapter = next((ch for ch in CHAPTERS if ch in notebook.name), None)
        if chapter is None:
            chapter = CHAPTERS[int(re.search(r'第\s*(\d)', notebook.name).group(1)) - 1]
        data = json.loads(notebook.read_text(encoding='utf-8-sig'))
        changed = 0

        def convert(url, image, cell_index):
            nonlocal changed
            if re.match(r'^[A-Za-z][A-Za-z\d+.-]*:|^#|^//', url):
                return url
            if image and chapter in CHAPTERS[:3]:
                return url
            parsed = urlsplit(url)
            if not parsed.path:
                return url
            target = (ROOT / chapter / unquote(parsed.path)).resolve()
            relative = target.relative_to(ROOT).as_posix()
            if not target.is_file():
                raise FileNotFoundError(f'{notebook.name} 单元格 {cell_index}: {url}')
            encoded = quote(relative, safe='/')
            if site and (image or target.suffix.lower() in {'.html', '.htm', '.css', '.js'}):
                new = f'{site}/{encoded}'
                access = '网站'
            elif image:
                slug = repo.removeprefix('https://github.com/')
                new = f'https://raw.githubusercontent.com/{slug}/{quote(args.branch, safe="")}/{encoded}'
                access = '私有图片链接需要授权，课堂可能无法加载'
            else:
                new = f'{repo}/blob/{quote(args.branch, safe="")}/{encoded}'
                access = 'GitHub 文件页；私有仓库需要登录及访问权限'
                if target.suffix.lower() in {'.html', '.htm'}:
                    access += '；仅源码，不能直接运行交互'
            parts = urlsplit(new)
            new = urlunsplit((parts.scheme, parts.netloc, parts.path, parsed.query, parsed.fragment))
            records.append({'Notebook': notebook.name, '单元格': cell_index, '原链接': url,
                            '目标文件': relative, '新链接': new, '访问说明': access})
            changed += 1
            return new

        for index, cell in enumerate(data['cells']):
            if cell['cell_type'] != 'markdown':
                continue
            original = ''.join(cell['source']) if isinstance(cell['source'], list) else cell['source']

            def replace(match):
                if match.group('markdown') is not None:
                    value = match.group('markdown')
                    new = convert(value, bool(match.group('image')), index)
                    a, b = match.span('markdown')
                    return match.group(0)[:a-match.start()] + new + match.group(0)[b-match.start():]
                tag = match.group('tag').lower()

                def attribute(attr):
                    image = tag in {'img', 'image'} or attr.group('name') == 'poster'
                    new = convert(attr.group('url'), image, index)
                    a, b = attr.span('url')
                    return attr.group(0)[:a-attr.start()] + new + attr.group(0)[b-attr.start():]

                return ATTRIBUTE.sub(attribute, match.group(0))

            rewritten = LINK.sub(replace, original)
            if rewritten != original:
                cell['source'] = rewritten.splitlines(keepends=True) if isinstance(cell['source'], list) else rewritten
        pending.append((notebook, data, changed))
    # Validate all targets before modifying any Notebook.
    with (work / '链接替换清单.csv').open('w', encoding='utf-8-sig', newline='') as handle:
        writer = csv.DictWriter(handle, fieldnames=['Notebook', '单元格', '原链接', '目标文件', '新链接', '访问说明'])
        writer.writeheader()
        writer.writerows(records)
    for notebook, data, changed in pending:
        if args.apply:
            destination = backup / notebook.name
            if not destination.exists():
                shutil.copy2(notebook, destination)
            notebook.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        print(f'{notebook.name}: {changed} 处，' + ('已替换' if args.apply else '预览'))
    print(f'清单：{work / "链接替换清单.csv"}')


if __name__ == '__main__':
    main()
