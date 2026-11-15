# Cross-Course Alignment: Where the Submitted Documents Differ

PadelHub is one codebase, but the COSC 412 documents (Proposal, 11 Oct; Progress Report 1, 27 Oct) and the COSC 485 SRS (24 Oct) don't describe exactly the same system. The SRS came later and adds or changes several features.

The submitted documents stay as they are. This file lists the gaps so the team can decide **once** what the code does, and then explain any change in the next report of each course (COSC 412 PR2 on 19 Nov; the COSC 485 final report).

Status key: 🔴 direct conflict, needs a decision · 🟡 schema is missing something the SRS needs · 🟢 minor or wording only

## 1. Decisions needed

### 🔴 D1: Payments: wallet vs pay at venue
| COSC 412 (Proposal, PR1) | COSC 485 (SRS) |
|---|---|
| Simulated wallet: `users.wallet.balance`, a `payments` collection (topup / charge / refund), a booking transaction that debits the wallet, and cancellation that refunds it. PR1 seeded 28 payments. | **No online payments of any kind, "card, BenefitPay or an app wallet"** (§1.5 out of scope). Players pay at the venue. PadelHub only calculates shares and the booker ticks "paid at club". |

Why it matters: the wallet transaction (insert booking → conditional debit → insert payment) is the main **multi-document transaction** in the COSC 412 story, and PR2 must "demonstrate transaction safety". The 412 brief and rubric grade this directly.

Options:
- **A. Keep a simulated wallet in the code** and present it in COSC 485 as a demo/credit feature. This contradicts the SRS scope statement.
- **B. Drop the wallet; follow the SRS.** Use other real multi-document transactions for COSC 412: booking + invitations + notifications; cancellation + waitlist alerts + audit log; manager maintenance block + affected-booking cancellations. Keep `payments` only if it's turned into a "paid at club" ledger. Explain the change in PR2.
- **C. Hybrid:** no money, but record per-player shares and "paid at club" status as an append-only ledger. This keeps the ledger/recovery argument from PR1 §8.2.

### 🔴 D2: Waitlist behaviour
| COSC 412 Proposal §4.5 | COSC 485 SRS UC6 / FR14 |
|---|---|
| Cancellation "promotes the first waitlist entry" | Notify **everyone** on the waitlist at once; the first to finish the normal booking flow wins |

The SRS version is simpler and reuses the unique-index guard. PR1 doesn't restate either behaviour.

### 🔴 D3: Location search
| COSC 412 | COSC 485 |
|---|---|
| GeoJSON point + `2dsphere` index; "clubs near me" (query R1 in PR1) | "Near me" search and maps are **out of scope**; filter by **governorate** |

Keeping the geo index costs little. But the SRS needs a `governorate` field on clubs, which the 412 schema doesn't have.

### 🟢 D4: Team roles
The two courses list different owners (see [overview](00-project-overview.md#team-ownership)). For example, Abdulla leads data modeling in 412, while Ziyad is the database lead in 485. Both are fine as submitted. Just make sure each member can present the parts **each course** credits them with.

### 🟢 D5: Backend framework
The COSC 412 brief says Node.js/Express. We use FastAPI, and PR1 already says so. Keep stating it in PR2 and the final report.

## 2. Schema additions the SRS needs (not in the 412 seven-collection model)

| SRS requirement | What's missing in the 412 schema | Suggested addition |
|---|---|---|
| FR15 app notifications (bell icon), "a notification record exists for every event" | No notifications collection | `notifications` collection: `userId`, `type`, `bookingId`, `read`, `createdAt`; index `{userId:1, createdAt:-1}` |
| FR09/FR10 invitations, accept/decline, equal shares, "paid at club" | `bookings.players[]` holds only `{name, phone}` | `players[]`: `userId`, `status` (invited / accepted / declined), `share` (Decimal128), `paidAtClub` (bool). Shares must sum exactly to the price; leftover fils go to the booker |
| UC4 invite by "email or PadelHub username" | No `username` | `users.username`, unique |
| UC1 unique email **and mobile** | Only `email` is unique | Unique index on `users.phone` |
| UC1 email verification, FR02 password reset (single-use, 30 min) | No fields | `emailVerified`, a reset token hash + expiry (or a `tokens` collection with a TTL index) |
| FR24 notification preferences | None | `users.prefs.emailNotifications` |
| FR08 booking code + `.ics` | No code | `bookings.code`, unique |
| FR12 cancellation deadline (default 6h), late cancellations | None | `clubs.cancellationDeadlineHours`; `bookings.lateCancellation` (bool) |
| UC3 4b: max active bookings per player per day (default 2) | None | API rule (+ optional `clubs.maxBookingsPerDay`) |
| FR19 special schedules (Ramadan, public holidays) | Only `blockedSlots[]` | `clubs.specialSchedules[]`: `{from, to, open, close, label}` |
| UC10 2a: 3 no-shows in 60 days → flag | None | Aggregation over bookings, or a per-club counter |
| FR20 walk-in bookings without an account | Validator requires reference fields to be ObjectIds | Allow `playerId: null` + `walkIn: {name, phone}`, or book under the manager with a flag |
| UC11 reject a club **with reason**, then resubmit | `status` ∈ {pending, approved, suspended} | Add `rejected` + `rejectionReason` |
| UC11 moderate **reported** reviews | No report flag | `reviews.reported` / `reports[]` |
| D3 governorate filter | None | `clubs.governorate` (enum: Capital, Muharraq, Northern, Southern) |

## 3. Small mismatches

- **Lockout:** SRS says 15 min after 5 failed logins. The PR1 mock data has a 30-minute lock. Pick one value.
- **Prices:** 412 stores `pricePerHour`; the SRS shows the price per 90-minute slot. Slot price = 1.5 × hourly rate (the PR1 mock data uses 10.000 off-peak / 14.000 peak BHD/h).
- **Access token:** both use 15-minute JWTs and a 7-day refresh cookie. Consistent.
- **Coverage targets** (backend ≥ 60%, frontend ≥ 40%) come from the SRS. The 412 brief has no target.
- **Express-style CRUD endpoints** (`/api/...` in 412) vs **`/api/v1`** in the SRS. Use `/api/v1` and update the endpoint table in PR2.

## Decision log

Record decisions here as the team makes them.

| # | Decision | Date | Agreed by | Mentioned in |
|---|---|---|---|---|
| D1 | Simulated card payments (only test card 4242… approved) **plus** pay at club; booker pays full, own share, or nothing now; append-only `payments` ledger replaces the wallet. Full details: [spec/00-decisions.md](../spec/00-decisions.md) | 8 Nov 2026 | Abdulla (team to confirm) | 412 PR2, 485 final |
| D2 | Notify the whole waitlist; first to book wins (SRS version) | 8 Nov 2026 | Abdulla (team to confirm) | 412 PR2 |
| D3 | Governorate filter; keep `location` + 2dsphere index but no "near me" UI (index dropped later as unused, spec P-33) | 8 Nov 2026 | Abdulla (team to confirm) | 412 PR2 |

All later decisions (slot grid, pricing, reviews per player, lockout value, etc.) are logged in [spec/00-decisions.md](../spec/00-decisions.md).
