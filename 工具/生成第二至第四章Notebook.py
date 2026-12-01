"""生成第二至第四章正文阅读版 Notebook；保留 Markdown 与配套实验。"""

from pathlib import Path
import hashlib
import html
import json
import re


ROOT = Path(__file__).resolve().parents[1]


def adapt(source):
    source = re.sub(r'^<link\b[^>]*>[^\S\n]*\n', '', source, flags=re.M)

    def figure(match):
        prefix = match.group(1) or ''
        body = match.group(2)
        picture = re.search(r'<img\b[^>]*src="([^"]+)"[^>]*alt="([^"]*)"[^>]*>', body)
        caption = re.search(r'<figcaption>(.*?)</figcaption>', body)
        if not picture:
            raise ValueError(f'未识别的插图：{body[:100]}')
        result = f'{prefix}![{picture.group(2)}]({picture.group(1)})'
        if caption:
            result += f'\n{prefix}\n{prefix}*{caption.group(1)}*'
        return result

    source = re.sub(r'^(>\s*)?<figure\b[^>]*>(.*?)</figure>', figure, source, flags=re.M)
    source = re.sub(r'<(?:section|div) class="knowledge-card"><h3>(.*?)</h3><p>(.*?)</p></(?:section|div)>',
                    r'### \1\n\n\2\n', source)
    source = re.sub(r'<p class="algorithm-title">(.*?)</p>', r'**\1**', source)
    source = re.sub(r'<p class="algorithm-notation">(.*?)</p>', r'\1', source)
    source = re.sub(r'<div\b[^>]*\bid="([^"]+)"[^>]*>', r'<a id="\1"></a>', source)
    source = re.sub(r'</?div\b[^>]*>', '', source)
    source = re.sub(r'<img\b[^>]*src="([^"]+)"[^>]*alt="([^"]*)"[^>]*>', r'\n\n![\2](\1)\n\n', source)
    source = re.sub(r'<strong>(.*?)</strong>', r'**\1**\n\n', source)
    source = re.sub(r'<p>(.*?)</p>', r'\1\n\n', source)
    source = re.sub(r'<br\s*/?>', ' ', source)
    return source.strip()


def split_cells(source):
    # 整个引用块、公式、表格和带空行的列表保持在同一单元。
    blocks = re.split(r'\n\s*\n', source)
    cells, current = [], []
    math_open = False
    list_open = False
    previous_quote = False
    for block in blocks:
        quote = block.startswith('>')
        continuation = bool(re.match(r'^(?:\s{2,}|\d+\. |[-*+] )', block))
        protected = math_open or (quote and previous_quote) or (list_open and continuation)
        boundary = bool(re.match(r'^(?:#{1,3} |\*\*[^*]+\*\*\s*$|> <span)', block))
        if current and not protected and (boundary or sum(map(len, current)) + len(block) > 1800):
            cells.append('\n\n'.join(current))
            current = []
        current.append(block)
        if block.count('$$') % 2:
            math_open = not math_open
        list_open = continuation
        previous_quote = quote
    if current:
        cells.append('\n\n'.join(current))
    if math_open:
        raise ValueError('存在未闭合的公式')
    return cells


def main():
    for chapter in ['第二章', '第三章', '第四章']:
        path = ROOT / chapter / f'{chapter}.md'
        original = path.read_text(encoding='utf-8')
        adapted = adapt(original)
        headings = re.findall(r'^## (.+)$', adapted, re.M)
        targets = {title: f'chapter-section-{i + 1}' for i, title in enumerate(headings)}
        toc = ' · '.join(f'[{title}](#{target})' for title, target in targets.items())
        note = (
            f'> **Notebook 阅读说明**\n>\n'
            f'> 本文件由《{chapter}.md》转换，按知识点拆分为可编辑、批注的 Markdown 单元，按 Shift+Enter 渲染。\n'
            f'> 图片与学习入口使用相对路径，请保留整个“{chapter}”目录。互动 HTML 建议在浏览器中打开；'
            '各节学习入口链接到已有的可运行实验 Notebook。\n'
            '> 本文件为正文阅读版，配套实验代码与输出保留在原实验 Notebook 中。网页卡片与图注已转换为 Markdown。\n\n'
            f'**目录：** {toc}'
        )
        adapted = re.sub(r'^## (.+)$', lambda m: f'<a id="{targets[m.group(1)]}"></a>\n\n{m.group(0)}', adapted, flags=re.M)
        # 将锚点与标题放在同一单元。
        chunks = split_cells(adapted)
        merged = []
        for chunk in chunks:
            if merged and re.search(r'<a id="chapter-section-\d+"></a>$', merged[-1]):
                anchor = re.search(r'<a id="chapter-section-\d+"></a>$', merged[-1]).group(0)
                merged[-1] = merged[-1][:-len(anchor)].rstrip()
                if not merged[-1]:
                    merged.pop()
                chunk = anchor + '\n\n' + chunk
            merged.append(chunk)
        merged.insert(1, note)
        notebook = {
            'cells': [{'cell_type': 'markdown', 'id': f'reading-{i:03d}', 'metadata': {},
                       'source': chunk.splitlines(keepends=True)} for i, chunk in enumerate(merged)],
            'metadata': {
                'kernelspec': {'display_name': 'Python 3', 'language': 'python', 'name': 'python3'},
                'language_info': {'name': 'python'},
                'chapter_source': {'path': path.name, 'sha256': hashlib.sha256(original.encode('utf-8')).hexdigest()},
            },
            'nbformat': 4, 'nbformat_minor': 5,
        }
        output = path.with_suffix('.ipynb')
        output.write_text(json.dumps(notebook, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        print(f'{output.relative_to(ROOT)}：{len(notebook["cells"])} 个 Markdown 单元')


if __name__ == '__main__':
    main()
