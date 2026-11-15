"""Before/after Lighthouse table for a deployed re-run, with medians for repeated /play runs.

    python lighthouse-medians.py <before lighthouse dir> <after lighthouse dir> <out.txt> "<header line>"

After-dir naming: deployed-<page>-<mobile|desktop>.report.json for single runs and
deployed-<page>-r<N>-<mobile|desktop>.report.json for repeated runs (median of each metric over the N runs).
Before-dir naming: deployed-<page>-<mobile|desktop>.report.json (one run each).
"""

import glob
import json
import os
import re
import statistics
import sys

before_dir, after_dir, out, header = sys.argv[1:5]


def metrics(f):
    r = json.load(open(f, encoding="utf-8"))
    c, a = r["categories"], r["audits"]
    return {
        "perf": round(c["performance"]["score"] * 100),
        "a11y": round(c["accessibility"]["score"] * 100),
        "bp": round(c["best-practices"]["score"] * 100),
        "seo": round(c["seo"]["score"] * 100),
        "lcp": a["largest-contentful-paint"]["numericValue"] / 1000,
        "tbt": a["total-blocking-time"]["numericValue"],
        "cls": a["cumulative-layout-shift"]["numericValue"],
        "fetch": r["fetchTime"],
    }


def median(runs):
    return {k: statistics.median(m[k] for m in runs) for k in ("perf", "a11y", "bp", "seo", "lcp", "tbt", "cls")}


after = {}
for f in glob.glob(os.path.join(after_dir, "deployed-*.report.json")):
    m = re.match(r"deployed-(.+?)(?:-r(\d+))?-(mobile|desktop)\.report\.json$", os.path.basename(f))
    after.setdefault((m.group(1), m.group(3)), []).append((m.group(2), metrics(f)))

rows = [
    ("home", "home"),
    ("login", "login"),
    ("club", "club"),
    ("play", "play-empty"),
    ("play", "play-free"),
]
fmt = lambda k, v: f"{v:.1f}" if k == "lcp" else f"{v:,.0f}" if k == "tbt" else f"{v:.3f}" if k == "cls" else f"{v:.0f}"
hdr = f"{'Page':28}{'Perf':>9}{'A11y':>10}{'BestPr':>9}{'SEO':>9}{'LCP s':>12}{'TBT ms':>14}{'CLS':>15}"
lines = [header, "mobile = default preset (Moto G Power, slow 4G, 4x CPU); desktop = --preset=desktop", "", hdr, "-" * len(hdr)]
detail = []
for ff in ("mobile", "desktop"):
    for bname, aname in rows:
        runs = after.get((aname, ff))
        if not runs:
            continue
        a = median([m for _, m in runs])
        bf = os.path.join(before_dir, f"deployed-{bname}-{ff}.report.json")
        b = metrics(bf) if os.path.exists(bf) else None
        cell = lambda k: (fmt(k, b[k]) + "->" if b else "") + fmt(k, a[k])
        label = f"{aname} {ff}" + (f" (med {len(runs)})" if len(runs) > 1 else "")
        lines.append(
            f"{label:28}{cell('perf'):>9}{cell('a11y'):>10}{cell('bp'):>9}{cell('seo'):>9}{cell('lcp'):>12}{cell('tbt'):>14}{cell('cls'):>15}"
        )
        if len(runs) > 1:
            for n, m in sorted(runs):
                detail.append(
                    f"  {aname} {ff} r{n}  {m['fetch'][11:19]} UTC  perf {m['perf']:>3}  LCP {m['lcp']:.1f} s  TBT {m['tbt']:,.0f} ms  CLS {m['cls']:.3f}"
                )
lines += ["", "Individual /play runs (median taken per metric):"] + detail
text = "\n".join(lines) + "\n"
open(out, "w", encoding="utf-8").write(text)
print(text)
