"""RBAC matrix (COSC 412): every role x a representative set of endpoints -> HTTP status, against the LOCAL API.

Roles: anonymous, player (noor), manager of club A (mariam, Saar Padel Club), manager of club B (abbas, Juffair),
admin (ziyad). Club A resources are the target of the "other club" checks for manager B.
Writes only to the local seeded DB. Output: a text table + JSON.

  cd backend && uv run python ../docs/deliverables/_shared/evidence/scripts/rbac_matrix.py
"""

import asyncio
import json
import os
from datetime import datetime, timezone

import httpx
from pymongo import MongoClient

BASE = os.environ.get("BASE_URL", "http://localhost:8000")
assert "localhost" in BASE or "127.0.0.1" in BASE, "local stack only"
DEMO_PW = os.environ.get("DEMO_PASSWORD", "PadelHub2026")
H = {"X-Requested-With": "fetch", "Content-Type": "application/json"}
db = MongoClient(os.environ.get("MONGO_URI", "mongodb://localhost:27017/?directConnection=true"))["padelhub"]

ROLES = [
    ("anonymous", None),
    ("player", "noor@padelhub.bh"),
    ("manager A (Saar)", "mariam@saarpadel.bh"),
    ("manager B (other club)", None),  # filled below
    ("admin", "ziyad@padelhub.bh"),
]


def ids() -> dict:
    now = datetime.now(timezone.utc)
    saar = db.clubs.find_one({"slug": "saar-padel-club"})
    other_mgr = db.users.find_one({"role": "club_manager", "clubId": {"$nin": [saar["_id"], None]}})
    noor = db.users.find_one({"email": "noor@padelhub.bh"})
    # a future confirmed Saar booking that noor is not part of
    b = db.bookings.find_one({"clubId": saar["_id"], "status": "confirmed", "slotStart": {"$gt": now}, "players.userId": {"$ne": noor["_id"]}})
    own = db.bookings.find_one({"players.userId": noor["_id"]}, sort=[("slotStart", -1)])
    court = db.courts.find_one({"clubId": saar["_id"]})
    review = db.reviews.find_one({"userId": {"$ne": noor["_id"]}, "status": "visible"})
    victim = db.users.find_one({"email": "ali@padelhub.bh"})
    return {
        "saar": saar,
        "other_mgr": other_mgr,
        "booking": str(b["_id"]),
        "own_booking": str(own["_id"]),
        "court": str(court["_id"]),
        "court_version": court["version"],
        "review": str(review["_id"]),
        "victim": str(victim["_id"]),
        "club_id": str(saar["_id"]),
    }


async def main() -> None:
    x = ids()
    roles = [(n, (x["other_mgr"]["email"] if n.startswith("manager B") else e)) for n, e in ROLES]
    other_club = db.clubs.find_one({"_id": x["other_mgr"]["clubId"]})["name"]
    # (group, label, method, path, body or callable(token-role) -> body)
    eps = [
        ("public read", "GET  /clubs?day=today (search)", "GET", "/api/v1/clubs", None),
        ("public read", "GET  /clubs/saar-padel-club", "GET", "/api/v1/clubs/saar-padel-club", None),
        ("self", "GET  /me", "GET", "/api/v1/me", None),
        ("self", "GET  /bookings (my bookings)", "GET", "/api/v1/bookings", None),
        ("self", "GET  /notifications", "GET", "/api/v1/notifications", None),
        ("other user's data", "GET  /bookings/{someone else's}", "GET", f"/api/v1/bookings/{x['booking']}", None),
        ("other user's data", "DELETE /reviews/{someone else's}", "DELETE", f"/api/v1/reviews/{x['review']}", None),
        ("player create", "POST /bookings (player-only)", "POST", "/api/v1/bookings", "BOOKING"),
        ("manager", "GET  /manager/club", "GET", "/api/v1/manager/club", None),
        ("manager", "GET  /manager/today (daily schedule)", "GET", "/api/v1/manager/today", None),
        ("manager", "GET  /manager/reports.csv", "GET", "/api/v1/manager/reports.csv?period=month", None),
        ("other club", "GET  /manager/bookings/{club A booking}", "GET", f"/api/v1/manager/bookings/{x['booking']}", None),
        ("other club", "PATCH /manager/courts/{club A court}", "PATCH", f"/api/v1/manager/courts/{x['court']}", {"version": x["court_version"], "surface": "Panoramic glass"}),
        ("admin", "GET  /admin/users", "GET", "/api/v1/admin/users", None),
        ("admin", "GET  /admin/audit", "GET", "/api/v1/admin/audit", None),
        ("admin", "PATCH /admin/users/{id} (role change)", "PATCH", f"/api/v1/admin/users/{x['victim']}", {"role": "admin"}),
    ]
    tokens: dict[str, str | None] = {}
    async with httpx.AsyncClient(base_url=BASE, headers=H, timeout=30) as c:
        for name, email in roles:
            if email:
                r = await c.post("/api/v1/auth/login", json={"identifier": email, "password": DEMO_PW})
                r.raise_for_status()
                tokens[name] = r.json()["accessToken"]
            else:
                tokens[name] = None
        # a free future slot at Saar for the create-booking row (different slot per role so a 201 doesn't 409 the next)
        from datetime import timedelta

        day = (datetime.now() + timedelta(days=3)).date().isoformat()
        grid = (await c.get("/api/v1/clubs/saar-padel-club/availability", params={"date": day})).json()
        free = [
            (crt["id"], grid["slots"][j]["start"])
            for i, crt in enumerate(grid["courts"])
            for j, cell in enumerate(grid["cells"][i])
            if cell["status"] == "free"
        ]
        results: dict[str, dict[str, int]] = {}
        for g, label, method, path, body in eps:
            results[label] = {}
            for i, (name, _) in enumerate(roles):
                h = {"Authorization": f"Bearer {tokens[name]}"} if tokens[name] else {}
                b = body
                if body == "BOOKING":
                    if not free:
                        results[label][name] = -1
                        continue
                    court, start = free[i % len(free)] if len(free) > i else free[0]
                    b = {"courtId": court, "slotStart": start, "payMode": "at_club"}
                    h["Idempotency-Key"] = f"rbac-{i}-{datetime.now().timestamp()}"
                if label.startswith("PATCH /admin/users") and name == "admin":
                    b = {"status": "active"}  # admin: harmless no-op change on the target, proves the route is allowed
                r = await c.request(method, path, headers=h, json=b) if b is not None else await c.request(method, path, headers=h)
                results[label][name] = r.status_code
    # print table
    names = [n for n, _ in roles]
    w = 40
    print(f"# RBAC matrix · local API {BASE} · {datetime.now().isoformat(timespec='seconds')}")
    print(f"# manager B = {x['other_mgr']['email']} ({other_club}); club A = Saar Padel Club\n")
    head = f"{'endpoint':<{w}}" + "".join(f"{n.split(' (')[0]:>12}" for n in names)
    print(head)
    print("-" * len(head))
    last = None
    for g, label, *_ in eps:
        if g != last:
            print(f"[{g}]")
            last = g
        print(f"{label:<{w}}" + "".join(f"{results[label][n]:>12}" for n in names))
    print("\n401 = not logged in · 403 = logged in but role not allowed (FORBIDDEN) · 404 = resource not visible to this")
    print("user (no existence leak) · 422 = allowed but body/state invalid · 409 = allowed, conflict · -1 = not run")
    json.dump({"roles": names, "matrix": results, "other_manager": x["other_mgr"]["email"]}, open(os.environ.get("JSON_OUT", os.devnull), "w"), indent=2)


asyncio.run(main())
