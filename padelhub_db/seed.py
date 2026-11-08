"""Load the seed v2 demo dataset (spec/04-data-model.md, decision D13).

    cd backend
    uv run python ../padelhub_db/seed.py --reset        # same as: uv run python -m app.cli seed --reset

Demo logins (password PadelHub2026): hussain@padelhub.bh (player), mariam@saarpadel.bh (Saar manager),
ziyad@padelhub.bh (admin). Set SEED_PASSWORD or pass --password for any shared environment.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.cli import main  # noqa: E402

if __name__ == "__main__":
    main(["seed", *sys.argv[1:]])
