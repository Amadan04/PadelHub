# COSC 412 · Poster/Presentation + Project Demo · Run sheet

PadelHub · Abdulla Madan (S2400025), Ziyad Alhajri (F2300078), Hussain Humood (F2300100) · Fall 2026, Section 1 · due 1 Dec 2026

What is in this folder:

| File | What it is |
|---|---|
| `COSC412-Presentation-PadelHub.pptx` / `.pdf` | 17 slides plus 7 hidden appendix slides (A–G) for Q&A and fallback. Every slide has a presenter label and speaker notes; time budgets are in the notes only. The PDF contains the 17 visible slides. |
| `COSC412-Poster-PadelHub-A1.pdf` | A1 portrait poster (1 page), for a college poster event. Source: `poster/poster.html`. |
| `demo/` | Demo helpers and the rehearsal record: `compose.demo.yml`, `mongosh-demo.js`, `crud_delete_review.py`, `ui_version_conflict.mjs`, `rehearsal-*.txt`. |
| `src/` | Deck source (`deck.js`, `build.sh`, `render.ps1`, images). |

**Plan for a 15-minute slot by default (section 1.1).** The 29-minute version (section 1.2) is an option if the slot allows.

---

## 0. Ground rules

- **Everything that writes data runs on the local Docker stack** with the seeded demo accounts (password `PadelHub2026`). The scripts refuse any URL that is not `localhost`/`127.0.0.1`.
- **The deployed site** `https://padelhub.devziyad.top` is used only for a logged-out walkthrough (full plan only). If you log in there at all, use the team's own demo accounts and type them yourselves. Never run a script against it.
- **The person who owns the code runs its demo.** The speaker drives the laptop; the next speaker stands ready with the hand-over line from the notes.
- **The demo is interleaved with the slides**: race right after slide 8, version conflict after 9, RBAC/injection/delete after 10, restore drill after 11.
- **Time box:** if a live step is not on screen within 20 seconds, say "here is the recorded run" and switch to the fallback (section 4). Never debug in front of the examiner.

### Submission checklist (this deliverable)

- [ ] Code zip named with the group number: `Group<N>-PadelHub.zip` (source, `padelhub_db/` scripts, README). [[TODO-TEAM: add the group number; to print it on slide 1, rebuild with `GROUP="Group N" bash docs/deliverables/412-presentation/src/build.sh`]]
- [ ] `COSC412-Presentation-PadelHub.pptx` and `.pdf`
- [ ] `COSC412-Poster-PadelHub-A1.pdf`, only if a poster event is held

---

## 1. Timeline

### 1.1 Default: 15-minute slot (interleaved demo)

| # | Slide / live step | Presenter (drives) | Time |
|---|---|---|---|
| 1 | Title | Abdulla opens | 0:20 |
| 2 | The problem and who uses PadelHub | Ziyad | 0:40 |
| 3 | Database architecture | Abdulla | 0:45 |
| 4 | Schema: 14 collections (ER diagram) | Abdulla | 0:50 |
| 5 | Indexing | Ziyad | 0:45 |
| 6 | CRUD through the API (who demos which letter) | Ziyad | 0:45 |
| 7 | RBAC | Hussain | 0:45 |
| 8 | Transactions: 50 players, one slot | Abdulla | 1:00 |
| ▶ 3.2 | **Live:** race · `findOne` of the winner (**C**) · validator rejection (code 121) | Abdulla | 1:30 |
| 9 | Optimistic versioning and rollback | Ziyad | 0:45 |
| ▶ 3.3 | **Live:** two-window version conflict (**U**) · `explain()` of availability (**R**) | Ziyad | 1:30 |
| 10 | Validation and injection | Hussain | 0:30 |
| ▶ 3.4 | **Live:** RBAC matrix · injection script · delete a review (**D**) | Hussain | 1:00 |
| 11 | Backup and restore drill | Hussain | 0:30 |
| ▶ 3.5 | **Live:** drop `reviews`, verify, restore | Hussain | 1:30 |
| 13 | Challenges and insights | All, 0:20 each | 1:00 |
| 16 | Who built what | All, 0:20 each | 1:00 |
| 17 | Questions | All | — |

Skipped in this plan and kept for Q&A: slides 12 (security checklist), 14 (scaling out), 15 (changes since the proposal) and the hidden appendix.
The plan still covers CRUD (all four letters live), transactions/concurrency, RBAC, injection and recovery.

**Total ≈ 15:05.** Speaking time: **Abdulla 5:05 · Ziyad 5:05 · Hussain 4:55.**

### 1.2 Optional: full version (≈ 29 minutes)

Same order, with all slides and longer live steps:
- 3.1 live-site walkthrough (Ziyad, 1:00) before slide 2.
- The UI booking as Noor inside 3.2 (Abdulla, +1:00).
- Slides 12, 14 and 15 shown.

Slide times are in each slide's notes (full / 15-min). Speaking time: **Abdulla ≈ 9:35 · Ziyad ≈ 10:05 · Hussain ≈ 9:20** (≈ 29 min).

---

## 2. Preparation

### The day before (whole team, 30 min rehearsal)

Rehearse the 15-minute plan end to end with a stopwatch, on the laptop that will be used. [[TODO-TEAM: confirm which laptop, and test it on the room projector; the deck is 16:9.]] [[TODO-TEAM: record the full interleaved run as a 4-minute screen video for the fallback; none exists yet.]]

### 30 minutes before (Git Bash, repo root)

```bash
# 1. local stack with the demo override: rate limits off (50 requests from one IP) and background jobs off
#    (so nothing writes notifications during the restore drill)
docker compose -f docker-compose.yml -f docs/deliverables/412-presentation/demo/compose.demo.yml up -d --build
docker compose exec -T api python -m app.cli setup-db
docker compose exec -T api python -m app.cli seed --reset

# 2. frontend (second terminal; leave running): http://127.0.0.1:5173
cd frontend && pnpm dev

# 3. mongosh with the demo helpers (third terminal; leave open)
export MSYS_NO_PATHCONV=1
docker compose cp docs/deliverables/412-presentation/demo/mongosh-demo.js mongo:/tmp/mongosh-demo.js
docker compose exec mongo mongosh padelhub --shell /tmp/mongosh-demo.js
```

Browser layout (zoom 125 % for the room):
- **Window A** (normal) and **Window B** (private/incognito), side by side, both visible on screen. Log in to both at `http://127.0.0.1:5173/login`: type `mariam@saarpadel.bh` / `PadelHub2026` (there are no demo-login buttons in `pnpm dev`), then open `http://127.0.0.1:5173/manager/club/profile`.
- **Window C**: `http://127.0.0.1:5173/clubs/saar-padel-club`, logged out (for the drill).

Terminal: Git Bash at the repo root, font 18+, dark theme. **Do not create the race fixture yet**: its 50 access tokens live 15 minutes.

---

## 3. Live steps (exact commands, all rehearsed on 15 Nov 2026)

### 3.1 Ziyad · live site, logged out (full plan only, 1:00)

`https://padelhub.devziyad.top/` → **Start playing** → `/play` → **Saar Padel Club** (`/clubs/saar-padel-club`): time tiles, prices, 3D court. "Every tile here comes from the availability query on slide 5." Do not log in.

### 3.2 Abdulla · race + Create in MongoDB + validator (after slide 8, 1:30)

*(Full plan only, first: in the browser, log in by typing `noor@padelhub.bh` / `PadelHub2026` → Play → Saar Padel Club → tomorrow → a free time → Court 1 → Continue → Pay my share by card → `4242 4242 4242 4242`, any future expiry, any CVC → Pay. Read the PH-code on the confirmation page; use it in `showBooking` below.)*

Git Bash, repo root. The fixture is written **inside the repo** with a relative path, because Git Bash `/tmp` is not visible to the Windows Python that `uv` starts:

```bash
export MSYS_NO_PATHCONV=1
docker compose -p padelhub exec -T api python -m app.cli load-fixture --users 50 > fixture.json
cd backend && uv run python ../docs/deliverables/_shared/evidence/scripts/concurrency.py ../fixture.json; cd ..
rm fixture.json
```

Point at section 1: `201 created 1`, `409 SLOT_TAKEN 49`, `5xx responses: 0`, `confirmed=1`, `RESULT: PASS`, and the line `winner: player #0 -> booking PH-XXXX`.

mongosh terminal:

```js
showBooking("PH-XXXX")   // the winner's code from the output: the API write, as stored (Decimal128 price, embedded players)
badInsert()              // MongoServerError code 121: Document failed validation
guard()                  // optional: the unique partial index definition
```

Hand over: "Ziyad, sections 2 and 3 of that output are yours."

### 3.3 Ziyad · Update (two windows) + Read (`explain`) (after slide 9, 1:30)

1. (10 s) In the same terminal output, point at section 2 (one `200 new version 2`, one `409 VERSION_CONFLICT`) and section 3 (`402 CARD_DECLINED`, counts unchanged, retry → 201).
2. Windows A and B, side by side, both on **Club → Profile**:
   - In A, set **Address** to `Building 101, Road 45, Saar`.
   - In B, set **Address** to `Building 202, Road 45, Saar`.
   - Click **Save** in A: the toast says "Saved."
   - Click **Save** in B: the sheet says **"Someone else changed these settings. Here's the latest version. Reapply your change."**
   - Click **Load latest** in B: it now shows A's address.
   - Keep both windows visible. Switching browser tabs makes the page refetch the club, so B would load version 2 and no conflict would appear.
3. mongosh:
   ```js
   explainAvailability()    // FETCH <- IXSCAN club_day · e.g. nReturned 2 · keysExamined 3 · docsExamined 2
   explainSearch()          // honest: IXSCAN status_gov, then the regex examines every approved club
   ```

### 3.4 Hussain · RBAC, injection, Delete (after slide 10, 1:00)

```bash
cd backend
uv run python ../docs/deliverables/_shared/evidence/scripts/rbac_matrix.py
uv run python ../docs/deliverables/_shared/evidence/scripts/injection.py
uv run python ../docs/deliverables/412-presentation/demo/crud_delete_review.py
cd ..
```

What to point at:
- **RBAC:** guests get 401; only the player gets 201 on `POST /bookings`; manager B gets **404** on club A's resources; only the admin gets 200 on `/admin/*`.
- **Injection:** cases 1–4 (`$gt`, `$ne`, `$where`, dotted key) give 422 from the guard; case 8 shows "users with role admin after the run: 1".
- **Delete:** the `before` / `after` lines are read straight from MongoDB:
  - the review document is gone;
  - Saar's `ratingCount` goes 10 → 9 and `ratingSum` drops by the rating;
  - one `review_deleted` audit row appears, all from one transaction;
  - a second DELETE gives 404.

### 3.5 Hussain · drop and restore (after slide 11, 1:30)

```bash
export MSYS_NO_PATHCONV=1
bash docs/deliverables/_shared/evidence/scripts/backup_restore_drill.sh
```

Pause on these steps:
- `### 2-backup`: archive and checksum.
- `### 3-disaster`: `drop -> true`, `items: 0`. Refresh **Window C**: no reviews.
- `### 4-restore`: `OK`, then "27 document(s) restored".
- `### 5-after`: every line says `match`. Refresh Window C: reviews are back.
- `### 6-integrity`: "integrity OK".

`JOBS_ENABLED=false` (from the demo override) keeps the counts from changing mid-drill.

If you did not use the override, log out or close every logged-in window before this step. Each logged-in tab polls notifications, which can trigger the background jobs and make a line print `DIFF`.

### After the demo

```bash
docker compose exec -T api python -m app.cli seed --reset
docker compose -f docker-compose.yml up -d api     # back to rate limits and jobs on
```

### Rehearsal record (15 Nov 2026, this laptop, local stack with the override)

| Step | Result | File |
|---|---|---|
| Fixture + race (repo-relative path) | 1 × 201, 49 × 409, 0 × 5xx, PASS; version conflict PASS; rollback PASS (402, counts unchanged, `idempotency_keys` 50 → 51); idempotency PASS (parallel duplicate = 409, see Q&A) | `demo/rehearsal-concurrency.txt` |
| Transaction counters during a second race | `serverStatus().transactions` delta: 58 started, 54 aborted, 4 committed: no retries; p95 454 ms | `demo/rehearsal-txn-counters.txt` |
| mongosh helpers | `showBooking`, `badInsert` (code 121), `explainAvailability` (IXSCAN club_day), `explainSearch` (IXSCAN status_gov, 5 of 5 docs), `guard` | `demo/mongosh-demo.js` |
| UI two-window conflict | A "Saved.", B shows the conflict sheet | `demo/rehearsal-ui-conflict.txt`, `.png` |
| RBAC matrix | same pattern as the evidence | `demo/rehearsal-rbac.txt` |
| Injection | 13 cases, 0 × 5xx, 1 admin | `demo/rehearsal-injection.txt` |
| Delete review | 200; ratingCount 10 → 9; 1 audit row; repeat → 404 | `demo/rehearsal-delete.txt` |
| Drill (jobs off) | 14 of 14 `match`, 27 restored, integrity OK | `demo/rehearsal-drill.txt` |

---

## 4. Fallback plan

Rules:
- Switch after 20 seconds without progress.
- The hidden appendix slides are already in the deck: right-click → "Unhide", or type the slide number and press Enter in Slide Show. They are A: full ER, B: architecture, C: concurrency, D: RBAC matrix, E: injection, F: drill counts, G: explain.
- Other evidence paths are relative to `docs/deliverables/_shared/`.

| Live step | Show instead |
|---|---|
| 3.1 live site | `screenshots/90-deployed-home.png`, `94-deployed-play.png`, `93-deployed-club.png` |
| 3.2 race | Appendix C (`evidence/concurrency.png`); `evidence/db/sample-booking.png`; `evidence/db/validator-reject.png` (code 121) |
| 3.3 conflict + explain | Appendix C section 2; `412-presentation/demo/rehearsal-ui-conflict.png`; Appendix G (`evidence/db/explain-availability.png`) |
| 3.4 RBAC / injection / delete | Appendix D, Appendix E, `412-presentation/demo/rehearsal-delete.txt`, `screenshots/60-xss-review-rendered-as-text.png` |
| 3.5 drill | Appendix F; `evidence/backup/1-before.png` … `6-integrity.png` |
| Extra | `evidence/db/users-roles.png` (least privilege on a keyFile-auth mongod), `evidence/auth-security.png` (429 after 5 logins: rate limits are off only in the demo stack) |

**Recovery:**
- If anything leaves the demo data broken, for example a restore fails mid-drill, run `docker compose exec -T api python -m app.cli seed --reset`. It takes about 10 seconds.
- Before regenerating the fixture, always run `seed --reset` first. A re-run of `concurrency.py` without it can print `FAIL` in section 3, because the "+1 day" slot is already booked.

**No Wi-Fi:** only 3.1 needs the network. The local stack, the deck and the PDF all work offline.

---

## 5. Likely examiner questions and crisp answers

The owner answers first: one sentence of context, then the fact. Code references were checked on 15 Nov 2026.

### Abdulla (data model, transactions, hosting)

**Why MongoDB?** Our data is document-shaped. A booking is read and written with its 1–4 players and their shares, and a club with its schedule and price bands. MongoDB lets us embed those, validate them with a strict `$jsonSchema`, and still use multi-document ACID transactions on a replica set for the writes that touch several collections. It is also the database the brief recommends.

**Embed or reference?**
- Embed what is bounded and always read with the parent: `bookings.players[]` (≤ 4), `clubs.weeklySchedule[]` (≤ 7), `priceBands[]` (≤ 30), `courts.blocks[]` (≤ 50). The validator caps every array.
- Reference what grows, is shared or must stay immutable: `payments` (append-only ledger), `reviews`, `waitlist_entries`, `audit_logs`.
- The waitlist left the court document for that reason (D2).

**Why a unique partial index?** `{courtId, slotStart}` is unique only where `status: "confirmed"`. Two confirmed bookings for the same slot are impossible at the storage level, but a cancelled booking does not block the slot. Slots are a fixed 90-minute grid, so "overlap" is exactly "same court and same start".

**Why a replica set with one server? What does `w: majority` give you?** Multi-document transactions require a replica set or a sharded cluster. With one member, majority is that one node, so `w: majority` equals a journaled single-node write: durable on that disk, but no replication and no failover. If the server dies, we restore from the hourly dump. We set majority read and write concern on every transaction (`backend/app/db/transactions.py`), so moving to 3 members needs no code change.

**What happens if two people book at once? Do the 49 losers get E11000 immediately?**
- Both run the booking transaction. The unique partial index lets exactly one confirmed insert commit, and the API maps the duplicate key to 409 `SLOT_TAKEN` with alternatives.
- If the winner has already committed, a loser gets E11000 at once. If the winner is still uncommitted, MongoDB can raise a `WriteConflict` labelled `TransientTransactionError`. `with_transaction` then retries the whole callback, for up to 120 s, until it sees E11000.
- We measured it: during a 50-player race, `db.serverStatus().transactions` rose by 58 started, 54 aborted and 4 committed for the whole script, so there were no retries.
- p95 was 454 ms on that idle re-run and 2.2 s in the 15 Nov evidence run. The time goes into queueing 50 requests in one API process and computing alternatives for 49 losers.

**Can a player be charged twice? The charge is inside the callback, and the driver retries callbacks.**
- With our gateway, no: it is simulated, deterministic and in-process (`gateway.charge`, called inside the transaction in `services/bookings.py`).
- With a real gateway, yes: a retried callback could charge twice, and a charge followed by a failed commit would take money without a booking, because an abort cannot refund a card.
- Mitigation:
  - Use a payment intent: authorise only, with the request's `Idempotency-Key` passed as the gateway's idempotency key.
  - Commit the booking, then capture after commit (outbox).
  - Void the authorisation if the commit fails.

**Why `readConcern: majority` and not `snapshot`?** Inside a replica-set transaction all reads come from one snapshot anyway. `snapshot` matters for consistency across shards in a sharded cluster.

**What if a manager moves opening hours while bookings exist?** `update_schedule` finds future bookings that are no longer on the new grid and refuses with 409 `SCHEDULE_CONFLICT`, listing them. The manager must confirm cancelling them. They are then cancelled with full refunds and notifications in the same transaction (`services/manager_settings.py` `_resolve_conflicts`).

**What changed from the proposal, and why did roles move?**
- Changes:
  - Atlas → self-hosted MongoDB 8 (T17).
  - Wallet → simulated card and pay at club, with an append-only ledger (D1).
  - Embedded waitlist → its own collection (D2).
  - 7 → 14 collections.
  - 30-day off-site backups → 7 days local plus a manual off-site copy.
  - `club_daily_stats` not built.
- Roles: one codebase serves COSC 412 and COSC 485. The build plan (spec/14) followed the 485 use cases, so booking (UC3) went to Abdulla. Ziyad's concurrency work became optimistic versioning in club settings (UC9) and the k6 race and load tests.

### Ziyad (queries, indexes, CRUD, versioning, scaling)

**How do you know the indexes are used?** `explain('executionStats')`:
- availability: IXSCAN `club_day`, 5 keys, 4 docs, 1 ms in the evidence; shown live in 3.3;
- the guard lookup: `uniq_confirmed_slot`;
- My bookings: `player_newest`.

**Your search uses regex. Is that a collection scan? Why keep text indexes?**
- Club search is an escaped, case-insensitive `$regex` on name and area. The planner uses `status_gov` for `status: "approved"`, then fetches and filters every approved club (5 of 5 examined), so it is a scan of the approved clubs.
- The 2 text indexes, the 2dsphere and `payments.club_ledger` have no query today.
- Next step: switch search to the text index (or Atlas Search at scale), and drop the indexes we do not use, since each one slows every write.

**Optimistic concurrency vs locks?**
- Club and court documents carry `version`. The update filters on `{_id, version}` and does `$inc: {version: 1}`. If nothing matched, the API returns 409 `VERSION_CONFLICT` with the latest document.
- Manager edits are rare and human-paced, so locking would only add waiting.
- The UI shows the conflict sheet with **Load latest**, as in the live demo.

**How would you shard? (corrected plan)**
- Rule: the shard key must be a **prefix of every unique index**, and the shard-key index cannot be partial.
- Option A, shard `bookings` on `{clubId, slotStart}`:
  - The guard becomes `{clubId, slotStart, courtId}` unique with the same partial filter.
  - We need a plain `{clubId, slotStart}` index for the shard key.
  - `uniq_code {code: 1}` cannot stay globally unique. Move code uniqueness to a small unsharded `booking_codes` collection (`_id = code`), inserted in the same transaction, which keeps the existing clash retry. A club prefix in the code can route `/b/{code}` lookups.
- Option B, our pick at this size: keep `bookings` unsharded, because the data is small and the load is hot per club. Shard only the big append-only collections: `audit_logs` (hashed `_id`) and `notifications` (hashed `userId`). The first step is a 3-node replica set.
- Cost in both options: the booking transaction writes bookings, payments, notifications and audit_logs. Across shards it becomes a distributed transaction with two-phase commit, which means more round trips, locks held longer and more aborts. Keep it on one shard (co-locate by `clubId`), or write notifications and audit rows to an outbox.
- This corrects Progress Report 1's key `{clubId, courtId, slotStart}`, which ignored `uniq_code`.

**Data warehousing?** Reports run a live `$group` aggregation over bookings today; that is the Reports screen. Next step: a nightly `$merge` into `club_daily_stats`, read from a secondary once a 3-node set exists. It was not built because the volume does not need it yet.

**The brief says Node/Express. Why FastAPI?** Both proposals chose FastAPI with PyMongo (decision T7). It fills the Express role: routing, middleware, auth and the DB driver.

**Why does a parallel duplicate with the same Idempotency-Key get 409?** This is a known issue, visible in section 4 of the concurrency output. The key is stored after the transaction, so a duplicate sent in parallel races the original and loses on the slot. The data stays correct (one booking), and a later replay gets the original 201. Fix: reserve the key before the transaction.

### Hussain (RBAC, injection, security, backup and recovery)

**How is RBAC enforced?**
- On the API, deny by default. Each of the 94 routes declares exactly one policy dependency, and `test_rbac_policy` fails the build otherwise.
- Every request re-loads the user, so a deactivated user gets 403 and a role change bumps `tokenVersion`, which makes old tokens get 401.
- Managers act only on `users.clubId` read from MongoDB, which is why manager B gets 404 on club A.
- In MongoDB, the app user has only `readWrite` on `padelhub`.

**Can your app user drop the double-booking index?** Yes: `readWrite` includes `dropCollection`, `dropIndex` and `createIndex`, so a compromised or buggy connection could drop `uniq_confirmed_slot`. It cannot run `collMod`, so the validators are safe. A least-privilege custom role (find/insert/update/remove only) is in progress on a branch and is not in production yet.

**How do you stop NoSQL injection?**
1. Middleware rejects any key starting with `$` or containing `.` (422).
2. `extra="forbid"` models block mass assignment.
3. Regex text is escaped and capped at 60 characters.
4. A strict `$jsonSchema` validates every document in MongoDB.

Result: 13 cases, 0 × 5xx, still exactly one admin.

**How would you recover from a dropped collection?**
1. Take the newest hourly archive and verify its SHA-256.
2. Run `mongorestore --gzip --archive=<file> --nsInclude=padelhub.<collection>`: documents, indexes and the validator come back.
3. Compare the counts and run `check_integrity.py`.

Drill result: 27 reviews in 744 ms, 14/14 counts match, integrity OK. On the server the restore runs as root, because `padelhub_backup` has only the `backup` role. A dedicated restore user is the next step.

**Is the hourly dump a consistent snapshot? What is your real RPO?**
- No. `backup-loop.sh` runs `mongodump --db padelhub` without `--oplog`, so collections are dumped at slightly different moments. A full restore could contain a payment whose booking committed after `bookings` was dumped.
- `--oplog` works only for a whole-instance dump. Fix: dump the instance with `--oplog` and restore with `--oplogReplay`, or use filesystem snapshots.
- RPO is ≤ 1 h only while the host and disk survive. Archives are on the same host and the off-site copy is manual, so after losing the host the recovery point is the last manual copy. Fix: an automated, encrypted off-site copy.

**You restored reviews from an older dump. What about the club rating counters?** `clubs.ratingSum`/`ratingCount` are updated with `$inc` in the same transaction as reviews. Restoring only `reviews` from an older dump brings back old reviews, but the counters keep their newer values. Our drill passed only because nothing was written between the dump and the drop. `check_integrity.py` checks "club ratings = visible reviews" and would flag it. Fix: recompute the counters with one aggregation after a partial restore, or restore related collections together.

**Why not encrypt at rest? Why not TLS to MongoDB?**
- At rest: the encrypted storage engine is Enterprise/Atlas-only, so on Community this means disk encryption (LUKS). The scripts already support `age` encryption for the manual off-site copy.
- TLS: app and MongoDB share an internal Docker network and nothing leaves the host. `net.tls.mode: requireTLS` with a private CA is the step if they ever run on separate hosts.

**The demo database has no auth and an open port. Didn't you say keyFile and no published port?** That is the local dev stack only. Production uses `deploy/compose.yaml` with keyFile auth, three users and no published Mongo port. `evidence/db/users-roles.png` shows the roles being enforced on a keyFile-auth mongod.

### Anyone

**All commits are by Abdulla, all from a few days. Who wrote what?**
- By team rule (spec/14) every commit is made under Abdulla's identity, and `docs/commit-ownership.md` records the real owner of each commit by hash: 163 rows up to 15 Nov. Totals: Abdulla 51 owned + 20 backup + 33 shared, Hussain 38, Ziyad 21. Ziyad also runs the production server.
- The repository history starts on 8 Nov. The PR1 Atlas fixtures and scripts were submitted with Progress Report 1 and are not in this repository (D13).
- Each of us can open one of our own commits and explain it. Agree beforehand which one each person opens. [[TODO-TEAM: each member picks one owned commit to open if asked]]

**Show me the data in the database.** Use the open mongosh window: `showBooking(...)`, `guard()`, `badInsert()`, `explainAvailability()`.

---

## 6. TODO-TEAM (open items; none are printed on the slides)

1. Confirm with the instructor whether there is a poster event (use `COSC412-Poster-PadelHub-A1.pdf`) or class slides, and the slot length (the default plan assumes 15 minutes).
2. Add the group number: rebuild the deck with `GROUP="Group N"`, and name the zip `Group<N>-PadelHub.zip`.
3. Confirm the laptop and test it on the projector.
4. Record a 4-minute screen video of the interleaved demo as an extra fallback.
5. Optional, improves A2/B1:
   - Run the restore drill on the production server. If done, say so on slide 11 and in the Q&A; until then, say "on the local stack".
6. Each member picks one owned commit to open live if asked about the single commit identity.
7. App code, outside this folder (for whoever owns it):
   - Add `fixture.json` to `.gitignore`.
   - Optionally add `--oplog`-style full dumps.
   - Ship the CRUD-only DB role.
   - Reserve idempotency keys before the transaction.
