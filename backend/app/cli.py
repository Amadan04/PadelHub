"""Command line: `python -m app.cli <command>`.

python -m app.cli setup-db             validators + indexes + the app user's role (idempotent)
python -m app.cli seed --reset         demo dataset (D13); refuses in production unless --password is given
python -m app.cli seed --reset --dataset bahrain   real Bahraini clubs with photos (app/seed_bahrain.py)
"""

import argparse
import asyncio
import os

from app.core.config import get_settings
from app.db.client import close_client, get_client, get_db
from app.db.roles import ensure_app_role
from app.db.schema import apply_schema
from app.seed import DATASETS, DEMO_PASSWORD, seed


async def _setup() -> None:
    report = await apply_schema(get_db())
    print(f"{len(report)} collections, {sum(report.values())} indexes ready")
    print(await ensure_app_role(get_client(), get_settings().mongodb_db))


async def _seed(reset: bool, password: str | None, dataset: str) -> None:
    settings = get_settings()
    if settings.is_production and not password:
        raise SystemExit("Production seeds need --password (or SEED_PASSWORD); the demo password is not allowed.")
    counts = await seed(reset=reset, password=password or DEMO_PASSWORD, dataset=dataset)
    print("seeded " + ", ".join(f"{k} {v}" for k, v in counts.items()))


async def _load_fixture(users: int) -> None:
    """Users + tokens + a free future slot for backend/load/race.js (never in production)."""
    import json
    from datetime import timedelta

    from bson import ObjectId

    from app.core.security import create_access_token
    from app.core.time import iso_z, local_today, utcnow
    from app.db import collections as C
    from app.services.availability import club_matrix

    if get_settings().is_production:
        raise SystemExit("load-fixture is for local and CI databases only.")
    club = await C.clubs().find_one({"status": "approved"}, sort=[("name", 1)])
    if not club:
        raise SystemExit("No approved club. Run `python -m app.cli seed --reset` first.")
    target = None
    for offset in range(1, 8):
        m = await club_matrix(club, local_today() + timedelta(days=offset))
        for i, court in enumerate(m.courts):
            free = [s.slot.start for j, s in enumerate(m.slots) if m.cells[i][j].status == "free"]
            if free:
                target = (court, free[-1])
                break
        if target:
            break
    if not target:
        raise SystemExit("No free slot in the next week.")
    run = ObjectId()
    tokens = []
    docs = []
    for n in range(users):
        doc = {
            "_id": ObjectId(),
            "name": f"Load User {n + 1}",
            "username": f"load_{str(run)[-6:]}_{n}",
            "email": f"load+{run}-{n}@example.com",
            "emailVerified": True,
            "phone": f"+97330{n:06d}",
            "passwordHash": "!",
            "role": "player",
            "clubId": None,
            "status": "active",
            "failedLogins": 0,
            "lockUntil": None,
            "tokenVersion": 0,
            "prefs": {"emailNotifications": False, "reduceMotion": None},
            "createdAt": utcnow(),
            "updatedAt": None,
        }
        docs.append(doc)
        tokens.append(create_access_token(doc))
    await C.users().delete_many({"email": {"$regex": r"^load\+"}})
    await C.users().insert_many(docs)
    court, start = target
    print(
        json.dumps(
            {"courtId": str(court["_id"]), "slotStart": iso_z(start), "clubSlug": club["slug"], "tokens": tokens}
        )
    )


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("setup-db", help="create collections, validators and indexes")
    p_seed = sub.add_parser("seed", help="load the demo dataset")
    p_seed.add_argument("--reset", action="store_true", help="empty every collection first")
    p_seed.add_argument("--password", default=os.environ.get("SEED_PASSWORD"), help="password for every seeded user")
    p_seed.add_argument(
        "--dataset", choices=DATASETS, default="demo", help="demo: the design's story; bahrain: real Bahraini clubs"
    )
    p_load = sub.add_parser("load-fixture", help="users + tokens + a free slot for the k6 race test (JSON)")
    p_load.add_argument("--users", type=int, default=50)
    args = parser.parse_args(argv)

    async def run() -> None:
        try:
            if args.cmd == "setup-db":
                await _setup()
            elif args.cmd == "load-fixture":
                await _load_fixture(args.users)
            else:
                await _seed(args.reset, args.password, args.dataset)
        finally:
            await close_client()

    asyncio.run(run())


if __name__ == "__main__":
    main()
