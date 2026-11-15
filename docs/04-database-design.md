# Database Design (as submitted in COSC 412)

Sources: COSC 412 Project Proposal (11 Oct) §3–5 and Progress Report 1 (27 Oct). This is the schema as submitted. For fields the COSC 485 SRS also needs, see [02-cross-course-alignment.md](02-cross-course-alignment.md#2-schema-additions-the-srs-needs-not-in-the-412-seven-collection-model).

## Setup

- MongoDB **8.0** replica set (Atlas M0 during development and Progress Report 1; self-hosted single-node replica set with access control in production, spec T17). Database `padelhub`. App user `padelhub_app` with `readWrite` on `padelhub` only (as submitted). Built: the custom role `padelhubApp` instead (find, insert, update, remove, list collections and indexes, stats on `padelhub`), so the API can't drop collections, the database or indexes, or change validators; `setup-db` (admin user) creates the role and moves older deployments to it (spec P-35).
- Scripts submitted with PR1 (submitted with Progress Report 1; they are not in this repository): `setup_db.py` (validators + 11 indexes), `seed.py` (115 deterministic mock docs as of 24 Oct 2026, 23:00 Bahrain time), `fixtures/*.json` (Extended JSON, importable with `mongoimport --jsonArray`), `crud_demo.js` (13 mongosh queries), `check_integrity.py`, `evidence/`, and a README with the run order. In the repository the schema v2 lives in `backend/app/db/schema.py`, the app's seed in `backend/app/seed.py`, and `padelhub_db/` holds `setup_db.py` and `seed.py` (wrappers around `app.cli`), `check_integrity.py`, `backup.sh` and `restore.sh`.
- Every collection has a `$jsonSchema` validator with `validationLevel: "strict"` and `validationAction: "error"`.

## Modeling rule

Embed data that is bounded, always read with its parent, and never queried on its own. Reference data that grows without limit, is shared, or must stay immutable.

## Fixed slot grid

Each club's day is cut into **90-minute slots from opening time** (08:00–23:00 gives 10 slots). Times are stored in UTC and priced in Bahrain time (UTC+3). Because slots never partly overlap, one unique index stops every double booking.

## Collections

| Collection | Key fields | Relationships |
|---|---|---|
| `users` | `_id, name, email (unique), passwordHash, refreshTokenHash, failedLogins, lockUntil, phone (+973 + 8 digits), role (player / club_manager / admin), clubId (managers), wallet.balance (Decimal128 ≥ 0), isActive, createdAt` | → clubs via `clubId` |
| `clubs` | `_id, name, location (GeoJSON Point + address), contact, openingHours[] {dayOfWeek 0–6, open "HH:MM", close "HH:MM"}, amenities[], status (pending / approved / suspended), ratingSum, ratingCount, managerIds[], version` | ← courts, bookings, reviews |
| `courts` | `_id, clubId, name, type (indoor / outdoor), surface, pricing[] {dayOfWeek, startHour, endHour (Bahrain time 0–24), pricePerHour Decimal128}, blockedSlots[] {start, end (UTC), reason}, waitlist[] {slotStart, playerId, requestedAt} (max 20), isActive, version` | → clubs |
| `bookings` | `_id, courtId, clubId, playerId, slotStart, slotEnd, status (confirmed / cancelled / completed / no_show), price (Decimal128), paymentId, players[] {name, phone} (max 4; phone only on the booker), createdAt, cancelledAt` | → courts, clubs, users, payments |
| `payments` | `_id, userId, bookingId (charges/refunds), type (topup / charge / refund), amount, balanceAfter (Decimal128), status, createdAt`. Append-only. | → users, bookings |
| `reviews` | `_id, clubId, playerId, bookingId, rating (int 1–5), comment (≤ 500), createdAt` | → clubs, users, bookings |
| `audit_logs` | `_id, actorId, action, collection, documentId, before, after, ip, timestamp` | → users |

Embedded vs. referenced:
- **Embedded:** opening hours, pricing, blocked slots, waitlist, booking players, wallet balance.
- **Referenced:** bookings, payments, reviews (all unbounded).
- **Denormalized:** `clubId` on bookings and courts; `managerIds[]` on clubs, updated in the same transaction as `users.clubId`.
- Rating: `$inc` on `ratingSum` / `ratingCount`; the average is computed on read.
- Waitlist and rating updates **don't** bump `version`, so they never conflict with manager edits.

## Indexes (11, built by `setup_db.py`)

| Collection | Index | Type | Serves |
|---|---|---|---|
| bookings | `{courtId:1, slotStart:1}` partial `status:"confirmed"` (`uniq_confirmed_slot`) | Unique, partial | **Double-booking guard** + availability |
| bookings | `{playerId:1, slotStart:-1}` (`player_newest`) | Compound | My bookings |
| bookings | `{clubId:1, slotStart:1}` | Compound | Manager schedule and reports |
| users | `{email:1}` | Unique | Login |
| clubs | `{location:"2dsphere"}` | Geo | Clubs near me |
| clubs | `{name:"text", "location.address":"text"}` | Text | Keyword search |
| courts | `{clubId:1, isActive:1}` | Compound | Active courts |
| payments | `{userId:1, createdAt:-1}` | Compound | Wallet statement |
| reviews | `{bookingId:1}` | Unique | One review per booking |
| reviews | `{clubId:1, createdAt:-1}` | Compound | Club reviews |
| audit_logs | `{timestamp:1}` TTL 31,536,000 s | TTL | Purge logs after 1 year |

**What the app builds today (schema v2):** 34 indexes, listed with the query each serves in [spec/04-data-model.md](../spec/04-data-model.md#indexes). The index audit during the build (spec decision P-33) checked every index against the queries and `$indexStats`: the `2dsphere` index (no "clubs near me" query after D3, and no club has coordinates yet) and the text indexes (the search box matches part of a word as you type, e.g. "saa" finds "Saar", which `$text` can't do; searches use an escaped case-insensitive regex instead) were dropped, together with an unused payments-by-club index. `clubs.location` stays in the schema.

**Known gap (PR1 §5):** completed or no-show bookings drop out of the partial index, so the DB alone would accept a new booking for that past slot. The API must refuse any slot that has already started.

## Concurrency (PR1 §8.1, Proposal §5.4)

1. Fixed grid + unique partial index → a duplicate gets **E11000** on `uniq_confirmed_slot`.
2. Booking transaction (`session.with_transaction()`, `w:"majority"`, `readConcern:"majority"`): insert booking → conditional debit `update_one({_id, "wallet.balance": {$gte: price}}, {$inc: {"wallet.balance": -price}})` (0 matched = insufficient funds) → insert payment. Any failure rolls back everything. *(See D1 in the alignment doc: the SRS removes the wallet.)*
3. Optimistic concurrency on `courts`/`clubs`: match `{_id, version}` and `$inc` version; a stale edit matches 0 documents.
4. Single-document atomic operators (`$inc`, `$push`, conditional filters) for counters and the waitlist.
5. Test: k6 fires 50 concurrent booking requests for one slot → exactly 1 succeeds (results go in PR2).

## RBAC matrix (Proposal §5.1)

| Collection | Player | Club Manager | Admin |
|---|---|---|---|
| users | Read/update own | Read players who booked at their club (name, phone) | Full; assign roles; deactivate |
| clubs | Read approved | Create/update own club | Full; approve, suspend, delete |
| courts | Read | Full CRUD on own club's courts | Full |
| bookings | Create; read/cancel own | Read/update status for own club; cancel on behalf of a player | Read all; cancel any |
| payments | Read own; create top-ups | Read charges for own club | Read all |
| reviews | Create for own completed booking; edit/delete own | Read own club's | Delete any |
| audit_logs | None | None | Read |

Two layers: (1) FastAPI dependencies verify the JWT role claim and, for managers, that the token's `clubId` matches the resource's; (2) the least-privilege database user, plus a separate backup user where the tier allows it.

## Validation and injection prevention

- Pydantic models with `extra="forbid"`, typed fields (which reject `{"$ne": null}`), and refusal of keys containing `$` or `.`. Queries are built only from validated values.
- `$jsonSchema` validators catch writes that bypass the API. Cross-document rules are checked by `check_integrity.py`.

## Backup and recovery (Proposal §5.5, PR1 §8.2)

| Layer | Mechanism | Target |
|---|---|---|
| Logical backups | `mongodump --uri ... --gzip`, scheduled, stored off-site | Hourly during operating hours; 30-day retention |
| Server backups | `backup` container: hourly `mongodump` (backup-role user), 7 days kept on the server, encrypted at rest with OpenSSL AES-256 when `BACKUP_PASSPHRASE` is set; off-site copy by a nightly rclone cron (30 days) or the `BACKUP_OFFSITE_CMD` hook | Hourly; 7-day retention on the server, 30 days off-site |
| Restore | `mongorestore --drop` into staging + smoke tests | **Drill must be shown in PR2** |
| HA | 3-node replica set, `retryWrites=true` | Continuous |
| Audit | `audit_logs` with before/after, TTL 1 year | Continuous |

RTO < 30 min, RPO < 1 h. The payments ledger can rebuild wallet balances. Nothing important is hard-deleted (soft delete, cancel, suspend).

## Sharding (conceptual, PR1 §6)

| Collection | Shard key |
|---|---|
| bookings | `{clubId:1, courtId:1, slotStart:1}` ranged; the guard becomes a unique partial index on these same fields |
| payments | `{userId:"hashed"}` |
| audit_logs | `{_id:"hashed"}` |
| reviews | Later `{clubId:1, createdAt:1}` |
| users, clubs, courts | Not sharded |

Analytics: a nightly aggregation `$merge`s into `club_daily_stats` (clubId, courtId, date, bookings, revenue, no-shows, occupancy %), read from a secondary. Query R5 is the first version.

## Planned API endpoints (Proposal §4.3; the full list is due in PR2)

| Method | Endpoint | Role | Purpose |
|---|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Public | Account, JWT |
| GET | `/api/clubs/:id/availability?date=` | Public | Free slots per court |
| POST | `/api/bookings` | Player | Book (transaction) |
| PATCH | `/api/bookings/:id/cancel` | Player / Manager / Admin | Cancel |
| GET | `/api/clubs/:id/bookings?date=` | Manager | Daily schedule and revenue |

The SRS uses the `/api/v1` prefix.
