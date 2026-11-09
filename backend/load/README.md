# k6 load tests

Two scripts, run with the official k6 Docker image against the local stack (`docker compose up -d`).

| Script | What it proves | Pass criteria |
|---|---|---|
| `race.js` | 50 players book the same court and slot at the same instant (NFR04, BR-21) | exactly 1 × 201, 49 × 409 `SLOT_TAKEN`, 0 other |
| `load.js` | 50 concurrent players browsing search, club detail and availability (NFR01, NFR03) | p95 < 500 ms, errors < 1 % |

The API must run with rate limiting off, because every k6 request comes from one IP:

```bash
RATE_LIMIT_ENABLED=false docker compose up -d --build api
docker compose exec -T api python -m app.cli seed --reset
docker compose exec -T api python -m app.cli load-fixture --users 50 > backend/load/fixture.json

# Git Bash on Windows: prefix with MSYS_NO_PATHCONV=1 and use "$(pwd -W)"
docker run --rm -i -e BASE_URL=http://host.docker.internal:8000 \
  -v "$PWD/backend/load:/load" -w /load grafana/k6:0.57.0 run race.js
docker run --rm -i -e BASE_URL=http://host.docker.internal:8000 \
  -v "$PWD/backend/load:/load" -w /load grafana/k6:0.57.0 run --summary-export results/load-summary.json load.js

docker compose up -d api   # back to rate limits on
```

`load-fixture` creates 50 verified throwaway users, signs their access tokens (valid 15 minutes) and picks a
free future slot; it refuses to run in production.

## Last local run (8 Nov 2026, Docker Desktop on Windows 11)

- Release re-check (v1.0 code, after P6–P8): `race.js` again 1 × 201, 49 × 409 `SLOT_TAKEN`, 0 other, 0 server errors.

- `race.js`: `race_created` 1, `race_slot_taken` 49, `race_other` 0, no 5xx. All thresholds passed.
- `load.js`: 3,705 requests over 90 s, p95 112 ms, p90 71 ms, 0 % errors. All thresholds passed.

The pytest version of the race (`tests/integration/test_booking_race.py`) runs in CI on every push.
