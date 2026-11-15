"""COSC 412 demo, LOCAL stack only: how the P-38 court fence changes the 50-player race.

Measures db.serverStatus() before and after
  A. the 50-player race of concurrency.py (section 1 only: 50 players, one court, one slot), and
  B. 8 players booking 8 DIFFERENT slots (same court, same time, 8 different days) at the same instant,
and prints the transaction counters (started / committed / aborted) and the write-conflict metric.
Every with_transaction attempt is a new transaction, so "started - requests" is the number of retries.

Run (repo root, stack up with the demo override, after seed --reset):
  docker compose exec -T api python -m app.cli load-fixture --users 50 > fixture.json   # gitignored
  cd backend && uv run python ../docs/deliverables/412-presentation/demo/race_retries.py ../fixture.json; cd ..
"""

import asyncio
import importlib.util
import json
import os
import sys
import time
from collections import Counter
from datetime import datetime, timedelta

import httpx
from pymongo import MongoClient

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPTS = os.path.join(HERE, "..", "..", "_shared", "evidence", "scripts")
spec = importlib.util.spec_from_file_location("concurrency", os.path.join(SCRIPTS, "concurrency.py"))
conc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(conc)  # asserts localhost

admin = MongoClient(conc.MONGO).admin


def snap() -> dict:
    ss = admin.command("serverStatus")
    t = ss.get("transactions", {})
    op = ss.get("metrics", {}).get("operation", {})
    return {
        "started": t.get("totalStarted", 0),
        "committed": t.get("totalCommitted", 0),
        "aborted": t.get("totalAborted", 0),
        "writeConflicts": op.get("writeConflicts", 0),
    }


def delta(a: dict, b: dict) -> dict:
    return {k: b[k] - a[k] for k in a}


def show(label: str, d: dict, requests: int) -> None:
    print(f"   serverStatus delta ({label}): transactions started {d['started']}, committed {d['committed']}, "
          f"aborted {d['aborted']}; metrics.operation.writeConflicts {d['writeConflicts']}")
    print(f"   -> {requests} requests, {d['started'] - requests} extra transaction attempts (retries)")


async def different_slots(fixture: dict, n: int = 8) -> None:
    tokens, court_id = fixture["tokens"], fixture["courtId"]
    base = datetime.fromisoformat(fixture["slotStart"].replace("Z", "+00:00"))
    slots = [(base + timedelta(days=d)).strftime("%Y-%m-%dT%H:%M:%SZ") for d in range(1, n + 1)]
    print(f"\n## B. {n} players, SAME court, {n} DIFFERENT slots (same time, next {n} days), fired together")
    gate = asyncio.Event()
    async with httpx.AsyncClient(base_url=conc.BASE, headers=conc.H, timeout=60) as c:
        await asyncio.gather(*[c.get("/api/v1/health") for _ in range(n)])

        async def one(i: int):
            await gate.wait()
            t0 = time.perf_counter()
            r = await c.post("/api/v1/bookings",
                             json={"courtId": court_id, "slotStart": slots[i], "payMode": "at_club"},
                             headers={"Authorization": f"Bearer {tokens[i + 1]}",
                                      "Idempotency-Key": f"diff-{i}-{time.time_ns()}"})
            code = r.json().get("error", {}).get("code", "") if r.status_code >= 400 else "created"
            return r.status_code, code, (time.perf_counter() - t0) * 1000

        tasks = [asyncio.create_task(one(i)) for i in range(n)]
        await asyncio.sleep(0.2)
        gate.set()
        res = await asyncio.gather(*tasks)
    lat = [ms for *_, ms in res]
    for (s, code), k in sorted(Counter((s, c) for s, c, _ in res).items()):
        print(f"   {s} {code:<16}{k:>4}")
    print(f"   latency ms: min {min(lat):.0f}  p50 {conc.pct(lat, .5):.0f}  max {max(lat):.0f}")


async def main() -> None:
    fixture = json.load(open(sys.argv[1]))
    print(f"# Race retries with the court fence · {datetime.now().isoformat(timespec='seconds')} · {conc.BASE}\n")
    a0 = snap()
    await conc.race(fixture)
    a1 = snap()
    show("race", delta(a0, a1), len(fixture["tokens"]))
    b0 = snap()
    await different_slots(fixture)
    b1 = snap()
    show("different slots", delta(b0, b1), 8)


if __name__ == "__main__":
    asyncio.run(main())
