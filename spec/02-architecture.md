# 02 · Architecture

## System overview

```mermaid
flowchart LR
  subgraph Browser
    SPA["React SPA (Vite, TS)
R3F 3D · TanStack Query"]
  end
  subgraph Server["Self-hosted server (Docker Compose, deploy/)"]
    CADDY["cloudflared tunnel (live)
or Caddy (--profile caddy)"]
    subgraph App["app container (one image)"]
      STATIC["Built SPA
(index.html, /assets)"]
      API["FastAPI /api/v1
Auth · RBAC · Pydantic
Services · Jobs loop"]
      GW["Simulated card gateway
(module inside API)"]
    end
    DB[("MongoDB 8
single-node replica set
auth + keyfile")]
    BK["backup container
hourly mongodump"]
  end
  CF["Cloudflare edge
TLS · padelhub.devziyad.top"]
  SMTP["Brevo SMTP relay"]
  GHA["GitHub Actions
CI · image smoke test · GHCR release
Deploy via self-hosted runner"]

  SPA -- HTTPS same origin --> CF
  CF -- outbound-only tunnel --> CADDY
  CADDY -- HTTP 127.0.0.1:8088 --> API
  API --> STATIC
  API --> GW
  API -- least-privilege user --> DB
  API -- STARTTLS --> SMTP
  BK -- mongodump (backup user) --> DB
  GHA -. publishes image .-> App
```

- The browser never talks to MongoDB. Every request goes through the API, which checks the JWT, the role and ownership, validates input, then reads or writes. The app is published on `127.0.0.1:8088` only; on the live site `cloudflared` (outbound-only Cloudflare Tunnel) forwards to it and TLS ends at Cloudflare, so the server has no inbound ports. With the Caddy alternative (`--profile caddy`) Caddy publishes 80/443 instead. MongoDB is on the internal Docker network only.
- **Same origin:** the API process serves the built SPA as well as `/api/v1` (`app/core/spa.py`), so the refresh cookie is first-party (`SameSite=Lax`, `Secure`, `HttpOnly`, `Path=/api/v1/auth`) with no rewrite proxy. CORS allowlist only for local dev.
- The **card gateway is a module inside the API** (`app/payments/gateway.py`) behind an interface, so it could be swapped for a real provider. It never sees or stores more than it needs (see [09](09-security.md)).
- Hosting changed from Vercel + Render + Atlas to self-hosting on 9 Nov 2026 ([00](00-decisions.md) T17); the Cloudflare Tunnel and automatic deployment through a self-hosted GitHub runner followed on 11 Nov (P-31).

## Environments

| Env | Frontend | API | DB | Email | Deployed from |
|---|---|---|---|---|---|
| Local | Vite dev server `:5173` (proxy `/api` → `:8000`) | `uvicorn` or Docker Compose (`docker-compose.yml`) | MongoDB 8 single-node replica set in Docker (transactions need a replica set) | Mailpit in Docker | — |
| Local trial of production | Same image as production, `https://localhost` (Caddy local CA) | | | | `deploy/compose.yaml` |
| Production | Served by the API container | Self-hosted Docker (`deploy/compose.yaml`), image built on the server or pulled from GHCR | MongoDB 8 container, data in a Docker volume | Brevo SMTP relay (`smtp-relay.brevo.com:587`, STARTTLS) | `main`, deployed automatically after CI by `deploy.yml` (P-31); `v*` tags publish the image to GHCR |

Config via environment variables only (`.env` locally and `deploy/.env` on the server, never committed; `.env.example` and `deploy/.env.example` document every key). Listed in [09](09-security.md#secrets).

## Repository layout

```
PadelHub/
├─ frontend/
│  ├─ index.html
│  ├─ public/                 favicon, og image, court-poster.webp/.avif, hdri/ (later)
│  ├─ src/
│  │  ├─ main.tsx, app/       router.tsx, providers.tsx, AppShell.tsx, guards.tsx
│  │  ├─ routes/              one folder per screen (07-screens ids)
│  │  ├─ components/ui/       primitives (06)
│  │  ├─ components/domain/   booking, club, manager, admin pieces
│  │  ├─ components/three/    R3F port (08)
│  │  ├─ api/                 fetch client, query keys, hooks per resource, Zod schemas
│  │  ├─ lib/                 money.ts, time.ts, split.ts, ics.ts, whatsapp.ts, motion.ts, a11y.ts
│  │  ├─ styles/              tokens.css, fonts.css, base.css
│  │  └─ test/                setup, MSW handlers, fixtures
│  ├─ e2e/                    Playwright specs
│  └─ package.json, vite.config.ts, tsconfig.json, eslint.config.js, vitest.config.ts, playwright.config.ts
├─ backend/
│  ├─ app/
│  │  ├─ main.py              app factory, middleware, routers, lifespan (indexes check, jobs loop)
│  │  ├─ core/                config.py, security.py (JWT, bcrypt), errors.py, logging.py, time.py, money.py
│  │  ├─ db/                  client.py, collections.py, transactions.py
│  │  ├─ auth/                deps.py (current_user, require_role, require_club_owner)
│  │  ├─ models/              Pydantic request/response schemas (extra="forbid")
│  │  ├─ services/            slots.py, pricing.py, availability.py, bookings.py, payments.py,
│  │  │                       splits.py, waitlist.py, notifications.py, reviews.py, reports.py,
│  │  │                       clubs.py, users.py, audit.py, email.py, jobs.py
│  │  ├─ payments/gateway.py  simulated gateway
│  │  └─ api/v1/              auth.py, me.py, clubs.py, availability.py, bookings.py, invitations.py,
│  │                          payments.py, waitlist.py, notifications.py, reviews.py, manager.py, admin.py
│  ├─ tests/                  unit/, integration/ (real Mongo replica set), conftest.py
│  ├─ load/                   k6 scripts (booking race, availability)
│  ├─ Dockerfile, pyproject.toml, uv.lock
├─ padelhub_db/               setup_db.py, seed.py (wrappers around app.cli), check_integrity.py, backup.sh, restore.sh
├─ spec/                      this folder
├─ docs/                      course docs, evidence/ (test and audit outputs)
├─ design_handoff_padelhub/   reference only
├─ deploy/                    self-hosted production: compose.yaml (mongo, setup, app, caddy, backup), Caddyfile, mongo/
├─ Dockerfile                 production image: built SPA + API
├─ docker-compose.yml         local dev: mongo (replica set), mailpit, api
└─ .github/workflows/         ci.yml (incl. image smoke test), deploy.yml (self-hosted runner), release.yml (image to GHCR on v* tags)
```

The handoff folder sits outside `frontend/` and `backend/`, so Vite, ESLint, TS, Vitest, Ruff and Pytest never see it. Root `.prettierignore` lists it too.

## Backend structure

Layers, one direction only: **router → service → db**.

- **Routers** (`api/v1`): HTTP only. Parse with Pydantic, call one service function, map the result to a response model. Auth via dependencies.
- **Services**: all business rules ([03](03-business-rules.md)). Pure functions where possible (slot grid, pricing, splits, hot, late-cancel) so they're unit-testable without a DB.
- **DB**: typed collection accessors; `run_txn(fn)` wraps `session.with_transaction()` with `w:"majority"`, `readConcern:"majority"`, retry on `TransientTransactionError` / `UnknownTransactionCommitResult` (driver default).
- **Errors**: one `AppError(code, http_status, message, details)` type → JSON `{ "error": { "code", "message", "details" } }` ([05](05-api.md#errors)).
- **Audit**: `audit.record(session, actor, action, collection, doc_id, before, after, ip)` is called inside the same transaction as the change.
- **Jobs loop** (lifespan task, every 5 min, also run lazily at most once a minute on relevant reads): auto-complete bookings (D11), payment reminders (D1a), close waitlists for started slots, purge expired tokens. Every job is idempotent (conditional updates), so double runs are harmless.

## Frontend structure

- **Router** (`createBrowserRouter`), lazy route modules, `<AppShell>` layout route with role-aware nav. Guards redirect for UX only.
- **Server state**: TanStack Query. Query keys in `api/keys.ts`. Mutations invalidate precise keys (e.g. booking → `availability(clubId,date)`, `bookings`, `notifications`).
- **UI state**: URL search params for anything shareable (filters, selected slot/court, tabs); small Zustand-free React context for toasts and sheets; RHF for forms.
- **Auth**: access token in memory (module variable), refreshed silently on 401 once via `/auth/refresh` (cookie). On app load: try refresh → user or guest.
- **3D**: `components/three` loaded with `React.lazy` only on routes that use it; poster image shown until the Canvas reports first frame.

## Key flows

### Booking with payment (the race)

```mermaid
sequenceDiagram
  participant U as Player (SPA)
  participant A as API
  participant G as Gateway (sim)
  participant M as MongoDB
  U->>A: POST /payments/tokens {card} (only if paying by card)
  A->>G: tokenize (Luhn, expiry, CVC format)
  G-->>A: token pm_… {brand, last4} (no PAN stored)
  A-->>U: {token, brand, last4}
  U->>A: POST /bookings {clubId, courtId, slotStart, invitees, payMode, token?} + Idempotency-Key
  A->>A: validate slot on grid, not started, open, not blocked, verified email, ≤2/day
  A->>M: start transaction
  A->>M: insert booking (status confirmed)  ── E11000 → abort → 409 SLOT_TAKEN + alternatives
  A->>M: conditional $inc day counter        ── no match → abort → 409 DAILY_LIMIT
  A->>G: charge(token, amount)               ── declined → abort → 402 CARD_DECLINED
  A->>M: insert payment (charge), notifications, audit; delete own waitlist entry
  A->>M: commit
  A-->>U: 201 booking
```

The simulated charge happens **inside** the transaction and is deterministic, so a failure anywhere leaves nothing behind ("Nothing was charged" in the race sheet is literally true). A real provider would use authorise → commit → capture; noted for the reports.

### Cancellation → waitlist

Cancel transaction: set `cancelled` (frees the partial unique index) → compute late/refund → insert refund payments → decrement day counter → notifications to players + every waitlist entry for that slot (if not started) → audit. Waitlisted players race through the normal booking flow; the index picks the winner.

## Observability

- Structured JSON logs (request id, user id, route, status, latency). Never log tokens, passwords, card numbers, CVC or full phone numbers.
- `/api/v1/health` (liveness) and `/api/v1/health/ready` (DB ping).
- Container health checks (`docker compose ps`); an external uptime monitor (e.g. UptimeRobot) on `/api/v1/health` during weeks 12–14.
- FastAPI OpenAPI at `/api/docs` (enabled in all envs; it's a course deliverable).

## Backup and recovery

| What | How | When |
|---|---|---|
| Logical backup | `backup` container (`deploy/compose.yaml`): `mongodump` with the backup-role user, `--gzip --archive` + SHA-256 into `deploy/backups/`, newest 168 kept (7 days); encrypted at rest (OpenSSL AES-256-CBC, PBKDF2) when `BACKUP_PASSPHRASE` is set (P-34) | Hourly |
| Off-site copy | Nightly host cron with rclone copying the encrypted archives to cloud storage (30 days kept there), or the `BACKUP_OFFSITE_CMD` hook the backup container runs after each dump (P-34; `docs/hosting-guide.md` "Backups") | Daily (cron) or hourly (hook) |
| Restore drill | `padelhub_db/restore.sh` → `mongorestore --drop --nsInclude` into a scratch DB → document counts compared → `padelhub_db/check_integrity.py` → `docs/evidence/restore-drill.md` | Before 412 PR2 and final |
| Ledger rebuild | `payments` is append-only; a script recomputes each booking's paid totals from it and compares | In the drill |

RTO < 30 min, RPO < 1 h (as submitted).
