"""Remove the running header and footer from page 1 (the cover) of the built PDF."""
import sys, os, pymupdf
path = sys.argv[1]
doc = pymupdf.open(path)
p = doc[0]
w, h = p.rect.width, p.rect.height
for r in (pymupdf.Rect(0, 0, w, 18 * 72 / 25.4), pymupdf.Rect(0, h - 20 * 72 / 25.4, w, h)):
    p.add_redact_annot(r, fill=(1, 1, 1))
p.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE)
tmp = path + '.tmp'
doc.save(tmp, garbage=3, deflate=True)
doc.close()
os.replace(tmp, path)
print('cover header/footer removed')
