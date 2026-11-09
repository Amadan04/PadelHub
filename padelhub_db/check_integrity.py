"""Cross-document invariants and the ledger rebuild (spec/04-data-model.md, spec/02-architecture.md).

`payments` is append-only, so every booking's paid totals can be rebuilt from it. This script recomputes them
and compares them with what the bookings say, plus the other invariants:

  1. Σ players.shareFils = price, for every booking
  2. players[i].paidFils = ledger sum for (booking, i)    (charges + cash − refunds − cash reversals)
     players[i].cashFils = cash − cash reversals for (booking, i)
  3. every refund points at a charge of the same booking, and never refunds more than was charged
  4. at most one confirmed booking per (court, slotStart)
  5. club ratingSum / ratingCount = the club's visible reviews

    cd backend
    uv run python ../padelhub_db/check_integrity.py                  # MONGODB_URI / MONGODB_DB
    uv run python ../padelhub_db/check_integrity.py --db padelhub_restore

Exit code 0 when everything holds, 1 otherwise (each problem is printed).
"""

import argparse
import asyncio
import os
import sys
from collections import defaultdict
from pathlib import Path
from typing import Any

BACKEND = str(Path(__file__).resolve().parents[1] / "backend")


def _parse() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--db", help="database name (default: MONGODB_DB)")
    parser.add_argument("--uri", help="connection string (default: MONGODB_URI)")
    return parser.parse_args()


async def check(db: Any) -> list[str]:
    from app.core.money import fils_from_decimal

    problems: list[str] = []
    paid: dict[tuple[Any, int], int] = defaultdict(int)
    cash: dict[tuple[Any, int], int] = defaultdict(int)
    charges: dict[Any, dict[str, Any]] = {}
    refunded: dict[Any, int] = defaultdict(int)
    refunds: list[dict[str, Any]] = []

    async for p in db.payments.find():
        amount = fils_from_decimal(p["amount"])
        allocs = p.get("allocations") or [{"playerIndex": p.get("playerIndex") or 0, "amount": amount}]
        if sum(a["amount"] for a in allocs) != amount:
            problems.append(f"payment {p['_id']}: allocations {sum(a['amount'] for a in allocs)} != amount {amount}")
        sign = -1 if p["type"] in ("refund", "cash_reversal") else 1
        for a in allocs:
            key = (p["bookingId"], a["playerIndex"])
            paid[key] += sign * a["amount"]
            if p["type"] in ("cash", "cash_reversal"):
                cash[key] += sign * a["amount"]
        if p["type"] == "charge":
            charges[p["_id"]] = p
        elif p["type"] == "refund":
            refunds.append(p)
            refunded[p.get("refundOf")] += amount

    for r in refunds:
        charge = charges.get(r.get("refundOf"))
        if charge is None or charge["bookingId"] != r["bookingId"]:
            problems.append(f"refund {r['_id']}: refundOf does not match a charge of booking {r['bookingId']}")
    for cid, total in refunded.items():
        if cid in charges and total > fils_from_decimal(charges[cid]["amount"]):
            problems.append(f"charge {cid}: refunded {total} fils, more than charged")

    n_bookings = 0
    slots: dict[tuple[Any, Any], Any] = {}
    async for b in db.bookings.find():
        n_bookings += 1
        price = fils_from_decimal(b["price"])
        shares = sum(p["shareFils"] for p in b["players"])
        if shares != price:
            problems.append(f"{b['code']}: shares {shares} != price {price}")
        for i, pl in enumerate(b["players"]):
            if pl["paidFils"] != paid.get((b["_id"], i), 0):
                problems.append(
                    f"{b['code']} player {i}: paidFils {pl['paidFils']} != ledger {paid.get((b['_id'], i), 0)}"
                )
            if pl.get("cashFils", 0) != cash.get((b["_id"], i), 0):
                problems.append(f"{b['code']} player {i}: cashFils {pl.get('cashFils', 0)} != ledger cash")
        if b["status"] == "confirmed":
            key = (b["courtId"], b["slotStart"])
            if key in slots:
                problems.append(f"{b['code']}: double booking with {slots[key]}")
            slots[key] = b["code"]

    n_clubs = 0
    async for club in db.clubs.find({}, {"name": 1, "ratingSum": 1, "ratingCount": 1}):
        n_clubs += 1
        ratings = [
            r["rating"] async for r in db.reviews.find({"clubId": club["_id"], "status": "visible"}, {"rating": 1})
        ]
        if club["ratingSum"] != sum(ratings) or club["ratingCount"] != len(ratings):
            problems.append(
                f"{club['name']}: rating {club['ratingSum']}/{club['ratingCount']}"
                f" != reviews {sum(ratings)}/{len(ratings)}"
            )
    print(f"checked {n_bookings} bookings, {len(charges) + len(refunds)} card ledger rows, {n_clubs} clubs")
    return problems


async def main() -> int:
    args = _parse()
    if args.db:
        os.environ["MONGODB_DB"] = args.db
    if args.uri:
        os.environ["MONGODB_URI"] = args.uri
    sys.path.insert(0, BACKEND)
    from app.db.client import close_client, get_db

    try:
        problems = await check(get_db())
    finally:
        await close_client()
    for p in problems:
        print("  FAIL " + p)
    print("integrity OK: ledger rebuild matches every booking" if not problems else f"{len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
