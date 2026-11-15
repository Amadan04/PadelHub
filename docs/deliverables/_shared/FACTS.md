# PadelHub facts sheet (single source of truth for report writers)

Verified on **15 Nov 2026** against the code at commit **`e17f816`** (branch `deliverables` = `main` = `origin/main`). Where a planning doc disagrees with the code, the code is reported and the disagreement is noted. Anything not verified is marked *(unverified)*.

Diagrams (SVG + 2x PNG) are in [`diagrams/`](diagrams/): `architecture`, `er-diagram` (best on a landscape page), `booking-transaction-sequence`, `rbac-matrix`, `cicd-pipeline`, `backup-recovery`. Their generator scripts are in `diagrams/src/`.

Team: **Abdulla Madan (S2400025)**, **Ziyad Alhajri (F2300078)**, **Hussain Humood (F2300100)**.

---

## 1. Repo facts

| Fact | Value | Source |
|---|---|---|
| GitHub | https://github.com/Amadan04/PadelHub (**private**; collaborators Amadan04, devZiyad, Hhumood, Keops-Abdulla) | `gh repo view`, `gh api …/collaborators` |
| Live site | https://padelhub.devziyad.top (health `{"status":"ok"}`, served through Cloudflare, checked 15 Nov 2026) | `curl` |
| Commits on `main` | **159**, all dated 8–11 Nov 2026, all authored as "Abdulla Madan" (153 noreply, 4 gmail, 2 keops.ai addresses) | `git log` |
| Pull requests | 10 total: **#1, #8, #9, #10 merged** (by Amadan04, 0 reviews each); #2–#7 open Dependabot bumps | `gh pr list --state all` |
| PR #1 | "PadelHub v1.0: full app, tests and self-hosting": 100 commits, 381 files, +71,842 / −143, merged 9 Nov | `gh pr view 1` |
| PR #8 | Team-testing fixes (password policy, avatars, login limits) + Play tab redesign, merged 11 Nov | |
| PR #9 | E2E manual-only (P-30), merged 11 Nov | |
| PR #10 | Automatic deployment via self-hosted runner (P-31), merged 11 Nov | |
| CI status | Last CI on `main` (11 Nov 08:18 UTC): **success**; Deploy runs: 2 (workflow_run 08:22, manual 08:39), both **success**. Of the last 25 runs: CI 11 success, 5 cancelled (superseded), 3 failure | `gh run list` |
| Release tag | `v1.0` (commit `463aaa5`, 9 Nov) | ownership log |
| Backend tests | **218 collected, 218 passed**, coverage **88.94 %** (run 15 Nov on MongoDB 8.0.34, 6 min 15 s) | `pytest --cov` |
| Frontend unit tests | **124 tests in 30 files, all passed**; coverage statements **70.16 %**, branches 65.44 %, functions 62.26 %, lines 72.21 % | `vitest run --coverage` |
| E2E | 19 Playwright tests in 8 spec files × 4 projects = 76; last full run **9 Nov** (76/76) | `frontend/e2e/`, `docs/evidence/e2e.md` |

---

## 2. Versions of every major tool (with download links)

Exact versions come from `backend/uv.lock`, `frontend/pnpm-lock.yaml` (identical to installed `node_modules`), `Dockerfile`, `deploy/compose.yaml` and the dev machine.

| Tool | Version | Where pinned | Download / docs |
|---|---|---|---|
| Python | 3.12 (`.python-version`; dev machine 3.12.13; image `python:3.12-slim`) | `backend/.python-version`, `Dockerfile` | https://www.python.org/downloads/ |
| uv (Python package manager) | 0.11.7 locally; image copies `ghcr.io/astral-sh/uv:0.11` | `Dockerfile` | https://docs.astral.sh/uv/getting-started/installation/ |
| FastAPI | 0.162.2 | uv.lock | https://fastapi.tiangolo.com/ |
| Starlette | 1.10.0 | uv.lock | https://www.starlette.io/ |
| Uvicorn | 0.54.0 | uv.lock | https://www.uvicorn.org/ |
| Pydantic / pydantic-settings | 2.14.3 / 2.16.2 | uv.lock | https://docs.pydantic.dev/ |
| PyMongo (async API) | 4.19.0 | uv.lock | https://pymongo.readthedocs.io/ |
| bcrypt / PyJWT / slowapi | 5.0.0 / 2.15.1 / 0.1.10 | uv.lock | https://pypi.org/project/bcrypt/ · https://pyjwt.readthedocs.io/ · https://pypi.org/project/slowapi/ |
| pytest / pytest-cov / hypothesis | 9.2.0 / 7.1.0 / 6.170.15 | uv.lock | https://docs.pytest.org/ |
| ruff / mypy | 0.17.4 / 2.4.1 | uv.lock | https://docs.astral.sh/ruff/ · https://mypy-lang.org/ |
| MongoDB | 8.0 (`mongo:8.0` image; dev container reports **v8.0.34**); **CI uses `mongo:7.0`** (P-25) | `deploy/compose.yaml`, `docker-compose.yml`, `ci.yml` | https://www.mongodb.com/try/download/community · image https://hub.docker.com/_/mongo |
| MongoDB tools (mongodump/mongorestore/mongosh) | inside the `mongo:8.0` image | `deploy/mongo/backup-loop.sh` | https://www.mongodb.com/try/download/database-tools |
| Node.js | 22 (dev 22.20.0; `engines: >=22.12`; image `node:22-bookworm-slim`; CI `node-version: 22`) | `frontend/package.json`, `Dockerfile` | https://nodejs.org/en/download |
| pnpm | 10.29.3 (`packageManager`) | `frontend/package.json` | https://pnpm.io/installation |
| React / React DOM | 18.3.1 | pnpm-lock | https://react.dev/ |
| React Router | 6.30.6 (stays on v6, P-22) | pnpm-lock | https://reactrouter.com/ |
| Vite | 8.3.6 | pnpm-lock | https://vite.dev/ |
| TypeScript | 5.9.3 (pinned `~5.9.3`) | pnpm-lock | https://www.typescriptlang.org/download |
| Tailwind CSS (+ @tailwindcss/vite) | 4.3.5 | pnpm-lock | https://tailwindcss.com/docs/installation |
| TanStack Query | 5.107.1 | pnpm-lock | https://tanstack.com/query |
| React Hook Form / Zod | 7.91.0 / 4.6.7 | pnpm-lock | https://react-hook-form.com/ · https://zod.dev/ |
| framer-motion | 14.10.1 | pnpm-lock | https://motion.dev/ |
| three / @react-three/fiber / @react-three/drei | 0.173.0 / 8.18.0 / 9.122.0 (exact pins) | pnpm-lock | https://threejs.org/ · https://r3f.docs.pmnd.rs/ |
| Vitest / @vitest/coverage-v8 | 5.1.0 / 5.1.0 | pnpm-lock | https://vitest.dev/ |
| Playwright (@playwright/test) / @axe-core/playwright | 1.65.0 / 4.14.0 | pnpm-lock | https://playwright.dev/docs/intro |
| ESLint / Prettier / MSW / jsdom | 9.39.5 / 3.9.10 / 3.0.4 / 31.0.0 | pnpm-lock | https://eslint.org/ · https://prettier.io/ |
| Docker / Docker Compose | 29.7.2 / v5.3.1 (dev machine) | — | https://docs.docker.com/get-started/get-docker/ |
| Caddy | `caddy:2` (optional profile, not used live) | `deploy/compose.yaml` | https://caddyserver.com/download |
| cloudflared | **not in the repo** (host install on the server; version unverified) | `docs/hosting-guide.md` | https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/ |
| Mailpit (dev email catcher) | `axllent/mailpit:latest` | `docker-compose.yml` | https://mailpit.axllent.org/ |
| k6 | `grafana/k6:0.57.0` image | `backend/load/README.md` | https://grafana.com/docs/k6/latest/set-up/install-k6/ |
| GitHub Actions runner (self-hosted) | latest from the repo's "New self-hosted runner" page (version unverified) | `docs/hosting-guide.md` | https://github.com/actions/runner/releases |

Docker base images: `node:22-bookworm-slim` (build stage), `python:3.12-slim` (runtime), `ghcr.io/astral-sh/uv:0.11`, `mongo:8.0`, `caddy:2`, `axllent/mailpit:latest`.

---

## 3. Architecture (production, verified)

See `diagrams/architecture.svg`.

- Browser → Cloudflare edge (TLS, `padelhub.devziyad.top`, sets `CF-Connecting-IP`) → **Cloudflare Tunnel** (`cloudflared` on the host, outbound-only, no inbound ports) → `app` container published on **`127.0.0.1:${APP_PORT:-8088}` → 8000** only (`deploy/compose.yaml:74`).
- `app` = one image (`Dockerfile`): Vite builds the SPA in `node:22-bookworm-slim`, copied into `python:3.12-slim` as `STATIC_DIR=/app/static`; uvicorn serves the SPA **and** `/api/v1` on one origin (`app/core/spa.py`). Runs as `appuser` uid 10001 (`Dockerfile:44-45`), HEALTHCHECK `GET /api/v1/health` (`Dockerfile:48`).
- `mongo` (`mongo:8.0`): single-node replica set `rs0` with keyFile auth, own entrypoint (`deploy/mongo/entrypoint.sh`, `init.js`) creates `root`, `padelhub_app` (readWrite on padelhub) and `padelhub_backup` (backup role). No published port.
- `setup`: one-off `python -m app.cli setup-db` as root (validators + indexes, idempotent); `app` depends on it completing.
- `backup`: `mongo:8.0` running `backup-loop.sh`: hourly `mongodump` to `./backups` (host `deploy/backups/`), keeps `BACKUP_KEEP=168`.
- `caddy`: optional `--profile caddy` (80/443 + Let's Encrypt); used by the CI smoke test, **not** by the live deploy.
- SMTP: Brevo relay `smtp-relay.brevo.com:587` STARTTLS in production per `docs/hosting-guide.md` (values only in server `deploy/.env`; compose default is `smtp.gmail.com`); Mailpit locally.
- In-process jobs loop every 300 s (`app/services/jobs.py`: complete_finished, review_prompts, payment_reminders, expire_invites, close_waitlists), also run lazily on reads (`maybe_run`).
- Dev stack (`docker-compose.yml`): `mongo` (rs0, port 27017), `mailpit`, `api` (port 8000); frontend via `pnpm dev`.

---

## 4. Collections (14) — `backend/app/db/schema.py`

All validators: `$jsonSchema`, `validationLevel: "strict"`, `validationAction: "error"`, `additionalProperties: false` on the top-level object (`schema.py:31-45`, applied by `apply_schema` `schema.py:483-499`). Total secondary indexes: **38** (+ the default `_id` index on each collection). Seed counts are from `app/seed.py` built for 15 Nov 2026 (the seed is deterministic but relative to "today", so booking-related counts can shift slightly by date).

| Collection | Purpose | Validator highlights | Seed docs |
|---|---|---|---|
| `users` | All accounts | `username` `^[a-z0-9_.]{3,40}$`; `role` ∈ player/club_manager/admin; `status` ∈ active/deactivated/deleted; `failedLogins`, `lockUntil`, `tokenVersion`, `prefs{emailNotifications, reduceMotion}`, `avatarUpdatedAt` | 22 (14 players, 7 managers, 1 admin) |
| `avatars` | Profile pictures (P-27), `_id` = user id | `image` binData; `contentType` ∈ webp/jpeg/png; `size` 1–102,400 | 0 |
| `sessions` | Refresh-token sessions | `refreshTokenHash` 32–128 chars, `family`, `revokedAt`, `replacedBy` | 0 |
| `tokens` | Verify-email, reset-password, invite links | `type` enum; `tokenHash`; `bookingId`/`playerIndex` for invites | 0 |
| `clubs` | Clubs + embedded schedules/prices | `slug` pattern; `governorate` ∈ Capital/Muharraq/Northern/Southern; `weeklySchedule` ≤7, `specialSchedules` ≤20, `priceBands` ≤30 (price Decimal128), `photos` ≤8, `amenities` ≤12, `managerIds` ≤10; `status` ∈ pending/approved/rejected/suspended; `cancellationDeadlineHours` 0–48; `bookingHorizonDays` 1–60; `version` | 7 (5 approved, 2 pending) |
| `courts` | Courts of a club | `number` 1–40; `type` indoor/outdoor; `priceBands` override ≤30; `blocks` ≤50; `isActive`; `version` | 19 |
| `bookings` | One court × one 90-min slot | `code` `^PH-[A-Z2-9]{4}$`; `status` ∈ confirmed/cancelled/completed/no_show; `price` Decimal128; `payMode` ∈ full_card/share_card/at_club; `players` 1–4 (shareFils, paidFils, cashFils ints ≥0, inviteStatus enum); `source` ∈ app/walk_in/phone; `businessDate` YYYY-MM-DD | 157 (100 confirmed, 48 completed, 5 cancelled, 4 no_show) |
| `payments` | Append-only ledger | `type` ∈ charge/refund/cash/cash_reversal; `amount` Decimal128; `method` card/cash; `card{brand,last4 ^\d{4}$}`; `refundOf` | 177 (118 charge, 54 cash, 5 refund) |
| `waitlist_entries` | Waitlist (own collection, D2) | `courtId` nullable = any court | 4 |
| `notifications` | In-app alerts + email status | `emailStatus` ∈ sent/skipped/failed/pending; `actionState` | 6 |
| `reviews` | One per player per booking (D7) | `rating` 1–5; `comment` ≤500; `reports` ≤50; `status` visible/removed | 27 |
| `audit_logs` | Admin trail, written in the same transaction | `actorId` ObjectId or "system"; `before`/`after` objects | 4 |
| `booking_day_counters` | Daily-limit guard, `_id` = `userId:businessDate` | `count` ≥0 | 0 |
| `idempotency_keys` | Replay store, `_id` = `userId:key` | `requestHash`, `status`, `body` | 0 |

### Indexes (exact keys/options, `schema.py:406-478`) and the query each serves

"Query" verified by grepping the services; *no current query* means no code path uses it.

| Collection | Name | Keys / options | Serves |
|---|---|---|---|
| bookings | `uniq_confirmed_slot` | `{courtId:1, slotStart:1}` **unique, partialFilterExpression `{status:"confirmed"}`** | Double-booking guard (insert in T1 fails E11000); per-court slot lookups |
| bookings | `booker_newest` | `{bookerId:1, slotStart:-1}` | My bookings (as booker) `services/bookings.py:467`; delete-account check `account.py:52` |
| bookings | `player_newest` | `{"players.userId":1, slotStart:-1}` | My bookings (accepted invitee), recent players, account anonymisation |
| bookings | `club_day` | `{clubId:1, businessDate:1, status:1}` | Availability matrix, manager Today, reports |
| bookings | `uniq_code` | `{code:1}` unique | `GET /b/{code}`; code clash → retry (`bookings.py:277`) |
| bookings | `status_end` | `{status:1, slotEnd:1}` | Auto-complete job `jobs.py:40` |
| users | `uniq_email`, `uniq_username`, `uniq_phone` | each unique | Login by email or username; duplicate → friendly 409 (`auth.py:33`) |
| users | `user_text` | text on name, email, username | *No current query* (admin search uses escaped case-insensitive regex, `admin.py:55-59`) |
| sessions | `uniq_refresh` | `{refreshTokenHash:1}` unique | Refresh lookup |
| sessions | `session_user` | `{userId:1}` | Revoke all sessions (password change, role change) |
| sessions | `session_family` | `{family:1}` | Reuse detection revokes the family (`auth.py:317-319`) |
| sessions | `ttl_expires` | `{expiresAt:1}` TTL 0 | Cleanup |
| tokens | `uniq_token` / `ttl_expires` | `{tokenHash:1}` unique / `{expiresAt:1}` TTL 0 | Link lookup / cleanup |
| clubs | `geo_location` | `{location:"2dsphere"}` sparse | *No current query* (kept for data completeness, D3) |
| clubs | `club_text` | text on name, area, address | *No current query* (search uses escaped regex on name/area, `clubs.py:173-174`) |
| clubs | `status_gov` | `{status:1, governorate:1}` | Search filter (approved + governorate) |
| clubs | `uniq_slug` | `{slug:1}` unique | `/clubs/{slug}` |
| courts | `club_active` | `{clubId:1, isActive:1}` | Courts of a club |
| payments | `booking_ledger` | `{bookingId:1, createdAt:1}` | Ledger per booking, refunds, net paid (`cancellation.py:30-32`, `bookings.py:324`) |
| payments | `club_ledger` | `{clubId:1, createdAt:-1}` | *No current query* (reports aggregate bookings) |
| waitlist_entries | `uniq_waitlist` | `{clubId, courtId, slotStart, userId}` unique | One entry per player per slot (BR-60) |
| waitlist_entries | `club_slot` | `{clubId:1, slotStart:1}` | Notify all on free, Hot rule count (`waitlist.py:55`) |
| waitlist_entries | `user_slot` | `{userId:1, slotStart:1}` | My waitlists (`waitlist.py:39,68`) |
| notifications | `user_newest` / `user_unread` / `ttl_180d` | `{userId:1, createdAt:-1}` / `{userId:1, read:1}` / `{createdAt:1}` TTL 180 d | Alerts list / unread badge / retention |
| reviews | `uniq_booking_user` | `{bookingId:1, userId:1}` unique | Once per player per booking → 409 ALREADY_REVIEWED (`reviews.py:129`) |
| reviews | `club_reviews` | `{clubId:1, status:1, createdAt:-1}` | Club page reviews |
| reviews | `reported_queue` | `{reportCount:-1, createdAt:-1}` partial `{status:"visible", reportCount:{$gt:0}}` | Admin moderation queue + count (`admin.py:77,360`) |
| audit_logs | `ttl_1y` / `actor_time` / `target` / `action_time` | `{timestamp:1}` TTL 1 y / `{actorId:1, timestamp:-1}` / `{collection:1, documentId:1}` / `{action:1, timestamp:-1}` | Retention / admin filter by actor / by document / by action prefix |
| booking_day_counters | `ttl_expires` | `{expiresAt:1}` TTL 0 | Cleanup (expires 2 days after the slot) |
| idempotency_keys | `ttl_24h` | `{createdAt:1}` TTL 24 h | Cleanup |

Known gap carried from PR1 (still true): a `completed`/`no_show` booking leaves the partial index, so the DB alone would accept a new booking for that past slot; the API refuses any slot that has started (`check_bookable`, `services/bookings.py:62-63`).

---

## 5. Full API endpoint list (94 operations, 11 routers)

Generated by importing `app.main.ROUTERS` and reading each route's policy marker (`__padelhub_policy__`). Policy counts: **18 public, 25 any logged-in user, 16 player, 21 club manager, 14 admin**. "Collections reached" is a static call-graph closure over the services (reads and writes, so it is an upper bound); every non-public route also reads `users` in the auth dependency. Docs UI: `/api/docs`, schema `/api/openapi.json`.

| Method | Path | Policy | Handler (`app/api/v1/<module>.<function>`) | Collections reached (static call graph) |
|---|---|---|---|---|
| GET | `/api/v1/health` | Public | `health.health` | — |
| GET | `/api/v1/health/ready` | Public | `health.ready` | — |
| POST | `/api/v1/auth/register` | Public | `auth.register` | audit_logs, bookings, clubs, courts, notifications, sessions, tokens, users |
| POST | `/api/v1/auth/login` | Public | `auth.login` | clubs, sessions, users |
| POST | `/api/v1/auth/refresh` | Public | `auth.refresh` | clubs, sessions, users |
| POST | `/api/v1/auth/logout` | Public | `auth.logout` | sessions |
| POST | `/api/v1/auth/verify-email` | Public | `auth.verify_email` | clubs, tokens, users |
| POST | `/api/v1/auth/verify-email/resend` | Any logged-in user | `auth.resend_verification` | tokens |
| POST | `/api/v1/auth/forgot-password` | Public | `auth.forgot_password` | tokens, users |
| POST | `/api/v1/auth/reset-password` | Public | `auth.reset_password` | audit_logs, sessions, tokens, users |
| GET | `/api/v1/me` | Any logged-in user | `me.me` | clubs |
| PATCH | `/api/v1/me` | Any logged-in user | `me.update_me` | audit_logs, clubs, users |
| PATCH | `/api/v1/me/password` | Any logged-in user | `me.change_password` | audit_logs, clubs, sessions, users |
| PATCH | `/api/v1/me/preferences` | Any logged-in user | `me.update_preferences` | clubs, users |
| DELETE | `/api/v1/me` | Player | `me.delete_me` | audit_logs, avatars, bookings, notifications, sessions, tokens, users, waitlist_entries |
| GET | `/api/v1/me/avatar` | Any logged-in user | `me.get_avatar` | avatars |
| PUT | `/api/v1/me/avatar` | Any logged-in user | `me.put_avatar` | avatars, clubs, users |
| DELETE | `/api/v1/me/avatar` | Any logged-in user | `me.delete_avatar` | avatars, clubs, users |
| GET | `/api/v1/me/usual` | Player | `me.my_usual` | bookings, clubs, courts, waitlist_entries |
| GET | `/api/v1/clubs` | Public | `clubs.search_clubs` | bookings, clubs, courts, waitlist_entries |
| GET | `/api/v1/clubs/stats` | Public | `clubs.club_stats` | bookings, clubs, courts, waitlist_entries |
| GET | `/api/v1/clubs/glance` | Public | `clubs.clubs_glance` | bookings, clubs, courts, waitlist_entries |
| GET | `/api/v1/clubs/{slug}/reviews` | Public | `clubs.club_reviews` | clubs, reviews, users |
| GET | `/api/v1/clubs/{slug}` | Public | `clubs.club_detail` | clubs, courts |
| GET | `/api/v1/clubs/{slug}/availability` | Public | `clubs.club_availability` | bookings, clubs, courts, waitlist_entries |
| GET | `/api/v1/availability/alternatives` | Public | `clubs.alternatives` | bookings, clubs, courts, waitlist_entries |
| POST | `/api/v1/payments/tokens` | Player | `payments.create_token` | — |
| GET | `/api/v1/notifications` | Any logged-in user | `notifications.list_notifications` | notifications |
| GET | `/api/v1/notifications/unread-count` | Any logged-in user | `notifications.unread_count` | notifications |
| POST | `/api/v1/notifications/read-all` | Any logged-in user | `notifications.read_all` | notifications |
| POST | `/api/v1/notifications/{notification_id}/read` | Any logged-in user | `notifications.read_one` | notifications |
| POST | `/api/v1/bookings` | Player, email verified | `bookings.create_booking` | audit_logs, booking_day_counters, bookings, clubs, courts, idempotency_keys, notifications, payments, reviews, tokens, users, waitlist_entries |
| GET | `/api/v1/bookings` | Any logged-in user | `bookings.list_bookings` | bookings, clubs, courts, payments, reviews, users |
| GET | `/api/v1/bookings/{booking_id}` | Any logged-in user | `bookings.get_booking` | bookings, clubs, courts, payments, reviews, users |
| GET | `/api/v1/bookings/{booking_id}/share` | Any logged-in user | `bookings.share` | bookings, clubs, courts |
| GET | `/api/v1/bookings/{booking_id}/calendar.ics` | Any logged-in user | `bookings.calendar` | bookings, clubs, courts |
| GET | `/api/v1/b/{code}` | Public | `bookings.public_booking` | bookings, clubs, courts |
| POST | `/api/v1/bookings/{booking_id}/cancel` | Any logged-in user | `bookings.cancel_booking` | audit_logs, booking_day_counters, bookings, clubs, courts, notifications, payments, reviews, users, waitlist_entries |
| POST | `/api/v1/bookings/{booking_id}/payments` | Any logged-in user | `bookings.pay_share` | audit_logs, bookings, clubs, courts, idempotency_keys, notifications, payments, reviews, users |
| GET | `/api/v1/bookings/{booking_id}/payments` | Any logged-in user | `bookings.ledger` | bookings, payments |
| POST | `/api/v1/bookings/{booking_id}/players/{index}/cash` | Any logged-in user | `bookings.mark_cash` | audit_logs, bookings, clubs, courts, payments, reviews, users |
| POST | `/api/v1/bookings/{booking_id}/invitees` | Any logged-in user | `bookings.add_invitee` | audit_logs, bookings, clubs, courts, notifications, payments, reviews, tokens, users |
| DELETE | `/api/v1/bookings/{booking_id}/invitees/{index}` | Any logged-in user | `bookings.withdraw_invitee` | audit_logs, bookings, clubs, courts, notifications, payments, reviews, users |
| POST | `/api/v1/bookings/{booking_id}/leave` | Any logged-in user | `bookings.leave_game` | audit_logs, bookings, notifications, users |
| GET | `/api/v1/invitations/claim` | Public | `invitations.claim_preview` | bookings, clubs, courts, tokens, users |
| POST | `/api/v1/invitations/claim` | Player | `invitations.claim` | bookings, clubs, courts, notifications, tokens, users |
| GET | `/api/v1/invitations/{invitation_id}` | Any logged-in user | `invitations.get_invitation` | bookings, clubs, courts |
| POST | `/api/v1/invitations/{invitation_id}/accept` | Player | `invitations.accept` | audit_logs, bookings, clubs, courts, idempotency_keys, notifications, payments, reviews, users |
| POST | `/api/v1/invitations/{invitation_id}/decline` | Player | `invitations.decline` | audit_logs, bookings, notifications, payments, users |
| POST | `/api/v1/waitlist` | Player | `invitations.join_waitlist` | bookings, clubs, courts, waitlist_entries |
| GET | `/api/v1/waitlist` | Player | `invitations.my_waitlist` | clubs, courts, waitlist_entries |
| DELETE | `/api/v1/waitlist/{entry_id}` | Player | `invitations.leave_waitlist` | waitlist_entries |
| GET | `/api/v1/users/search` | Player | `invitations.search_users` | users |
| GET | `/api/v1/me/recent-players` | Player | `invitations.recent_players` | bookings, users |
| GET | `/api/v1/manager/club` | Club manager | `manager.get_club` | clubs, courts |
| PATCH | `/api/v1/manager/club` | Club manager | `manager.patch_club` | audit_logs, clubs, courts |
| PUT | `/api/v1/manager/club/schedule` | Club manager | `manager.put_schedule` | audit_logs, booking_day_counters, bookings, clubs, courts, notifications, payments, users, waitlist_entries |
| PUT | `/api/v1/manager/club/pricing` | Club manager | `manager.put_pricing` | audit_logs, clubs, courts |
| POST | `/api/v1/manager/club/special-schedules` | Club manager | `manager.add_special` | audit_logs, booking_day_counters, bookings, clubs, courts, notifications, payments, users, waitlist_entries |
| PATCH | `/api/v1/manager/club/special-schedules/{special_id}` | Club manager | `manager.edit_special` | audit_logs, booking_day_counters, bookings, clubs, courts, notifications, payments, users, waitlist_entries |
| DELETE | `/api/v1/manager/club/special-schedules/{special_id}` | Club manager | `manager.delete_special` | audit_logs, booking_day_counters, bookings, clubs, courts, notifications, payments, waitlist_entries |
| POST | `/api/v1/manager/club/resubmit` | Club manager | `manager.resubmit` | audit_logs, clubs, courts |
| GET | `/api/v1/manager/courts` | Club manager | `manager.list_courts` | clubs, courts |
| POST | `/api/v1/manager/courts` | Club manager | `manager.create_court` | audit_logs, clubs, courts |
| PATCH | `/api/v1/manager/courts/{court_id}` | Club manager | `manager.patch_court` | audit_logs, booking_day_counters, bookings, clubs, courts, notifications, payments, users, waitlist_entries |
| POST | `/api/v1/manager/courts/{court_id}/blocks` | Club manager | `manager.add_block` | audit_logs, booking_day_counters, bookings, clubs, courts, notifications, payments, users, waitlist_entries |
| DELETE | `/api/v1/manager/courts/{court_id}/blocks/{block_id}` | Club manager | `manager.remove_block` | audit_logs, bookings, clubs, courts, notifications, users, waitlist_entries |
| GET | `/api/v1/manager/today` | Club manager | `manager.today` | bookings, clubs, courts |
| GET | `/api/v1/manager/flags` | Club manager | `manager.flags` | bookings, clubs |
| GET | `/api/v1/manager/bookings/{booking_id}` | Club manager | `manager.booking` | bookings, clubs, courts, users |
| POST | `/api/v1/manager/bookings/{booking_id}/status` | Club manager | `manager.booking_status` | audit_logs, bookings, clubs, courts, users |
| POST | `/api/v1/manager/bookings` | Club manager | `manager.walk_in` | audit_logs, bookings, clubs, courts, users, waitlist_entries |
| POST | `/api/v1/manager/bookings/{booking_id}/cancel` | Club manager | `manager.club_cancel` | audit_logs, booking_day_counters, bookings, clubs, courts, notifications, payments, users, waitlist_entries |
| GET | `/api/v1/manager/reports` | Club manager | `manager.reports` | bookings, clubs, courts |
| GET | `/api/v1/manager/reports.csv` | Club manager | `manager.reports_csv` | bookings, clubs, courts |
| GET | `/api/v1/bookings/{booking_id}/review` | Player | `reviews.my_review` | bookings, clubs, courts, reviews |
| POST | `/api/v1/bookings/{booking_id}/review` | Player | `reviews.write_review` | audit_logs, bookings, clubs, reviews |
| PATCH | `/api/v1/reviews/{review_id}` | Player | `reviews.edit_review` | audit_logs, clubs, reviews |
| DELETE | `/api/v1/reviews/{review_id}` | Player | `reviews.delete_review` | audit_logs, clubs, reviews |
| POST | `/api/v1/reviews/{review_id}/report` | Any logged-in user | `reviews.report_review` | reviews |
| GET | `/api/v1/admin/overview` | Admin | `admin.overview` | clubs, reviews |
| GET | `/api/v1/admin/clubs` | Admin | `admin.clubs` | clubs, courts, users |
| GET | `/api/v1/admin/clubs/{club_id}` | Admin | `admin.club` | clubs, courts, users |
| POST | `/api/v1/admin/clubs/{club_id}/approve` | Admin | `admin.approve` | audit_logs, clubs, courts, notifications, users |
| POST | `/api/v1/admin/clubs/{club_id}/reject` | Admin | `admin.reject` | audit_logs, clubs, courts, notifications, users |
| POST | `/api/v1/admin/clubs/{club_id}/suspend` | Admin | `admin.suspend` | audit_logs, clubs, courts, notifications, users |
| POST | `/api/v1/admin/clubs/{club_id}/reinstate` | Admin | `admin.reinstate` | audit_logs, clubs, courts, notifications, users |
| GET | `/api/v1/admin/users` | Admin | `admin.users` | clubs, users |
| PATCH | `/api/v1/admin/users/{user_id}` | Admin | `admin.patch_user` | audit_logs, booking_day_counters, bookings, clubs, courts, notifications, payments, sessions, users, waitlist_entries |
| GET | `/api/v1/admin/reviews` | Admin | `admin.reviews` | clubs, reviews, users |
| POST | `/api/v1/admin/reviews/{review_id}/remove` | Admin | `admin.remove_review` | audit_logs, clubs, notifications, reviews, users |
| POST | `/api/v1/admin/reviews/{review_id}/keep` | Admin | `admin.keep_review` | audit_logs, clubs, notifications, reviews, users |
| GET | `/api/v1/admin/audit` | Admin | `admin.audit_log` | audit_logs, users |
| POST | `/api/v1/admin/bookings/{booking_id}/cancel` | Admin | `admin.cancel_booking` | audit_logs, booking_day_counters, bookings, clubs, courts, notifications, payments, users, waitlist_entries |

Rate limits (`app/core/ratelimit.py:12-15`, slowapi per client IP): auth endpoints `5/minute;20/hour` (register, login, forgot, reset, verify), `POST /payments/tokens` 10/min, `POST /bookings` 10/min, default 120/min on everything else.

---

## 6. RBAC

See `diagrams/rbac-matrix.svg`.

- Roles: `player`, `club_manager`, `admin` (+ guest = no token). Stored in `users.role`.
- Enforcement: `app/auth/deps.py`. Every route has exactly one policy dependency: `public` (`deps.py:98`), `logged_in` (`deps.py:108`), or `require_roles(...)` (`deps.py:111-119`; aliases `player`, `verified_player`, `manager`, `admin` at `deps.py:122-125`). `tests/unit/test_rbac_policy.py` (`test_every_route_declares_a_policy`, `test_policy_names_are_known`) fails the build otherwise.
- Every request re-loads the user from MongoDB: `deleted` → 401, not `active` → 403 `ACCOUNT_DEACTIVATED`, JWT `ver` ≠ `users.tokenVersion` → 401 (`check_token_still_valid`, `deps.py:74-82`). Role change / (de)activation bumps `tokenVersion` and revokes sessions (P-18).
- Booking creation needs `verified_player` (role player **and** `emailVerified`, D9).
- Ownership in services: `viewer_role` (`services/bookings.py:311-319`) returns booker/invitee/manager (same club)/admin/none; "none" → **404** (no existence leak). Managers act only on `users.clubId` re-read from the DB (`require_manager_club`, `deps.py:129-133`).
- Player: browse, book, invite/split/pay, cancel own (booker), waitlist, review, delete own account. Club manager: own club's settings, courts, blocks, Today, walk-ins, status changes, reports/CSV, no-show flags, club cancel (never late), mark cash, see phones of players who booked at the club (D15). Admin: club lifecycle, users/roles/status, review moderation, audit log, cancel any booking, view any booking.
- DB level: the API connects as `padelhub_app` (readWrite on `padelhub` only); schema changes need root (setup container); backups use `padelhub_backup` (backup role).
- Frontend guards (`frontend/src/app/guards.tsx`, `RequireRole`/`GuestOnly`) are UX only.

---

## 7. Transactions & concurrency

Helper: `run_txn` (`backend/app/db/transactions.py:21-28`) = `session.with_transaction(fn, read_concern majority, write_concern majority, read_preference primary)`. The PyMongo driver retries the callback on `TransientTransactionError` and the commit on `UnknownTransactionCommitResult`. Client: `retryWrites=True` (`db/client.py:15`).

**36 transactional operations** (each `await run_txn(...)`, file:line):

| Area | Operations |
|---|---|
| Booking | `create_booking` `services/bookings.py:263` (T1; see sequence diagram) |
| Money | `pay` `booking_money.py:143`; `mark_cash` `booking_money.py:211` |
| Cancel | `cancel` `cancellation.py:192` (status filter `status:"confirmed"` → refunds via ledger → counter −1 → notifications to players + whole waitlist → audit) |
| Invitations | `respond` `invitations.py:146`; `leave` :199; `add_invitee` :267; `withdraw` :308; `attach_invite_token` :375 |
| Manager | `set_status` `manager_ops.py:309`; `add_walk_in` :372; `update_schedule` `manager_settings.py:233`; `update_pricing` :264; `update_profile` :310; `resubmit` :335; `upsert_special` :398; `delete_special` :423; `create_court` :467; `update_court` :524; `add_block` :567; `remove_block` :620 |
| Admin | `club_action` `admin.py:227`; `patch_user` :344; `moderate` :446 |
| Account | `register` `auth.py:228`; `reset_password` `auth.py:384`; `update_profile` `profile.py:52`; `change_password` `profile.py:88`; `delete_account` `account.py:108`; `set_avatar` `avatars.py:77`; `remove_avatar` `avatars.py:88` |
| Reviews | `create` `reviews.py:144`; `update` :183; `delete` :205 (rating counters `$inc` in the same txn) |
| Jobs | `review_prompts` `jobs.py:77`; `payment_reminders` :121; `expire_invites` :169 |

Concurrency mechanisms:
- **Unique partial index guard** `uniq_confirmed_slot` (`schema.py:408-413`): `insert_one` in T1 (`bookings.py:187`) → `DuplicateKeyError` → **409 `SLOT_TAKEN`** with alternatives (`bookings.py:265-274`). Walk-ins hit the same guard (`manager_ops.py:374-378`).
- **Daily limit** (D10, max 2/day/booker): conditional upsert on `booking_day_counters` `{_id: "user:day", count: {$lt: 2}}` `$inc` (`bookings.py:188-193`); at the limit the filter misses, the upsert collides on `_id` → 409 `DAILY_LIMIT` (`bookings.py:275-276`).
- **Retry logic**: booking code clash (`uniq_code`) re-runs the whole transaction up to 5 attempts (`bookings.py:261, 277`; `manager_ops.py:370`). No other app-level retries; transient errors are retried by the driver.
- **Optimistic versioning**: clubs `_versioned_club_update` (`manager_settings.py:147-154`, filter `{_id, version}` + `$inc version`) and courts (`manager_settings.py:503-504`); stale → **409 `VERSION_CONFLICT`** with the latest settings (`manager_settings.py:138-143`). (spec says the same.)
- **Compare-and-set on embedded fields**: share payments filter on the current `players.i.paidFils` and `status:"confirmed"`; mismatch → 409 "This booking just changed. Try again." (`booking_money.py:88-99`). *spec/04 says "stale → retry once"; the code does not retry.*
- **Status-filtered updates**: cancel matches `{_id, status:"confirmed"}`, `modified_count != 1` → 409 `ALREADY_CANCELLED` (`cancellation.py:125-141`).
- **Idempotency keys** (`services/idempotency.py:29-55`): `POST /bookings` requires `Idempotency-Key` (8–100 chars); same key+body replays the stored response; different body → 422. Stored after the transaction (not inside it); parallel duplicates suppressed with `DuplicateKeyError`.
- **Lockout counter**: atomic `$inc failedLogins` with `return_document` (`auth.py:250-260`).
- **Refresh rotation race**: conditional revoke `{_id, revokedAt:None}`; a parallel refresh that loses is treated as reuse (`auth.py:309-313`).
- Proof: `tests/integration/test_booking_race.py::test_fifty_simultaneous_requests_exactly_one_succeeds` (50 concurrent → 1×201, 49×409; runs in CI); k6 `backend/load/race.js` (8 Nov local: 1 created, 49 SLOT_TAKEN, 0 other); `test_db_infra.py::test_transaction_rolls_back_every_write`; `test_bookings.py::test_declined_card_rolls_everything_back`.

---

## 8. Security measures implemented (with file references)

| Measure | Implementation | Reference |
|---|---|---|
| Password hashing | bcrypt, cost **12**, input truncated to 72 bytes, run in a worker thread (P-02); dummy hash for unknown users (no timing leak) | `core/security.py:15,19-33`; `services/auth.py:156,280-283` |
| Password policy (P-26) | 8–128 chars, ≥1 letter and ≥1 digit, not in a ~70-entry common list, must not contain username or email name; live checklist + 4-step strength bar in the UI | `core/passwords.py:92-106`; `frontend/src/lib/password.ts` |
| Lockout (D12) | 5 consecutive failures → locked 15 min (423 `ACCOUNT_LOCKED`), reset on success | `services/auth.py:245-273` |
| Access token | JWT HS256, 15 min, claims sub/role/clubId/ver/iat/exp/jti; `exp`+`sub` required | `core/security.py:45-62`; `core/config.py` |
| Refresh token | 256-bit random, stored as SHA-256 in `sessions`, 7 days, **rotated on every use; reuse revokes the whole family** | `services/auth.py:82-104,292-320` |
| Refresh cookie | `ph_rt`, `HttpOnly`, `Secure` in production/preview, `SameSite=Lax`, `Path=/api/v1/auth`, Max-Age 7 d | `api/v1/auth.py:15-29` |
| CSRF (cookie endpoints) | requires `X-Requested-With: fetch` and, if sent, an `Origin` equal to `APP_BASE_URL` or a dev origin | `api/v1/auth.py:36-45` |
| Verify / reset links | single-use tokens, stored hashed; verify 24 h, reset 30 min; reset bumps tokenVersion and revokes sessions | `services/auth.py:30-31,354-384` |
| CORS | **off in production** (same origin); dev allowlist localhost/127.0.0.1 :5173/:4173 | `main.py:67-74`; `core/config.py` |
| Security headers | `X-Content-Type-Options nosniff`, `Referrer-Policy strict-origin-when-cross-origin`, `Permissions-Policy camera=(), microphone=(), geolocation=()`, `X-Frame-Options DENY`, `COOP same-origin`; CSP for SPA (`default-src 'self'; script-src 'self'; …; frame-ancestors 'none'`) and `default-src 'none'` for API JSON; HSTS `max-age=31536000; includeSubDomains` in production; `Cache-Control: no-store` on credentialed responses | `core/headers.py`; verified live with `curl -I` |
| Input guard | middleware rejects JSON keys starting with `$` or containing `.` (recursive, depth 32) → 422; body > 256 KB → 413; invalid JSON → 400 | `core/input_guard.py:14-60` |
| Strict models | every request model `extra="forbid"`, strings stripped | `models/common.py:12` |
| DB-side validation | strict `$jsonSchema` on all 14 collections | `db/schema.py` |
| Regex safety | all user search text passed through `re.escape` and length-capped (60) | `services/clubs.py:173`, `services/admin.py:59` |
| Invalid ids | bad ObjectId → 404, never 500 | `db/collections.py:74-82` |
| Avatar validation (P-27) | data URL only for webp/jpeg/png; base64 strict; ≤ 100 KB; **magic-byte sniff must match the declared type**; owner-only read; deleted with the account | `services/avatars.py:24-59` |
| Card handling (D1) | simulated gateway; card number/CVC validated then discarded; token = HMAC-SHA256 signed payload (brand, last4, owner, 10-min expiry), constant-time compare; only 4242… approved | `payments/gateway.py:1-140` |
| Audit logging | `audit.record` inside the same transaction; drops passwordHash, token hashes, lockout fields; masks phone to last 4; TTL 1 year; admin-only read | `services/audit.py:12-60` |
| Rate limiting | slowapi per client IP (see §5) | `core/ratelimit.py` |
| Client IP | `CLIENT_IP_HEADER` (=`CF-Connecting-IP` behind Cloudflare, P-28) used only if it parses as an IP; else rightmost `TRUSTED_PROXY_HOPS` entry of X-Forwarded-For (prod 1); else socket peer | `core/net.py:20-33`; `deploy/compose.yaml:69-70` |
| Privacy (D15, NFR11) | phones only to managers of a club the player booked at, and admins; account deletion anonymises (BR-112) | `test_manager_ops.py::test_phones_only_reach_the_booking_club_and_admins`; `services/account.py:39-108` |
| Open redirect | `safeNext` on post-login `?next=` (no backslash/control chars) | `frontend/src/lib/safeNext.ts`, commit `9c57e21` |
| Container hardening | app `read_only: true` + tmpfs `/tmp`, `cap_drop: ALL`, `no-new-privileges:true`, non-root uid 10001, loopback-only port | `deploy/compose.yaml:74-82`; `Dockerfile:44-45` |
| DB access control | keyFile + users; least-privilege `padelhub_app` (readWrite padelhub) / `padelhub_backup` (backup) / root only in setup; no published Mongo port | `deploy/mongo/entrypoint.sh`, `init.js` |
| Secrets | only in server `deploy/.env` (git-ignored; template `deploy/.env.example`, `openssl rand -hex 32`); Deploy workflow never reads it; gitleaks secret scan in CI; seed refuses production without `--password` (P-05) | `.github/workflows/deploy.yml` header; `ci.yml` secrets job |
| Dependency audits | `pip-audit --strict` and `pnpm audit --prod --audit-level high` in CI; Dependabot (npm, pip, actions, docker) | `ci.yml`; `.github/dependabot.yml` |
| Scans (8 Nov, local) | OWASP ZAP baseline 0 warn / API scan 0 warn; pip-audit clean; pnpm audit 3 moderate (1 mitigated by safeNext, 2 n/a) | `docs/evidence/security.md`, `docs/evidence/zap/` |
| Not implemented | TLS between app and MongoDB (internal Docker network, plaintext); encryption at rest (unless the host disk is encrypted, unverified); production backups are not encrypted (age is optional, manual) | — |

---

## 9. Backup & recovery

See `diagrams/backup-recovery.svg`.

- **Mechanism**: `backup` container (`mongo:8.0`) runs `deploy/mongo/backup-loop.sh`: `mongodump --uri <padelhub_backup> --db padelhub --gzip --archive=/backups/padelhub-<UTC>.archive.gz`, then writes `.sha256`; failed dumps are logged and the partial file removed.
- **Schedule**: every `BACKUP_INTERVAL_SECONDS` (default 3600 = hourly; not overridden in compose).
- **Retention**: newest `BACKUP_KEEP=168` (7 days) archives; older ones deleted with their checksums (`deploy/compose.yaml:112`).
- **Location**: host `deploy/backups/` on the same server. Off-site copy is **manual** (scp; optional `age` encryption) per `docs/hosting-guide.md` "Backups".
- **Restore procedure** (`padelhub_db/restore.sh <archive> [target_db]`): verify SHA-256 → decrypt `.age` if needed → `mongorestore --drop` into `padelhub_restore` (namespace rename; restoring over live needs `ALLOW_LIVE_RESTORE=yes`) → compare per-collection counts → `check_integrity.py` (Σ shares = price; paidFils/cashFils = ledger; refunds ≤ charges; ≤1 confirmed per court+slot; ratings = visible reviews). Real recovery on the server: hosting guide "Restoring a backup" (mongorestore as root, without nsFrom/nsTo). Local backups: `padelhub_db/backup.sh` (optional age encryption).
- **Drill result** (`docs/evidence/restore-drill.md`, 8 Nov 2026, local Docker, MongoDB 8.0, seed v2 + one k6 race run): 26,048-byte age-encrypted archive; checksum ok; restored 13 collections (bookings 150, payments 143, users 72, reviews 26, courts 19, clubs 7, idempotency_keys 50, …); **counts match**; integrity "ledger rebuild matches every booking" (150 bookings, 120 card ledger rows); **7 s** restore + verify; tamper test (1 appended byte) → `checksum mismatch`, exit 1, nothing written. RPO ≤ 1 h.
- Not yet shown: a drill on the production server; a drill including the `avatars` collection (added 11 Nov); the proposal's 30-day retention, off-site cloud copies and Atlas snapshots.
- History: a scheduled GitHub Actions backup workflow (`backup.yml`, added `24206fc`) was **removed** in `e97527a` when self-hosting moved backups into the compose `backup` container. `spec/00-decisions.md` T12 still says "backups via scheduled GitHub Actions".
- Example archives exist in the working copy's `deploy/backups/` (9–11 Nov, git-ignored), showing the hourly cadence.

---

## 10. Testing

| Layer | Count | Tools | Notes |
|---|---|---|---|
| Backend | **218 tests** (30 files: 7 unit files, 19 integration files, 4 top-level) — 218 passed, coverage 88.94 % | pytest 9.2, pytest-asyncio, hypothesis, time-machine, httpx | Needs a replica set; CI uses MongoDB 7.0; `fail_under = 60` |
| Frontend unit | **124 tests in 30 files**, all pass; statements 70.16 % | Vitest 5.1 + Testing Library + jsdom + MSW | threshold 40 % in `vitest.config.ts` |
| E2E | **19 tests**, 8 spec files: `ac01-02-discovery` (3), `ac03-06-booking` (4), `ac07-08-cancel-waitlist` (3), `ac09-reviews` (1), `ac10-manager-hours` (1), `ac11-admin-approval` (1), `ac12-keyboard-a11y` (5: keyboard + 4 axe sweeps), `smoke` (1) | Playwright 1.65 + @axe-core/playwright | Projects: `chromium-desktop` (1280), `chromium-mobile` (Pixel 7, 390), `firefox-desktop` (1280), `webkit-mobile` (iPhone 14, 390); 76/76 on 9 Nov; also 19/19 on chromium-desktop and webkit-mobile against the self-hosted stack |
| Load / race | `race.js` (50 simultaneous bookings → 1×201, 49×409), `load.js` (50 VUs, p95 112 ms, 0 % errors) | k6 0.57 | local runs 8 Nov |
| Audits | Lighthouse 12.6 mobile (A11y 100; Perf `/play` 87, `/login` 87, `/` 52, club 49); axe 0 critical/serious; W3C Nu 0 errors on 9 pages; ZAP 0 warnings | | `docs/evidence/*.md` |

CI jobs (exact names, `.github/workflows/ci.yml`): **Backend (lint, types, tests)**, **Frontend (lint, types, tests, build)**, **E2E (Playwright + axe)** (only on `workflow_dispatch`, P-30; never run that way yet), **Production image (build + smoke test)**, **Secret scan**. Deploy workflow job: **Deploy to production**. Release workflow job: `image`.

---

## 11. Requirements traceability (docs/03-requirements.md, verified)

Every file and test name below exists in the repo (checked by script). Status: ✔ implemented, ◐ partial / changed, ✘ not done.

### Use cases

| UC | Status | Endpoints | Screens (frontend/src/pages) | Tests |
|---|---|---|---|---|
| UC1 Register & log in | ✔ | `/auth/*`, `/me*` | `auth/AuthPage.tsx`, `AccountLinks.tsx`, `me/MePage.tsx` | `test_auth.py` (22), `test_auth_hardening.py` (5), `auth.test.tsx`, `me.test.tsx` |
| UC2 Search & availability | ✔ (no "near me", D3) | `GET /clubs`, `/clubs/{slug}`, `/availability`, `/availability/alternatives`, `/clubs/glance` | `play/Play.tsx`, `club/ClubPage.tsx`, `AvailabilityGrid.tsx` | `test_availability.py` (12), `test_play.py`, `play.test.tsx`, `club.test.tsx`, E2E AC1–2 |
| UC3 Book | ✔ (card sim + pay at club, D1) | `POST /payments/tokens`, `POST /bookings`, `/b/{code}`, `.ics`, `/share` | `book/BookPage.tsx`, `ConfirmedPage.tsx` | `test_bookings.py` (13), `test_booking_race.py`, `test_gateway.py`, `book.test.tsx`, `confirmed.test.tsx`, E2E AC3–6 |
| UC4 Invite & split | ✔ | `/bookings/{id}/invitees`, `/payments`, `/players/{i}/cash`, `/invitations/*`, `/users/search`, `/me/recent-players` | BookPage (InvitePicker), bookings page, alerts | `test_booking_flows.py`, `test_splits.py`, `lib.test.ts`, E2E AC5 |
| UC5 Cancel | ✔ | `/bookings/{id}/cancel`, manager and admin cancel | `features/booking/CancelSheet.tsx` | `test_booking_flows.py`, `test_manager_ops.py`, E2E AC7 |
| UC6 Waitlist | ✔ (notify all, D2) | `/waitlist*` | `features/booking/WaitlistSheet.tsx` | `test_booking_flows.py::test_waitlist_join_rules_and_freed_slot_alert`, `test_jobs.py`, E2E AC8 |
| UC7 Notifications & WhatsApp | ✔ | `/notifications*`, `/bookings/{id}/share` (`waUrl` = `https://wa.me/?text=…`, `services/bookings.py:498-515`) | `alerts/AlertsPage.tsx`, WhatsAppSheet | `test_notifications.py`, `test_templates.py`, `alerts.test.tsx`, `whatsapp.test.tsx` |
| UC8 Reviews | ✔ (once per player, D7) | `/bookings/{id}/review`, `/reviews/{id}`, `/report` | `review/ReviewPage.tsx` | `test_reviews.py` (8), `review.test.tsx`, E2E AC9 |
| UC9 Club settings | ✔ | `/manager/club*`, `/manager/courts*` | `manager/club/*` | `test_manager_settings.py` (10), `settings.test.tsx`, E2E AC10 |
| UC10 Today & reports | ✔ | `/manager/today`, `/bookings*`, `/flags`, `/reports(.csv)` | `manager/TodayPage.tsx`, `ReportsPage.tsx` | `test_manager_ops.py` (10), `manager.test.tsx` |
| UC11 Admin | ✔ | `/admin/*` | `admin/AdminPage.tsx` + tabs | `test_admin.py` (10), `admin.test.tsx`, E2E AC11 |

### Functional requirements

| FR | Status | Implemented in | Tested by |
|---|---|---|---|
| FR01 Register player/manager | ✔ | `services/auth.py:144`, `api/v1/auth.py` | `test_auth.py::test_register_player_sends_verification_and_sets_cookie`, `::test_register_manager_creates_pending_club` |
| FR02 JWT 15 min + 7-day refresh cookie, logout, reset | ✔ | `services/auth.py`, `core/security.py` | `test_auth.py::test_refresh_rotates_and_logout_revokes`, `::test_forgot_and_reset_password`, `test_auth_hardening.py` |
| FR03 Deny-by-default RBAC | ✔ | `auth/deps.py` | `test_rbac_policy.py`, `test_manager_settings.py::test_players_and_other_managers_are_refused`, `test_admin.py::test_admin_only` |
| FR04 Search filters | ✔ (keyword = regex) | `services/clubs.py:155`; `pages/play/Play.tsx` | `test_availability.py::test_search_filters_matching_and_nearest`, `play.test.tsx`, E2E AC2 |
| FR05 Live 90-min availability | ✔ | `services/availability.py`, `slots.py`, `pricing.py` | `test_slots_pricing.py` (15), `test_availability.py` |
| FR06 Book instantly; pay at venue | ◐ changed: card simulation **or** pay at club (D1) | `services/bookings.py:123`, `payments/gateway.py` | `test_bookings.py::test_book_pay_at_club`, `::test_declined_card_rolls_everything_back` |
| FR07 Reject double booking + alternative | ✔ | `uniq_confirmed_slot`, `clubs.alternatives` | `test_booking_race.py`, `test_bookings.py::test_slot_taken_returns_alternatives_and_charges_nothing`, k6 race |
| FR08 Code + .ics | ✔ | `bookings.new_code`, `/calendar.ics` | `test_bookings.py::test_view_list_share_ics_and_public_link`, `confirmed.test.tsx` |
| FR09 Invite ≤3, accept/decline | ✔ | `services/invitations.py` | `test_booking_flows.py::test_accept_and_pay_share_by_card`, `::test_decline_recalculates_unpaid_shares` |
| FR10 Equal shares; paid at club | ✔ | `services/splits.py`, `booking_money.py` | `test_splits.py` (9), `test_booking_flows.py::test_booker_marks_cash_and_undoes_it` |
| FR11 Cancel by player/manager/admin | ✔ | `services/cancellation.py` | `test_booking_flows.py::test_cancel_on_time_refunds_and_notifies`, `::test_invitee_cannot_cancel_and_started_games_cannot_be_cancelled` |
| FR12 Deadline + late flag | ✔ | `cancellation.is_late`, `refund_all` | `::test_late_cancel_keeps_payment`, `::test_manager_cancel_is_never_late_and_refunds` |
| FR13 Join/leave waitlist | ✔ | `services/waitlist.py` | `::test_waitlist_join_rules_and_freed_slot_alert` |
| FR14 Notify whole waitlist | ✔ | `cancellation.notify_waitlist` `:66` | same + `test_manager_settings.py::test_block_lists_then_cancels_affected_and_unblock_notifies_waitlist`, E2E AC8 |
| FR15 In-app + email, opt-out | ✔ | `services/notifications.py:84-101`, `email.py`, `templates.py` | `test_notifications.py::test_deliver_respects_email_preference`, `test_templates.py` |
| FR16 WhatsApp share | ✔ | `bookings.share_text` | `test_bookings.py::test_view_list_share_ics_and_public_link`, `whatsapp.test.tsx` |
| FR17 Review after completed | ✔ | `services/reviews.py` | `test_reviews.py::test_only_completed_recent_games_can_be_reviewed` |
| FR18 Courts, hours, pricing, deadline | ✔ | `services/manager_settings.py` | `test_manager_settings.py`, E2E AC10 |
| FR19 Special schedules, blocks | ✔ | `upsert_special`, `add_block` | `::test_special_closed_day_conflicts_and_overlap`, `::test_block_lists_then_cancels_affected…` |
| FR20 Check-in/complete/no-show/walk-in | ✔ | `services/manager_ops.py` | `test_manager_ops.py::test_check_in_window_then_complete_and_no_show_swaps`, `::test_walk_in_ignores_daily_limit_but_not_the_guard` |
| FR21 Reports + CSV | ✔ (computed live, no `club_daily_stats`) | `manager_ops.reports`, `report_csv` | `::test_reports_week_kpis_deltas_and_csv`, `::test_csv_neutralises_formulas` |
| FR22 Admin clubs, roles, status | ✔ | `services/admin.py` | `test_admin.py` (10) |
| FR23 Audit log, admin-only | ✔ | `services/audit.py`, `admin.list_audit` | `test_admin.py::test_audit_filters_and_redaction`, `test_db_infra.py::test_audit_redacts_secrets_and_phone` |
| FR24 Profile, prefs, history (+ avatar) | ✔ | `services/profile.py`, `account.py`, `avatars.py` | `test_me.py`, `test_account.py`, `test_avatar.py` (9) |

### Non-functional requirements

| NFR | Target | Status | Evidence |
|---|---|---|---|
| NFR01 Lighthouse ≥ 90, LCP ≤ 2.5 s | ◐ | Perf 87 on `/play`, `/login`; 52 / 49 on 3D pages; A11y 100 | `docs/evidence/lighthouse.md` |
| NFR02 p95 ≤ 500 ms @ 50 users | ✔ (local) | k6 p95 112 ms, 0 % errors | `backend/load/README.md` |
| NFR03 50 requests → exactly 1 | ✔ | pytest + k6 | `test_booking_race.py`, `race.js` |
| NFR04 0 high-risk findings | ✔ (local scans 8 Nov) | ZAP 0 warn, audits clean of high | `docs/evidence/security.md` |
| NFR05 WCAG 2.1 AA | ✔ | axe 0 critical/serious, keyboard-only AC12; WAVE not run | `docs/evidence/accessibility.md` |
| NFR06 SUS ≥ 70, ≤ 2 min | ✘ | sessions not run ("Not run yet") | `docs/evidence/usability/results.md` |
| NFR07 Browsers 360–1920 px | ◐ | Playwright 4 projects 76/76; real devices pending | `docs/evidence/e2e.md` |
| NFR08 Availability (UptimeRobot) | ◐ | site live; no UptimeRobot evidence; health checks + restart policies | live check |
| NFR09 Coverage ≥ 60/40, lint, OpenAPI | ✔ | 88.9 % / 70.2 %; CI enforces | this sheet §10 |
| NFR10 W3C 0 errors | ✔ | Nu 0 errors on 9 pages; CSS only validator-profile gaps | `docs/evidence/accessibility.md` |
| NFR11 PDPL privacy | ✔ | phone scoping, account deletion | `test_manager_ops.py::test_phones_only_reach_the_booking_club_and_admins`, `test_account.py` |

---

## 12. Changes since the submitted proposals

Sources: COSC 412 Proposal (11 Oct) and Progress Report 1 (27 Oct); COSC 485 Proposal & SRS (24 Oct); reasons from `spec/00-decisions.md`.

| Topic | Promised | Built | Reason |
|---|---|---|---|
| Database hosting | MongoDB Atlas (M0 replica set; 3-node in SRS), TLS, IP list, at-rest encryption, Atlas snapshots | Self-hosted MongoDB 8 single-node replica set in Docker with keyFile auth and 3 least-privilege users | T17 (9 Nov): one platform the team controls, no third-party accounts; PR1 evidence on Atlas stays valid (same schema/indexes/transactions) |
| App hosting | Vercel (frontend) + Render (API), preview per PR, one-click rollback | One Docker image (API serves SPA), Cloudflare Tunnel to a team server, auto-deploy via self-hosted runner with health check + automatic rollback | T17, P-31 (no inbound ports, so GitHub can't push; runner connects out) |
| API framework | Brief suggests Node/Express; both proposals already said FastAPI | FastAPI 0.162 + PyMongo async | T7; PR1 notes FastAPI fills the brief's Express role |
| Payments | 412: wallet top-ups, debit inside the booking transaction, `payments` topup/charge/refund with `balanceAfter`. 485 SRS: no online payments, pay at venue | Simulated card gateway (only 4242… approved) + pay at club; split shares; append-only ledger charge/refund/cash/cash_reversal; no wallet | D1, D1a, D1b |
| Waitlist | 412: embedded `courts.waitlist[]`, promote first entry | `waitlist_entries` collection; notify everyone, first to book wins (unique index decides) | D2 |
| Search | 412: "clubs near me" (2dsphere, query R1) | Governorate + indoor/outdoor + keyword; 2dsphere kept, unused | D3 |
| Slot grid | 90 min from opening time | Manager sets first slot per day; cross-midnight business day (`businessDate`) | D4, D4b |
| Pricing | `pricePerHour` per court | Time bands per 90-min slot (club + court override + special schedules) | D5 |
| Reviews | One per booking | One per player per booking | D7 |
| Collections / indexes | 7 collections, 11 indexes, 115 mock docs | 14 collections, 38 indexes; seed v2 (~420 docs) from the design | D13 + new features (sessions, tokens, notifications, avatars, counters, idempotency) |
| Refresh tokens | `users.refreshTokenHash` | `sessions` collection with rotation + family reuse detection | spec/09 |
| Lockout | PR1 mock data 30 min | 15 min after 5 failures | D12 |
| Backups | Hourly mongodump to off-site cloud, 30-day retention, Atlas daily snapshots; restore into a staging cluster | Hourly mongodump container, 7-day local retention, manual off-site copy; restore into `padelhub_restore` with checksum + integrity check | T17 (T12's GitHub Actions backup removed in `e97527a`) |
| Analytics | Nightly `$merge` into `club_daily_stats` (PR1 §6.3) | Not built; reports aggregate bookings on request | not recorded in the decision log |
| Sharding | Conceptual plan (PR1 §6) | Conceptual only (single replica set) | as planned |
| k6 | 50-request race + load test | Done locally 8 Nov (1×201, 49×409; p95 112 ms) | as promised |
| WhatsApp | `wa.me` share link | Delivered (`share_text` → `waUrl`) | as promised |
| Email | Gmail SMTP | Brevo SMTP relay in production, Mailpit locally | hosting guide |
| CI | All tests on every PR, Vercel previews | Backend/frontend/image/secret-scan on every PR; E2E only by hand | P-30 (E2E took ~25 min per PR) |
| Usability | 3-user test + SUS ≥ 70; Figma prototype | Protocol and form ready; sessions not run; design came from a design handoff, not Figma | open |
| Uptime | UptimeRobot during weeks 12–14 | Not evidenced | open |
| Team roles | 412: Abdulla data model, Ziyad API + transactions, Hussain security + backup. 485: Ziyad lead backend/DB, Abdulla security/DevOps, Hussain frontend/QA | See §14 (booking transactions built by Abdulla; Ziyad UC2/UC9/UC10 + k6; Hussain UC1/7/8/11, UI, 3D, a11y) | spec/14 ownership table |

---

## 13. Challenges (problem → analysis → solution → evidence)

From `docs/challenges.md` (all dated 8–11 Nov) and the decision log. Pick from these.

| # | Problem | Analysis | Solution | Evidence |
|---|---|---|---|---|
| 1 | Double booking under concurrency | Fixed 90-min grid means overlapping bookings share `{courtId, slotStart}` | Unique partial index + transaction + 409 with alternatives | `schema.py:408`, `test_booking_race.py`, commits `dc838d8`, `f1f91cd` |
| 2 | Transactions need a replica set | Plain local mongod can't run T1 | Compose single-node rs that self-initiates in its healthcheck; CI does the same | `docker-compose.yml`, `ci.yml` |
| 3 | Replica set + auth needs a keyfile and a first user | Official image init scripts don't cover rs + auth | Own entrypoint generates keyfile, initiates rs, creates 3 users via localhost exception | `deploy/mongo/entrypoint.sh`, `9e260c7` |
| 4 | `seed --reset` failed: `not authorized … collMod` | Least-privilege app user correctly can't change validators | Schema/seed run in the one-off `setup` container as root | `deploy/compose.yaml` setup service |
| 5 | MongoDB 8 won't start on GitHub runners | Kernel 6.19–7.0.13 incompatibility (SERVER-121912); pytest hung | CI on `mongo:7.0`, fail-fast DB step, job timeouts; `MONGO_IMAGE` switch | P-25, `3ac58b4`, `9229f79` |
| 6 | Rate limit bypass with a fake `X-Forwarded-For` | Left side of XFF is client-controlled | Trust only `TRUSTED_PROXY_HOPS` from the right; later `CF-Connecting-IP` behind Cloudflare | P-03, P-28, `13a65ee`, `ab056ef`, `test_client_ip.py` |
| 7 | k6 race answered 429 before testing the DB | 50 requests from one IP hit the per-IP limit | `RATE_LIMIT_ENABLED=false` for k6 only + `load-fixture` minting 50 users | `backend/load/README.md`, `1d14310` |
| 8 | `$jsonSchema` rejected empty `required` | Generated optional sub-docs had `required: []` | Emit `required` only when non-empty | `schema.py:33` |
| 9 | Walk-in insert "Document failed validation" | Strict validator had no `createdBy` | Dropped the field (audit already records it) | `manager_ops.py`, `71d4885` |
| 10 | Two origins after leaving Vercel/Render | Refresh cookie must stay first-party | API serves the built SPA: one origin, CORS off in production | `app/core/spa.py`, `bc085e1` |
| 11 | Auto-deploy to a server with no inbound ports | GitHub can't reach the server behind the tunnel | Self-hosted runner polls GitHub; deploy with health check and rollback | P-31, `fb18783`, PR #10 |
| 12 | Session lost on reload in dev | StrictMode double refresh + rotating refresh tokens | Single-flight refresh | `49a0d75` |
| 13 | Guest redirect loop `/login?next=/login?next=…` | Exiting page's guard re-ran on the new location | Guards redirect only from the present page (`useIsPresent`) | `49a0d75` |
| 14 | Keyboard users stuck in court/time pickers (AC12) | radio buttons without arrow keys, every button a tab stop | `useRovingRadio` (one tab stop, arrows, Home/End) | `13a0cac`, `e686af4` |
| 15 | Firefox crashed during axe sweeps on 3D pages | Software WebGL + axe in one content process | One browser context per route; Firefox sweep uses the low-memory poster path | `d2df2c0` |
| 16 | Page shifted sideways on phones after transitions | 3D transitions overflow; mobile viewport grows and stays | `overflow-x: clip` on the transition layer; AC8 asserts width | `de8ab1a` |
| 17 | Refunded cancelled booking showed "Owes" | Owes computed from lowered `paidFils` | API adds refunds from the ledger; card shows "Refunded" | `850f027` |
| 18 | Library validation text leaked to users | 422 passed Pydantic `msg` through | Plain-sentence field errors | `51f6354` |
| 19 | Open redirect via `/\evil.com` | react-router advisory, upgrade = major | `safeNext` in our code; v7 tracked by Dependabot | P-22, `9c57e21` |
| 20 | Bundle budget false failure (217.5 KB) | Counted lazy chunks as initial | Measure only what `index.html` loads (141.1 KB of 170) | `e35e872` |
| 21 | R3F v9 needs React 19; TS 7 unsupported by typescript-eslint | Upgrades would touch everything | Pinned R3F 8.18 / drei 9.122 / three 0.173; TS 5.9 | `frontend/package.json` |
| 22 | CRLF line endings broke shell scripts in containers | Git on Windows | `.gitattributes` forces LF | `.gitattributes` |
| 23 | E2E took ~25 min per PR | Four browsers on every PR | E2E only by hand | P-30, `0e8dbac` |

---

## 14. Team contributions

All commits are made under Abdulla's identity (team rule T16); ownership is recorded per commit in `docs/commit-ownership.md` (157 rows; the last two commits `fb18783` "ci: deploy automatically…" and merge `e17f816` are not logged yet, both Abdulla). Its "Totals by owner" table is still empty; the counts below were computed from the rows.

| Member | owned | backup | shared | total |
|---|---|---|---|---|
| Abdulla | 49 (+1 unlogged = 50) | 20 | 29 (+1 unlogged merge = 30) | 98 (+2) |
| Hussain | 38 | — | — | 38 |
| Ziyad | 21 | — | — | 21 |

"backup" = Abdulla's work inside a teammate's area (spec/14 rule 5). PRs: all 4 human PRs were opened and merged by Amadan04 with no reviews.

**Abdulla Madan** (owned): Docker dev stack (`677d54b`), schema validators + indexes (`54b01fa`), CI (`1802dfa`), money in fils (`04e187e`), transaction helper (`7f251c5`), simulated card gateway (`51920a1`), cost split (`035fc01`), **booking transaction T1** (`dc838d8`), invitations + split payments (`7130b89`), cancellation + refunds (`cea873a`), waitlist (`f894d99`), seed v2 + CLI (`4858f4f`), client-IP fix (`13a65ee`), checkout / Who's playing / payment sheets (`ed7f01a`), confirmation page (`b1349f2`), jobs loop (`3e7e3a4`), My bookings (`a5f31ae`), shared booking + invite claim (`8fd3341`), security headers + ZAP (`c151cd5`), safeNext (`9c57e21`), README/CHANGELOG, self-hosting image + compose + CI smoke test + GHCR release (`bc085e1`, `9e260c7`, `e97527a`), hosting/getting-started guides (`3a3c035`), team-testing fixes (password policy, avatars, CF client IP; `ab056ef`), Play tab redesign (`03fbba9`), loopback + container hardening (`05c2d9c`), auto-deploy (`fb18783`). Backup work: audit logging + email service, auth hardening, RBAC policy test, availability matrix, booking-race pytest, backup workflow + ledger rebuild, motion/Sheet/Toast/CardInput, 3D picker + CourtCanvas, E2E harness AC3–6 and AC7–8, delete account (API + UI), manager reports API, hours/pricing UI.

**Ziyad Alhajri** (owned): FastAPI scaffold (`69f9c8e`), slot grid + time-band pricing (`4e0729d`), club search/availability/Hot/alternatives API (`8ea230d`), manager settings API UC9 (`943603d`), k6 race + load (`1d14310`, re-check `162f49d`), club stats + public reviews (`85812ff`), Find a court screen (`97fb092`), Club page (`d69aa9e`, `2e2d634`), manager Today API (`71d4885`), Today screen (`868e03d`), Reports screen (`fc070a8`), club settings UI (`3bdd96e`), E2E AC10 (`cc5801c`), coverage evidence (`a5b2565`), privacy test (`de78bf6`), fixes (`2f18f11`, `268aa24`, `9777631`, `51f6354`). Also hosts the production server and runner (`/home/ziyad/padelhub-deploy`, domain `devziyad.top`; hosting guide "One-time setup on the server (Ziyad)") — not visible in commits.

**Hussain Humood** (owned): frontend scaffold (`ac73961`), `$`/dot input guard (`cf2e69a`), UC1 auth API (`9b303da`), notifications API (`be6c2d8`), backup.sh/restore.sh + drill (`8d3aee9`), design tokens/fonts, UI primitives, API client + auth context, AppShell/guards/router (`c977c2c`, `0fff326`, `3b43f30`, `eeb4876`), 3D court + CourtScene + poster (`3860719`, `a74badd`, `5b02723`), splash/onboarding/login/register/reset/verify (`3f4fc70`), session fixes (`49a0d75`), WhatsApp sheet (`13c3ea2`), E2E AC1–2, AC9, AC11, AC12 + axe (`dcf3f5a`, `a7cf09d`, `bec5679`, `e686af4`, `eb8a9b3`), reviews API + prompts (`72e4611`, `d6a3d1d`), Me API + screen (`0e2f8da`, `a7c5984`), Alerts (`83e06a7`), Review screen (`2229753`), email templates (`3c9cc01`), admin API + console (`e9a3c48`, `1852f4d`), motion/3D polish, a11y fixes (`13a0cac`), Lighthouse (`5763b57`), W3C (`511f3f4`, `2a5ebf5`), usability protocol (`040baca`).

**COSC 412 proposal §6.1 division / milestones** (as submitted): data modelling + schema diagram + indexing — owner Abdulla (support Ziyad); mock data + seeding — Abdulla (Hussain); FastAPI + PyMongo integration — **Ziyad** (Abdulla); transactions + concurrency testing — **Ziyad** (Hussain); auth/RBAC/validation — **Hussain** (Ziyad); backup/recovery/audit — **Hussain** (Abdulla); React — all; reports — all, Abdulla compiles. Milestones: M1 proposal (all, 11 Oct); M2 schema/indexing/sharding (Abdulla, 12–17 Oct); M3 Atlas + validators + seed + Compass CRUD (Abdulla, Ziyad, 18–24 Oct); M4 PR1 (all, 27 Oct); M5 API + JWT + aggregations (Ziyad, Hussain, Abdulla, 28 Oct–7 Nov); M6 booking transaction, versioning, load test, RBAC tests (Ziyad, Hussain, 8–13 Nov); M7 backup job, restore drill, audit, security checklist, architecture diagram (Hussain, Abdulla, 14–16 Nov); M8 PR2 (all, 19 Nov); M9 frontend integration + E2E (all, 20–28 Nov); M10 poster, each presents own contribution (all, 1 Dec); M11 final report (all, Abdulla compiles, 6 Dec). PR1 §9 actual: Abdulla data model/diagram/indexing/sharding/setup_db; Ziyad crud_demo.js + concurrency assumptions; Hussain validators, mock-data content, check_integrity.py, recovery section.

**COSC 485 SRS §7 task allocation** (as submitted): **Ziyad** (team lead, backend & DB lead): FastAPI skeleton (1 Nov), API contract (8 Nov), availability API (15 Nov), search + club pages UC2 (15 Nov), courts/pricing/special schedules UC9 (22 Nov), Today + reports + CSV UC10 (29 Nov), integration tests + k6 (6 Dec), own report sections (13 Dec). **Abdulla** (security & DevOps lead): repo/CI (25 Oct), Docker + Vercel/Render/Atlas (1 Nov), Gmail SMTP (1 Nov), booking + checkout UC3 (22 Nov), invitations + shares UC4 (22 Nov), cancellation + waitlist UC5–6 (29 Nov), ZAP/npm audit/Dependabot (6 Dec), release + README (13 Dec), compile final report + poster (13 Dec). **Hussain** (frontend & QA lead): Figma design system + wireframes (1 Nov), React skeleton (1 Nov), Figma prototype (8 Nov), 3-user usability + a11y check (8 Nov), auth UC1 (15 Nov), reviews UC8 (22 Nov), notifications + WhatsApp UC7 (29 Nov), admin + audit UC11 (29 Nov), E2E/a11y/W3C testing (6 Dec), Vitest + Lighthouse for own pages (6 Dec).

Suggested presentation slices (each person's own work): **Abdulla** — booking transaction + double-booking guard, payments/split/refunds, waitlist, data model/indexes, self-hosting/CI/CD/deploy, security headers. **Ziyad** — slot grid + pricing, search/availability API + pages, manager settings with optimistic versioning, Today/reports, k6 load/race tests, the production server. **Hussain** — auth/RBAC input guard, notifications/email/WhatsApp, reviews, admin console + audit UI, backup/restore scripts + drill, design system/3D court, accessibility + E2E.

---

## 15. Gaps (things a grader might catch)

1. **README vs the 412 brief** ("step-by-step installation and run guide… with download links and the version of every major tool"): `README.md` has a versions table but **no download links**; it omits cloudflared and the GitHub runner; its stack table says "Email: Gmail in production" and "Caddy (automatic HTTPS)" while the live site uses Brevo and a Cloudflare Tunnel; Self-hosting "First deploy" step 1 tells you to open ports 80/443 (Caddy path), unlike the live setup.
2. **Repo is private.** Graders need access (or the zip). GitHub shows a single contributor (all 159 commits authored as Abdulla, per T16), and the 4 merged PRs have **0 reviews**, although the 412 proposal promised "one reviewer per pull request" and a GitHub Projects board / Postman workspace (no evidence of either in the repo).
3. **All history is 8–11 Nov 2026.** The 412 milestones (Atlas seeded by 24 Oct, PR1 scripts) and the SRS skeleton deadlines (1 Nov) predate the first commit; PR1's `padelhub_db/fixtures/*.json`, `crud_demo.js`, `evidence/` and README are **not in the repo or its history**, yet `docs/04-database-design.md:8` and decision D13 ("PR1 fixtures stay in padelhub_db/") say they are.
4. **Contribution balance and role drift.** Owned commits: Abdulla 49 (+20 backup in teammates' areas, +29 shared), Hussain 38, Ziyad 21. The 412 proposal made **Ziyad** owner of transactions/concurrency, but the booking/cancel/invite/payment transactions are Abdulla's commits (Ziyad owns k6; the booking-race pytest is Abdulla backup). The 412 proposal made **Hussain** owner of RBAC and backup; the RBAC route-policy test, auth hardening and the backup workflow are Abdulla backup commits. `docs/commit-ownership.md` is missing the last 2 commits and its totals table is empty.
5. **Stale numbers in docs**: decision P-25 and `docs/challenges.md` say "199 backend tests"; `docs/evidence/coverage.md` says 192 backend / 112 frontend, 89 % / 70.0 %. Current: **218 / 124**, 88.94 % / 70.16 %.
6. **E2E not re-run on the current code.** Last run 9 Nov; PR #8 (11 Nov: password policy, avatars, Play tab redesign) changed UI the specs cover. The CI E2E job has never been triggered (`workflow_dispatch` runs: none).
7. **NFR06 usability (3+ users, SUS ≥ 70) not done** (`results.md`: "Not run yet"). The 485 Prototype deliverable required a **Figma** prototype and a 3-user test; the design came from a design handoff (`design_handoff_padelhub/`), with no Figma evidence in the repo.
8. **NFR01 not met**: Lighthouse Performance 87 on `/play` and `/login`, ~50 on the 3D pages (target ≥ 90). Documented as a gap, but still a miss.
9. **NFR08/NFR07**: no UptimeRobot evidence; real-device checks pending. `docs/03-requirements.md` NFR08 still says "Pending the server and domain" although the site is live; FR06 still says "payment at the venue" (changed by D1).
10. **Backups weaker than promised**: 7-day local retention (proposal: 30 days off-site + Atlas snapshots), off-site copy manual, production archives unencrypted on the same server; restore drill run only locally on 8 Nov (before the `avatars` collection) and never on the production server; RTO target (< 30 min) never measured on production.
11. **Decision log / spec out of date**: T12 says "backups via scheduled GitHub Actions" (workflow deleted in `e97527a`); spec/14 and the build plan still list `backup.yml` and Vercel/Render/Atlas; `docs/hosting-guide.md` "How it fits together" shows Caddy as the internet entry point; hosting guide uses `~/PadelHub/deploy` while the deploy workflow uses `/home/ziyad/padelhub-deploy`.
12. **Spec vs code**: spec/09 says "reject top-10k common passwords" — code has ~70 entries (`core/passwords.py`); spec/04 T3 says "stale → retry once" — code returns 409 without retry; spec/09 says "HTTPS only (Caddy…)" — live TLS ends at Cloudflare, tunnel → `http://127.0.0.1:8088`.
13. **Encryption / transport for 412's security checklist**: no TLS between app and MongoDB (internal Docker network), no encryption at rest configured (Atlas provided both in the proposal).
14. **Unused indexes**: `club_text`, `user_text` (searches use escaped regex, i.e. collection scans), `geo_location` (D3) and `payments.club_ledger` have no query using them; a 412 grader may ask why they exist.
15. **PR1 promises not built**: nightly `$merge` into `club_daily_stats` (warehouse alignment, PR1 §6.3); wallet with `balanceAfter` rebuild (replaced by D1). These need explaining in the 412 final report.
16. **Public on the live site**: `/api/docs` (Swagger UI) returns 200 and `/dev/ui` (UI gallery) is served because the demo build sets `VITE_DEMO_MODE=true`; demo mode (demo logins, test-card hint) is on by design for the course.
17. **Open security housekeeping**: the hosting-guide checklist item to rotate the Brevo key ("the first one was pasted in a chat") is unticked; React Router stays on 6.30 with the advisory mitigated in code (P-22); 6 Dependabot PRs open.
18. **Scope of performance/security evidence**: k6 and ZAP were run locally on 8 Nov, not against production; CI tests run on MongoDB 7.0 while production is 8.0.
19. **Small doc errors**: `backend/load/README.md` labels the race test NFR04 and load test NFR01/NFR03 (they are NFR03 and NFR02); commits use three author email addresses.
