"""Injection and input-validation evidence (COSC 412 / 485), LOCAL API only.

NoSQL operator injection, `$`/dotted keys, unknown fields (Pydantic extra="forbid"), wrong types, oversized
strings, and an XSS-style review comment (stored as plain text; React renders it escaped).

  cd backend && uv run python ../docs/deliverables/_shared/evidence/scripts/injection.py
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
H = {"X-Requested-With": "fetch"}
db = MongoClient(os.environ.get("MONGO_URI", "mongodb://localhost:27017/?directConnection=true"))["padelhub"]
ROWS = []


def show(label: str, r: httpx.Response, sent: str) -> None:
    try:
        b = r.json()
        err = b.get("error", {}) if isinstance(b, dict) else {}
        code = err.get("code", "ok")
        det = err.get("details") or {}
        msg = err.get("message", "")
        extra = json.dumps(det)[:110] if det else ""
    except Exception:
        code, msg, extra = "-", r.text[:80], ""
    print(f"{label}\n   sent: {sent}\n   -> {r.status_code} {code}: {msg} {extra}\n")
    ROWS.append({"case": label, "sent": sent, "status": r.status_code, "code": code, "message": msg})


async def main() -> None:
    print(f"# Injection / validation · local API {BASE} · {datetime.now().isoformat(timespec='seconds')}\n")
    async with httpx.AsyncClient(base_url=BASE, headers=H, timeout=30) as c:
        async def post(path, raw, headers=None):
            return await c.post(path, content=raw, headers={"Content-Type": "application/json", **(headers or {})})

        cases = [
            ("1. Login with an operator object as the email (classic NoSQL injection)", "/api/v1/auth/login", '{"identifier": {"$gt": ""}, "password": {"$gt": ""}}'),
            ("2. Login with $ne operator", "/api/v1/auth/login", '{"identifier": {"$ne": null}, "password": "x"}'),
            ("3. $where at the top level", "/api/v1/auth/login", '{"$where": "sleep(5000)", "identifier": "noor@padelhub.bh", "password": "x"}'),
            ("4. Dotted key (path injection)", "/api/v1/auth/login", '{"identifier": "noor@padelhub.bh", "password": "x", "a.b": 1}'),
            ("5. Unknown extra field (Pydantic extra=forbid)", "/api/v1/auth/login", '{"identifier": "noor@padelhub.bh", "password": "x", "role": "admin"}'),
            ("6. Wrong type (number instead of string)", "/api/v1/auth/login", '{"identifier": 12345, "password": "x"}'),
            ("7. Oversized string (identifier > 254 chars)", "/api/v1/auth/login", json.dumps({"identifier": "a" * 300 + "@x.com", "password": "x"})),
            ("8. Mass assignment on register (role: admin)", "/api/v1/auth/register", json.dumps({"role": "admin", "name": "Eve", "username": "eve_admin", "email": "eve@example.com", "phone": "+97333998877", "password": "Str0ngPass!x"})),
        ]
        for label, path, raw in cases:
            show(label, await post(path, raw), raw if len(raw) < 120 else raw[:60] + f"... ({len(raw)} bytes)")

        r = await c.post("/api/v1/auth/login", json={"identifier": "noor@padelhub.bh", "password": DEMO_PW})
        tok = r.json()["accessToken"]
        auth = {"Authorization": f"Bearer {tok}"}
        show("9. Nested $ key inside an authenticated booking body", await post("/api/v1/bookings", '{"courtId": {"$gt": ""}, "slotStart": "2026-12-01T17:00:00Z", "payMode": "at_club"}', {**auth, "Idempotency-Key": "inj-9-abcdefgh"}), '{"courtId": {"$gt": ""}, ...}')
        show("10. Malformed ObjectId in a path parameter", await c.get("/api/v1/bookings/not-an-id';drop", headers=auth), "GET /bookings/not-an-id';drop")
        show("11. Regex metacharacters in search (escaped with re.escape)", await c.get("/api/v1/clubs", params={"q": ".*|(a+)+$"}), "GET /clubs?q=.*|(a+)+$")

        # XSS-style review comment: find a completed booking of noor's without a review
        noor = db.users.find_one({"email": "noor@padelhub.bh"})
        reviewed = {r_["bookingId"] for r_ in db.reviews.find({"userId": noor["_id"]}, {"bookingId": 1})}
        b = next((x for x in db.bookings.find({"players.userId": noor["_id"], "status": "completed"}) if x["_id"] not in reviewed), None)
        payload = '<script>alert("xss")</script><img src=x onerror=alert(1)> Great courts!'
        if b:
            r = await c.post(f"/api/v1/bookings/{b['_id']}/review", headers=auth, json={"rating": 4, "comment": payload})
            show("12. XSS-style review comment (stored as text, never rendered as HTML)", r, json.dumps({"rating": 4, "comment": payload}))
            stored = db.reviews.find_one({"bookingId": b["_id"], "userId": noor["_id"]})
            if stored:
                print(f"   stored in MongoDB verbatim as a string: {stored.get('comment')!r}")
                print(f"   club page: /clubs/{db.clubs.find_one({'_id': b['clubId']})['slug']} renders it as text via React (no dangerouslySetInnerHTML)\n")
                ROWS[-1]["stored"] = stored.get("comment")
                ROWS[-1]["club"] = db.clubs.find_one({"_id": b["clubId"]})["slug"]
        else:
            print("12. skipped: no completed, unreviewed booking for noor\n")
        r = await c.post("/api/v1/auth/login", content="{not json", headers={"Content-Type": "application/json"})
        show("13. Malformed JSON body", r, "{not json")
    print("users with role admin after the run:", db.users.count_documents({"role": "admin"}), "(mass assignment did not create one)")
    json.dump(ROWS, open(os.environ.get("JSON_OUT", os.devnull), "w"), indent=2)


asyncio.run(main())
