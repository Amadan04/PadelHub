from svgkit import *

Y_, O_, C_, N_ = "yes", "own", "club", "no"


def build() -> SVG:
    W = 1100
    s = SVG(W, 1200, "RBAC matrix",
            "Roles by capability, from the policy dependency on every route (backend/app/auth/deps.py) and the "
            "ownership checks in the services.")
    s.header("RBAC: who can do what (enforced by the API)",
             "Policy per route from app/auth/deps.py (public, logged_in, require_roles); ownership checked in services")
    rows = [
        ("Browse clubs, availability, glance, stats, reviews; open a shared /b/{code} link",
         "GET /clubs*, /availability/alternatives, /b/{code}", [Y_, Y_, Y_, Y_]),
        ("Register, log in, refresh, verify email, reset password",
         "/auth/* (public; 5/min, 20/h per IP)", [Y_, Y_, Y_, Y_]),
        ("Own profile, password, preferences, avatar; notifications",
         "/me, /me/password, /me/preferences, /me/avatar, /notifications*", [N_, O_, O_, O_]),
        ("Delete own account (anonymised, BR-112)", "DELETE /me  roles:player", [N_, O_, N_, N_]),
        ("Card token; book a slot (email must be verified)",
         "POST /payments/tokens, POST /bookings  roles:player", [N_, O_, N_, N_]),
        ("Invitations, waitlist, user search, recent players, \"your usual\"",
         "/invitations/*, /waitlist*, /users/search, /me/recent-players, /me/usual", [N_, O_, N_, N_]),
        ("View a booking, its ledger, share text and .ics",
         "GET /bookings/{id}[/payments|/share|/calendar.ics]  (others get 404)", [N_, O_, C_, Y_]),
        ("Cancel a booking (players: booker only; club cancels are never late)",
         "POST /bookings/{id}/cancel, /manager/.../cancel, /admin/.../cancel", [N_, O_, C_, Y_]),
        ("Pay own share / pay all owed (booker); invite, withdraw, leave",
         "POST /bookings/{id}/payments, /invitees, /leave", [N_, O_, N_, N_]),
        ("Mark a share paid at the club (or undo)", "POST /bookings/{id}/players/{i}/cash", [N_, O_, C_, N_]),
        ("Write / edit / delete a review (completed game, once per player)",
         "/bookings/{id}/review, /reviews/{id}  roles:player", [N_, O_, N_, N_]),
        ("Report a review", "POST /reviews/{id}/report  logged_in", [N_, Y_, Y_, Y_]),
        ("Club settings: profile, hours, pricing, special days, courts, maintenance, resubmit",
         "/manager/club*, /manager/courts*  roles:club_manager", [N_, N_, C_, N_]),
        ("Today schedule, check-in / status, walk-ins, no-show flags, reports + CSV",
         "/manager/today, /bookings*, /flags, /reports(.csv)", [N_, N_, C_, N_]),
        ("See a player's phone number (D15)", "manager views of bookings at their club; admin users", [N_, N_, C_, Y_]),
        ("Approve / reject / suspend / reinstate clubs", "/admin/clubs*  roles:admin", [N_, N_, N_, Y_]),
        ("Users: search, change role, (de)activate (ends their sessions, P-18)",
         "/admin/users*  roles:admin", [N_, N_, N_, Y_]),
        ("Moderate reported reviews; read the audit log; overview",
         "/admin/reviews*, /admin/audit, /admin/overview", [N_, N_, N_, Y_]),
    ]
    cols = ["Guest", "Player", "Club manager", "Admin"]
    x0, wc, wcell = 24, 640, 104
    y = 92
    s.rect(x0, y, W - 48, 40, fill=INK, stroke=INK, rx=6)
    s.text(x0 + 12, y + 26, "Capability  ·  endpoints", size=14, weight=700, fill=WHITE)
    for i, c in enumerate(cols):
        s.text(x0 + wc + i * wcell + wcell / 2, y + 26, c, size=14, weight=700, fill=WHITE, anchor="middle")
    y += 40
    style = {Y_: ("allowed", LIME, INK), O_: ("own", BLUE_T, BLUE), C_: ("own club", "#e4f2ea", "#116149"),
             N_: ("—", None, G400)}
    for k, (cap, ep, cells) in enumerate(rows):
        l1 = wrap(cap, wc - 24, 13.5, bold=True)
        l2 = wrap(ep, wc - 24, 12, mono=True)
        h = 12 + len(l1) * 18 + len(l2) * 16 + 8
        if k % 2 == 0:
            s.rect(x0, y, W - 48, h, fill=SOFT, stroke=SOFT, sw=0, rx=0)
        ty = y + 22
        for ln in l1:
            s.text(x0 + 12, ty, ln, size=13.5, weight=600)
            ty += 18
        for ln in l2:
            s.text(x0 + 12, ty, ln, size=12, mono=True, fill=MUTED)
            ty += 16
        for i, c in enumerate(cells):
            lab, bg, fg = style[c]
            cx = x0 + wc + i * wcell + wcell / 2
            if bg:
                w = est(lab, 12.5, bold=True) + 18
                s.add(f'<rect x="{cx - w / 2:.1f}" y="{y + h / 2 - 12:.1f}" width="{w:.1f}" height="24" rx="12" fill="{bg}"/>')
            s.text(cx, y + h / 2 + 5, lab, size=12.5, weight=700, fill=fg, anchor="middle")
        y += h
        s.add(f'<line x1="{x0}" y1="{y}" x2="{W - 24}" y2="{y}" stroke="{RULE}" stroke-width="1"/>')
    y += 26
    notes = [
        "Deny by default: every route declares exactly one policy dependency; tests/unit/test_rbac_policy.py fails "
        "the build if a route has none (94 operations: 18 public, 25 any logged-in user, 16 player, 21 club manager, 14 admin).",
        "\"own\" = the caller's own data or a booking they are on; a user who is not on a booking gets 404, not 403. "
        "\"own club\" = users.clubId re-read from the database on every request (require_manager_club).",
        "Every request re-loads the user: deactivated → 403, deleted or tokenVersion changed (role change, password "
        "reset) → 401. The frontend RequireRole guards (src/app/guards.tsx) are UX only.",
    ]
    for n in notes:
        y += s.para(x0, y, n, W - 48, size=12.5, fill=MUTED) + 6
    s.h = int(y + 10)
    return s


if __name__ == "__main__":
    import sys
    open(sys.argv[1], "w", encoding="utf-8").write(build().render())
