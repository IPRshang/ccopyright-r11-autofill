# -*- coding: utf-8 -*-
"""docx -> HTML 转换辅助：保留真实文本与内嵌图片，不改写内容。"""
import base64
import html

from docx.oxml.ns import qn


def esc(s):
    return html.escape(s or '').replace(' ', '&nbsp;')


def image_data(doc, para):
    out = []
    for blip in para._element.xpath('.//a:blip'):
        rid = blip.get(qn('r:embed')) or blip.get(qn('r:link'))
        if not rid:
            continue
        part = doc.part.related_parts.get(rid)
        if part is None:
            continue
        mime = getattr(part, 'content_type', 'image/png')
        b64 = base64.b64encode(part.blob).decode('ascii')
        out.append(f'data:{mime};base64,{b64}')
    return out


def para_html(doc, p):
    text = ''.join(r.text or '' for r in p.runs) or p.text
    chunks = [f'<div class="p">{esc(text)}</div>' if text else '<div class="p">&nbsp;</div>']
    for img in image_data(doc, p):
        chunks.append(f'<div class="img"><img src="{img}" alt="image"></div>')
    return ''.join(chunks)


def table_html(t):
    rows = []
    for tr in t.rows:
        cells = ''.join(f'<td>{esc(c.text)}</td>' for c in tr.cells)
        rows.append(f'<tr>{cells}</tr>')
    return '<table>' + ''.join(rows) + '</table>'


def doc_body_html(docx_path):
    from docx import Document
    doc = Document(docx_path)
    parts = []
    for child in doc.element.body.iterchildren():
        if child.tag == qn('w:p'):
            from docx.text.paragraph import Paragraph
            parts.append(para_html(doc, Paragraph(child, doc)))
        elif child.tag == qn('w:tbl'):
            from docx.table import Table
            parts.append(table_html(Table(child, doc)))
    return ''.join(parts)


def page_html(title, body, extra_css=''):
    return f'''<!doctype html><html><head><meta charset="utf-8"><title>{esc(title)}</title>
<style>
@page {{ size: A4; margin: 16mm 14mm; }}
body {{ font-family: "Microsoft YaHei", "SimSun", sans-serif; font-size: 10pt; line-height: 1.35; color: #111; }}
h1 {{ font-size: 15pt; text-align: center; margin: 0 0 12px; }}
.p {{ white-space: pre-wrap; word-break: break-all; }}
table {{ border-collapse: collapse; width: 100%; margin: 8px 0; }}
td {{ border: 1px solid #666; padding: 3px 5px; vertical-align: top; font-size: 9pt; }}
.img {{ page-break-inside: avoid; text-align: center; }}
.img img {{ max-width: 100%; max-height: 240mm; }}
.code {{ font-family: Consolas, "Courier New", monospace; font-size: 8.5pt; line-height: 1.2; white-space: pre-wrap; word-break: break-all; }}
.pagebreak {{ break-after: page; page-break-after: always; }}
{extra_css}
</style></head><body><h1>{esc(title)}</h1>{body}</body></html>'''
