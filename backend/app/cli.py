"""Command line: `python -m app.cli <command>`.

python -m app.cli setup-db             validators + indexes (idempotent)
python -m app.cli seed --reset         demo dataset (D13); refuses in production unless --password is given
"""

import argparse
import asyncio
import os

from app.core.config import get_settings
from app.db.client import close_client, get_db
from app.db.schema import apply_schema
from app.seed import DEMO_PASSWORD, seed


async def _setup() -> None:
    report = await apply_schema(get_db())
    print(f"{len(report)} collections, {sum(report.values())} indexes ready")


async def _seed(reset: bool, password: str | None) -> None:
    settings = get_settings()
    if settings.is_production and not password:
        raise SystemExit("Production seeds need --password (or SEED_PASSWORD); the demo password is not allowed.")
    counts = await seed(reset=reset, password=password or DEMO_PASSWORD)
    print("seeded " + ", ".join(f"{k} {v}" for k, v in counts.items()))


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("setup-db", help="create collections, validators and indexes")
    p_seed = sub.add_parser("seed", help="load the demo dataset")
    p_seed.add_argument("--reset", action="store_true", help="empty every collection first")
    p_seed.add_argument("--password", default=os.environ.get("SEED_PASSWORD"), help="password for every seeded user")
    args = parser.parse_args(argv)

    async def run() -> None:
        try:
            if args.cmd == "setup-db":
                await _setup()
            else:
                await _seed(args.reset, args.password)
        finally:
            await close_client()

    asyncio.run(run())


if __name__ == "__main__":
    main()
