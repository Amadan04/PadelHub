# Test coverage

Measured 15 Nov 2026 on commit `e17f816` (`main`). The first measurement (8 Nov, release branch: 192 backend tests at 89 %, 112 frontend tests at 70.0 % statements) is kept at the end for comparison.

| Suite | Command | Result | Target |
|---|---|---|---|
| Backend (unit + integration against a MongoDB replica set) | `cd backend && uv run pytest --cov=app` | **218 tests, all passed; 88.94 %** (run on MongoDB 8.0.34, 6 min 15 s; branch coverage included) | ≥ 60 % (`fail_under = 60`) |
| Frontend (Vitest + Testing Library, jsdom) | `cd frontend && pnpm coverage` | **124 tests in 30 files, all passed; 70.16 % statements**, 65.44 % branches, 62.26 % functions, 72.21 % lines | ≥ 40 % (enforced as a threshold in `vitest.config.ts`) |

- Backend: 218 tests in 30 files (7 unit, 19 integration, 4 top-level). The least-covered module is `app/cli.py` (the seed/setup/load-fixture commands), which is exercised by the E2E global setup and the k6 runs rather than by pytest. CI runs the same suite on MongoDB 7.0 (decision P-25).
- Frontend: 124 tests. The WebGL scene (`src/components/three/**`) is excluded from coverage, since jsdom has no WebGL. It is covered by the Playwright acceptance tests (AC1, AC3) on Chromium, Firefox and WebKit.
- End-to-end: 19 Playwright tests for the 12 acceptance criteria (spec/07) in `frontend/e2e/`, run on four projects (Chromium desktop and mobile, Firefox desktop, WebKit mobile): 76/76 on 9 Nov ([e2e.md](e2e.md)). They have not been re-run since the 11 Nov changes (PR #8).
- Concurrency: `tests/integration/test_booking_race.py` (pytest, runs in CI) and `backend/load/race.js` (k6, 50 simultaneous requests: exactly 1 × 201, 49 × 409 `SLOT_TAKEN`). Results are in `backend/load/README.md`.

## Earlier measurement (8 Nov 2026, release branch)

| Suite | Result |
|---|---|
| Backend | 192 tests, 89 % (4,687 statements, 386 missed) |
| Frontend | 112 tests, 70.0 % statements, 64.7 % branches, 61.7 % functions, 72.1 % lines |
