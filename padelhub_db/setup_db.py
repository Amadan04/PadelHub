"""Create PadelHub collections with $jsonSchema validators and all indexes (spec/04-data-model.md).

Idempotent: safe to run again after schema changes (validators are updated with collMod).

    cd backend
    uv run python ../padelhub_db/setup_db.py                 # uses MONGODB_URI / MONGODB_DB
    uv run python ../padelhub_db/setup_db.py --drop          # drop the database first (local only)
"""

import argparse
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.core.config import get_settings  # noqa: E402
from app.db.client import close_client, get_client  # noqa: E402
from app.db.schema import apply_schema  # noqa: E402


async def main(drop: bool) -> None:
    settings = get_settings()
    client = get_client()
    if drop:
        if settings.is_production:
            raise SystemExit("Refusing to drop the production database.")
        await client.drop_database(settings.mongodb_db)
        print(f"dropped database {settings.mongodb_db}")
    report = await apply_schema(client[settings.mongodb_db])
    total = sum(report.values())
    for name, count in report.items():
        print(f"  {name:<22} validator ok  indexes {count}")
    print(f"{len(report)} collections, {total} indexes ready in '{settings.mongodb_db}'")
    await close_client()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--drop", action="store_true", help="drop the database first (never in production)")
    asyncio.run(main(parser.parse_args().drop))
