# 02 · Architecture

## System overview

```mermaid
flowchart LR
  subgraph Browser
    SPA["React SPA (Vite, TS)\nR3F 3D · TanStack Query"]
  end
  subgraph Vercel
    CDN["Static assets + rewrite proxy\n/api/* → Render"]
  end
  subgraph Render["Render (Docker)"]
    API["FastAPI /api/v1\nAuth · RBAC · Pydantic\nServices · Jobs loop"]
    GW["Simulated card gateway\n(module inside API)"]
  end
  subgraph Atlas["MongoDB Atlas (replica set)"]
    DB[("padelhub")]
  end
  SMTP["Gmail SMTP"]
  GHA["GitHub Actions\nCI · scheduled backups"]

  SPA -- HTTPS same origin --> CDN
  CDN -- HTTPS --> API
  API --> GW
  API -- TLS, least-privilege user --> DB
  API -- STARTTLS --> SMTP
  GHA -- mongodump (backup user) --> DB
```

- The browser never talks to MongoDB. Every request goes through the API, which checks the JWT, the role and ownership, validates input, then reads or writes.
- **Same origin:** Vercel rewrites `/api/*` to the Render service, so the refresh cookie is first-party (`SameSite=Lax`, `Secure`, `HttpOnly`, `Path=/api/v1/auth`). CORS allowlist only for local dev.
- The **card gateway is a module inside the API** (`app/payments/gateway.py`) behind an interface, so it could be swapped for a real provider. It never sees or stores more than it needs (see [09](09-security.md)).

## Environments

| Env | Frontend | API | DB | Email | Deployed from |
|---|---|---|---|---|---|
| Local | Vite dev server `:5173` (proxy `/api` → `:8000`) | `uvicorn` or Docker Compose | MongoDB 8 single-node replica set in Docker (transactions need a replica set) | MailHog/Mailpit in Docker | — |
| Preview | Vercel preview per PR | Production API | Production DB (sample data only) | Gmail | PRs |
| Production | Vercel | Render (Docker, free tier) | Atlas cluster | Gmail SMTP app password | `main` |

Config via environment variables only (`.env` locally, never committed; `.env.example` documents every key). Listed in [09](09-security.md#secrets).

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
├─ padelhub_db/               setup_db.py (validators + indexes), seed.py (v2, D13), backup.sh, restore.sh, fixtures/
├─ spec/                      this folder
├─ docs/                      course docs, evidence/ (test and audit outputs)
├─ design_handoff_padelhub/   reference only
├─ docker-compose.yml         mongo (replica set), mailpit, api
└─ .github/workflows/         ci.yml, backup.yml, codeql (optional)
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
- UptimeRobot on `/api/v1/health` during weeks 12–14 (keeps Render warm).
- FastAPI OpenAPI at `/api/docs` (enabled in all envs; it's a course deliverable).

## Backup and recovery

| What | How | When |
|---|---|---|
| Logical backup | GitHub Actions `backup.yml`: `mongodump --uri $BACKUP_URI --gzip --archive` → encrypted (age/GPG) workflow artifact, 30-day retention | Hourly 08:00–02:00 Bahrain |
| Atlas snapshots | If the tier supports it; else documented as the production plan | Daily |
| Restore drill | `padelhub_db/restore.sh` → `mongorestore --drop --nsInclude` into a scratch DB → smoke test script → screenshots in `docs/evidence/` | Before 412 PR2 and final |
| Ledger rebuild | `payments` is append-only; a script recomputes each booking's paid totals from it and compares | In the drill |

RTO < 30 min, RPO < 1 h (as submitted).
