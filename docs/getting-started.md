# Getting started: run PadelHub on your computer

This guide gets the whole app running on your own machine for development and demos. It takes about 15 minutes the first time. To put the app on a public server, see [hosting-guide.md](hosting-guide.md) instead.

## 1. Install the tools (once)

| Tool | Version | Get it |
|---|---|---|
| Git | any recent | https://git-scm.com |
| Docker Desktop | 4.x (Docker 29+, Compose v2) | https://www.docker.com/products/docker-desktop |
| Node.js | 22 (22.12 or newer) | https://nodejs.org |
| pnpm | 10 | `corepack enable` (comes with Node), or `npm i -g pnpm` |
| uv (only to run backend tests) | 0.11+ | https://docs.astral.sh/uv/ |

Start Docker Desktop and wait until it says it's running. Give it at least 4 GB of memory (Settings → Resources) if you plan to run the browser tests.

## 2. Get the code

```bash
git clone https://github.com/Amadan04/PadelHub.git
cd PadelHub
```

The repository is private: you need to be added as a collaborator, and Git will ask you to sign in to GitHub the first time.

## 3. Start the database, the mail catcher and the API

From the repository folder:

```bash
docker compose up -d --build
```

This starts three containers:

| Container | What it is | Address |
|---|---|---|
| `mongo` | MongoDB 8 (single-node replica set, needed for booking transactions) | `127.0.0.1:27017` |
| `mailpit` | Catches every email the app sends, so nothing reaches real inboxes | http://127.0.0.1:8025 |
| `api` | The FastAPI backend | http://127.0.0.1:8000/api/docs |

The ports are published on `127.0.0.1` only, so other computers on your network can't reach them (the development database has no password). Use the addresses above, from this computer.

The first build downloads images and takes a few minutes. Check that all three are up:

```bash
docker compose ps
```

## 4. Create the database structure and load the demo data

```bash
docker compose exec -T api python -m app.cli setup-db
docker compose exec -T api python -m app.cli seed --reset
```

`setup-db` creates the collections, validation rules and indexes. `seed --reset` wipes the data and loads the demo clubs, people and bookings. Run `seed --reset` again any time you want a clean demo.

## 5. Start the frontend

```bash
cd frontend
pnpm install
pnpm dev
```

Open **http://127.0.0.1:5173**. The dev server sends every `/api` request to the API container, and reloads the page when you change code.

## 6. Log in

Every demo account uses the password **`PadelHub2026`**. The login page also has one-click demo buttons.

| Role | Try this account |
|---|---|
| Player | `noor@padelhub.bh` (others: `hussain@`, `ali@`, `fatima@`, `maryam@` … `@padelhub.bh`) |
| Club manager | `mariam@saarpadel.bh` (Saar Padel Club) |
| Administrator | `ziyad@padelhub.bh` |

The full list is in the [README](../README.md#6-demo-accounts-and-test-cards).

Payments are simulated: no real money moves. Test card `4242 4242 4242 4242`, any future expiry date, any CVC. The card `4000 0000 0000 0002` is always declined, so you can see the error state.

Emails (verification links, invites, reminders) appear in Mailpit at http://127.0.0.1:8025.

## Everyday commands

| I want to… | Command (from the repository folder) |
|---|---|
| Stop everything | `docker compose stop` (and Ctrl+C in the `pnpm dev` window) |
| Start again later | `docker compose up -d`, then `cd frontend && pnpm dev` |
| Reset the demo data | `docker compose exec -T api python -m app.cli seed --reset` |
| See the API logs | `docker compose logs -f api` |
| Apply a backend code change | `docker compose up -d --build api` (the API container has no live reload) |
| Get the latest code | `git pull`, then `docker compose up -d --build` and `cd frontend && pnpm install` |
| Remove everything, data included | `docker compose down -v` |

## Running the tests

```bash
# Backend (needs the mongo container running)
cd backend
uv run pytest

# Frontend unit tests
cd frontend
pnpm test

# Browser tests (Playwright). The API must run without rate limits, and the suite reseeds the data first.
RATE_LIMIT_ENABLED=false docker compose up -d --build api
cd frontend
npx playwright install chromium firefox webkit     # once
npx playwright test --project=chromium-desktop     # one browser at a time on a laptop
```

The full list of checks (lint, types, coverage, bundle size) is in the [README](../README.md#7-running-the-tests). GitHub runs all of them on every pull request, except the browser tests: those run only when started by hand (Actions → CI → Run workflow).

## When something goes wrong

| Problem | Fix |
|---|---|
| `docker compose` says the Docker daemon isn't running | Start Docker Desktop and wait for it to finish starting |
| Port 27017, 8000, 8025 or 5173 is already in use | Stop the other program using it, or stop an older PadelHub stack with `docker compose down` |
| The page loads but every request fails | The API isn't running: `docker compose ps`, then `docker compose logs api` |
| Login says the account doesn't exist | The data isn't seeded: run step 4 again |
| A backend change has no effect | Rebuild the API: `docker compose up -d --build api` |
| Login gets "Too many requests" during tests | Restart the API with `RATE_LIMIT_ENABLED=false` (step above) |
| MongoDB exits straight away on Linux with "Linux kernel versions 6.19 and newer…" | Your kernel is affected by MongoDB bug SERVER-121912. Start with `MONGO_IMAGE=mongo:7.0 docker compose up -d` |
| Windows: shell scripts fail with `\r` errors | Clone again after `git config --global core.autocrlf input`; the repo forces LF line endings for scripts |
