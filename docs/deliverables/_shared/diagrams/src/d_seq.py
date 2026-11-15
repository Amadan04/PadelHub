from svgkit import *


def build() -> SVG:
    W = 1100
    s = SVG(W, 2000, "Booking transaction sequence",
            "POST /api/v1/bookings: validation, RBAC, idempotency, the multi-document transaction with the unique "
            "partial index guard, commit or abort, and the response codes.")
    s.header("Booking: POST /api/v1/bookings",
             "backend/app/api/v1/bookings.py:33, services/bookings.py:123-284, db/transactions.py:21")
    L = {"B": 92, "A": 272, "S": 470, "M": 668, "G": 850, "E": 1010}
    names = {"B": ("Browser", "React checkout"), "A": ("API layer", "middleware + deps"),
             "S": ("Booking service", "services/bookings.py"), "M": ("MongoDB", "replica set rs0"),
             "G": ("Card gateway", "simulated, in-process"), "E": ("SMTP", "Brevo / Mailpit")}
    top = 84
    for k, x in L.items():
        n, sub = names[k]
        s.rect(x - 70, top, 140, 50, fill=INK if k != "M" else "#116149", stroke=INK if k != "M" else "#116149",
               rx=8)
        s.text(x, top + 22, n, size=14.5, weight=700, fill=WHITE, anchor="middle")
        s.text(x, top + 40, sub, size=11.5, fill=LIME, anchor="middle")
    life_start = top + 50
    marks: list[str] = []
    y = life_start + 34

    def msg(a, b, text, dashed=False, color=INK, size=13, sub=None):
        nonlocal y
        x1, x2 = L[a], L[b]
        d = 1 if x2 > x1 else -1
        s.line([(x1, y), (x2 - d * 2, y)], stroke=color, sw=1.6, dash="6 4" if dashed else None)
        tx = (x1 + x2) / 2
        tw = est(text, size, bold=not dashed) + 8
        anchor = "middle"
        if tx - tw / 2 < 20:
            tx, anchor = 22, "start"
        elif tx + tw / 2 > W - 20:
            tx, anchor = W - 22, "end"
        s.label(tx, y - 8, text, size=size, anchor=anchor, weight=600 if not dashed else 500,
                fill=color, bg=WHITE)
        if anchor != "middle":
            tx = (x1 + x2) / 2
        if sub:
            sw_ = est(sub, 12)
            sx = min(max(tx, 22 + sw_ / 2), W - 22 - sw_ / 2)
            s.text(sx, y + 18, sub, size=12, fill=MUTED, anchor="middle")
            y += 16
        y += 40

    def note(x, w, lines, fill=SOFT, stroke=RULE, size=12.5, bold_first=False):
        nonlocal y
        yy = y - 6
        total = 0
        tmp = []
        for i, ln in enumerate(lines):
            wl = wrap(ln, w - 20, size, bold=bold_first and i == 0)
            tmp.append((wl, bold_first and i == 0))
            total += len(wl)
        h = total * size * 1.35 + 14
        s.rect(x, yy, w, h, fill=fill, stroke=stroke, sw=1, rx=6)
        ty = yy + size + 6
        for wl, b in tmp:
            for ln in wl:
                s.text(x + 10, ty, ln, size=size, weight=700 if b else 400)
                ty += size * 1.35
        y = yy + h + 22

    # 1 card token
    msg("B", "A", "POST /payments/tokens (card modes only, 10/min)")
    msg("A", "G", "tokenize: Luhn, expiry, CVC")
    msg("G", "B", "201 card token: HMAC-signed, 10 min, holds only brand + last 4", dashed=True, size=12.5)
    # 2 booking request
    msg("B", "A", "POST /bookings {courtId, slotStart, payMode, cardToken?, invitees ≤ 3}",
        sub="headers: Authorization: Bearer <JWT>, Idempotency-Key")
    note(L["A"] - 175, 520, [
        "Before the service runs (in this order)",
        "1  Input guard middleware: keys starting with $ or containing . → 422; body > 256 KB → 413; bad JSON → 400",
        "2  RBAC Depends(verified_player): JWT HS256 valid (401), user active and tokenVersion current (401/403), "
        "role = player (403 FORBIDDEN), email verified (403 EMAIL_NOT_VERIFIED)",
        "3  Pydantic BookingIn: extra=forbid, slotStart ISO-8601 UTC, card token iff a card pay mode → 422",
        "4  slowapi limit 10/minute per client IP → 429",
    ], bold_first=True)
    msg("A", "M", "find idempotency_keys {_id: userId:key}", size=12.5)
    note(L["A"] - 175, 520, [
        "Same key + same body hash → replay the stored response (Idempotent-Replay: true). "
        "Same key + different body → 422. No key (8–100 chars) → 400.",
    ])
    msg("A", "S", "create_booking(user, body, ip)")
    msg("S", "M", "find courts, clubs (outside the transaction)", size=12.5)
    note(L["S"] - 100, 420, [
        "check_bookable (BR-06) → 422 SLOT_NOT_BOOKABLE {reason}",
        "club approved, court active, start on the club's 90-min grid, not started, inside bookingHorizonDays, "
        "no maintenance block. Price from time bands; invitees resolved; equal split in fils (leftover to booker).",
    ], bold_first=True)

    # transaction frame
    fy0 = y - 8
    y += 52
    msg("S", "M", "insert bookings {status: \"confirmed\", players[], price Decimal128}")
    note(L["M"] - 200, 400, [
        "uniq_confirmed_slot: unique partial index {courtId, slotStart} where status = \"confirmed\". "
        "A second confirmed booking for the slot fails with E11000.",
    ], fill=LIME, stroke=LIME)
    msg("S", "M", "upsert booking_day_counters {_id: user:day, count < 2} $inc 1", size=12.5,
        sub="limit reached → no match → upsert collides on _id → E11000")
    msg("S", "G", "charge(cardToken, amount)  [full_card / share_card]", size=12.5,
        sub="declined → 402 CARD_DECLINED; expired or tampered token → 422 CARD_INVALID")
    msg("S", "M", "insert payments {type: charge, method: card, allocations[]}", size=12.5)
    msg("S", "M", "insert notifications (booker + registered invitees, emailStatus: pending)", size=12.5)
    msg("S", "M", "delete own waitlist_entries for this club + slot", size=12.5)
    msg("S", "M", "insert audit_logs {action: booking.create}", size=12.5)
    msg("M", "S", "commit (writeConcern majority)", dashed=True)
    fy1 = y - 18
    s.rect(L["S"] - 92, fy0, (L["G"] + 92) - (L["S"] - 92), fy1 - fy0, fill="none", stroke=BLUE, sw=2, rx=8)
    s.add(f'<rect x="{L["S"] - 92}" y="{fy0}" width="430" height="26" rx="8" fill="{BLUE}"/>')
    s.text(L["S"] - 82, fy0 + 18, "run_txn: with_transaction (read/write concern majority, primary)", size=13,
           weight=700, fill=WHITE)
    y += 4
    note(L["S"] - 100, 600, [
        "Any exception aborts the transaction: no booking, counter, payment, notification or audit row persists",
        "E11000 on uniq_confirmed_slot → 409 SLOT_TAKEN + nearest free alternatives (this club and others)",
        "E11000 on booking_day_counters → 409 DAILY_LIMIT (max 2 per player per business day)",
        "E11000 on uniq_code (random PH-XXXX clash) → run the transaction again with a new code, up to 5 attempts",
        "The driver retries the callback on TransientTransactionError and the commit on UnknownTransactionCommitResult",
    ], fill=RED_T, stroke="#e8b4b0", bold_first=True)

    msg("S", "E", "after commit: send emails for the new notifications", size=12.5,
        sub="skipped if the user turned email off; notifications.emailStatus → sent / failed / skipped")
    msg("S", "E", "email invite links for invitees without an account (tokens: invite, 15 days)", size=12.5)
    msg("S", "A", "booking", dashed=True)
    msg("A", "M", "insert idempotency_keys {status, body} (TTL 24 h)", size=12.5)
    msg("A", "B", "201 Created: booking code PH-XXXX, players, shares", dashed=True)

    y_end = y + 6
    for k, x in L.items():
        s.parts.insert(0, f'<line x1="{x}" y1="{life_start}" x2="{x}" y2="{y_end}" stroke="{G400}" '
                          f'stroke-width="1.2" stroke-dasharray="4 5"/>')
    # need white bg first: move background rect handled by render (bg drawn before parts)

    # response codes table
    y = y_end + 30
    s.text(24, y, "Response codes", size=16, weight=700)
    rows = [
        ("201", "booking created (or the stored response replayed for the same Idempotency-Key)"),
        ("400", "missing / short Idempotency-Key, body is not JSON"),
        ("401", "no or invalid access token, token expired, session changed (tokenVersion)"),
        ("402", "CARD_DECLINED: any card other than 4242 4242 4242 4242"),
        ("403", "FORBIDDEN (not a player), EMAIL_NOT_VERIFIED, ACCOUNT_DEACTIVATED"),
        ("404", "court or club does not exist"),
        ("409", "SLOT_TAKEN (with alternatives), DAILY_LIMIT"),
        ("413", "request body over 256 KB"),
        ("422", "validation, $-key / dotted key, SLOT_NOT_BOOKABLE {reason}, CARD_INVALID, key reused for another body"),
        ("429", "RATE_LIMITED: more than 10 booking requests per minute from one IP"),
    ]
    y += 14
    for i, (c, t) in enumerate(rows):
        yy = y + i * 26
        if i % 2 == 0:
            s.rect(24, yy, W - 48, 26, fill=SOFT, stroke=SOFT, sw=0, rx=4)
        s.text(36, yy + 18, c, size=13.5, weight=700, mono=True, fill=BLUE if c == "201" else INK)
        s.text(90, yy + 18, t, size=13)
    s.h = int(y + len(rows) * 26 + 24)
    return s


if __name__ == "__main__":
    import sys
    open(sys.argv[1], "w", encoding="utf-8").write(build().render())
