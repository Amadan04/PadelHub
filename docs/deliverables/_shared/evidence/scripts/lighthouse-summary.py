"""Summarise Lighthouse JSON reports in evidence/lighthouse/ into a text table plus the top failing audits.

    python lighthouse-summary.py <lighthouse dir> <glob prefix, e.g. deployed-> <out.txt>
"""

import glob
import json
import os
import sys

d, prefix, out = sys.argv[1:4]
order = ["home", "login", "play", "club"]
rows, notes = [], []
files = sorted(
    glob.glob(os.path.join(d, prefix + "*.report.json")),
    key=lambda f: (order.index(os.path.basename(f)[len(prefix) :].split("-")[0]) if os.path.basename(f)[len(prefix) :].split("-")[0] in order else 9, f),
)
for f in files:
    r = json.load(open(f, encoding="utf-8"))
    name = os.path.basename(f)[len(prefix) :].replace(".report.json", "")
    c = r["categories"]
    a = r["audits"]
    sc = lambda k: round(c[k]["score"] * 100) if c[k]["score"] is not None else "-"
    rows.append(
        f"{name:23}{r['finalDisplayedUrl'].replace('https://padelhub.devziyad.top', '') or '/':36}"
        f"{sc('performance'):>5}{sc('accessibility'):>6}{sc('best-practices'):>6}{sc('seo'):>5}"
        f"{a['first-contentful-paint']['displayValue']:>9}{a['largest-contentful-paint']['displayValue']:>9}"
        f"{a['total-blocking-time']['displayValue']:>10}{a['cumulative-layout-shift']['displayValue']:>8}"
    )
    fails = []
    for cat in ("performance", "accessibility", "best-practices", "seo"):
        for ref in c[cat]["auditRefs"]:
            au = a[ref["id"]]
            if ref.get("weight", 0) == 0 and cat != "performance":
                continue
            if au["score"] is not None and au["score"] < 0.9 and au["scoreDisplayMode"] in ("binary", "numeric", "metricSavings"):
                dv = au.get("displayValue", "")
                fails.append(f"    [{cat}] {au['id']}: {au['title']} {('- ' + dv) if dv else ''}")
    if fails:
        notes.append(f"  {name}:")
        notes.extend(fails[:10])
hdr = f"{'Run':23}{'URL':36}{'Perf':>5}{'A11y':>6}{'BP':>6}{'SEO':>5}{'FCP':>9}{'LCP':>9}{'TBT':>10}{'CLS':>8}"
text = (
    "Lighthouse 12.6.0 - https://padelhub.devziyad.top (logged out). mobile = default preset (Moto G Power, slow 4G, 4x CPU); desktop = --preset=desktop\n\n"
    + hdr
    + "\n"
    + "-" * len(hdr)
    + "\n"
    + "\n".join(rows)
    + "\n\nAudits scoring below 0.9 (top 10 per run):\n"
    + "\n".join(notes)
    + "\n"
)
text = text.replace(" ", " ")
open(out, "w", encoding="utf-8").write(text)
print(text)
