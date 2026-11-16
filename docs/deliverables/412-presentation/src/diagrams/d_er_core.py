"""Slide 4: the core of the data model at a size that can be read when projected (full diagram: appendix A)."""
from svgkit import *

E = {"fill": BLUE, "weight": 600}   # embedded, capped by the validator
V = {"weight": 700}                 # concurrency fields


def build() -> SVG:
    W, H = 660, 640
    s = SVG(W, H, "PadelHub core collections",
            "clubs, courts and bookings with their embedded arrays, the version and fence fields, and the "
            "double-booking guard index.")
    F, T = 21, 24
    cb = s.box(12, 12, 290, None, "clubs", [
        "slug (unique)",
        ("weeklySchedule[] ≤ 7", E),
        ("priceBands[] ≤ 30", E),
        "ratingSum, ratingCount",
        ("version", V),
    ], head=INK, size=F, title_size=T)
    kb = s.box(362, 12, 286, None, "courts", [
        "clubId → clubs",
        ("blocks[] ≤ 50", E),
        ("priceBands[] ≤ 30", E),
        ("version", V),
        ("fence (P-38)", V),
    ], head=INK, size=F, title_size=T)
    top = max(cb, kb)
    # courts N:1 clubs
    s.line([(362, 140), (302, 140)], stroke=INK, sw=1.8)
    s.label(332, 116, "N : 1", size=16, border=RULE)
    by = top + 56
    bb = s.box(12, by, 636, None, "bookings", [
        "code PH-XXXX (unique) · status · price Decimal128",
        "clubId → clubs · courtId → courts · slotStart",
        ("players[] 1–4 {userId, shareFils, paidFils}", E),
    ], head=BLUE, size=F, title_size=T)
    # bookings N:1 clubs, N:1 courts
    s.line([(165, by), (165, cb)], stroke=INK, sw=1.8)
    s.label(207, by - 25, "N : 1", size=17, border=RULE)
    s.line([(505, by), (505, kb)], stroke=INK, sw=1.8)
    s.label(547, by - 25, "N : 1", size=17, border=RULE)
    gy = bb + 12
    s.rect(12, gy, 636, 70, fill=LIME, stroke=LIME, rx=10)
    s.text(26, gy + 29, "uniq_confirmed_slot {courtId, slotStart}", size=21, weight=700, mono=True)
    s.text(26, gy + 57, "unique + partial: status = \"confirmed\"", size=20, weight=600)
    ny = gy + 70 + 30
    s.text(14, ny, "Blue = embedded array with a validator cap", size=20, fill=BLUE, weight=600)
    s.h = int(ny + 12)
    return s


if __name__ == "__main__":
    import sys
    open(sys.argv[1], "w", encoding="utf-8").write(build().render())
