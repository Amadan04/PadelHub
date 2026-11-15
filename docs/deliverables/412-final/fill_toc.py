"""Write the PDF page of each heading into the TOC of index.html (run after a first build, then build again)."""
import re, sys, pymupdf
html_path, pdf_path = sys.argv[1], sys.argv[2]
s = open(html_path, encoding='utf-8').read()
doc = pymupdf.open(pdf_path)
pages = [[l.strip() for l in p.get_text().splitlines()] for p in doc]
def page_of(h):
    for i, lines in enumerate(pages):
        if i < 3: continue
        if any(l.startswith(h) for l in lines): return i + 1
    return None
missing = []
def fix(m):
    p = page_of(m.group(1))
    if p is None: missing.append(m.group(1)); return m.group(0)
    return re.sub(r'<span class="pg">\d+</span>', f'<span class="pg">{p}</span>', m.group(0))
s = re.sub(r'<li[^>]*data-h="([^"]+)".*?</li>', fix, s)
open(html_path, 'w', encoding='utf-8').write(s)
print('missing:', missing)
