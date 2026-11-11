# PadelHub

Multi-club padel court booking for Bahrain: players find a free court, book a fixed 90-minute slot, split the price with friends to the fils, and get alerted when a court frees up; club managers run their day and settings; operators approve clubs and moderate. One codebase for two AUBH courses: COSC 412 (Databases) and COSC 485 (Web Engineering).

- **Run it on your computer:** [`docs/getting-started.md`](docs/getting-started.md) · **Host it online:** [`docs/hosting-guide.md`](docs/hosting-guide.md)
- Build spec: [`spec/README.md`](spec/README.md) (decisions in [`spec/00-decisions.md`](spec/00-decisions.md) override everything)
- Requirements and database design: [`docs/03-requirements.md`](docs/03-requirements.md), [`docs/04-database-design.md`](docs/04-database-design.md)
- Traceability (requirement → code → test): [`spec/12-traceability.md`](spec/12-traceability.md)
- Problems hit and how they were solved: [`docs/challenges.md`](docs/challenges.md)
- Who owns which commit: [`docs/commit-ownership.md`](docs/commit-ownership.md)

## Stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite + TypeScript, Tailwind CSS v4, React Router 6 (data router), TanStack Query 5, React Hook Form + Zod, Radix primitives, framer-motion, three.js via React Three Fiber + drei |
| Backend | FastAPI (Python 3.12), Pydantic v2, PyMongo async driver, slowapi rate limits, bcrypt, PyJWT |
| Database | MongoDB 8 (replica set: multi-document transactions), JSON-schema validators, partial unique index as the double-booking guard |
| Email | SMTP (Mailpit locally, Gmail in production) |
| Hosting | Self-hosted with Docker: one image with the app and API, MongoDB replica set, Caddy (automatic HTTPS), hourly backups (`deploy/`). GitHub Actions: CI and image releases to GHCR |

## Tool versions (as built and tested)

| Tool | Version |
|---|---|
| Node.js | 22.20.0 |
| pnpm | 10.29.3 |
| Python | 3.12.13 (managed by uv 0.11.7) |
| Docker / Compose | 29.7.2 / v5.3.1 |
| Caddy | `caddy:2` image |
| MongoDB | 8.0 (`mongo:8.0` image) |
| Mailpit | `axllent/mailpit:latest` |
| k6 | `grafana/k6:0.57.0` image |
| React / React Router / TanStack Query | 18.3.1 / 6.30.6 / 5.107.1 |
| Vite / TypeScript / Tailwind | 8.3.6 / 5.9.3 / 4.3.5 |
| three / @react-three/fiber / drei | 0.173.0 / 8.18.0 / 9.122.0 |
| framer-motion | 14.10.1 |
| Vitest / Playwright / @axe-core/playwright | 5.1.0 / 1.65.0 / 4.14.0 |
| FastAPI / Pydantic / PyMongo / Uvicorn | 0.162.2 / 2.14.3 / 4.19.0 / 0.54.0 |
| pytest / mypy / ruff | 9.2.0 / 2.4.1 / 0.17.4 |

Exact dependency trees are locked in `frontend/pnpm-lock.yaml` and `backend/uv.lock`.

## Run it locally

Prerequisites: Docker Desktop, Node 22 with pnpm, and (for backend tests) uv.

```bash
# 1. Database (replica set), mail catcher and API
docker compose up -d --build
docker compose exec -T api python -m app.cli setup-db        # collections, validators, indexes
docker compose exec -T api python -m app.cli seed --reset    # demo clubs, users and bookings

# 2. Frontend (Vite dev server, proxies /api to the API on 127.0.0.1:8000)
cd frontend
pnpm install
pnpm dev                     # http://127.0.0.1:5173
```

- App: http://127.0.0.1:5173 · API docs: http://localhost:8000/api/docs · Mailpit (all outgoing email): http://localhost:8025
- Copy `.env.example` to `.env` only to override defaults. Real secrets are placeholders there; production values live in `deploy/.env` on the server (see Self-hosting).
- The test card is `4242 4242 4242 4242`, any future expiry, any CVC. `4000 0000 0000 0002` is declined. Payments are simulated (decision D1); no real money moves.

### Demo accounts

Every seeded account uses the password **`PadelHub2026`**.

| Role | Accounts |
|---|---|
| Player | `hussain@padelhub.bh`, `ali@padelhub.bh`, `fatima@padelhub.bh`, `yousif@padelhub.bh`, `maryam@padelhub.bh`, `noor@padelhub.bh`, `sayed@padelhub.bh`, `ahmed.k@padelhub.bh`, `sara.m@padelhub.bh`, `huda.r@padelhub.bh`, `omar.s@padelhub.bh`, `mohamed.b@padelhub.bh`, `reem.t@padelhub.bh`, `khalid.a@gmail.com` (has no-show history at Saar) |
| Club manager | `mariam@saarpadel.bh` (Saar Padel Club), `abbas@juffairsmash.bh`, `reem@amwajpadel.bh`, `jassim@riffarally.bh`, `dana@seefglass.bh`; pending clubs: `jaffar@sitrapadel.bh` (Sitra), `latifa@hamadcourts.bh` (Hamad Town) |
| Administrator | `ziyad@padelhub.bh` |

## Tests and checks

```bash
# Backend: format, lint, types, unit + integration tests (needs the compose MongoDB running)
cd backend
uv run ruff format --check . && uv run ruff check . && uv run mypy app
uv run pytest --cov=app --cov-report=term-missing

# Frontend: format, types, lint, unit tests with coverage, production build + bundle budgets
cd frontend
pnpm format:check && pnpm typecheck && pnpm lint --max-warnings 0
pnpm coverage
pnpm build && node scripts/check-bundle.mjs

# End-to-end (Playwright: Chromium desktop + mobile, Firefox, WebKit mobile)
# The API must run without rate limits; the suite reseeds the demo data first.
RATE_LIMIT_ENABLED=false docker compose up -d --build api
cd frontend && npx playwright install chromium firefox webkit
npx playwright test --project=chromium-desktop     # one project at a time on a laptop
npx playwright test --project=chromium-mobile
npx playwright test --project=firefox-desktop
npx playwright test --project=webkit-mobile
```

The 50-request booking race and the browse load test use k6; see [`backend/load/README.md`](backend/load/README.md). Evidence (axe and W3C validation, Lighthouse, coverage, reduced motion, security scans, the usability-test kit) is in [`docs/evidence/`](docs/evidence/).

## Self-hosting (production)

Everything runs from one folder, [`deploy/`](deploy/), on any Linux server with Docker (2 GB RAM is enough):

| Container | What it does |
|---|---|
| `app` | The production image ([`Dockerfile`](Dockerfile)): the built React app and the FastAPI API in one process, on one origin |
| `mongo` | MongoDB 8 as a single-node replica set (transactions) with access control; three users: admin, `padelhub_app` (readWrite on `padelhub`), `padelhub_backup` |
| `setup` | One-off on every start: collections, validators and indexes (`setup-db`, idempotent) with the admin user |
| `caddy` | HTTPS on ports 80/443 with an automatic Let's Encrypt certificate; gzip/zstd |
| `backup` | `mongodump` every hour into `deploy/backups/`, newest 168 kept |

MongoDB sits on the internal Docker network; the app is published on `127.0.0.1:8088` only, for a Cloudflare Tunnel on the same machine or for Caddy (`--profile caddy`, ports 80/443). After CI passes on `main`, [`deploy.yml`](.github/workflows/deploy.yml) deploys automatically through a self-hosted runner on the server (no inbound ports; [hosting guide](docs/hosting-guide.md#automatic-deployment)).

**First deploy**

1. Point a domain (or subdomain) at the server with a DNS A record, and open ports 80 and 443.
2. On the server: `git clone` the repo, then `cd deploy && cp .env.example .env`, and fill in `.env`:
   `DOMAIN`, `APP_BASE_URL`, the three Mongo passwords, `JWT_SECRET`, `CARD_TOKEN_SECRET` (each `openssl rand -hex 32`), and the Gmail SMTP user and app password.
3. `docker compose --profile caddy up -d --build` (without `--profile caddy` behind a Cloudflare Tunnel). The first start creates the database users and the schema; Caddy fetches the certificate.
4. Demo data for the course demo (uses the admin user, because it resets the schema too):
   `docker compose run --rm setup python -m app.cli seed --reset --password PadelHub2026`
5. Open `https://<your domain>`.

**Linux kernel check:** MongoDB 8.0+ won't start on kernels 6.19 to 7.0.13 (`uname -r`; MongoDB bug SERVER-121912). On such a kernel set `MONGO_IMAGE=mongo:7.0` in `.env`; PadelHub's tests pass on 7.0.

**Trial on one machine:** `DOMAIN=localhost`, `APP_BASE_URL=https://localhost`; the browser warns about Caddy's local certificate. If ports 80/443 are taken, set `HTTP_PORT` / `HTTPS_PORT` and add the port to `APP_BASE_URL`.

**Updates:** `git pull && docker compose up -d --build`. Or use a published image: pushing a `v*` tag runs [`release.yml`](.github/workflows/release.yml), which publishes `ghcr.io/amadan04/padelhub:<tag>`; set `PADELHUB_IMAGE` to it in `.env`, then `docker compose pull && docker compose up -d` (a private package needs `docker login ghcr.io` once).

**Backups:** archives land in `deploy/backups/` on the server. Copy them off the machine encrypted, e.g. `age -r <public key> < file > file.age`, then upload anywhere. Restore drill: `padelhub_db/restore.sh` (see [`docs/evidence/restore-drill.md`](docs/evidence/restore-drill.md)).

**Logs and status:** `docker compose ps`, `docker compose logs -f app`.

**End-to-end tests against the self-hosted stack** (local trial, started with `RATE_LIMIT_ENABLED=false`):

```bash
cd frontend
E2E_BASE_URL=https://localhost E2E_IGNORE_HTTPS_ERRORS=1 E2E_RESEED_CMD="docker compose -f deploy/compose.yaml run --rm -T setup python -m app.cli seed --reset --password PadelHub2026" pnpm e2e --project=chromium-desktop
```

## Maintenance notes

- **The API container has no source mount.** After any backend change run `docker compose up -d --build api` (add `RATE_LIMIT_ENABLED=false` for E2E or k6), or the browser keeps talking to the old code.
- **Demo data:** `docker compose exec -T api python -m app.cli seed --reset` restores the seed (E2E does this before each run). Never point it at production; the command refuses when `ENV=production`.
- **Schema changes:** validators and indexes live in `backend/app/db/schema.py`; rerun `setup-db` (idempotent) after changing them. New fields need adding to the validator, or inserts fail with "Document failed validation".
- **Background jobs** (auto-complete, payment reminders, invite expiry, waitlist close, review prompts) run in the API process every `JOBS_INTERVAL_SECONDS`, and also lazily on `GET /bookings` and the unread-count poll. They are idempotent (conditional updates), so several API instances are safe.
- **Retention:** TTL indexes remove audit entries after 1 year, notifications after 180 days and sessions/tokens/idempotency keys when they expire.
- **Backups:** the `backup` container in `deploy/compose.yaml` dumps hourly and keeps 7 days; the restore drill is in [`docs/evidence/restore-drill.md`](docs/evidence/restore-drill.md).
- **Dependencies:** `pnpm audit` and `uv run pip-audit` before each release; Dependabot is configured for npm, pip, Actions and the Docker base images. Keep the 3D bundle under its budget (`scripts/check-bundle.mjs`: 170 KB initial, 300 KB 3D, gzip).
- **Secrets:** rotate `JWT_SECRET` to sign everyone out; rotate `CARD_TOKEN_SECRET` only when no checkout is in flight (card tokens live 10 minutes).
- **Times and money:** store UTC, show Asia/Bahrain; money is integer fils in code and Decimal128 in MongoDB. Never use floats for BHD.

## Team

Abdulla Madan, Ziyad Alhajri, Hussain Humood (AUBH). Ownership per commit is recorded in [`docs/commit-ownership.md`](docs/commit-ownership.md).
