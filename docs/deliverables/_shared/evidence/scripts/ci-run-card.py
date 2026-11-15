"""Build an HTML "run summary" card from `gh run view <id> --json jobs,headSha,displayTitle,event,createdAt,updatedAt,conclusion,url`.

    python ci-run-card.py <run.json> <workflow name> <run id> <branch> <out.html>
"""

import html
import json
import sys
from datetime import datetime

src, workflow, run_id, branch, out = sys.argv[1:6]
d = json.load(open(src, encoding="utf-8"))


def ts(v: str) -> datetime:
    return datetime.fromisoformat(v.replace("Z", "+00:00"))


def dur(a: str, b: str) -> str:
    s = int((ts(b) - ts(a)).total_seconds())
    return f"{s // 60}m {s % 60:02d}s" if s >= 60 else f"{s}s"


icon = {"success": ("&#10003;", "#3fb950"), "skipped": ("&#8212;", "#8b949e"), "failure": ("&#10007;", "#ff7b72")}
rows = []
for j in d["jobs"]:
    ic, col = icon.get(j["conclusion"], ("?", "#d29922"))
    steps = "".join(
        f'<li><span style="color:{icon.get(s["conclusion"], ("?", "#d29922"))[1]}">{icon.get(s["conclusion"], ("?", ""))[0]}</span> '
        f"{html.escape(s['name'])}</li>"
        for s in j["steps"]
        if not s["name"].startswith(("Post ", "Set up job", "Complete job"))
    )
    rows.append(
        f'<div class="job"><div class="jh"><span class="ic" style="color:{col}">{ic}</span>'
        f'<span class="jn">{html.escape(j["name"])}</span><span class="jd">{j["conclusion"]} &middot; '
        f"{dur(j['startedAt'], j['completedAt'])}</span></div><ul>{steps}</ul></div>"
    )
ok = d["conclusion"] == "success"
page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{html.escape(workflow)} run {run_id}</title>
<style>
body{{margin:0;padding:24px;background:#1b1f24;font-family:system-ui,'Segoe UI',sans-serif;color:#d7dde4}}
.card{{background:#0d1117;border:1px solid #30363d;border-radius:12px;overflow:hidden}}
.top{{padding:18px 22px;border-bottom:1px solid #30363d;background:#161b22}}
.st{{display:inline-block;padding:3px 10px;border-radius:20px;font-weight:600;font-size:13px;background:{'#1f6f3b' if ok else '#8b2a2a'};color:#fff}}
h1{{font-size:20px;margin:8px 0 6px}} .meta{{color:#8b949e;font-size:13px;line-height:1.7}} code{{font-family:Consolas,monospace;color:#79c0ff}}
.jobs{{padding:12px 22px 18px}} .job{{border:1px solid #30363d;border-radius:8px;margin:10px 0;padding:10px 14px}}
.jh{{display:flex;gap:10px;align-items:center}} .ic{{font-size:18px;font-weight:700}} .jn{{font-weight:600}} .jd{{margin-left:auto;color:#8b949e;font-size:13px}}
ul{{margin:6px 0 0 28px;padding:0;list-style:none;font-size:13px;color:#b1bac4;columns:2}} li{{margin:2px 0}}
</style></head><body><div class="card"><div class="top"><span class="st">{'&#10003; ' if ok else ''}{d['conclusion']}</span>
<h1>{html.escape(workflow)} &middot; {html.escape(d['displayTitle'])}</h1>
<div class="meta">Run <code>#{run_id}</code> &middot; branch <code>{html.escape(branch)}</code> &middot; commit <code>{d['headSha'][:7]}</code>
&middot; trigger <code>{d['event']}</code><br>Started {d['createdAt'].replace('T', ' ').replace('Z', ' UTC')} &middot;
finished {d['updatedAt'].replace('T', ' ').replace('Z', ' UTC')} &middot; wall time {dur(d['createdAt'], d['updatedAt'])}<br>
<code>{html.escape(d['url'])}</code></div></div><div class="jobs">{''.join(rows)}</div></div></body></html>"""
open(out, "w", encoding="utf-8").write(page)
print("wrote", out)
