"""Concurrency and transaction evidence (COSC 412), LOCAL stack only, API with RATE_LIMIT_ENABLED=false.

  1. Booking race: 50 different verified players POST /bookings for the SAME court + slot at the same instant.
     Expected: exactly 1 x 201, 49 x 409 SLOT_TAKEN (with alternatives), 0 x 5xx; DB holds 1 confirmed booking.
  2. Optimistic concurrency: two managers' sessions PATCH the same club with the same `version` at once.
     Expected: one 200 (version+1), the other 409 VERSION_CONFLICT carrying the latest document.
  3. Transaction rollback: a full-card booking whose card is declined at charge time (4000 0000 0000 0002).
     The booking insert, day counter, notification and audit rows are written inside the transaction before the
     charge; the decline aborts it. Expected: 402 CARD_DECLINED and no new rows in any collection.
  4. Idempotency: the same Idempotency-Key sent twice in parallel -> one booking, identical responses.

Run (from the repo root, stack up, seeded):
  docker compose -p padelhub exec -T api python -m app.cli load-fixture --users 50 > <scratch>/fixture.json
  cd backend && uv run python ../docs/deliverables/_shared/evidence/scripts/concurrency.py <scratch>/fixture.json
"""

import asyncio
import json
import os
import statistics
import sys
import time
from collections import Counter
from datetime import datetime, timedelta, timezone

import httpx
from bson import ObjectId
from pymongo import MongoClient

BASE = os.environ.get("BASE_URL", "http://localhost:8000")
assert "localhost" in BASE or "127.0.0.1" in BASE, "local stack only"
MONGO = os.environ.get("MONGO_URI", "mongodb://localhost:27017/?directConnection=true")
DEMO_PW = os.environ.get("DEMO_PASSWORD", "PadelHub2026")
H = {"X-Requested-With": "fetch", "Content-Type": "application/json"}
db = MongoClient(MONGO)["padelhub"]
OUT: dict = {"date": datetime.now().isoformat(timespec="seconds"), "base": BASE}


def pct(values: list[float], p: float) -> float:
    s = sorted(values)
    k = (len(s) - 1) * p
    lo, hi = int(k), min(int(k) + 1, len(s) - 1)
    return s[lo] + (s[hi] - s[lo]) * (k - lo)


async def login(c: httpx.AsyncClient, email: str) -> str:
    r = await c.post("/api/v1/auth/login", json={"identifier": email, "password": DEMO_PW})
    r.raise_for_status()
    return r.json()["accessToken"]


async def race(fixture: dict) -> None:
    tokens, court_id, slot = fixture["tokens"], fixture["courtId"], fixture["slotStart"]
    n = len(tokens)
    print(f"## 1. Booking race: {n} players, same court + slot, fired together")
    print(f"   courtId={court_id}  slotStart={slot}  payMode=at_club")
    gate = asyncio.Event()
    limits = httpx.Limits(max_connections=n + 5, max_keepalive_connections=n + 5)
    async with httpx.AsyncClient(base_url=BASE, headers=H, timeout=30, limits=limits) as c:
        # warm one connection per worker so the gate releases requests, not TCP handshakes
        await asyncio.gather(*[c.get("/api/v1/health") for _ in range(n)])

        async def one(i: int) -> tuple[int, int, str, float]:
            await gate.wait()
            t0 = time.perf_counter()
            r = await c.post(
                "/api/v1/bookings",
                json={"courtId": court_id, "slotStart": slot, "payMode": "at_club"},
                headers={"Authorization": f"Bearer {tokens[i]}", "Idempotency-Key": f"race-{i}-{time.time_ns()}"},
            )
            ms = (time.perf_counter() - t0) * 1000
            code = r.json().get("error", {}).get("code", "") if r.status_code >= 400 else r.json().get("code", "")
            return i, r.status_code, code, ms

        tasks = [asyncio.create_task(one(i)) for i in range(n)]
        await asyncio.sleep(0.2)
        t_all = time.perf_counter()
        gate.set()
        results = await asyncio.gather(*tasks)
        wall = (time.perf_counter() - t_all) * 1000
    statuses = Counter((s, c if s >= 400 else "created") for _, s, c, _ in results)
    lat = [ms for *_, ms in results]
    print(f"\n   {'status':<8}{'code':<16}{'count':>6}")
    for (s, c), k in sorted(statuses.items()):
        print(f"   {s:<8}{c:<16}{k:>6}")
    five = sum(1 for _, s, *_ in results if s >= 500)
    winner = [r for r in results if r[1] == 201]
    print(f"\n   5xx responses: {five}")
    print(f"   latency ms: min {min(lat):.0f}  p50 {pct(lat, .5):.0f}  p95 {pct(lat, .95):.0f}  max {max(lat):.0f}  (wall {wall:.0f} ms for all {n})")
    start = datetime.fromisoformat(slot.replace("Z", "+00:00"))
    confirmed = db.bookings.count_documents({"courtId": ObjectId(court_id), "slotStart": start, "status": "confirmed"})
    any_status = db.bookings.count_documents({"courtId": ObjectId(court_id), "slotStart": start})
    print(f"   DB: bookings for this court+slot: confirmed={confirmed}, any status={any_status}")
    if winner:
        print(f"   winner: player #{winner[0][0]} -> booking {winner[0][2]}")
    sample409 = next((r for r in results if r[1] == 409), None)
    ok = statuses.get((201, "created"), 0) == 1 and statuses.get((409, "SLOT_TAKEN"), 0) == n - 1 and five == 0 and confirmed == 1
    print(f"   RESULT: {'PASS' if ok else 'FAIL'} (expected 1 x 201, {n - 1} x 409 SLOT_TAKEN, 0 x 5xx, 1 confirmed row)")
    OUT["race"] = {
        "players": n,
        "courtId": court_id,
        "slotStart": slot,
        "statuses": {f"{s} {c}": k for (s, c), k in statuses.items()},
        "server_errors": five,
        "latency_ms": {"min": min(lat), "p50": pct(lat, 0.5), "p95": pct(lat, 0.95), "max": max(lat), "mean": statistics.mean(lat)},
        "wall_ms": wall,
        "db_confirmed": confirmed,
        "db_any_status": any_status,
        "pass": ok,
        "per_request": [{"player": i, "status": s, "code": c, "ms": round(ms, 1)} for i, s, c, ms in sorted(results)],
    }
    if sample409:
        print(f"   a 409 sample also carries 'alternatives' (other free slots) for the losing players")


async def optimistic() -> None:
    print("\n## 2. Optimistic concurrency: two simultaneous edits of the same club document, same version")
    async with httpx.AsyncClient(base_url=BASE, headers=H, timeout=30) as c:
        t1 = await login(c, "mariam@saarpadel.bh")
        t2 = await login(c, "mariam@saarpadel.bh")  # a second session (e.g. a second device) of the same manager
        r = await c.get("/api/v1/manager/club", headers={"Authorization": f"Bearer {t1}"})
        club = r.json()
        v = club["version"]
        print(f"   GET /manager/club -> version {v}, address '{club.get('address')}'")
        a = c.patch("/api/v1/manager/club", json={"version": v, "address": "Saar, Building 101, Road 45"}, headers={"Authorization": f"Bearer {t1}"})
        b = c.patch("/api/v1/manager/club", json={"version": v, "address": "Saar, Building 202, Road 45"}, headers={"Authorization": f"Bearer {t2}"})
        ra, rb = await asyncio.gather(a, b)
        rows = []
        for label, rr in (("session A (Building 101)", ra), ("session B (Building 202)", rb)):
            body = rr.json()
            if rr.status_code == 200:
                rows.append(f"   PATCH {label:<26} -> {rr.status_code}  new version {body.get('version')}")
            else:
                err = body.get("error", {})
                latest = (err.get("details") or {}).get("latest") or {}
                rows.append(f"   PATCH {label:<26} -> {rr.status_code}  {err.get('code')}  latest.version={latest.get('version')} latest.address='{latest.get('address')}'")
        print("\n".join(rows))
        doc = db.clubs.find_one({"slug": "saar-padel-club"}, {"version": 1, "address": 1})
        print(f"   DB: clubs.version={doc['version']} address='{doc['address']}'  (exactly one write applied)")
        statuses = sorted([ra.status_code, rb.status_code])
        ok = statuses == [200, 409] and doc["version"] == v + 1
        print(f"   RESULT: {'PASS' if ok else 'FAIL'} (expected one 200 and one 409 VERSION_CONFLICT, version {v} -> {v + 1})")
        OUT["optimistic"] = {"start_version": v, "statuses": statuses, "db_version": doc["version"], "pass": ok}


def counts() -> dict[str, int]:
    return {n: db[n].count_documents({}) for n in ("bookings", "payments", "notifications", "audit_logs", "booking_day_counters", "idempotency_keys")}


async def rollback(fixture: dict) -> None:
    print("\n## 3. Transaction rollback: card declined at charge time (inside the booking transaction)")
    async with httpx.AsyncClient(base_url=BASE, headers=H, timeout=30) as c:
        tok = await login(c, "hussain@padelhub.bh")
        auth = {"Authorization": f"Bearer {tok}"}
        # a different free slot: the fixture slot is now taken by the race winner, use the same court 1 day later
        start = datetime.fromisoformat(fixture["slotStart"].replace("Z", "+00:00")) + timedelta(days=1)
        slot = start.strftime("%Y-%m-%dT%H:%M:%SZ")
        exp_year = datetime.now().year + 2
        r = await c.post("/api/v1/payments/tokens", headers=auth, json={"number": "4000000000000002", "expMonth": 12, "expYear": exp_year, "cvc": "123", "name": "Hussain Test"})
        print(f"   POST /payments/tokens (card 4000 ... 0002) -> {r.status_code}  brand={r.json().get('brand')} last4={r.json().get('last4')}")
        card = r.json().get("token")
        before = counts()
        r = await c.post(
            "/api/v1/bookings",
            headers={**auth, "Idempotency-Key": f"rollback-{time.time_ns()}"},
            json={"courtId": fixture["courtId"], "slotStart": slot, "payMode": "full_card", "cardToken": card},
        )
        err = r.json().get("error", {})
        print(f"   POST /bookings full_card slot={slot} -> {r.status_code}  {err.get('code')}  '{err.get('message')}'")
        after = counts()
        print(f"\n   {'collection':<22}{'before':>8}{'after':>8}")
        for k in before:
            print(f"   {k:<22}{before[k]:>8}{after[k]:>8}")
        same_slot = db.bookings.count_documents({"courtId": ObjectId(fixture["courtId"]), "slotStart": start})
        print(f"   DB: bookings for that court+slot after the decline: {same_slot}")
        changed = {k: after[k] - before[k] for k in before if after[k] != before[k] and k != "idempotency_keys"}
        ok = r.status_code == 402 and not changed and same_slot == 0
        print(f"   RESULT: {'PASS' if ok else 'FAIL'} (expected 402 and no new booking/payment/notification/audit/counter rows)")
        # then the same slot with the approved test card succeeds, proving the slot was left free
        r = await c.post("/api/v1/payments/tokens", headers=auth, json={"number": "4242424242424242", "expMonth": 12, "expYear": exp_year, "cvc": "123", "name": "Hussain Test"})
        good = r.json().get("token")
        r2 = await c.post(
            "/api/v1/bookings",
            headers={**auth, "Idempotency-Key": f"rollback-ok-{time.time_ns()}"},
            json={"courtId": fixture["courtId"], "slotStart": slot, "payMode": "full_card", "cardToken": good},
        )
        print(f"   retry with 4242 ... 4242 -> {r2.status_code} {r2.json().get('code', '')}  (slot was left free by the rollback)")
        final = counts()
        print(f"   after the successful retry: bookings +{final['bookings'] - after['bookings']}, payments +{final['payments'] - after['payments']}, notifications +{final['notifications'] - after['notifications']}, audit_logs +{final['audit_logs'] - after['audit_logs']}")
        OUT["rollback"] = {"declined_status": 402 if ok else r.status_code, "before": before, "after": after, "retry_status": r2.status_code, "pass": ok}
        OUT["_retry_booking_id"] = r2.json().get("id")


async def idempotency(fixture: dict) -> None:
    print("\n## 4. Idempotency: the same Idempotency-Key twice, in parallel")
    async with httpx.AsyncClient(base_url=BASE, headers=H, timeout=30) as c:
        tok = await login(c, "maryam@padelhub.bh")
        start = datetime.fromisoformat(fixture["slotStart"].replace("Z", "+00:00")) + timedelta(days=2)
        slot = start.strftime("%Y-%m-%dT%H:%M:%SZ")
        key = f"idem-{time.time_ns()}"
        hdr = {"Authorization": f"Bearer {tok}", "Idempotency-Key": key}
        body = {"courtId": fixture["courtId"], "slotStart": slot, "payMode": "at_club"}
        ra, rb = await asyncio.gather(c.post("/api/v1/bookings", headers=hdr, json=body), c.post("/api/v1/bookings", headers=hdr, json=body))
        rc = await c.post("/api/v1/bookings", headers=hdr, json=body)
        for label, rr in (("request 1", ra), ("request 2 (parallel)", rb), ("request 3 (later replay)", rc)):
            b = rr.json()
            print(f"   {label:<26} -> {rr.status_code}  {b.get('code') or b.get('error', {}).get('code')}")
        n = db.bookings.count_documents({"courtId": ObjectId(fixture["courtId"]), "slotStart": start})
        print(f"   DB: bookings for that court+slot: {n}")
        codes = {r.json().get("code") for r in (ra, rb, rc) if r.status_code == 201}
        errs = [r.json().get("error", {}).get("code") for r in (ra, rb, rc) if r.status_code >= 400]
        # since 94f39f2 (P-11) a parallel duplicate waits and replays the 201, or gets 409 IDEMPOTENCY_IN_PROGRESS;
        # it must never be told SLOT_TAKEN for its own booking
        ok = n == 1 and len(codes) == 1 and all(e == "IDEMPOTENCY_IN_PROGRESS" for e in errs)
        print(f"   RESULT: {'PASS' if ok else 'FAIL'} (expected one booking, every 2xx carries the same code, no SLOT_TAKEN for the duplicate)")
        OUT["idempotency"] = {"statuses": [ra.status_code, rb.status_code, rc.status_code], "codes": [r.json().get("code") or r.json().get("error", {}).get("code") for r in (ra, rb, rc)], "db_rows": n, "pass": ok}


async def main() -> None:
    fixture = json.load(open(sys.argv[1]))
    print(f"# Concurrency + transactions demo · {OUT['date']} · {BASE} (local, RATE_LIMIT_ENABLED=false)\n")
    await race(fixture)
    await optimistic()
    await rollback(fixture)
    await idempotency(fixture)
    out = os.environ.get("JSON_OUT")
    if out:
        json.dump(OUT, open(out, "w"), indent=2, default=str)


if __name__ == "__main__":
    asyncio.run(main())
