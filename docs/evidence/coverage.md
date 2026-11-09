# Test coverage (P8)

Measured 8 Nov 2026 on the release branch.

| Suite | Command | Result | Target |
|---|---|---|---|
| Backend (unit + integration against a MongoDB replica set) | `cd backend && uv run pytest --cov=app` | **89 %** (4,687 statements, 386 missed; branch coverage included) | ≥ 60 % |
| Frontend (Vitest + Testing Library, jsdom) | `cd frontend && pnpm coverage` | **70.0 % statements**, 64.7 % branches, 61.7 % functions, 72.1 % lines | ≥ 40 % (enforced as a threshold in `vitest.config.ts`) |

- Backend: 192 tests. The least-covered module is `app/cli.py` (the seed/setup/load-fixture commands), which is exercised by the E2E global setup and the k6 runs rather than by pytest.
- Frontend: 112 tests. The WebGL scene (`src/components/three/**`) is excluded from coverage, since jsdom has no WebGL. It is covered by the Playwright acceptance tests (AC1, AC3) on Chromium, Firefox and WebKit.
- End-to-end: 12 acceptance criteria (spec/07) in `frontend/e2e/`, run on four Playwright projects (Chromium desktop and mobile, Firefox desktop, WebKit mobile).
- Concurrency: `tests/integration/test_booking_race.py` (pytest, runs in CI) and `backend/load/race.js` (k6, 50 simultaneous requests: exactly 1 × 201, 49 × 409 `SLOT_TAKEN`). Results are in `backend/load/README.md`.
