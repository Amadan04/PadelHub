"""Tiny SVG helpers for the PadelHub deliverable diagrams (no external resources)."""

from xml.sax.saxutils import escape

INK = "#0d1b2e"
BLUE = "#1f5fb8"
BLUE_T = "#e8f0fb"
LIME = "#d7f23c"
LIME_T = "#f4fbd0"
MUTED = "#5b6573"
RULE = "#d9dee6"
SOFT = "#f3f6fa"
G400 = "#9aa6b5"
RED = "#b3261e"
RED_T = "#fbeaea"
WHITE = "#ffffff"

SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', Arial, sans-serif"
MONO = "Consolas, 'Cascadia Mono', 'SF Mono', Menlo, monospace"


def est(text: str, size: float, mono: bool = False, bold: bool = False) -> float:
    f = 0.6 if mono else (0.6 if bold else 0.565)
    return len(text) * size * f


def wrap(text: str, width: float, size: float, mono: bool = False, bold: bool = False) -> list[str]:
    words = text.split(" ")
    lines: list[str] = []
    cur = ""
    for w in words:
        cand = (cur + " " + w).strip()
        if est(cand, size, mono, bold) <= width or not cur:
            cur = cand
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


class SVG:
    def __init__(self, w: int, h: int, title: str, desc: str = ""):
        self.w, self.h = w, h
        self.parts: list[str] = []
        self.title = title
        self.desc = desc

    def add(self, s: str) -> None:
        self.parts.append(s)

    # ---- primitives
    def text(self, x, y, s, size=14, weight=400, fill=INK, anchor="start", mono=False, italic=False):
        fam = MONO if mono else SANS
        st = ' font-style="italic"' if italic else ""
        self.add(
            f'<text x="{x:.1f}" y="{y:.1f}" font-family="{fam}" font-size="{size}" font-weight="{weight}" '
            f'fill="{fill}" text-anchor="{anchor}"{st}>{escape(s)}</text>'
        )

    def rich(self, x, y, runs, size=14, anchor="start"):
        """runs: list of (text, dict(weight, fill, mono))."""
        spans = []
        for t, o in runs:
            fam = MONO if o.get("mono") else SANS
            spans.append(
                f'<tspan font-family="{fam}" font-weight="{o.get("weight", 400)}" fill="{o.get("fill", INK)}">'
                f"{escape(t)}</tspan>"
            )
        self.add(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" text-anchor="{anchor}">{"".join(spans)}</text>')

    def rect(self, x, y, w, h, fill=WHITE, stroke=INK, sw=1.5, rx=10, dash=None, opacity=None):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        o = f' fill-opacity="{opacity}"' if opacity is not None else ""
        self.add(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}"{o} '
            f'stroke="{stroke}" stroke-width="{sw}"{d}/>'
        )

    def line(self, pts, stroke=INK, sw=1.6, dash=None, arrow_end=True, arrow_start=False, marker="a"):
        d = " ".join(("M" if i == 0 else "L") + f"{x:.1f},{y:.1f}" for i, (x, y) in enumerate(pts))
        da = f' stroke-dasharray="{dash}"' if dash else ""
        me = f' marker-end="url(#{marker}-{stroke[1:]})"' if arrow_end else ""
        ms = f' marker-start="url(#{marker}s-{stroke[1:]})"' if arrow_start else ""
        self.add(f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw}"{da}{me}{ms}/>')

    def label(self, x, y, s, size=12.5, fill=INK, bg=WHITE, anchor="middle", weight=500, pad=4, border=None):
        w = est(s, size, bold=weight >= 600) + pad * 2
        if anchor == "middle":
            x0 = x - w / 2
        elif anchor == "start":
            x0 = x
        else:
            x0 = x - w
        b = f' stroke="{border}" stroke-width="1"' if border else ""
        self.add(f'<rect x="{x0:.1f}" y="{y - size + 1:.1f}" width="{w:.1f}" height="{size + 6:.1f}" rx="4" fill="{bg}"{b}/>')
        tx = x0 + w / 2
        self.text(tx, y + 2, s, size=size, weight=weight, fill=fill, anchor="middle")

    def chip(self, x, y, s, size=12.5, fill=LIME, color=INK, weight=600, mono=False):
        w = est(s, size, mono=mono, bold=weight >= 600) + 16
        self.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{size + 10:.1f}" rx="{(size + 10) / 2:.1f}" fill="{fill}"/>')
        self.text(x + 8, y + size + 2.5, s, size=size, weight=weight, fill=color, mono=mono)
        return w

    def para(self, x, y, s, width, size=14, lh=None, fill=INK, weight=400, mono=False, anchor="start"):
        lh = lh or size * 1.35
        lines = wrap(s, width, size, mono, weight >= 600)
        for i, ln in enumerate(lines):
            self.text(x, y + i * lh, ln, size=size, fill=fill, weight=weight, mono=mono, anchor=anchor)
        return len(lines) * lh

    def box(self, x, y, w, h, title, lines=(), fill=WHITE, stroke=INK, head=None, head_fg=WHITE, size=14,
            title_size=16, dash=None, sw=1.6, sub=None):
        """A card with an optional coloured header strip. lines: str or (str, opts)."""
        mark = len(self.parts)
        ty = y + 24
        if head:
            hh = 34 if not sub else 52
            self.add(
                f'<path d="M{x},{y + 10} a10,10 0 0 1 10,-10 h{w - 20} a10,10 0 0 1 10,10 v{hh - 10} h-{w} z" fill="{head}"/>'
            )
            self.text(x + 12, y + 23, title, size=title_size, weight=700, fill=head_fg)
            if sub:
                self.text(x + 12, y + 43, sub, size=12.5, weight=400, fill=head_fg)
            ty = y + hh + 20
        else:
            self.text(x + 12, ty, title, size=title_size, weight=700, fill=INK)
            ty += 8 + size
            if sub:
                self.text(x + 12, ty - 4, sub, size=12.5, fill=MUTED)
                ty += 16
        lh = size * 1.38
        for item in lines:
            if isinstance(item, tuple):
                s, o = item
            else:
                s, o = item, {}
            used = self.para(x + 12 + o.get("indent", 0), ty, s, w - 24 - o.get("indent", 0), size=o.get("size", size),
                             fill=o.get("fill", INK), weight=o.get("weight", 400), mono=o.get("mono", False))
            ty += used + o.get("gap", 2)
        hh_needed = ty - y - size * 1.38 + 14
        real_h = max(h or 0, hh_needed)
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.parts.insert(mark, f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{real_h:.1f}" rx="10" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')
        self.last_h = real_h
        return y + real_h

    def render(self) -> str:
        colors = {INK, BLUE, MUTED, G400, RED, "#3c7a00"}
        markers = []
        for c in colors:
            k = c[1:]
            markers.append(
                f'<marker id="a-{k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" '
                f'orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{c}"/></marker>'
            )
            markers.append(
                f'<marker id="as-{k}" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="8" markerHeight="8" '
                f'orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{c}"/></marker>'
            )
        head = (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w}" height="{self.h}" '
            f'role="img" aria-labelledby="t d" font-family="{SANS}">'
            f'<title id="t">{escape(self.title)}</title><desc id="d">{escape(self.desc)}</desc>'
            f'<defs>{"".join(markers)}</defs>'
            f'<rect width="{self.w}" height="{self.h}" fill="#ffffff"/>'
        )
        return head + "\n".join(self.parts) + "</svg>\n"

    def header(self, title, subtitle):
        self.text(28, 42, title, size=26, weight=700)
        self.add(f'<rect x="28" y="52" width="64" height="5" rx="2.5" fill="{LIME}"/>')
        self.text(100, 58, subtitle, size=13, fill=MUTED)
