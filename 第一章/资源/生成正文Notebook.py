"""把第一章正文转换为可分段阅读、批注的 Notebook，保留原 Markdown。"""

from pathlib import Path
import hashlib
import re

import nbformat


def adapt_markdown(source: str) -> str:
    """移除网页样式依赖，把 HTML 图注和知识卡片改成 Markdown。"""
    source = re.sub(r'^<link\b[^>]*>\s*\n', '', source, flags=re.M)

    def figure(match: re.Match) -> str:
        prefix, body = match.group(1), match.group(2)
        picture = re.search(r'<img\b[^>]*src="([^"]+)"[^>]*alt="([^"]*)"[^>]*>', body)
        caption = re.search(r'<figcaption>(.*?)</figcaption>', body)
        if picture is None:
            raise ValueError('未识别的插图格式')
        result = f'{prefix}![{picture.group(2)}]({picture.group(1)})'
        if caption:
            result += f'\n{prefix}\n{prefix}*{caption.group(1)}*'
        return result

    source = re.sub(r'^(>\s*)?<figure\b[^>]*>(.*?)</figure>',
                    lambda m: figure(m) if m.group(1) else figure_plain(m),
                    source, flags=re.M)
    source = re.sub(r'^<div class="knowledge-grid">\n', '', source, flags=re.M)
    source = re.sub(r'<section class="knowledge-card"><h3>(.*?)</h3><p>(.*?)</p></section>',
                    r'### \1\n\n\2\n', source)
    source = re.sub(r'^</div>\s*$', '', source, flags=re.M)
    return source.strip()


def figure_plain(match: re.Match) -> str:
    """当前正文的历史插图都在引用块中；遇到新格式时提示检查。"""
    raise ValueError(f'请检查不在引用块中的插图：{match.group(0)[:80]}')


def split_cells(source: str) -> list[str]:
    """按标题、知识点、思考题、拓展阅读及图文段落分组，不拆开公式或表格。"""
    cells, current = [], []
    for block in re.split(r'\n\s*\n', source):
        boundary = re.match(r'^(?:#{1,3} |\*\*[^*]+\*\*\s*$|> \*\*停一下|> <span)', block)
        if current and (boundary or sum(len(p) for p in current) + len(block) > 1500):
            cells.append('\n\n'.join(current))
            current = []
        current.append(block)
    if current:
        cells.append('\n\n'.join(current))
    return cells


def main() -> None:
    chapter = Path(__file__).resolve().parents[1]
    source_path = chapter / '第一章.md'
    original = source_path.read_text(encoding='utf-8')
    adapted = adapt_markdown(original)
    note = '''> **Notebook 阅读说明**
>
> 本文件由《第一章.md》转换，完整保留正文内容。各知识点拆成 Markdown 单元，可双击编辑并添加批注，按 Shift+Enter 渲染。
> 图片和学习入口使用相对路径，请保留整个“第一章”目录。互动 HTML 建议在浏览器中打开；各节“学习入口”链接到已有的可运行实验 Notebook。
> 本文件是正文阅读版，实验代码与输出保留在五份配套 Notebook 中。网页样式及知识卡片已转换为标准 Markdown。

**目录：** [1.1 任务定义](#section1) · [1.2 数据与任务类型](#section2) · [1.3 KMeans](#section3) · [1.4 价格回归](#section4) · [1.5 投篮预测](#section5) · [本章小结](#chapter-summary) · [思维导图](#chapter-map) · [知识总结](#chapter-knowledge) · [学习资源](#chapter-resources)'''
    chunks = split_cells(adapted)
    chunks.insert(1, note)
    cells = []
    for index, chunk in enumerate(chunks):
        anchor = re.match(r'^## 1\.([1-5]) ', chunk)
        if anchor:
            chunk = f'<a id="section{anchor.group(1)}"></a>\n\n' + chunk
        else:
            for title, target in [('本章小结', 'chapter-summary'), ('本章思维导图', 'chapter-map'),
                                  ('知识总结', 'chapter-knowledge'), ('学习资源', 'chapter-resources')]:
                if chunk.startswith(f'## {title}\n'):
                    chunk = f'<a id="{target}"></a>\n\n' + chunk
                    break
        cell = nbformat.v4.new_markdown_cell(chunk)
        cell['id'] = f'reading-{index:03d}'
        cells.append(cell)
    notebook = nbformat.v4.new_notebook(cells=cells, metadata={
        'kernelspec': {'display_name': 'Python 3', 'language': 'python', 'name': 'python3'},
        'language_info': {'name': 'python'},
        'chapter_source': {'path': source_path.name,
                           'sha256': hashlib.sha256(original.encode('utf-8')).hexdigest()},
    })
    nbformat.validate(notebook)
    output = chapter / '第一章.ipynb'
    nbformat.write(notebook, output)
    print(f'已生成 {output.name}：{len(cells)} 个 Markdown 单元')


if __name__ == '__main__':
    main()
