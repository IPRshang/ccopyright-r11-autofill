#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把真实 docx 材料转成明文 PDF，绕开 Word 导出被加密的问题。
路径：python-docx 读取真实内容 -> HTML -> 系统 Chrome --headless --print-to-pdf。
不生成、不改写任何软件内容，只做格式转换。
用法：pip install python-docx 后执行 python scripts/build_plain_pdf.py
材料放 materials/源程序.docx 与 materials/用户操作手册.docx。
"""
import json
import pathlib
import subprocess
import sys

try:
    from docx import Document
except ImportError:
    sys.exit('缺少 python-docx，请先执行：pip install python-docx')

sys.path.insert(0, str(pathlib.Path(__file__).parent / 'lib'))
from pdf_html import esc, doc_body_html, page_html

ROOT = pathlib.Path(__file__).resolve().parent.parent


def load_json(p):
    return json.loads(pathlib.Path(p).read_text(encoding='utf-8'))


def resolve(p):
    q = pathlib.Path(p)
    return q if q.is_absolute() else ROOT / q


def find_chrome(cfg):
    configured = (cfg.get('browser') or {}).get('chromePath')
    if configured and pathlib.Path(configured).exists():
        return configured
    for c in [r'C:\Program Files\Google\Chrome\Application\chrome.exe',
              r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
              '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
              '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']:
        if pathlib.Path(c).exists():
            return c
    sys.exit('未找到系统 Chrome，请安装或在 config/app.config.json 设置 browser.chromePath')


def print_pdf(chrome, html_path, pdf_path):
    cmd = [chrome, '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
           f'--print-to-pdf={pdf_path}', html_path.as_uri()]
    subprocess.run(cmd, check=True, timeout=180, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if pdf_path.read_bytes()[:4] != b'%PDF':
        raise RuntimeError(f'PDF 非明文（可能被加密）：{pdf_path}')
    print('PDF', pdf_path.name, pdf_path.stat().st_size, 'bytes')


def build_source(docx, out, name, per_page=45, pages=30):
    doc = Document(docx)
    lines = [(''.join(r.text or '' for r in p.runs) or p.text).rstrip() for p in doc.paragraphs]
    lines = [x for x in lines if x.strip()]
    take = pages * per_page
    selected = lines[:take] + ['[中间略：按一般交存提交前30页+后30页]'] + lines[-take:]
    chunks = []
    for i in range(0, len(selected), per_page):
        page = selected[i:i + per_page]
        chunks.append('<div class="code">' + '\n'.join(esc(x) for x in page) + '</div>')
        if i + per_page < len(selected):
            chunks.append('<div class="pagebreak"></div>')
    h = out / '_source_30_30.html'
    h.write_text(page_html(f'{name} 源程序（前30页+后30页）', ''.join(chunks)), encoding='utf-8')
    pdf = out / f'{name}_源程序_前30后30页.pdf'
    return h, pdf


def main():
    cfg = load_json(resolve('config/app.config.json'))
    data_path = resolve(cfg['paths']['dataFile'])
    data = load_json(data_path)
    name = data['software']['name']
    mat = resolve(cfg['paths']['materialDir'])
    out = resolve(cfg['paths']['outputDir'])
    mat.mkdir(parents=True, exist_ok=True)
    out.mkdir(parents=True, exist_ok=True)
    chrome = find_chrome(cfg)
    src_docx = mat / '源程序.docx'
    manual_docx = mat / '用户操作手册.docx'
    if not src_docx.exists() or not manual_docx.exists():
        sys.exit(f'材料缺失：需 {mat}/源程序.docx 与 {mat}/用户操作手册.docx')

    sh, sp = build_source(src_docx, out, name)
    print_pdf(chrome, sh, sp)
    mh = out / '_manual.html'
    mh.write_text(page_html(f'{name} 用户操作手册', doc_body_html(manual_docx)), encoding='utf-8')
    mp = out / f'{name}_用户操作手册.pdf'
    print_pdf(chrome, mh, mp)

    data.setdefault('documents', {})['sourceProgramPdf'] = str(sp.relative_to(ROOT)).replace('\\', '/')
    data['documents']['userManualPdf'] = str(mp.relative_to(ROOT)).replace('\\', '/')
    data_path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
    print('已回填 documents 路径到', data_path.name)


if __name__ == '__main__':
    main()
