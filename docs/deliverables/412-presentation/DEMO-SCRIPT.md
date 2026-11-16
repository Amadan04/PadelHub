# COSC 412 · Poster/Presentation + Project Demo · Run sheet

PadelHub · Abdulla Madan (S2400025), Ziyad Alhajri (F2300078), Hussain Humood (F2300100) · Fall 2026, Section 1 · due 1 Dec 2026

What is in this folder:

| File | What it is |
|---|---|
| `COSC412-Presentation-PadelHub.pptx` / `.pdf` | 17 slides plus 11 hidden appendix slides (A, A2, B–J) for Q&A and fallback. Every slide has a presenter label and speaker notes; time budgets are in the notes only. The PDF contains the 17 visible slides. |
| `COSC412-Poster-PadelHub-A1.pdf` | A1 portrait poster (1 page), for a college poster event. Source: `poster/poster.html`. |
| `demo/` | Demo helpers and the rehearsal record: `compose.demo.yml`, `mongosh-demo.js`, `crud_delete_review.py`, `ui_version_conflict.mjs`, `backup_restore_drill.sh` (the drill: real `backup.sh` + `restore.sh`), `race_retries.py` (retry measurement), `rehearsal-*.txt`. |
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
| 1 | Title | Abdulla opens | 0:15 |
| 2 | The problem and who uses PadelHub | Ziyad | 0:40 |
| 3 | Database architecture | Abdulla | 0:40 |
| 4 | Schema: 14 collections (ER diagram) | Abdulla | 0:45 |
| 5 | Indexing | Ziyad | 0:40 |
| 6 | CRUD through the API: point at the four letters only (all shown live) | Ziyad | 0:20 |
| 7 | RBAC | Hussain | 0:35 |
| 8 | Transactions: the fence, the index, the retries | Abdulla | 0:55 |
| ▶ 3.2 | **Live:** race · `findOne` of the winner (**C**) · validator rejection (code 121) | Abdulla | 1:15 |
| 9 | Optimistic versioning and rollback | Ziyad | 0:35 |
| ▶ 3.3 | **Live:** two-window version conflict (**U**) · `explain()` of availability (**R**) | Ziyad | 1:15 |
| 10 | Validation and injection, plus the CRUD-only DB role and `--noscripting` (no table read-out) | Hussain | 0:25 |
| ▶ 3.4 | **Live:** RBAC matrix · injection script · delete a review (**D**) | Hussain | 1:00 |
| 11 | Backup and restore: encrypted backups, the DB user cannot drop | Hussain | 0:30 |
| ▶ 3.5 | **Live:** encrypted `backup.sh` → drop `reviews` → `restore.sh COLLECTION=reviews` | Hussain | 1:15 |
| 13 | Challenges and insights | Abdulla 0:15 · Ziyad 0:20 · Hussain 0:15 | 0:50 |
| 14 | Scaling out: replicas, then sharding; one line on the live reports as today's warehouse substitute | Ziyad | 0:40 |
| 16 | Who built what | All, 0:15 each | 0:45 |
| 17 | Questions | All | — |
| | Hand-overs: about 9 changes of driver and 4 terminal switches | | ≈ 0:50 |

Skipped in this plan and kept for Q&A: slides 12 (security checklist), 15 (changes since the proposal) and the hidden appendix. Their key points are folded in: the DB role and `--noscripting` on slide 10, encryption on slide 11. Slide 14 (scaling out and sharding) is shown, with one spoken line on analytics: the manager reports are computed live from bookings on every request, which is today's substitute for a warehouse table (the line is in the slide 14 notes).
The plan still covers CRUD (all four letters live), transactions/concurrency, RBAC, injection, security and recovery.

**Total ≈ 14:10** (13:20 speaking + about 0:50 hand-overs), leaving about 0:50 of slack in a 15-minute slot. Speaking time: **Abdulla 4:20 · Ziyad 4:45 · Hussain 4:15.** Hand-over rule: the next speaker is already standing at the laptop while the hand-over line is said.

### 1.2 Optional: full version (≈ 29 minutes)

Same order, with all slides and longer live steps:
- 3.1 live-site walkthrough (Ziyad, 1:00) before slide 2.
- The UI booking as Noor inside 3.2 (Abdulla, +1:00).
- Slides 12 and 15 shown, and slide 14 at full length (1:15).

Slide times are in each slide's notes (full / 15-min). Speaking time: **Abdulla ≈ 9:35 · Ziyad ≈ 10:05 · Hussain ≈ 9:20** (≈ 29 min).

---

## 2. Preparation

### The day before (whole team, 30 min rehearsal)

Build and install everything while there is network, so nothing downloads on the day (Git Bash, repo root):

```bash
export COMPOSE_PROJECT_NAME=padelhub
docker compose -f docker-compose.yml -f docs/deliverables/412-presentation/demo/compose.demo.yml build
docker compose -f docker-compose.yml -f docs/deliverables/412-presentation/demo/compose.demo.yml pull mongo mailpit
(cd backend && uv sync)
(cd frontend && pnpm install --frozen-lockfile)
```

Rehearse the 15-minute plan end to end with a stopwatch, on the laptop that will be used. [[TODO-TEAM: confirm which laptop, and test it on the room projector; the deck is 16:9.]] [[TODO-TEAM: record the full interleaved run as a 4-minute screen video for the fallback; none exists yet.]]

### 30 minutes before (Git Bash, repo root)

```bash
# 0. every terminal: fix the compose project name, so it does not depend on the folder name
#    (an unzipped Group<N>-PadelHub folder would otherwise become project "group<n>-padelhub")
export COMPOSE_PROJECT_NAME=padelhub

# 1. local stack with the demo override: every port bound to 127.0.0.1 (the dev MongoDB has no auth),
#    rate limits off (50 requests from one IP) and background jobs off (nothing writes during the drill).
#    No --build: the images were built the day before.
docker compose -f docker-compose.yml -f docs/deliverables/412-presentation/demo/compose.demo.yml up -d
docker compose exec -T api python -m app.cli setup-db
docker compose exec -T api python -m app.cli seed --reset

# 2. frontend (second terminal; leave running): http://127.0.0.1:5173
cd frontend && pnpm dev

# 3. mongosh with the demo helpers (third terminal; leave open)
export COMPOSE_PROJECT_NAME=padelhub MSYS_NO_PATHCONV=1
docker compose cp docs/deliverables/412-presentation/demo/mongosh-demo.js mongo:/tmp/mongosh-demo.js
docker compose exec mongo mongosh padelhub --shell /tmp/mongosh-demo.js
```

Browser layout (zoom 125 % for the room):
- **Window A** (normal) and **Window B** (private/incognito), side by side, both visible on screen. Log in to both at `http://127.0.0.1:5173/login`: type `mariam@saarpadel.bh` / `PadelHub2026` (there are no demo-login buttons in `pnpm dev`), then open `http://127.0.0.1:5173/manager/club/profile`.
- **Window C**: `http://127.0.0.1:5173/clubs/saar-padel-club`, logged out (for the drill).

Check: `docker ps` shows `127.0.0.1:27017->27017`, `127.0.0.1:8000->8000` and `127.0.0.1:8025->8025`, never `0.0.0.0`.

Terminal: Git Bash at the repo root, font 18+, dark theme. **Do not create the race fixture yet**: its 50 access tokens live 15 minutes.

---

## 3. Live steps (exact commands, all rehearsed on main 94f39f2 on 16 Nov 2026)

### 3.1 Ziyad · live site, logged out (full plan only, 1:00)

`https://padelhub.devziyad.top/` → **Start playing** → `/play` → **Saar Padel Club** (`/clubs/saar-padel-club`): time tiles, prices, 3D court. "Every tile here comes from the availability query on slide 5." Do not log in.

### 3.2 Abdulla · race + Create in MongoDB + validator (after slide 8, 1:15; full plan 2:00)

*(Full plan only, first: in the browser, log in by typing `noor@padelhub.bh` / `PadelHub2026` → Play → Saar Padel Club → tomorrow → a free time → Court 1 → Continue → Pay my share by card → `4242 4242 4242 4242`, any future expiry, any CVC → Pay. Read the PH-code on the confirmation page; use it in `showBooking` below.)*

Git Bash, repo root. The fixture is written **inside the repo** with a relative path, because Git Bash `/tmp` is not visible to the Windows Python that `uv` starts. `fixture.json` is in `.gitignore`, so its 50 tokens can never be committed even if a run aborts before `rm`:

```bash
export COMPOSE_PROJECT_NAME=padelhub MSYS_NO_PATHCONV=1
docker compose exec -T api python -m app.cli load-fixture --users 50 > fixture.json
cd backend && uv run python ../docs/deliverables/_shared/evidence/scripts/concurrency.py ../fixture.json; cd ..
rm fixture.json
```

Point at section 1: `201 created 1`, `409 SLOT_TAKEN 49`, `5xx responses: 0`, `confirmed=1`, `RESULT: PASS`, and the line `winner: player #N -> booking PH-XXXX`. Say: "the 49 losers first collided on the court fence and were retried; once the winner committed, each one hit the unique index: E11000, 409". The retry count is not printed live; it is on slide 8 (measured with `demo/race_retries.py`).

mongosh terminal:

```js
showBooking("PH-XXXX")   // the winner's code from the output: the API write, as stored (Decimal128 price, embedded players)
badInsert()              // MongoServerError code 121: Document failed validation
guard()                  // optional: the unique partial index definition
```

Hand over: "Ziyad, sections 2 and 3 of that output are yours."

### 3.3 Ziyad · Update (two windows) + Read (`explain`) (after slide 9, 1:15; full plan 2:00)

1. (10 s) In the same terminal output, point at section 2 (the first save gets `200 new version 2`, the second `409 VERSION_CONFLICT`; which session is first varies run to run) and section 3 (`402 CARD_DECLINED`, counts unchanged, retry → 201).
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
                            // (slide 5 shows 5 keys → 4 docs for another day: the numbers depend on the day, the plan is the point)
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

### 3.5 Hussain · encrypted backup, drop, restore (after slide 11, 1:15)

This is the same path as slide 11 and the production backups: `padelhub_db/backup.sh` with `BACKUP_PASSPHRASE` (mongodump --gzip piped through OpenSSL AES-256-CBC with PBKDF2, plus `.sha256`), then `COLLECTION=reviews padelhub_db/restore.sh` (checksum, decrypt, restore only `reviews`, integrity check). The passphrase is a local demo value inside the script and is never printed; the archive goes to `./backups/drill/` (gitignored).

```bash
export COMPOSE_PROJECT_NAME=padelhub MSYS_NO_PATHCONV=1
bash docs/deliverables/412-presentation/demo/backup_restore_drill.sh
```

Pause on these steps:
- `### 2-backup`: `backup written: …archive.gz.enc`, then `first bytes: Salted__` (encrypted, not gzip) and the checksum.
- `### 3-disaster`: `drop -> true`, `reviews count now: 0`, `items: 0`. Refresh **Window C**: no reviews.
- `### 4-restore`: `checksum ok`, `decrypted`, `reviews 27`, then "checked 157 bookings, 123 card ledger rows, 7 clubs · integrity OK".
- `### 5-after`: every line says `match`; indexes and the strict validator are back. Refresh Window C: reviews are back.

Say: "on the server the app's own user could not even do this drop: Unauthorized; the evidence run used root for the disaster".

`JOBS_ENABLED=false` (from the demo override) keeps the counts from changing mid-drill.

If you did not use the override, log out or close every logged-in window before this step. Each logged-in tab polls notifications, which can trigger the background jobs and make a line print `DIFF`.

### After the demo

```bash
docker compose exec -T api python -m app.cli seed --reset
docker compose -f docker-compose.yml up -d api     # back to rate limits and jobs on
rm -rf backups/drill                               # the demo archives
```

### Rehearsal record (16 Nov 2026, this laptop, main 94f39f2, local stack with the override)

Every live step from 3.2 to 3.5 was run on main at 94f39f2 with the commands above, after the ports override was added: `docker ps` showed every port on `127.0.0.1`, and `RATE_LIMIT_ENABLED=false` and `JOBS_ENABLED=false` were set inside the api container. `setup-db` printed "14 collections, 34 indexes ready" and `seed --reset` ran before each step. The rehearsal used `COMPOSE_PROJECT_NAME=ph412demo` so it would not touch another stack on this laptop; on the day use `padelhub`.

| Step | Result | File |
|---|---|---|
| Fixture + race | 1 × 201, 49 × 409 SLOT_TAKEN, 0 × 5xx, 1 confirmed row, PASS. Latency on this laptop varies from run to run (p95 0.9 s to 3.5 s over 5 runs; this run p95 3.5 s); the evidence run is p95 1.1 s | `demo/rehearsal-concurrency.txt` |
| Retries with the fence (3 runs, `demo/race_retries.py`) | per 50-player race: 313 to 422 transactions started, 1 committed, 312 to 421 aborted; `writeConflicts` +263 to +372, so 263 to 372 retries. 8 requests for 8 different slots on one court: 7 bookings created, 1 × 409 SLOT_TAKEN (one slot was already taken) in every run; 22 to 28 retries, p50 106 to 160 ms | `demo/rehearsal-race-retries.txt` |
| Version conflict (script) | the first save got 200 (version 2), the second 409 VERSION_CONFLICT with the latest document, PASS | `demo/rehearsal-concurrency.txt`, section 2 |
| Rollback | 402 CARD_DECLINED; bookings 158, payments 159, notifications 7, audit 6, counters 1 all unchanged; `idempotency_keys` 50 → 51; retry with 4242 → 201, PASS | same file, section 3 |
| Duplicate Idempotency-Key | 201, 201 (parallel, replayed), 201 (later replay), same code; 1 booking; no SLOT_TAKEN, PASS | same file, section 4 |
| mongosh helpers | `showBooking` shows the winner (confirmed, 11.000 BHD); `guard()` shows the unique partial index; `badInsert()` gives code 121; `explainAvailability()` uses IXSCAN club_day (3 keys, 2 docs); `explainSearch()` uses IXSCAN status_gov (5 of 5 docs) | `demo/rehearsal-mongosh.txt` |
| UI two-window conflict | A "Saved.", B shows "Someone else changed these settings." | `demo/rehearsal-ui-conflict.txt`, `.png` |
| RBAC matrix | same pattern as the evidence (guest 401; only the player 201 on POST /bookings; manager B 404 on club A; admin-only /admin) | `demo/rehearsal-rbac.txt` |
| Injection | 13 cases, 0 × 5xx, 1 admin | `demo/rehearsal-injection.txt` |
| Delete review | 200; ratingCount 10 → 9; 1 `review_deleted` audit row; repeat → 404 | `demo/rehearsal-delete.txt` |
| Encrypted drill (jobs off) | `backup.sh`: `.enc` of 23 KB starting `Salted__`, 1.6 s; drop → 0, API items 0; `restore.sh COLLECTION=reviews`: checksum ok, decrypted, reviews 27, integrity OK (157 bookings, 123 card ledger rows, 7 clubs), 4.1 s including the integrity check; 14 of 14 `match`, indexes and strict validator back, API items 10 | `demo/rehearsal-drill.txt` |

`demo/rehearsal-txn-counters.txt` is the older measurement from before the fence (15 Nov, "no retries"). It is kept only as history; do not quote it.

---

## 4. Fallback plan

Rules:
- Switch after 20 seconds without progress.
- The hidden appendix slides are already in the deck: right-click → "Unhide", or type the slide number and press Enter in Slide Show. They are A: full ER, A2: zoom on the core collections, B: architecture, C: concurrency, D: RBAC matrix, E: injection, F: restore counts, G: explain, H: app DB user denied, I: default rate limit, J: E2E on 5 browsers. C to J are the re-run after the fixes (`evidence/after-fixes-2026-11-15/`).
- Other evidence paths are relative to `docs/deliverables/_shared/`.

| Live step | Show instead |
|---|---|
| 3.1 live site | `screenshots/90-deployed-home.png`, `94-deployed-play.png`, `93-deployed-club.png` |
| 3.2 race | Appendix C (`evidence/after-fixes-2026-11-15/concurrency.png`); `evidence/db/sample-booking.png`; `evidence/db/validator-reject.png` (code 121) |
| 3.3 conflict + explain | Appendix C section 2; `412-presentation/demo/rehearsal-ui-conflict.png`; Appendix G (`evidence/after-fixes-2026-11-15/db/explain-availability.png`) |
| 3.4 RBAC / injection / delete | Appendix D, Appendix E, `412-presentation/demo/rehearsal-delete.txt`, `screenshots/60-xss-review-rendered-as-text.png` |
| 3.5 drill | Appendix F; `evidence/after-fixes-2026-11-15/backup/1-before.png` … `6-integrity.png` (encrypted backup, `restore.sh COLLECTION=reviews`) |
| Extra | Appendix H / `evidence/after-fixes-2026-11-15/db/app-user-denied.png` and `users-roles.png` (custom role on a keyFile-auth mongod); `db/noscripting.png` (`$where` refused); Appendix I / `rate-limit-default.png` (429 + Retry-After; rate limits are off only in the demo stack) |

**Recovery:**
- If anything leaves the demo data broken, for example a restore fails mid-drill, run `docker compose exec -T api python -m app.cli seed --reset`. It takes about 10 seconds.
- Before regenerating the fixture, always run `seed --reset` first. A re-run of `concurrency.py` without it can print `FAIL` in section 3, because the "+1 day" slot is already booked.

**No Wi-Fi:** only 3.1 needs the network, provided the images were built and `uv sync` / `pnpm install` were run the day before (section 2) and `up -d` is run without `--build`. Then the local stack, the deck and the PDF all work offline. Check this once with Wi-Fi off during the rehearsal.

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

**What happens if two people book at once? Do the 49 losers get E11000 immediately?** No: with the court fence they first collide on the court.
1. The first write of every booking transaction is `$inc` on the court's `fence` (`services/bookings.py`, `fence_and_recheck`). The first transaction to do it holds an uncommitted write on the court document.
2. The other 49 hit that document at step 1. Inside a transaction MongoDB does not wait: it aborts them at once with `WriteConflict`, labelled `TransientTransactionError`, and `with_transaction` re-runs their callbacks (for up to 120 s).
3. A retry also conflicts with any other loser holding the fence at that moment, so the losers pass the court document roughly one at a time.
4. A retry that starts after the winner commits passes the fence, re-checks the rules (which do not look at existing bookings), inserts, and gets E11000 on `uniq_confirmed_slot`: 409 `SLOT_TAKEN` with alternatives.

**So how many retries is that?** Measured on 94f39f2 (3 runs, `demo/race_retries.py`): per 50-player race, `serverStatus().transactions` rose by 313 to 422 started, 1 committed and 312 to 421 aborted; `metrics.operation.writeConflicts` rose by 263 to 372. So 263 to 372 retries, 5 to 7 per loser; every loser's last attempt aborts on E11000. The result never changed: 1 × 201, 49 × 409, 0 × 5xx. Latency: p95 1,134 ms in the evidence run, 0.9 s to 3.5 s on this laptop. That is above our 500 ms target and stays open (P-12). (The older "no retries" measurement was taken before the fence and no longer applies.)

**Why fence at all if the unique index already prevents double booking?** The index prevents two bookings for the same slot. The fence prevents a different anomaly: write skew between an online booking and a block, closed day or schedule change, where no unique key is shared. Under snapshot isolation both could commit, because neither writes what the other read. With the fence, both write the court document, so one of them is retried and sees the other.

**Doesn't the per-court fence make bookings for different slots on the same court conflict? What does that cost?** Yes, they serialise per court. Measured (3 runs): 8 players sent 8 requests for 8 different slots on one court at the same instant; 7 bookings were created and 1 got 409 SLOT_TAKEN (one slot was already taken). Those 8 requests needed 22 to 28 retries, p50 106 to 160 ms. The cost is bounded: a court has about 10 bookable 90-minute slots a day and the transactions are short. `with_transaction` gives up after 120 s, which we never approached. The next step is a finer fence: one document per (court, business date), so bookings on different days never conflict.

**Does a manager walk-in also take the fence?** Yes, since commit 0d1d72a (P-38). `manager_ops.add_walk_in` now takes the court fence and re-checks the rules inside its transaction, like an online booking. `tests/integration/test_write_skew.py` has 3 walk-in cases next to the 3 online ones: a block or closed special day committed during a walk-in refuses the walk-in, and a walk-in committed during a block is seen by the block. The double-booking guard covered walk-ins all along, because the unique index applies to every confirmed booking.

**Can a player be charged twice? The charge is inside the callback, and the driver retries callbacks.**
- No (decision P-37). The charge goes through `gateway.ChargeOnce`, which lives outside the callback. The first run charges; a re-run for the same amount reuses that charge; a re-run with a different amount releases the first one; if the transaction finally fails, the charge is voided (refunded).
- Tests: `tests/integration/test_charge_once.py` (a transient retry charges once; a charge from a rolled-back booking is refunded). They pass in the backend suite on 1.1 (main 2846050): 247 passed at 89.02 % coverage; the security subset is 42 tests; the frontend has 129 tests at 70.49 % statements.
- A duplicate request with the same `Idempotency-Key` never reaches the charge: the key is reserved before the work runs, so the duplicate waits and gets the replayed 201 (re-run, 15 Nov).
- With a real gateway we would still prefer authorise inside, capture after commit (outbox), with the `Idempotency-Key` passed to the gateway.

**What if the commit succeeds but the driver reports an error? Do you refund a booking that exists?** No (P-37, commit 6c95328). `run_txn` can raise although the commit went through: an `UnknownTransactionCommitResult` that outlives the driver's commit retries, or a network error after the server applied the commit. So a refund happens only after confirming the rollback: `charges.void_unless_committed` reads back the charge's `payments` row, which is written in the same transaction. Found: the commit went through, the charge stays and the request answers as a success. Not found: the charge is refunded. Unreadable: the charge is kept and logged for reconciliation, never refunded blindly. Tested for a booking, a share payment and an unreadable outcome. With a real gateway we would still authorise inside the transaction and capture after commit through an outbox.

**Why `readConcern: majority` and not `snapshot`?** Inside a replica-set transaction all reads come from one snapshot anyway. `snapshot` matters for consistency across shards in a sharded cluster.

**Can a booking slip in while a manager blocks the court or changes the hours (write skew)?** No, on any booking path, online or walk-in (decision P-38). The booking transaction first `$inc`s the court's `fence` field, re-reads the club and court and re-checks the rules inside the transaction. Every block, court edit and club settings change also writes the fence of the club's courts. So the two transactions always touch the same document: one gets a write conflict, retries and sees the other. Tests: `tests/integration/test_write_skew.py` (3 cases).

**What if a manager moves opening hours while bookings exist?** `update_schedule` finds future bookings that are no longer on the new grid and refuses with 409 `SCHEDULE_CONFLICT`, listing them. The manager must confirm cancelling them. They are then cancelled with full refunds and notifications in the same transaction (`services/manager_settings.py` `_resolve_conflicts`).

**What changed from the proposal, and why did roles move?**
- Changes:
  - Atlas → self-hosted MongoDB 8 (T17).
  - Wallet → simulated card and pay at club, with an append-only ledger (D1).
  - Embedded waitlist → its own collection (D2).
  - 7 → 14 collections.
  - 30-day off-site backups → hourly encrypted dumps, 7 days local; the off-site copy is a documented host cron job (rclone, `.enc` files only, 30 days; P-34) that our evidence does not show running.
  - `club_daily_stats` not built.
- Roles: one codebase serves COSC 412 and COSC 485. The build plan (spec/14) followed the 485 use cases, so booking (UC3) went to Abdulla. Ziyad's concurrency work became optimistic versioning in club settings (UC9) and the k6 race and load tests.

### Ziyad (queries, indexes, CRUD, versioning, scaling)

**How do you know the indexes are used?** `explain('executionStats')`:
- availability: IXSCAN `club_day`, 5 keys, 4 docs, 1 ms in the evidence; shown live in 3.3;
- the guard lookup: `uniq_confirmed_slot`;
- My bookings: `player_newest`.

**Your search uses regex. Is that a collection scan? Why keep text indexes?**
- Club search is an escaped, case-insensitive `$regex` on name and area. The planner uses `status_gov` for `status: "approved"`, then fetches and filters every approved club (5 of 5 examined), so it is a scan of the approved clubs.
- The 2 text indexes, the 2dsphere and `payments.club_ledger` had no query, so we dropped them (decision P-33): each index slows every write. Now 34 secondary indexes (48 with `_id`); the 15 Nov re-run shows the four gone.
- Next step at scale: add a text index back for search, or use Atlas Search.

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

**Data warehousing?** Today the Reports screen is computed live from bookings on every request: one `find` on the period's bookings, served by the `club_day` index, with occupancy, no-shows, revenue and peak times summed in the API (`services/manager_ops.py`, `_period`). That is our warehouse substitute. Next step: a nightly `$merge` into `club_daily_stats`, read from a secondary once a 3-node set exists. It was not built because the volume does not need it yet.

**The brief says Node/Express. Why FastAPI?** Both proposals chose FastAPI with PyMongo (decision T7). It fills the Express role: routing, middleware, auth and the DB driver.

**What happens with a parallel duplicate with the same Idempotency-Key?** It gets the replayed 201 with the same booking code. The key is now reserved (a pending row) before the work runs, so a duplicate sent while the first request is still running waits for it and gets the same response. Re-run after the fixes, section 4: 201 PH-WVRS, 201 PH-WVRS (replayed), 201 PH-WVRS; one booking; no SLOT_TAKEN. (Before the fix it got 409 SLOT_TAKEN.)

### Hussain (RBAC, injection, security, backup and recovery)

**How is RBAC enforced?**
- On the API, deny by default. Each of the 94 routes declares exactly one policy dependency, and `test_rbac_policy` fails the build otherwise.
- Every request re-loads the user, so a deactivated user gets 403 and a role change bumps `tokenVersion`, which makes old tokens get 401.
- Managers act only on `users.clubId` read from MongoDB, which is why manager B gets 404 on club A.
- In MongoDB, the app user has only the custom role `padelhubApp` (find, insert, update, remove and read-only listing actions on `padelhub`).

**Can your app user drop the double-booking index?** No (decision P-35). `padelhub_app` has only the custom role `padelhubApp`: `find`, `insert`, `update`, `remove`, `listCollections`, `listIndexes`, `collStats`, `dbStats`, `killCursors` on `padelhub`. In the 15 Nov re-run, `reviews.drop()`, `dropIndex("uniq_confirmed_slot")`, `createIndex`, `collMod` and `dropDatabase` all returned **Unauthorized (13)**, and afterwards the collection, the index and the validator were all still there (Appendix H). Before the fix it had the built-in `readWrite`, which allows drops.

**How do you stop NoSQL injection?**
1. Middleware rejects any key starting with `$` or containing `.` (422).
2. `extra="forbid"` models block mass assignment.
3. Regex text is escaped and capped at 60 characters.
4. A strict `$jsonSchema` validates every document in MongoDB.
5. `mongod` runs with `--noscripting` (P-39), so even if a `$where` reached MongoDB it would fail: "no globalScriptEngine in $where parsing" (6108304), even as root; `$function` fails with 31264.

Result: 13 cases, 0 × 5xx, still exactly one admin (identical in the re-run after the fixes).

**Do you rate-limit?** Yes. Login is 5 per minute per IP and bookings 10 per minute; every other API route has the default 120 per minute (P-42). Re-run: request 121 to `/clubs/stats` got 429 `RATE_LIMITED` with `Retry-After: 59`; the login limit answers 429 with `Retry-After: 58`; `/health` is exempt. The demo stack turns limits off only so 50 race requests can come from one IP.

**How would you recover from a dropped collection?**
1. Take the newest hourly archive (`.archive.gz.enc`).
2. Run `COLLECTION=<name> padelhub_db/restore.sh <archive>.enc padelhub`: it verifies the SHA-256 first, decrypts with the passphrase, and restores only that collection (`--nsInclude`, `--drop` of that collection only); documents, indexes and the validator come back.
3. Compare the counts and run `check_integrity.py`.

Re-run result (15 Nov, production-style stack with the real backup container): reviews 27 → 0 → 27, 2.3 s in total (evidence run; restore.sh took 4.1 s on the demo laptop in the rehearsal), 14/14 counts match, "checked 157 bookings, 123 card ledger rows, 7 clubs · integrity OK". The drop itself had to be done as root, because `padelhub_app` gets Unauthorized. The restore uses an authenticated `RESTORE_URI` with the restore role.

**Are the backups encrypted?** Yes (P-34). With `BACKUP_PASSPHRASE` set, the backup container pipes `mongodump --gzip` through OpenSSL AES-256-CBC with PBKDF2 (600,000 iterations, random salt) into `padelhub-<time>.archive.gz.enc`; the `.sha256` covers the encrypted file. Re-run: the file starts with `Salted__`, `gzip -t` says "not in gzip format", and a wrong passphrase gives "bad decrypt".

**Is the hourly dump a consistent snapshot? What is your real RPO?**
- No, and that is a decision (P-40). The hourly dump of `padelhub` runs without `--oplog` on purpose: `--oplog` works only on a whole-instance dump, which would put the `admin` users' password hashes in every archive and must be restored over the whole instance; and `--oplogReplay` cannot be combined with `--nsInclude`, so it would block the one-collection restore.
- The cost: a transaction committing during the ~1 s dump can appear half (a booking without its payment). `check_integrity.py` reports that after a restore.
- For a consistent copy before risky work, the hosting guide gives a full-instance `mongodump --oplog` restored with `--oplogReplay` into a throwaway `mongod`, checked, then copied back per database; or a volume snapshot after `db.fsyncLock()`.
- RPO is ≤ 1 h while the host and disk survive. The off-site copy is a nightly rclone cron on the host (encrypted `.enc` files only, 30 days kept), or the `BACKUP_OFFSITE_CMD` hook. Our evidence does not show it running on production, so we do not claim it.

**You restored reviews from an older dump. What about the club rating counters?** `clubs.ratingSum`/`ratingCount` are updated with `$inc` in the same transaction as reviews. Restoring only `reviews` from an older dump brings back old reviews, but the counters keep their newer values. Our drill passed only because nothing was written between the dump and the drop. `check_integrity.py` checks "club ratings = visible reviews" and would flag it. Fix: recompute the counters with one aggregation after a partial restore, or restore related collections together.

**Why not encrypt at rest? Why not TLS to MongoDB?**
- At rest: the backups are encrypted (AES-256). The database files are not: the encrypted storage engine is Enterprise/Atlas-only, so on Community this means disk encryption (LUKS). Still open.
- TLS: app and MongoDB share an internal Docker network and nothing leaves the host. `net.tls.mode: requireTLS` with a private CA is the step if they ever run on separate hosts.

**The demo database has no auth and an open port. Didn't you say keyFile and no published port?** That is the local dev stack only. Production uses `deploy/compose.yaml` with keyFile auth, three users, `--noscripting` and no published Mongo port. `evidence/after-fixes-2026-11-15/db/users-roles.png` and `app-user-denied.png` show the roles being enforced on a keyFile-auth mongod.

### Anyone

**All commits are by Abdulla, all from a few days. Who wrote what?**
- By team rule (spec/14) every commit is made under Abdulla's identity, and `docs/commit-ownership.md` records the real owner of each commit by hash. Its "Totals by owner" table (tag v1.1, 16 Nov): 185 rows; Abdulla 59 owned + 25 backup + 42 shared = 126, Hussain 38, Ziyad 21. Ziyad also runs the production server.
- **Did you review each other's code?** Be honest: at tag v1.1 (16 Nov) the repository has 8 merged pull requests (#1, #8 to #14), and none of them has a recorded review. Coordination happened outside GitHub, and the ownership log records who wrote each commit. A required approving review on `main` is the obvious process fix.
- The repository history starts on 8 Nov. The PR1 Atlas fixtures and scripts were submitted with Progress Report 1 and are not in this repository (D13).
- Each of us can open one of our own commits and explain it. Agree beforehand which one each person opens. [[TODO-TEAM: each member picks one owned commit to open if asked]]

**Your appendix says the app user has readWrite and there are 38 indexes. Which is it?** The appendix diagrams were regenerated from 94f39f2: the app user has the custom CRUD-only role `padelhubApp`, there are 34 secondary indexes, backups are AES-256 `.enc`, and mongod runs with `--noscripting`. Appendix H shows the role refusing drop, dropIndex, createIndex and collMod.

**Is your demo database reachable from this room's network right now?** No. Since commit 11a1994 the repository's own `docker-compose.yml` publishes MongoDB, Mailpit and the API on `127.0.0.1` only, and the demo override (`demo/compose.demo.yml`) repeats the same binding as a second safeguard; `docker ps` shows `127.0.0.1:27017->27017`. The dev MongoDB has no auth, which is why it must never be published on `0.0.0.0`. Production has keyFile auth and no published MongoDB port at all.

**How well is it tested?** On 1.1 (main 2846050): 247 backend tests pass at 89.02 % coverage (unit and integration against a real MongoDB replica set), with a 42-test security subset (race, auth hardening, input guard, RBAC policy); 129 frontend tests at 70.49 % statement coverage; and 19 end-to-end tests that passed on 5 browsers including Edge (95/95) in the 15 Nov run.

**Show me the data in the database.** Use the open mongosh window: `showBooking(...)`, `guard()`, `badInsert()`, `explainAvailability()`.

---

## 6. TODO-TEAM (open items; none are printed on the slides)

1. Confirm with the instructor whether there is a poster event (use `COSC412-Poster-PadelHub-A1.pdf`) or class slides, and the slot length (the default plan assumes 15 minutes).
2. Add the group number: rebuild the deck with `GROUP="Group N"`, add it to the poster header (`poster/poster.html`, the `.meta` line) and rebuild the poster, and name the zip `Group<N>-PadelHub.zip`.
3. Confirm the laptop and test it on the projector.
4. Record a 4-minute screen video of the interleaved demo as an extra fallback.
5. Optional, improves A2/B1:
   - Run the restore drill on the production server. If done, say so on slide 11 and in the Q&A; until then, say "on a local production-style stack".
6. Each member picks one owned commit to open live if asked about the single commit identity.
