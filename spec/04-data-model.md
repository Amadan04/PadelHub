# 04 · Data Model (MongoDB 8)

Database `padelhub`. Every collection has a `$jsonSchema` validator (`validationLevel: "strict"`, `validationAction: "error"`), defined in `backend/app/db/schema.py` and created by `python -m app.cli setup-db` (or the wrapper `padelhub_db/setup_db.py`) together with the indexes below. Money is `Decimal128` with 3 dp; times are UTC `Date`; Bahrain-local wall times (`"HH:MM"`) appear only inside schedules and price bands.

Modeling rule (from PR1): **embed** what is bounded, always read with its parent and never queried alone; **reference** what grows without limit, is shared, or must stay immutable.

Differences from the PR1 model are marked **Δ** (they go into 412 PR2).

## Collections

### `users`
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `name` | string 2–60 | |
| `username` **Δ** | string, lowercase | unique |
| `email` | string, lowercase | unique |
| `emailVerified` **Δ** | bool | D9 |
| `phone` | string `^\+973[0-9]{8}$` | unique **Δ** |
| `passwordHash` | string | bcrypt cost 12 |
| `role` | `player` \| `club_manager` \| `admin` | |
| `clubId` | ObjectId \| null | managers only |
| `status` **Δ** | `active` \| `deactivated` \| `deleted` | replaces `isActive` |
| `failedLogins`, `lockUntil` | int, Date \| null | D12 |
| `tokenVersion` **Δ** | int | bumped on role/status/password change; checked against the JWT `ver` claim |
| `prefs.emailNotifications` **Δ** | bool | default true |
| `noShowCounts` | — | not stored; computed (BR-95) |
| `createdAt`, `updatedAt` | Date | |
| `avatarUpdatedAt` **Δ** | Date \| null | when the profile picture last changed; null = none (P-27) |
| ~~`wallet`~~ **Δ** | — | removed (D1) |
| ~~`refreshTokenHash`~~ **Δ** | — | moved to `sessions` (multiple devices) |

### `sessions` **Δ**
`_id, userId, refreshTokenHash (sha256), family (uuid), createdAt, expiresAt, revokedAt, userAgent, ip`. Rotation on every refresh; reuse of a revoked token revokes the whole family. TTL on `expiresAt`.

### `tokens` **Δ**
`_id, type (verify_email | reset_password | invite), tokenHash, userId | null, email | null, bookingId | null, expiresAt, usedAt`. Single use; TTL on `expiresAt`.

### `clubs`
| Field | Type | Notes |
|---|---|---|
| `_id`, `name`, `slug` **Δ** | | slug unique, used in URLs |
| `governorate` **Δ** | enum Capital, Muharraq, Northern, Southern | D3 |
| `area`, `address` | string | |
| `location` | GeoJSON Point | kept (D3) |
| `contact` | `{phone, email}` | |
| `crNumber` **Δ** | string | Commercial Registration, shown to admin |
| `amenities[]` | string, max 12 | |
| `photos[]` | `{url, alt}` max 8 | |
| `weeklySchedule[]` **Δ** | 7 items `{day 0–6, closed, open, close, firstSlot}` | BR-02/03, replaces `openingHours` |
| `specialSchedules[]` **Δ** | `{_id, label, fromDate, toDate, closed, open, close, firstSlot, priceBands?}` max 20 | BR-04 |
| `priceBands[]` **Δ** | `{days[], from "HH:MM", price Decimal128}` max 30 | BR-10 |
| `cancellationDeadlineHours` **Δ** | int 0–48, default 6 | BR-51 |
| `bookingHorizonDays` **Δ** | int 1–60, default 14 | BR-06 |
| `status` | `pending` \| `approved` \| `rejected` **Δ** \| `suspended` | BR-90 |
| `rejection` **Δ** | `{reasonCode, note, at, by}` \| null | |
| `ratingSum`, `ratingCount` | int | average computed on read |
| `managerIds[]` | ObjectId | |
| `version` | int | BR-92 |
| `createdAt`, `updatedAt`, `approvedAt` | Date | |

### `courts`
`_id, clubId, name, number (1..n display order), type (indoor | outdoor), surface, priceBands[] | null (override), blocks[] {_id, from, to, reason, createdBy} (max 50; past ones pruned), isActive, version, fence (int counter that bookings and settings changes bump inside their transactions so they conflict, P-38), createdAt`. **Δ** `waitlist[]` and `pricing[]` removed.

### `bookings`
| Field | Type | Notes |
|---|---|---|
| `_id`, `code` | | `code` unique (BR-34) |
| `clubId`, `courtId` | ObjectId | denormalised `clubId` |
| `slotStart`, `slotEnd` | Date (UTC) | |
| `businessDate` **Δ** | string `YYYY-MM-DD` | D4b |
| `status` | `confirmed` \| `cancelled` \| `completed` \| `no_show` | BR-36 |
| `checkedInAt` **Δ** | Date \| null | |
| `price` | Decimal128 | locked (BR-12) |
| `payMode` **Δ** | `full_card` \| `share_card` \| `at_club` | BR-41 |
| `bookerId` (was `playerId`) | ObjectId \| null | null for walk-ins |
| `players[]` **Δ** | max 4: `{userId \| null, email \| null, name, role: booker \| invitee, inviteStatus: accepted \| pending \| declined \| expired, shareFils int, paidFils int, coveredByBooker bool, invitationId}` | phone is **not** copied here (D15) |
| `walkIn` **Δ** | `{name, phone \| null}` \| null | BR-94 |
| `source` **Δ** | `app` \| `walk_in` \| `phone` | |
| `cancelledAt`, `cancelledBy`, `cancelledByRole` **Δ**, `lateCancellation` **Δ**, `cancelReason` | | BR-51 |
| `reminderSentAt` **Δ** | Date \| null | BR-45 |
| `createdAt`, `updatedAt` | Date | |

Shares are kept as integer fils inside the booking for fast display; the ledger in `payments` is the source of truth for money, and `paidFils` is a cache updated in the same transaction as each ledger entry.

### `payments` (append-only ledger) **Δ**
`_id, bookingId, clubId, payerId | null, playerIndex, type (charge | refund | cash | cash_reversal), amount Decimal128 > 0, method (card | cash), card {brand, last4} | null, gatewayRef (sim_ch_… / sim_re_…), refundOf | null, createdBy, createdAt`. Never updated or deleted (validator + RBAC: API has no update path; the app DB user still has readWrite, so the audit + rebuild check catches tampering). Replaces PR1's `topup/charge/refund` with `balanceAfter`.

### `waitlist_entries` **Δ** (replaces `courts.waitlist[]`)
`_id, clubId, courtId | null (any court), slotStart, businessDate, userId, createdAt, notifiedAt | null`.

### `notifications` **Δ**
`_id, userId, type (BR-70), title, body, data {bookingId?, clubId?, courtId?, slotStart?, invitationId?}, actionState (pending | accepted | declined | done) | null, read bool, createdAt, emailStatus (sent | skipped | failed)`.

### `avatars` **Δ** (P-27)
`_id (= the user's _id), image (binData, ≤ 100 KB), contentType (image/webp | image/jpeg | image/png), size int, updatedAt`. One per user, kept out of `users` so the document every request reads stays small. Deleted with the account (BR-112).

### `reviews`
`_id, clubId, bookingId, userId (was playerId), rating 1–5, comment ≤ 500, reports[] {userId, reason, at} (max 50), reportCount int, status (visible | removed), removedBy, createdAt, updatedAt`.

### `audit_logs`
`_id, actorId | "system", actorRole, action ("booking.cancel", "club.approve", …), collection, documentId, before, after, ip, timestamp`. Sensitive fields (`passwordHash`, token hashes, `phone` digits except last 4) are redacted before writing.

### `booking_day_counters` **Δ**
`_id: "<userId>:<businessDate>", count int ≥ 0, expiresAt` (TTL 2 days after the date). Used for BR-32.

### `idempotency_keys` **Δ**
`_id: "<userId>:<key>", requestHash, response (status + body), createdAt` (TTL 24 h). BR-35.

## Indexes

34 indexes besides `_id`, defined in `backend/app/db/schema.py` and pinned by `backend/tests/integration/test_indexes.py`. Each one serves a query or enforces a rule. The index audit (P-33) dropped four that no query used: the text indexes on `users` and `clubs` (search matches substrings as you type, which `$text` can't), the `clubs.location` 2dsphere index (no geo query, D3) and `payments {clubId, createdAt}` (reports aggregate bookings). `setup-db` drops them from existing databases.

| Collection | Index | Options | Serves |
|---|---|---|---|
| bookings | `{courtId:1, slotStart:1}` | **unique, partial `status:"confirmed"`** (`uniq_confirmed_slot`) | BR-33 guard + availability |
| bookings | `{bookerId:1, slotStart:-1}` | | My bookings (booker) |
| bookings | `{"players.userId":1, slotStart:-1}` **Δ** | | My bookings (invitee) |
| bookings | `{clubId:1, businessDate:1, status:1}` **Δ** | | Manager Today, reports, availability |
| bookings | `{code:1}` | unique | `/b/:code` |
| bookings | `{status:1, slotEnd:1}` **Δ** | | Auto-complete job |
| users | `{email:1}`, `{username:1}` **Δ**, `{phone:1}` **Δ** | unique | Login, search, UC1 |
| clubs | `{status:1, governorate:1}` **Δ** | | Search filter |
| clubs | `{slug:1}` | unique | URLs |
| courts | `{clubId:1, isActive:1}` | | |
| payments | `{bookingId:1, createdAt:1}` **Δ** | | Booking ledger |
| waitlist_entries | `{clubId:1, courtId:1, slotStart:1, userId:1}` | unique | BR-60 (`courtId` null = any court) |
| waitlist_entries | `{clubId:1, slotStart:1}` | | Notify on free, hot |
| waitlist_entries | `{userId:1, slotStart:1}` | | My waitlists |
| notifications | `{userId:1, createdAt:-1}`, `{userId:1, read:1}` | | Alerts, badge |
| notifications | `{createdAt:1}` | TTL 180 days | Retention |
| reviews | `{bookingId:1, userId:1}` **Δ** | unique | D7 |
| reviews | `{clubId:1, status:1, createdAt:-1}` | | Club page |
| reviews | `{reportCount:-1, createdAt:-1}` partial `{status:"visible", reportCount:{$gt:0}}` | | Admin queue |
| audit_logs | `{timestamp:1}` | TTL 1 year | |
| audit_logs | `{actorId:1, timestamp:-1}`, `{collection:1, documentId:1}`, `{action:1, timestamp:-1}` | | Filters |
| sessions / tokens / booking_day_counters / idempotency_keys | `{expiresAt:1}` / `{createdAt:1}` | TTL | Cleanup |
| sessions | `{refreshTokenHash:1}` unique; tokens `{tokenHash:1}` unique | | Lookup |

**Known gap (from PR1) still handled in the API:** completed/no-show bookings leave the partial index, so the DB alone would accept a new booking for a past slot; BR-06 refuses slots that have started.

## Transactions

All use `with_transaction`, `writeConcern: majority`, `readConcern: majority` (snapshot).

| Name | Writes | Conflict handling |
|---|---|---|
| **T1 Create booking** | court `$inc fence` + re-read club and court, BR-06 re-checked (P-38) → bookings insert → day counter conditional `$inc` (upsert, `count < 2`) → [gateway charge, once per request: `ChargeOnce`, refunded if the transaction finally fails, P-37] → payments insert → notifications insert → own waitlist entry delete → audit insert | E11000 on guard → 409 `SLOT_TAKEN`; counter no match → 409 `DAILY_LIMIT`; decline → 402 `CARD_DECLINED`; all roll back |
| **T2 Cancel** | booking status (filter `status:"confirmed"`) → refunds → counter `$inc -1` → notifications (players + waitlist) → audit | 0 matched → 409 `ALREADY_CANCELLED` |
| **T3 Pay share / mark cash** | [charge once per request, P-37] → payments insert → booking `players.$.paidFils` `$inc` (filter on current value and `status: "confirmed"`) → notification → audit | stale → abort, 409 "This booking just changed. Try again."; no server-side retry (P-32) |
| **T4 Invite response** | booking `players.$.inviteStatus` (filter `pending`) → recalc shares (BR-43) → [charge] → payment → notifications → audit | |
| **T5 Review** | review insert/update/delete → club `$inc ratingSum/ratingCount` → audit | E11000 → 409 `ALREADY_REVIEWED` |
| **T6 Club settings** | club/court update filtered by `version` + `$inc version` → club changes also `$inc fence` on every court of the club (P-38) → audit | 0 matched → 409 `VERSION_CONFLICT` |
| **T7 Maintenance block with cancellations** | court blocks push → T2 for each affected booking (club role) → audit | |
| **T8 Role / status change** | user update → sessions revoke → club `managerIds` update → audit | |

## Validator sketch (bookings)

```js
{ $jsonSchema: {
  bsonType: "object",
  required: ["code","clubId","courtId","slotStart","slotEnd","businessDate","status","price","payMode","players","source","createdAt"],
  additionalProperties: false,
  properties: {
    status: { enum: ["confirmed","cancelled","completed","no_show"] },
    payMode: { enum: ["full_card","share_card","at_club"] },
    price: { bsonType: "decimal" },
    businessDate: { bsonType: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    players: { bsonType: "array", minItems: 1, maxItems: 4, items: { bsonType: "object",
      required: ["name","role","inviteStatus","shareFils","paidFils"],
      properties: { shareFils: { bsonType: "int", minimum: 0 }, paidFils: { bsonType: "int", minimum: 0 } } } }
    /* … every field typed; see setup_db.py */
} } }
```

Cross-document invariants checked by `padelhub_db/check_integrity.py`: Σ `shareFils` = price; `paidFils` = ledger sum per player; no two confirmed bookings per (court, slotStart); club rating = sum of visible reviews.

## Seed v2 (D13)

`python -m app.cli seed --reset` (code in `backend/app/seed.py`; wrapper `padelhub_db/seed.py`) builds a deterministic dataset relative to "today" (Bahrain):

| Data | Content |
|---|---|
| Clubs (approved) | Saar Padel Club (Northern, Indoor, 4 courts, 12.000 / 14.000 from 20:30), Juffair Smash Arena (Capital, Indoor, 3, 10.500 / 12.500), Amwaj Beach Padel (Muharraq, Outdoor, 2, 9.000 / 11.000), Riffa Rally House (Southern, Indoor, 3, 9.500 / 11.500), Seef Glass Courts (Capital, Indoor, 2, 11.000 / 13.000; mostly full 19:00–22:00) with the design's amenities and hours |
| Clubs (pending) | Sitra Padel Yard (Capital, 3 courts, manager Jaffar Ebrahim), Hamad Town Courts (Northern, 2, Latifa Saleh) |
| Users | Players Hussain Humood (demo player), Ali Hasan, Fatima Al-Sayed, Yousif Jaber, Maryam Nasser, Khalid Ahmed (3 no-shows at Saar), Noor H., Sayed M.; manager Mariam Juma (Saar) + one manager per club; admin Ziyad Alhajri |
| Bookings | ~150 across past 4 weeks and next 7 days, mix of statuses and pay modes; Hussain's upcoming Juffair booking `PH-3XR8` with 4 players; an invite from Ali at Riffa; a completed Amwaj game to review |
| Other | Waitlist entries on Seef 20:30–22:00, notifications matching the design, one reported review at Juffair, audit entries |

Demo passwords documented in the README (seed only; prod seed uses env-provided passwords).
