# PadelHub

**Book a padel court in Bahrain in seconds, split the cost with your friends, and never get double-booked.**

PadelHub is a web app for padel clubs in Bahrain. Players find a free court across all clubs, book a fixed 90-minute slot, invite friends and split the price to the fils, and get an alert when a full court frees up. Club managers run their day, their courts and their prices. Administrators approve new clubs and see an audit log of every important action.

**Live site: https://padelhub.devziyad.top** · API docs: [`/api/docs`](https://padelhub.devziyad.top/api/docs) · health check: [`/api/v1/health`](https://padelhub.devziyad.top/api/v1/health)

<p align="center">
  <img src="docs/images/04-play-mobile.png" alt="Find a court: clubs with free courts tonight" width="19%">
  <img src="docs/images/07-slot-selected-mobile.png" alt="Club page with the 3D court picker" width="19%">
  <img src="docs/images/08-checkout-invites-cost-split-mobile.png" alt="Invite friends and split the cost" width="19%">
  <img src="docs/images/10-booking-confirmed-mobile.png" alt="Booking confirmed with a share code" width="19%">
</p>
<p align="center">
  <img src="docs/images/20-manager-daily-schedule.png" alt="Club manager: today's courts and bookings" width="48%">
  <img src="docs/images/31-admin-audit.png" alt="Administrator: audit log" width="48%">
</p>

## Team and courses

| Member | Student ID | Main areas |
|---|---|---|
| Abdulla Madan | S2400025 | Data model and indexes, booking transaction, payments, invites and cost split, cancellations and waitlist, CI/CD and self-hosting |
| Ziyad Alhajri | F2300078 | Search and availability, club page, manager Today, reports and club settings, concurrency and k6 load tests, the production server |
| Hussain Humood | F2300100 | Login and security, design system and 3D court, notifications, reviews, admin console, backup and restore scripts, end-to-end tests |

Every commit is authored by the member who did it, so each person's work is visible in the Git history.

One codebase, submitted to two courses at the American University of Bahrain (Fall 2026):

| Course | Focus |
|---|---|
| **COSC 412** Implementation of Database Systems | MongoDB schema, indexes, transactions, security, backup and recovery |
| **COSC 485** Web Engineering | Requirements, UI/UX, frontend and backend, testing, deployment |

## What it does

| Role | Can do |
|---|---|
| **Player** | Search clubs by area and time, pick a slot on a 3D court, invite up to 3 friends, pay a share (simulated card) or pay at the club, cancel with a refund before the deadline, join a waitlist, get in-app and email alerts, review clubs |
| **Club manager** | See today's courts live, add walk-ins and check players in, set courts, opening hours, slot times and price bands, close courts for maintenance, weekly reports with CSV export |
| **Administrator** | Approve or reject new clubs, suspend accounts, moderate reviews, read the audit log |

How the database keeps it safe: a unique index on `{courtId, slotStart}` for confirmed bookings means two players can never hold the same court at the same time, even when 50 try at once (tested: exactly 1 succeeds). Every booking, payment and cancellation runs in one MongoDB transaction, so it happens completely or not at all.

## Quick start

You need [Docker Desktop](https://docs.docker.com/get-started/get-docker/), [Node.js 22](https://nodejs.org/en/download) and [pnpm](https://pnpm.io/installation). Then:

```bash
git clone https://github.com/Amadan04/PadelHub.git && cd PadelHub
docker compose up -d --build                                  # MongoDB (replica set), Mailpit, API
docker compose exec -T api python -m app.cli setup-db         # collections, validators, indexes
docker compose exec -T api python -m app.cli seed --reset     # demo clubs, users and bookings
docker compose exec -T api python -m app.cli seed --reset --dataset bahrain   # or: 12 real Bahraini clubs with photos
cd frontend && pnpm install && pnpm dev                       # open http://127.0.0.1:5173
```

Log in with `hussain@padelhub.bh` / `PadelHub2026` (player), `mariam@saarpadel.bh` (club manager) or `ziyad@padelhub.bh` (administrator); all demo accounts use the same local password. The test card is `4242 4242 4242 4242`. Full steps, without Docker too, are in [section 4](#4-install-and-run-locally-with-docker-recommended).

## Contents

1. [What's in the repository](#1-whats-in-the-repository)
2. [Architecture](#2-architecture)
3. [Tools and versions](#3-tools-and-versions)
4. [Install and run locally with Docker (recommended)](#4-install-and-run-locally-with-docker-recommended)
5. [Install and run locally without Docker](#5-install-and-run-locally-without-docker)
6. [Demo accounts and test cards](#6-demo-accounts-and-test-cards)
7. [Running the tests](#7-running-the-tests)
8. [Deployment (production)](#8-deployment-production)
9. [Maintenance](#9-maintenance)
10. [Documentation map](#10-documentation-map)

## 1. What's in the repository

| Folder | What it holds |
|---|---|
| `frontend/` | React 18 + Vite + TypeScript single-page app (Tailwind CSS v4, React Router 6, TanStack Query 5, React Hook Form + Zod, Radix, framer-motion, three.js via React Three Fiber). Vitest unit tests in `src/`, Playwright acceptance tests in `e2e/` |
| `backend/` | FastAPI (Python 3.12) REST API under `/api/v1`: Pydantic v2, PyMongo async, slowapi, bcrypt, PyJWT. Pytest suites in `tests/`, k6 scripts in `load/` |
| `backend/app/db/schema.py` | The MongoDB schema: 14 collections with strict `$jsonSchema` validators and 34 indexes, applied by `python -m app.cli setup-db` |
| `padelhub_db/` | Database scripts: `setup_db.py` and `seed.py` (wrappers around the app's CLI), `check_integrity.py` (ledger and invariant checks), `backup.sh` and `restore.sh` (backup and restore drill); `evidence/` holds the scripts that measure concurrency, RBAC, injection, backup/restore and scale; `demo/` holds the live database demo (mongosh CRUD and validator queries, race retries, version conflict, restore drill) |
| `deploy/` | The production stack: `compose.yaml` (app, MongoDB replica set, setup, hourly backup, optional Caddy), `.env.example`, MongoDB entrypoint and backup loop |
| `Dockerfile` | The production image: builds the frontend, then serves it and the API from one FastAPI process |
| `docker-compose.yml` | The local development stack (MongoDB replica set, Mailpit, API) |
| `.env.example` | Every setting with a safe local default (see [Configure](#configure)); real secrets are never committed |
| `.github/workflows/` | `ci.yml` (tests, image smoke test, secret scan), `deploy.yml` (automatic deployment), `release.yml` (image to GHCR on `v*` tags) |
| `spec/` | Build spec: architecture, business rules, data model, API, screens, security, testing, decision log, traceability |
| `docs/` | Requirements, database design, guides, challenges, test and quality evidence |

## 2. Architecture

```
                         production (https://padelhub.devziyad.top)
Browser ──HTTPS──▶ Cloudflare edge ──▶ Cloudflare Tunnel ──▶ cloudflared on the server (outbound-only)
                   (TLS ends here)                                │ http://127.0.0.1:8088
                                                                   ▼
                     ┌──────────────── deploy/compose.yaml (project padelhub-prod) ───────────────┐
                     │  app: FastAPI serves the built React app + /api/v1 (one origin)            │
                     │   │                                                                        │
                     │   ▼ internal Docker network only                                           │
                     │  mongo: MongoDB 8 single-node replica set, keyFile auth, 3 users ◀── backup│
                     │  setup: one-off schema + indexes on every start     (hourly mongodump)     │
                     └────────────────────────────────────────────────────────────────────────────┘
                     app ──SMTP 587 STARTTLS──▶ Brevo relay (transactional email)
```

- **One origin.** The API process serves the built SPA, so the refresh-token cookie stays first-party and CORS is off in production.
- **No inbound ports.** `cloudflared` on the server connects out to Cloudflare; the app is published on `127.0.0.1:8088` only. MongoDB has no published port at all.
- **Transactions.** Bookings, payments, cancellations, invitations, settings and admin actions run in multi-document transactions on the replica set. The unique partial index `{courtId, slotStart}` where `status: "confirmed"` is the double-booking guard.
- **Locally**, `docker-compose.yml` runs MongoDB (replica set), Mailpit and the API, and the Vite dev server runs on your machine.

Details: [`spec/02-architecture.md`](spec/02-architecture.md), [`docs/04-database-design.md`](docs/04-database-design.md), [`docs/hosting-guide.md`](docs/hosting-guide.md).

## 3. Tools and versions

Versions the project was built and tested with. Exact dependency trees are locked in `frontend/pnpm-lock.yaml` and `backend/uv.lock`; you don't install the libraries by hand (`pnpm install` and `uv sync` do it).

**Install these yourself**

| Tool | Version | Needed for | Download |
|---|---|---|---|
| Git | any recent | getting the code | https://git-scm.com/downloads |
| Docker Desktop (Docker Engine + Compose) | Docker 29.7.2, Compose v5.3.1 (any Docker 27+ with Compose v2 works) | the database, mail catcher and API (section 4), production | https://docs.docker.com/get-started/get-docker/ |
| Node.js | 22 (22.12 or newer; built with 22.20.0) | the frontend | https://nodejs.org/en/download |
| pnpm | 10.29.3 (pinned in `frontend/package.json`) | frontend packages | https://pnpm.io/installation (or `corepack enable`) |
| Python | 3.12 (built with 3.12.13) | the backend without Docker, backend tests | https://www.python.org/downloads/ |
| uv | 0.11.7 (image uses 0.11) | Python packages and running the backend | https://docs.astral.sh/uv/getting-started/installation/ |
| MongoDB Community Server | 8.0 (dev container 8.0.34; CI uses 7.0, see P-25) | only when running without Docker | https://www.mongodb.com/try/download/community |
| MongoDB Shell and Database Tools (mongosh, mongodump, mongorestore) | bundled in the `mongo:8.0` image | without Docker; backups and restores | https://www.mongodb.com/try/download/shell · https://www.mongodb.com/try/download/database-tools |
| Mailpit (optional) | latest (`axllent/mailpit:latest`) | catching email locally | https://mailpit.axllent.org/docs/install/ |
| k6 (optional) | 0.57.0 (`grafana/k6:0.57.0` image) | load and race tests | https://grafana.com/docs/k6/latest/set-up/install-k6/ |

**Production only**

| Tool | Version | Download |
|---|---|---|
| cloudflared (Cloudflare Tunnel) | installed on the server, not pinned in the repo | https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/ |
| GitHub Actions self-hosted runner | current release from the repo's "New self-hosted runner" page | https://github.com/actions/runner/releases |
| Caddy (alternative to the tunnel) | `caddy:2` image | https://caddyserver.com/download |
| Brevo SMTP relay | hosted service (`smtp-relay.brevo.com:587`) | https://www.brevo.com/ |

**Main libraries (installed from the lockfiles)**

| Library | Version | Docs |
|---|---|---|
| React / React DOM | 18.3.1 | https://react.dev/ |
| React Router | 6.30.6 | https://reactrouter.com/ |
| Vite | 8.3.6 | https://vite.dev/ |
| TypeScript | 5.9.3 | https://www.typescriptlang.org/download |
| Tailwind CSS | 4.3.5 | https://tailwindcss.com/docs/installation |
| TanStack Query | 5.107.1 | https://tanstack.com/query |
| React Hook Form / Zod | 7.91.0 / 4.6.7 | https://react-hook-form.com/ · https://zod.dev/ |
| framer-motion | 14.10.1 | https://motion.dev/ |
| three / @react-three/fiber / @react-three/drei | 0.173.0 / 8.18.0 / 9.122.0 | https://threejs.org/ · https://r3f.docs.pmnd.rs/ |
| Vitest (+ coverage-v8) | 5.1.0 | https://vitest.dev/ |
| Playwright / @axe-core/playwright | 1.65.0 / 4.14.0 | https://playwright.dev/docs/intro |
| ESLint / Prettier | 9.39.5 / 3.9.10 | https://eslint.org/ · https://prettier.io/ |
| FastAPI / Starlette / Uvicorn | 0.162.2 / 1.10.0 / 0.54.0 | https://fastapi.tiangolo.com/ · https://www.uvicorn.org/ |
| Pydantic / pydantic-settings | 2.14.3 / 2.16.2 | https://docs.pydantic.dev/ |
| PyMongo (async API) | 4.19.0 | https://pymongo.readthedocs.io/ |
| bcrypt / PyJWT / slowapi | 5.0.0 / 2.15.1 / 0.1.10 | https://pypi.org/project/bcrypt/ · https://pyjwt.readthedocs.io/ · https://pypi.org/project/slowapi/ |
| pytest / pytest-cov / hypothesis | 9.2.0 / 7.1.0 / 6.170.15 | https://docs.pytest.org/ |
| ruff / mypy | 0.17.4 / 2.4.1 | https://docs.astral.sh/ruff/ · https://mypy-lang.org/ |

Docker base images: `node:22-bookworm-slim` (frontend build stage), `python:3.12-slim` (runtime), `ghcr.io/astral-sh/uv:0.11`, `mongo:8.0`, `caddy:2`, `axllent/mailpit:latest`.

## 4. Install and run locally with Docker (recommended)

About 15 minutes the first time. A longer walkthrough with troubleshooting is in [`docs/getting-started.md`](docs/getting-started.md).

**Step 1. Install** Git, Docker Desktop, Node.js 22 and pnpm (section 3). Start Docker Desktop and wait until it is running; give it at least 4 GB of memory if you'll run the browser tests.

**Step 2. Get the code**, either way:

- **Clone:**

  ```bash
  git clone https://github.com/Amadan04/PadelHub.git
  cd PadelHub
  ```

- **From the submitted zip:** unzip it and open a terminal in the folder that holds this README (it contains `docker-compose.yml`, `backend/` and `frontend/`). On Windows, right-click the zip → Extract All, then use Git Bash or PowerShell in that folder:

  ```bash
  unzip <submitted-zip-name>.zip -d PadelHub     # or your file manager's "Extract"
  cd PadelHub/code                   # the code/ folder, which holds docker-compose.yml
  ```

  Every following step is the same. The zip has no `.git` folder, so `git` commands and the GitHub Actions workflows don't apply, and nothing else changes.

> **Database security in this local stack:** the development MongoDB in `docker-compose.yml` runs **without authentication**, so the scripts and tests can connect without passwords. Its port 27017 (like Mailpit and the API) is published on `127.0.0.1` only, so other machines on your network can't reach it; keep it that way and use the stack only on your own computer. The production stack in `deploy/` turns access control on (replica-set key file, a root user used only by `setup`, the least-privilege `padelhubApp` user for the API and a backup-only user; `deploy/mongo/init.js`, spec/09) and publishes no database port.

**Step 3. Start the database, mail catcher and API.**

```bash
docker compose up -d --build
docker compose ps            # mongo (healthy), mailpit, api should be up
```

| Container | What it is | Address |
|---|---|---|
| `mongo` | MongoDB 8, single-node replica set `rs0` (needed for transactions) | `127.0.0.1:27017` |
| `mailpit` | Catches every email the app sends | http://127.0.0.1:8025 |
| `api` | FastAPI backend | http://127.0.0.1:8000/api/docs |

No `.env` is needed for local runs; copy `.env.example` to `.env` only to override defaults (see [Configure](#configure)).

**Step 4. Create the schema and load the demo data.**

```bash
docker compose exec -T api python -m app.cli setup-db       # collections, validators, indexes (idempotent)
docker compose exec -T api python -m app.cli seed --reset   # wipes and loads the demo clubs, users, bookings
```

**Step 5. Start the frontend.**

```bash
cd frontend
pnpm install
pnpm dev                     # http://127.0.0.1:5173, proxies /api to 127.0.0.1:8000
```

**Step 6. Open http://127.0.0.1:5173** and log in with a demo account (section 6). Emails (verification links, invitations, reminders) appear in Mailpit at http://127.0.0.1:8025.

**Stop / start again:** `docker compose stop` (and Ctrl+C in the `pnpm dev` window); later `docker compose up -d` and `pnpm dev`. Remove everything including data: `docker compose down -v`.

> **The API container has no source mount.** After changing backend code run `docker compose up -d --build api`, or the browser keeps talking to the old code.

> **Linux kernel 6.19 to 7.0.13:** MongoDB 8.0 refuses to start (MongoDB bug SERVER-121912). Use `MONGO_IMAGE=mongo:7.0 docker compose up -d`; every test passes on 7.0.

### Configure

All settings come from environment variables; [`.env.example`](.env.example) lists every one with a safe local default. Copy it to `.env` (Docker) or `backend/.env` (without Docker) only when you want to change something.

| Setting | Default | What it does |
|---|---|---|
| `MONGODB_URI`, `MONGODB_DB` | `mongodb://127.0.0.1:27017/?directConnection=true`, `padelhub` | Where the database is. It must be a replica set (transactions) |
| `JWT_SECRET`, `CARD_TOKEN_SECRET` | placeholders | Signing keys; in production each is a fresh `openssl rand -hex 32` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_STARTTLS`, `MAIL_FROM` | Mailpit on `localhost:1025` | Outgoing email |
| `APP_BASE_URL` | `http://localhost:5173` | Public address used in emails, share links and calendar files |
| `DEMO_MODE`, `VITE_DEMO_MODE` | `true` | One-click demo logins and the test-card hint; set both to `false` for a real launch |
| `RATE_LIMIT_ENABLED` | `true` | Set `false` only for load and end-to-end test runs |

Production settings (database users, backups, Cloudflare client IP) are in [`deploy/.env.example`](deploy/.env.example) and section 8. `.env` files are git-ignored and the CI secret scan (gitleaks) fails on any committed key.

### Run the production stack on your machine (optional)

To try the same containers that run in production, see section 8 ("Trial on one machine").

## 5. Install and run locally without Docker

Use this when Docker isn't available. You need Python 3.12, uv, Node.js 22, pnpm and MongoDB Community Server 8.0 with mongosh (section 3).

**Step 1. MongoDB as a single-node replica set** (transactions need a replica set):

```bash
mkdir -p ~/padelhub-mongo
mongod --replSet rs0 --dbpath ~/padelhub-mongo --port 27017 --bind_ip 127.0.0.1
# in a second terminal, once:
mongosh --eval "rs.initiate({_id: 'rs0', members: [{_id: 0, host: 'localhost:27017'}]})"
```

On Windows use a folder such as `C:\padelhub-mongo` for `--dbpath`, or stop the MongoDB Windows service and add `replication: { replSetName: rs0 }` to `mongod.cfg`.

**Step 2. Backend.**

```bash
cd backend
cp ../.env.example .env      # the defaults point at mongodb://127.0.0.1:27017 and an SMTP catcher on :1025
uv sync                      # creates .venv with Python 3.12 and the locked packages
uv run python -m app.cli setup-db
uv run python -m app.cli seed --reset
uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The API reads `backend/.env` (the file in the folder you start it from). Email: run Mailpit (`mailpit`, SMTP on 1025, UI on http://localhost:8025) or leave it off; without an SMTP server, emails are logged as failed and the in-app notifications still work.

**Step 3. Frontend** (same as with Docker):

```bash
cd frontend
pnpm install
pnpm dev                     # http://127.0.0.1:5173
```

## 6. Demo accounts and test cards

`seed --reset` creates these accounts. Every one uses the password **`PadelHub2026`** locally (production seeds refuse to run without an explicit `--password`, decision P-05). In demo mode (`DEMO_MODE` / `VITE_DEMO_MODE=true`, on for the course demo, including the live site) the login page has one-click demo buttons.

| Role | Accounts |
|---|---|
| Player | `hussain@padelhub.bh` (main demo player), `noor@padelhub.bh`, `ali@padelhub.bh`, `fatima@padelhub.bh`, `yousif@padelhub.bh`, `maryam@padelhub.bh`, `sayed@padelhub.bh`, `ahmed.k@padelhub.bh`, `sara.m@padelhub.bh`, `huda.r@padelhub.bh`, `omar.s@padelhub.bh`, `mohamed.b@padelhub.bh`, `reem.t@padelhub.bh`, `khalid.a@gmail.com` (no-show history at Saar) |
| Club manager | `mariam@saarpadel.bh` (Saar Padel Club), `abbas@juffairsmash.bh`, `reem@amwajpadel.bh`, `jassim@riffarally.bh`, `dana@seefglass.bh`; pending clubs: `jaffar@sitrapadel.bh` (Sitra), `latifa@hamadcourts.bh` (Hamad Town) |
| Administrator | `ziyad@padelhub.bh` |

Payments are simulated (decision D1); no real money moves. Test card **`4242 4242 4242 4242`**, any future expiry, any CVC, is approved. Every other card, e.g. `4000 0000 0000 0002`, is declined.

## 7. Running the tests

Backend tests need a MongoDB replica set on `localhost:27017` (the Docker stack from section 4, or the one from section 5). They use a separate `padelhub_test` database.

| Suite | Command | Last result (16 Nov 2026, release 1.1) |
|---|---|---|
| Backend: format, lint, types | `cd backend && uv run ruff format --check . && uv run ruff check . && uv run mypy app` | clean |
| Backend: unit + integration (pytest) | `cd backend && uv run pytest --cov=app --cov-report=term-missing` | 247 passed, coverage 89 % (CI fails below 60 %) |
| Frontend: format, types, lint | `cd frontend && pnpm format:check && pnpm typecheck && pnpm lint --max-warnings 0` | clean |
| Frontend: unit (Vitest) | `cd frontend && pnpm coverage` (or `pnpm test` without coverage) | 129 passed in 30 files (threshold 40 % statements) |
| Frontend: production build + bundle budget | `cd frontend && pnpm build && node scripts/check-bundle.mjs` | within budget (170 KB initial, 300 KB 3D, gzip) |
| End-to-end (Playwright + axe) | see below | 19 tests × 5 browsers (4 projects + Microsoft Edge), 95/95 |
| Booking race + load (k6) | see [`backend/load/README.md`](backend/load/README.md) | race: 1 × 201, 49 × 409; load: p95 112 ms at 50 users (8 Nov) |

**End-to-end tests** (12 acceptance criteria from `spec/07`, in `frontend/e2e/`). The API must run without rate limits, and the suite reseeds the demo data before it starts:

```bash
RATE_LIMIT_ENABLED=false docker compose up -d --build api
cd frontend
npx playwright install chromium firefox webkit       # once
npx playwright test --project=chromium-desktop       # one project at a time on a laptop
npx playwright test --project=chromium-mobile
npx playwright test --project=firefox-desktop
npx playwright test --project=webkit-mobile
cd .. && docker compose up -d api                    # rate limits back on
```

**In CI** (`.github/workflows/ci.yml`), every pull request and push runs the backend job (lint, types, tests on MongoDB 7.0), the frontend job (lint, types, tests, build), a production-image smoke test and a gitleaks secret scan. The E2E job runs only when started by hand (Actions → CI → Run workflow; decision P-30).

Quality checks on the live site (release 1.1): Lighthouse 91–93 on phones and 99–100 on desktop with accessibility 100, axe 0 violations, W3C HTML validator 0 errors. Evidence (coverage, accessibility and W3C validation, Lighthouse, E2E, security scans, restore drill, usability kit) is in [`docs/evidence/`](docs/evidence/).

**Re-running the evidence scripts** (`padelhub_db/evidence/`). They run against the **local** Docker stack from section 4 only (they refuse any other address), after `setup-db` and `seed --reset`. Run them from the repository root; each prints the table that went into the course reports.

| Evidence | Command | Needs |
|---|---|---|
| Concurrency and transactions (50 parallel bookings of one slot, idempotent replay) | `docker compose exec -T api python -m app.cli load-fixture --users 50 > fixture.json` then `cd backend && uv run python ../padelhub_db/evidence/concurrency.py ../fixture.json` | API with `RATE_LIMIT_ENABLED=false` (see E2E above) |
| RBAC matrix (every role × representative endpoints → HTTP status) | `cd backend && uv run python ../padelhub_db/evidence/rbac_matrix.py` | API with `RATE_LIMIT_ENABLED=false` |
| Route policies (every API route and its declared access rule) | `cd backend && ENV=test PYTHONPATH=. uv run python ../padelhub_db/evidence/route_policies.py` | nothing running |
| Injection and input validation | `cd backend && uv run python ../padelhub_db/evidence/injection.py` | API with `RATE_LIMIT_ENABLED=false` |
| Auth security (lockout, rate limits, refresh reuse) | `cd backend && uv run python ../padelhub_db/evidence/auth_security.py` | API with rate limits **on** (`docker compose up -d api`) |
| Backup and restore drill (dump, drop `reviews`, restore one collection, verify indexes, validator and invariants) | `bash padelhub_db/evidence/backup_restore_drill.sh` | the `mongo` container |
| Default rate limit (an undecorated route: 120 × 200, then 429 with `Retry-After`) | `cd backend && uv run python ../padelhub_db/evidence/rate_limit_default.py` | API with rate limits **on** |
| Database facts (collections, validators, indexes, `explain()`, counts, sample booking) | `docker cp padelhub_db/evidence/db_evidence.js padelhub-mongo-1:/tmp/ && docker compose exec -T mongo mongosh --quiet padelhub --file /tmp/db_evidence.js` | the `mongo` container |
| Production-style database checks (users and roles, `padelhubApp` refused drop/dropIndex/collMod, `--noscripting`) | `docker exec -i <project>-mongo-1 bash -s < padelhub_db/evidence/db_prod_evidence.sh` | a throwaway stack from `deploy/compose.yaml` with random secrets (see the script header) |
| Encrypted backup and one-collection restore on that stack | `bash padelhub_db/evidence/backup_restore_prod.sh` with `DC`, `ENV_FILE` and `BACKUP_DIR` set (see the script header) | the same throwaway stack |
| Scale and warehouse measurements (COSC 412 report §10) | `mongosh` scripts in `padelhub_db/evidence/` (`stats.js`, `scale.js`, `dw.js`, `dw2.js`); run on a throwaway database only, they replace its bookings | a throwaway MongoDB |

`BASE_URL` (default `http://localhost:8000`) and `MONGO_URI` (default `mongodb://localhost:27017/?directConnection=true`) override the addresses. They change data: run `docker compose exec -T api python -m app.cli seed --reset` afterwards for a clean demo.

## 8. Deployment (production)

The live site **https://padelhub.devziyad.top** is self-hosted on a team server (decision T17). Step-by-step server setup: [`docs/hosting-guide.md`](docs/hosting-guide.md).

### How the live site is set up

| Part | What runs | Where |
|---|---|---|
| Public entry and TLS | Cloudflare (DNS for `devziyad.top`, HTTPS certificate, sets `CF-Connecting-IP`) | Cloudflare |
| Tunnel | `cloudflared`, installed on the server, connects **out** to Cloudflare and forwards to `http://127.0.0.1:8088`. No inbound ports are open | server host |
| App stack | `deploy/compose.yaml` (project `padelhub-prod`): `app`, `mongo`, `setup`, `backup` | `/home/ziyad/padelhub-deploy/deploy` |
| Secrets | `deploy/.env` (git-ignored, `chmod 600`), never stored in GitHub | server only |
| Email | Brevo SMTP relay: `SMTP_HOST=smtp-relay.brevo.com`, `SMTP_PORT=587`, `SMTP_STARTTLS=true` | `deploy/.env` |
| Client IP | `CLIENT_IP_HEADER=CF-Connecting-IP` so rate limits see each visitor (P-28) | `deploy/.env` |
| Auto-deploy | a self-hosted GitHub Actions runner (label `padelhub-deploy`) runs [`deploy.yml`](.github/workflows/deploy.yml) | server, as user `ziyad` |

### Automatic deployment

1. A change is merged to `main` through a pull request.
2. CI runs. When it succeeds for that push, the **Deploy** workflow starts on the self-hosted runner (the runner polls GitHub, so the server needs no open port).
3. The workflow checks that the commit is on `main`, checks it out in the deploy clone (only tracked files change; `deploy/.env` and `deploy/backups/` are never touched), tags the running image `padelhub:previous`, validates the compose file and runs `docker compose up -d --build`. The `setup` service applies validators and indexes before `app` starts.
4. It waits up to 2 minutes for `app` to be healthy and calls `/api/v1/health`.
5. On failure it prints the last 100 log lines of `app` and `setup`, restores the previous image and commit, and marks the run failed. The site keeps running the previous version.

Redeploy by hand: GitHub → Actions → Deploy → Run workflow (branch `main`).

### First deploy on a new server (summary)

1. Linux server with Docker (2 GB RAM, 20 GB disk). Check `uname -r`: on kernels 6.19 to 7.0.13 set `MONGO_IMAGE=mongo:7.0`.
2. `git clone https://github.com/Amadan04/PadelHub.git /home/ziyad/padelhub-deploy && cd /home/ziyad/padelhub-deploy/deploy`
3. `cp .env.example .env`, then fill in: `DOMAIN`, `APP_BASE_URL`, `MONGO_ROOT_PASSWORD`, `MONGO_APP_PASSWORD`, `MONGO_BACKUP_PASSWORD`, `JWT_SECRET`, `CARD_TOKEN_SECRET` (each a fresh `openssl rand -hex 32`), the Brevo `SMTP_*` values and `MAIL_FROM`, `CLIENT_IP_HEADER=CF-Connecting-IP`. Then `chmod 600 .env`.
4. `docker compose up -d --build`. Check `docker compose ps`: `mongo` and `app` healthy, `backup` running, `setup` exited (0). The app answers on `http://127.0.0.1:8088` on the server only.
5. Cloudflare Tunnel: in the Cloudflare dashboard (Zero Trust → Networks → Tunnels) create a tunnel, install `cloudflared` on the server with the command shown there, and add a public hostname (e.g. `padelhub.devziyad.top`) pointing at `http://127.0.0.1:8088`.
6. Demo data for the course: `docker compose run --rm setup python -m app.cli seed --reset --password PadelHub2026` (runs as the admin user because it resets the schema too; never after real users sign up).
7. Register the self-hosted runner (hosting guide, "One-time setup on the server") so later merges deploy themselves.
8. Check: `curl -s https://<domain>/api/v1/health` prints `{"status":"ok"}`.

### Alternative: Caddy with public ports 80/443

Without Cloudflare, point a DNS A record at the server, open ports 80 and 443, leave `CLIENT_IP_HEADER` empty and start the stack with the Caddy profile. Caddy fetches and renews a Let's Encrypt certificate:

```bash
docker compose --profile caddy up -d --build
```

**Trial on one machine:** in `deploy/.env` set `DOMAIN=localhost`, `APP_BASE_URL=https://localhost`, then start with `--profile caddy`; the browser warns about Caddy's local certificate. If 80/443 are taken, set `HTTP_PORT` / `HTTPS_PORT` and add the port to `APP_BASE_URL`. E2E against this stack (started with `RATE_LIMIT_ENABLED=false`):

```bash
cd frontend
E2E_BASE_URL=https://localhost E2E_IGNORE_HTTPS_ERRORS=1 E2E_RESEED_CMD="docker compose -f deploy/compose.yaml run --rm -T setup python -m app.cli seed --reset --password PadelHub2026" pnpm e2e --project=chromium-desktop
```

**Published images:** pushing a `v*` tag runs [`release.yml`](.github/workflows/release.yml), which publishes `ghcr.io/amadan04/padelhub:<tag>`. Set `PADELHUB_IMAGE` to it in `deploy/.env`, then `docker compose pull && docker compose up -d` (a private package needs `docker login ghcr.io` once).

## 9. Maintenance

Production commands run in `/home/ziyad/padelhub-deploy/deploy` on the server (in a local trial, in `deploy/`).

### Status and logs

| Task | Command |
|---|---|
| What's running and healthy | `docker compose ps` |
| Follow the app's logs (JSON lines) | `docker compose logs -f app` |
| Schema / startup problems | `docker compose logs setup` |
| Backup loop | `docker compose logs backup` |
| Database | `docker compose logs mongo` |
| Tunnel | `sudo journalctl -u cloudflared -f` when cloudflared runs as a systemd service (`cloudflared service install`); tunnel status is also in the Cloudflare dashboard |
| Deploy history | GitHub → Actions → Deploy (each run prints the deployed commit; failed runs print app/setup logs, never secrets) |
| Health from outside | `curl -s https://padelhub.devziyad.top/api/v1/health` |

Containers restart by themselves after a crash or a reboot (`restart: unless-stopped`; `app` and `mongo` have health checks).

### Backups

- The `backup` container runs `mongodump` of the `padelhub` database **every hour** as the `padelhub_backup` user (backup role only), writing `deploy/backups/padelhub-<UTC time>.archive.gz` plus a `.sha256` checksum. The newest **168** (7 days) are kept (`BACKUP_KEEP`). A failed dump is logged and its partial file removed.
- **Encryption at rest:** set `BACKUP_PASSPHRASE` in `deploy/.env` (`openssl rand -hex 32`, also kept in the team's password manager) and run `docker compose up -d backup`. Archives are then encrypted with OpenSSL (AES-256-CBC, PBKDF2-SHA256 with 600 000 iterations and a random salt) and named `.archive.gz.enc`; the checksum covers the encrypted file. Unset, the backups stay plain `.archive.gz` as before.
- **Off-site copy:** a nightly host cron job with rclone copies the encrypted archives to cloud storage and keeps 30 days there (the line to add is in [`docs/hosting-guide.md`](docs/hosting-guide.md#backups)). Or set `BACKUP_OFFSITE_CMD` to a command the backup container runs after each successful dump, with the archive's path as `$1`; it never sees the database password or the passphrase, and its failure keeps the local archive. By hand:

  ```bash
  ls -1t /home/ziyad/padelhub-deploy/deploy/backups/padelhub-* | grep -v sha256 | head -1   # on the server
  scp ziyad@<server>:/home/ziyad/padelhub-deploy/deploy/backups/<file>* .                    # on your laptop
  ```

- Local or ad-hoc backups: `padelhub_db/backup.sh [out_dir]` (uses local MongoDB tools, or the compose `mongo` container; set `BACKUP_PASSPHRASE` to encrypt like production, or `BACKUP_ENCRYPTION_KEY` to an age public key).

### Restore

**Test restore (no risk to live data)** into the scratch database `padelhub_restore`, with checksum check, decryption, count comparison and the integrity check (ledger rebuild, Σ shares = price, at most one confirmed booking per court and slot, ratings = visible reviews):

```bash
padelhub_db/restore.sh deploy/backups/<file>.archive.gz          # target defaults to padelhub_restore
padelhub_db/restore.sh deploy/backups/<file>.archive.gz.enc      # encrypted: asks for the passphrase (or BACKUP_PASSPHRASE)
COLLECTION=reviews padelhub_db/restore.sh deploy/backups/<file>      # one collection only; the others are left as they are
```

**Real recovery on the server** (only when live data is lost; tell the team first). Restore over `padelhub` as root:

```bash
cd /home/ziyad/padelhub-deploy/deploy
ROOT=$(grep ^MONGO_ROOT_PASSWORD .env | cut -d= -f2)
FILE=backups/<file>
sha256sum -c "$FILE.sha256"
# only for an encrypted .enc archive: decrypt it first
read -rs -p "Passphrase: " BACKUP_PASSPHRASE; export BACKUP_PASSPHRASE; echo
openssl enc -d -aes-256-cbc -pbkdf2 -md sha256 -iter 600000 -pass env:BACKUP_PASSPHRASE -in "$FILE" -out /tmp/restore.archive.gz
FILE=/tmp/restore.archive.gz
docker compose stop app
docker compose exec -T mongo mongorestore \
  --uri "mongodb://root:$ROOT@localhost:27017/?directConnection=true&authSource=admin" \
  --gzip --archive --drop --nsInclude 'padelhub.*' < "$FILE"
rm -f /tmp/restore.archive.gz; unset BACKUP_PASSPHRASE
docker compose up -d            # setup re-applies validators and indexes, then app starts
```

The last drill (16 Nov 2026, a throwaway production-style stack with access control on): encrypted backup by the real backup service, `reviews` dropped by root, then `COLLECTION=reviews` restore (27 → 0 → 27) in 2.3 s; all 14 collection counts match and the integrity check passes. A wrong passphrase is refused. Earlier drill (15 Nov, whole database): 4 s. See [`docs/evidence/restore-drill.md`](docs/evidence/restore-drill.md). Recovery point objective: at most 1 hour of data. The hourly dump is per database and has no `--oplog` (it is not one instant across collections); a consistent whole-instance copy and the one-collection restore are in [`docs/hosting-guide.md`](docs/hosting-guide.md#restoring-a-backup) (decision P-40).

### Updates

- **Normal path:** merge to `main`; CI passes; the Deploy workflow updates the server (section 8).
- **By hand on the server:** `git fetch && git checkout --detach origin/main && docker compose up -d --build` in the deploy clone. Data volumes are kept; only the app image is rebuilt.
- **Schema changes:** validators and indexes live in `backend/app/db/schema.py`. `setup-db` is idempotent and runs on every start through the `setup` service. A new field must be added to its validator, or inserts fail with "Document failed validation".
- **Dependencies:** Dependabot opens PRs for npm, pip, GitHub Actions and Docker base images. CI runs `pip-audit --strict` and `pnpm audit --prod --audit-level high`. Keep the bundle budgets (`frontend/scripts/check-bundle.mjs`).
- **Disk space:** `df -h`; remove old images with `docker image prune -f` (the deploy workflow does this after each success).

### Rollback

- **Automatic:** a deploy whose app doesn't become healthy is rolled back to `padelhub:previous` and the previous commit by the workflow itself.
- **A deploy that is healthy but wrong:** revert the commit on `main` (`git revert <hash>` in a PR); CI and the Deploy workflow ship the revert.
- **Immediately, on the server:** go back to the image kept by the last deploy, and the commit it was built from:

  ```bash
  cd /home/ziyad/padelhub-deploy/deploy
  git checkout --detach <previous commit>       # shown in the previous Deploy run's log
  docker tag padelhub:previous padelhub:local
  docker compose up -d --no-build
  ```

- **Data:** restore the last good backup (see Restore).

### Rotating secrets

All secrets are in `deploy/.env` on the server. Generate new values with `openssl rand -hex 32`, edit `.env`, then apply with `docker compose up -d` (it recreates the containers whose settings changed). The `mongosh` commands below expect `ROOT=$(grep ^MONGO_ROOT_PASSWORD .env | cut -d= -f2)` in the shell, as in Restore.

| Secret | How to rotate | Effect |
|---|---|---|
| `JWT_SECRET` | Edit `.env`, `docker compose up -d` | Every access token (15 min) becomes invalid. Refresh sessions survive, so users are silently re-issued tokens. To sign **everyone** out, also clear the sessions: `docker compose exec -T mongo mongosh -u root -p "$ROOT" --authenticationDatabase admin padelhub --eval 'db.sessions.deleteMany({})'` |
| `CARD_TOKEN_SECRET` | Edit `.env`, `docker compose up -d` | Card tokens (valid 10 min) in flight are refused; rotate when no checkout is in progress |
| `SMTP_PASSWORD` (Brevo SMTP key) | Create a new key in Brevo (SMTP & API → SMTP keys), put it in `.env`, `docker compose up -d`, then delete the old key in Brevo | Send a test (register an account) and check Brevo's Transactional → Logs |
| `MONGO_APP_PASSWORD`, `MONGO_BACKUP_PASSWORD`, `MONGO_ROOT_PASSWORD` | Change it in MongoDB first, then in `.env`, then `docker compose up -d`. Example for the app user: `docker compose exec -T mongo mongosh -u root -p "$ROOT" --authenticationDatabase admin admin --eval 'db.changeUserPassword("padelhub_app", "<new>")'` | Changing only `.env` locks the app out of the database. Use letters and digits only |
| Cloudflare Tunnel token | Cloudflare dashboard → Tunnels → refresh token, then reinstall the service with the new token | Brief tunnel reconnect |
| GitHub runner | Remove and re-register the runner (Settings → Actions → Runners) | Deploys wait until it is back |

Keep a copy of `deploy/.env` in a password manager: without it nobody can log in to the database.

### Other notes

- **Background jobs** (auto-complete, review prompts, payment reminders, invite expiry, waitlist close) run inside the API every `JOBS_INTERVAL_SECONDS` (300) and lazily on reads. They are idempotent, so several API instances are safe.
- **Retention:** TTL indexes remove audit entries after 1 year, notifications after 180 days, and sessions, tokens and idempotency keys when they expire.
- **Demo data:** `seed --reset` wipes the database. Locally: `docker compose exec -T api python -m app.cli seed --reset`. It refuses to run in production without `--password`.
- **Before a real launch:** set `DEMO_MODE=false` and `VITE_DEMO_MODE=false` and rebuild (`docker compose up -d --build`) to hide the demo logins and the test-card hint.
- **Times and money:** store UTC, show Asia/Bahrain; money is integer fils in code and Decimal128 in MongoDB. Never use floats for BHD.

## 10. Documentation map

| Document | What it covers |
|---|---|
| [`docs/getting-started.md`](docs/getting-started.md) | Local setup walkthrough and troubleshooting |
| [`docs/hosting-guide.md`](docs/hosting-guide.md) | Server setup: tunnel, runner, `.env`, backups, restore |
| [`docs/03-requirements.md`](docs/03-requirements.md) | Use cases, FR01–FR24, NFR01–NFR11 traced to code and tests |
| [`spec/12-traceability.md`](spec/12-traceability.md) | Requirement → business rule → API → screen → test |
| [`docs/04-database-design.md`](docs/04-database-design.md) | MongoDB design as submitted for COSC 412 |
| [`spec/README.md`](spec/README.md) | Build spec; [`spec/00-decisions.md`](spec/00-decisions.md) records every design decision and why |
| [`docs/challenges.md`](docs/challenges.md) | Problems hit and how they were solved |
| [`docs/evidence/`](docs/evidence/) | Test, accessibility, Lighthouse, security and restore-drill results |
| [`docs/README.md`](docs/README.md) | Index of all documentation |
| [`CHANGELOG.md`](CHANGELOG.md) | Release notes |
