from svgkit import *

E = {"fill": BLUE, "weight": 600}   # embedded
K = {"fill": MUTED, "size": 12.5}    # note


def build() -> SVG:
    W, H = 1400, 1240
    s = SVG(W, H, "PadelHub MongoDB data model",
            "All 14 collections with key fields, embedded arrays and references with cardinality.")
    s.header("PadelHub MongoDB data model (14 collections)",
             "From backend/app/db/schema.py at 94f39f2: strict $jsonSchema on every collection; 34 secondary indexes")
    X = [24, 374, 724, 1074]
    CW = 310
    R: dict[str, tuple[float, float, float, float]] = {}

    def box(name, col, y, lines, head=INK, sub=None, w=CW, x=None):
        x = X[col] if x is None else x
        b = s.box(x, y, w, None, name, lines, head=head, size=13, title_size=16, sub=sub)
        R[name] = (x, y, w, b - y)
        return b

    core, aux = INK, MUTED
    top = 92
    # column 1 / 2 / 3 tops
    ub = box("users", 1, top, [
        "name, username (unique), email (unique)", "phone +973 (unique), passwordHash (bcrypt)",
        "role: player | club_manager | admin", "clubId → clubs (managers only)",
        "status: active | deactivated | deleted", "failedLogins, lockUntil, tokenVersion",
        ("prefs { emailNotifications, reduceMotion }", E), "emailVerified, avatarUpdatedAt, createdAt"], head=core)
    cb = box("clubs", 2, top, [
        "name, slug (unique), governorate, area, address", "crNumber, location GeoJSON (no index, D3)",
        ("contact {}, amenities[] ≤ 12, photos[] ≤ 8", E), ("weeklySchedule[] ≤ 7 {day, open, close, firstSlot}", E),
        ("specialSchedules[] ≤ 20 {dates, hours, priceBands}", E), ("priceBands[] ≤ 30 {days[], from, price}", E),
        "status: pending | approved | rejected | suspended", "ratingSum, ratingCount ($inc)",
        "managerIds[] → users (≤ 10)", ("version (optimistic concurrency)", {"weight": 700}),
        "cancellationDeadlineHours, bookingHorizonDays"], head=core)
    kb = box("courts", 3, top, [
        "clubId → clubs", "name, number 1–40, indoor | outdoor, surface",
        ("priceBands[] ≤ 30 (court override)", E), ("blocks[] ≤ 50 {from, to, reason}", E),
        "isActive", ("version (optimistic concurrency)", {"weight": 700}),
        ("fence ($inc by every booking and settings change, P-38)", {"weight": 700})], head=core)
    # column 0 (supporting)
    y0 = box("sessions", 0, top, [
        "userId → users", "refreshTokenHash (SHA-256, unique)", "family (rotation chain), replacedBy",
        "expiresAt (TTL), revokedAt, userAgent, ip"], head=aux, sub="refresh-token sessions")
    y0 = box("avatars", 0, y0 + 26, [
        "_id = users._id (one per user)", "image binData ≤ 100 KB", "contentType webp | jpeg | png"],
        head=aux, sub="profile pictures (P-27)")
    y0 = box("tokens", 0, y0 + 26, [
        "type: verify_email | reset_password | invite", "tokenHash (SHA-256, unique)", "userId → users | email",
        "bookingId → bookings, playerIndex", "expiresAt (TTL), usedAt"], head=aux, sub="single-use links")
    y0 = box("notifications", 0, y0 + 26, [
        "userId → users", "type, title, body, data {}, actionState, read",
        "emailStatus: sent | skipped | failed | pending", "createdAt (TTL 180 days)"], head=aux)
    # bookings under clubs
    by0 = cb + 56
    bk = box("bookings", 2, by0, [
        "code PH-XXXX (unique)", "clubId → clubs, courtId → courts", "slotStart, slotEnd (UTC, 90 min)",
        "businessDate YYYY-MM-DD (Bahrain day)", "status: confirmed | cancelled | completed | no_show",
        "price Decimal128", "payMode: full_card | share_card | at_club", "bookerId → users",
        ("players[] 1–4 {userId → users | email, name, role, inviteStatus, shareFils, paidFils, cashFils, "
         "coveredByBooker, invitationId}", E),
        ("walkIn {name, phone}; source: app | walk_in | phone", E),
        "cancelledAt / By / ByRole, lateCancellation", "checkedInAt, reminderSentAt, reviewPromptSentAt"],
        head=BLUE)
    s.rect(X[2], bk + 10, CW, 48, fill=LIME, stroke=LIME, rx=8)
    s.text(X[2] + 10, bk + 30, "uniq_confirmed_slot {courtId, slotStart}", size=12.5, weight=700, mono=True)
    s.text(X[2] + 10, bk + 49, "unique + partial: status = \"confirmed\"", size=12.5, weight=600)
    pb = box("payments", 1, ub + 56, [
        "bookingId → bookings, clubId → clubs", "payerId → users, playerIndex",
        "type: charge | refund | cash | cash_reversal", "amount Decimal128, method: card | cash",
        ("card {brand, last4}, allocations[]", E), "gatewayRef, refundOf → payments", "createdBy, createdAt"],
        head=core, sub="append-only ledger")
    wb = box("waitlist_entries", 3, kb + 56, [
        "clubId → clubs", "courtId → courts | null (any court)", "slotStart, businessDate", "userId → users",
        "createdAt, notifiedAt", ("unique {clubId, courtId, slotStart, userId}", K)], head=core)
    rb = box("reviews", 3, wb + 40, [
        "clubId → clubs, bookingId → bookings", "userId → users", ("unique {bookingId, userId}", K),
        "rating 1–5, comment ≤ 500", ("reports[] ≤ 50 {userId, reason, note, at}", E),
        "reportCount, status: visible | removed"], head=core)
    yb = max(y0, bk + 60, pb, rb) + 36
    b1 = box("audit_logs", 1, yb, [
        "actorId → users | \"system\", actorRole", "action, collection, documentId",
        "summary, before {}, after {} (secrets dropped, phone masked)", "ip, timestamp (TTL 1 year)"], head=aux,
        sub="written inside the same transaction")
    b2 = box("booking_day_counters", 2, yb, [
        "_id = \"userId:businessDate\"", "count (< 2 enforced in the upsert filter)", "expiresAt (TTL)"], head=aux)
    b3 = box("idempotency_keys", 3, yb, [
        "_id = \"userId:Idempotency-Key\"", "requestHash, status, body (replayed)", "createdAt (TTL 24 h)"],
        head=aux)

    def rel(pts, lab, at, anchor="middle"):
        s.line(pts, stroke=INK, sw=1.5)
        s.label(at[0], at[1], lab, size=12, anchor=anchor, border=RULE)

    def r(n):
        return R[n]
    ux, uy, uw, uh = r("users"); cx, cy, cw, ch = r("clubs"); kx, ky, kw, kh = r("courts")
    bx, by, bw, bh = r("bookings"); px, py, pw, ph = r("payments"); wx, wy, ww, wh = r("waitlist_entries")
    rx, ry, rw, rh = r("reviews"); sx, sy, sw_, sh = r("sessions"); ax_, ay_, aw, ah = r("avatars")
    G1, G2, G3 = X[1] - 20, X[2] - 20, X[3] - 20   # gutters
    rel([(sx + sw_, sy + 70), (ux, sy + 70)], "N : 1", (G1, sy + 62))
    rel([(ax_ + aw, ay_ + 60), (ux, ay_ + 60)], "1 : 0..1", (G1, ay_ + 52))
    rel([(ux + uw, uy + 120), (cx, uy + 120)], "N : 1", (G2, uy + 112))
    s.text(G2, uy + 146, "clubId", size=11.5, fill=MUTED, anchor="middle")
    rel([(kx, ky + 70), (cx + cw, ky + 70)], "N : 1", (G3, ky + 62))
    rel([(bx + bw / 2, by), (bx + bw / 2, cy + ch)], "N : 1", (bx + bw / 2, by - 24))
    rel([(bx + bw, by + 60), (G3, by + 60), (G3, ky + kh - 30), (kx, ky + kh - 30)], "N : 1", (G3, by + 34))
    rel([(px + pw, py + ph / 2), (bx, py + ph / 2)], "N : 1", (G2, py + ph / 2 - 8))
    rel([(rx, ry + rh / 2), (bx + bw, ry + rh / 2)], "0..4 : 1", (G3, ry + rh / 2 - 8))
    rel([(wx + ww / 2, wy), (wx + ww / 2, ky + kh)], "N : 0..1", (wx + ww / 2, wy - 24))

    # legend
    lx, ly = 24, max(b1, b2, b3) + 30
    s.h = int(ly + 90)
    s.rect(lx, ly - 4, 662, 80, fill=SOFT, stroke=RULE, sw=1)
    s.text(lx + 12, ly + 18, "Legend", size=14, weight=700)
    s.text(lx + 12, ly + 42, "→ coll", size=13, weight=700)
    s.text(lx + 64, ly + 42, "reference by ObjectId (lines show the core ones)", size=13)
    s.text(lx + 12, ly + 64, "Blue lines", size=13, weight=700, fill=BLUE)
    s.text(lx + 90, ly + 64, "embedded sub-documents / arrays with validator caps", size=13)
    s.rect(lx + 452, ly + 28, 20, 14, fill=INK, stroke=INK, rx=3)
    s.text(lx + 478, ly + 40, "core domain", size=13)
    s.rect(lx + 452, ly + 50, 20, 14, fill=MUTED, stroke=MUTED, rx=3)
    s.text(lx + 478, ly + 62, "supporting / TTL-managed", size=13)
    return s


if __name__ == "__main__":
    import sys
    open(sys.argv[1], "w", encoding="utf-8").write(build().render())
