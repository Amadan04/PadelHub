# PadelHub · Combined poster session · Live demo script (COSC 412 + COSC 485)

One A1 poster (`poster.html`, panels **01–11**) serves both courses. Both briefs say that **every member presents and demos their own contribution** and that visitors may be technical or not. So each member has one ~3-minute station with a **DB part** (COSC 412: CRUD, transactions/concurrency, security, recovery) and a **web part** (COSC 485: the deployed app). Each step uses commits that `docs/commit-ownership.md` lists as **owned** by the presenter. Where a step touches one of Abdulla's **backup** commits in a teammate's area, the presenter says so, unprompted.

Merged from `412-presentation/DEMO-SCRIPT.md` (DB run sheet, rehearsed on main `94f39f2`, 16 Nov) and `485-poster/DEMO-SCRIPT.md` (live-site walk-up). Numbers come only from `_shared/FACTS.md`, `_shared/EVIDENCE.md` and the rehearsal files in `412-presentation/demo/`.

---

## 0. Setup at the poster

| Screen | What runs there | Used for |
|---|---|---|
| **Laptop L (live)** on a phone hotspot | Browser profiles logged in to `https://padelhub.devziyad.top`: **N** Noor, **A** Ali (private), **F** Fatima, **M** Abbas, **X** Admin | Every web part |
| **Laptop D (DB)**, offline-capable | Local Docker stack + demo override (section 3), `pnpm dev` at `http://127.0.0.1:5173`, a mongosh terminal, a Git Bash terminal (font 18+) | Every DB part: scripts and mongosh |

If there is only one laptop, put L in the left half of the screen and D in the right. [[TODO-TEAM 4: confirm one or two laptops, and which one runs the local stack.]]

**Never run a script against the live site.** The scripts refuse any URL that is not `localhost` / `127.0.0.1`. Every write on the live site is a click by a presenter, in a pre-logged-in profile.

---

## 1. Opener and pitch

**30-second opener** (whoever is free; point at panels 01 → 02 → 11):
> "Hi! This is PadelHub. Padel clubs in Bahrain still take bookings by WhatsApp, so courts get given away twice and one player pays for all four. We built a website where you find a court, split the cost with friends, and the database guarantees a slot is never sold twice. It's one project for two courses, Databases and Web Engineering. Each of us shows what we built. Do you want the two-minute tour, or shall I go straight to one part?"

**1-minute pitch, non-technical** (panels 01, 02, 05, 08):
> "Today you message a club, wait hours for a reply, and sometimes two groups turn up for the same court. On PadelHub you open the website, with nothing to install, pick a club, a time and a court, invite your friends, and each pays their share. Clubs get a live schedule and weekly reports. The key promise: if 50 people press 'book' on the same slot at the same moment, exactly one gets it and the other 49 are told straight away. We tested exactly that. It's a working prototype with sample clubs and test card payments. Scan the QR to look around as a guest."

**1-minute pitch, technical** (panels 03, 04, 05, 06, 07):
> "React 18 and TypeScript in front, FastAPI on Python 3.12, MongoDB 8 as a replica set, all in Docker on one server behind a Cloudflare Tunnel, deployed by GitHub Actions. 14 collections with strict `$jsonSchema` validators and 34 secondary indexes. Bookings embed their 1–4 players; payments and audit logs are referenced. Double booking is stopped at the storage level by a unique partial index on `{courtId, slotStart}` for confirmed bookings, inside a majority-concern multi-document transaction. A per-court fence field stops write skew with blocks. RBAC is deny-by-default on all 94 routes, and the app's DB user has a CRUD-only custom role. Backups are encrypted, and one collection can be restored on its own. We can show any of it live."

---

## 2. Per-member walk-up stations (~3 min each)

Default order for a group: **Ziyad (find) → Abdulla (book) → Hussain (invite arrives, admin, attacks and recovery)**. That's one booking, end to end, in about 9 minutes. A visitor who has only a minute gets the web part of whoever is free.

**Dates on the live site** (rules: `DAILY_LIMIT = 2` per booker per business day, `services/bookings.py:28`; horizon 14 days): use a **new date from Day +5 to Day +14 for each walk-up**. Keep a tally of booking codes for the clean-up. After 10 walk-ups, switch the booker to `yousif@padelhub.bh`.

### 2.1 Ziyad · search and availability, versioned settings, manager tools, k6 (panels 02, 04, 09)

**Web, ~1:30** (Laptop L):
1. Profile N, `/play`: type `Saar`; show the governorate and indoor/outdoor filters (`97fb092`). Open **Saar Padel Club** (`d69aa9e`).
2. In the date strip pick today's W date, tap a time tile, then **Court 1**. Point at the "Peak from … · BHD …" line and the **All courts** grid (`4e0729d`, `8ea230d`). **Leave the selection for Abdulla.**
   > "Every slot is a fixed 90 minutes from the club's first slot of the day, priced by time bands the club sets. I built search, this page and the availability API. The batched availability query behind the grid was Abdulla's backup work (`c0a4240`)."
3. Profile M (Abbas, Juffair Smash Arena): **Today** (`868e03d`). Tap an **empty slot** → "Add a walk-in or phone booking" → Name, **Source: Walk-in** → **Add to schedule** (`71d4885`).
   > "Walk-ins hit the same unique index as online bookings, so the front desk can't double-book. The fence that stops a walk-in racing a court block was Abdulla's backup in 1.1 (`0d1d72a`)."
4. If asked: **Reports** (`fc070a8`) → **Previous week** if empty → **Export CSV**. "The reports API was Abdulla's backup (`3229eb0`)."

**DB, ~1:30** (Laptop D, the U and R of CRUD):
5. Windows A and B on the local stack, both logged in as `mariam@saarpadel.bh` and on **Club → Profile** (`/manager/club/profile`), side by side:
   - A: **Address** = `Building 101, Road 45, Saar`. B: **Address** = `Building 202, Road 45, Saar`.
   - **Save** in A → toast "Saved." **Save** in B → "**Someone else changed these settings. Here's the latest version. Reapply your change.**" → **Load latest** (`943603d` API, `3bdd96e` sheet).
   - Keep both windows visible: switching tabs refetches the club and hides the conflict.
   > "The update filters on `{_id, version}` and does `$inc` on the version. If nothing matches, it's a 409 `VERSION_CONFLICT` with the latest document. That's optimistic concurrency: manager edits are rare, so locks would only add waiting. Keeping unsaved edits on refetch was Abdulla's backup (`2bfe099`)."
6. mongosh: `explainAvailability()` → `FETCH ← IXSCAN club_day` (rehearsal: 3 keys, 2 docs; the poster's evidence day was 5 keys, 4 docs, so the numbers depend on the day). Optional, for honesty: `explainSearch()` → IXSCAN `status_gov`, then the regex examines every approved club.
7. k6 (point, don't run): `backend/load/README.md` (`1d14310`, `162f49d`). "Browsing load: 50 virtual users, 95 % within 112 ms, 0 % errors; race: 1 created, 49 refused. Both ran locally on 8 Nov."

### 2.2 Abdulla · booking transaction and the race, CI/CD (panels 03, 04, 05)

**Web, ~1:00** (Laptop L, continuing from Ziyad's selection in Profile N):
1. **Continue** → **Who's playing?** → "+ Invite by username or email": `fatima@padelhub.bh` → point at **Cost split** (`035fc01`, `ed7f01a`).
2. **Pay my share now** → **Confirm & pay BHD …** → card `4242 4242 4242 4242`, any future expiry, any CVC → "**Locked in, Noor.**" (`dc838d8`, `51920a1`, `b1349f2`). Note the PH-code.
   > "One transaction writes the booking, the payment, the invite, the notifications and the audit row. A declined card rolls all of it back."
3. Optional (full tour): Profile A (Ali) had the same slot open with **Pay at the club** → **Confirm booking** → the slot-taken sheet with other open slots. "Seconds apart, so not a real race; the real race is next."
4. CI/CD, 15 s: GitHub → Actions → Deploy run **`43768825517`** on `2846050` (`1802dfa`, `9e260c7`, `fb18783`).
   > "When CI passes on main, a runner on Ziyad's server pulls the build and waits for the health check. All 6 deploys up to v1.1 were green, so the rollback step is scripted but has never fired."

**DB, ~2:00** (Laptop D, Git Bash at the repo root; the C of CRUD, plus transactions and rollback):
```bash
export COMPOSE_PROJECT_NAME=padelhub MSYS_NO_PATHCONV=1
docker compose exec -T api python -m app.cli seed --reset          # ~10 s; needed before every race run
docker compose exec -T api python -m app.cli load-fixture --users 50 > fixture.json
cd backend && uv run python ../docs/deliverables/_shared/evidence/scripts/concurrency.py ../fixture.json; cd ..
rm fixture.json
```
5. Point at section 1: `201 created 1`, `409 SLOT_TAKEN 49`, `5xx responses: 0`, `confirmed=1`, `RESULT: PASS`, and `winner: player #N -> booking PH-XXXX`. Section 3: `402 CARD_DECLINED`, counts unchanged, retry → 201 (the **transaction** rollback).
   > "The 49 losers first collide on the court fence and are retried. Once the winner commits, each one hits the unique index: E11000, so 409." The p95 printed here varies by run (0.9–3.5 s on this laptop); the poster's evidence run is p95 1.1 s.
6. mongosh: `showBooking("PH-XXXX")` (Decimal128 price, embedded players), `badInsert()` → code 121, `guard()` (the unique partial index).
   > "Panel 04 is my data model: embed the 1–4 players, reference what grows (payments, audit), strict validators on all 14 collections. Hussain shows recovery next."

### 2.3 Hussain · injection guard, backup and restore, auth, notifications, admin console, keyboard access (panels 06, 07, 08, 10)

**Web, ~1:15** (Laptop L):
1. Profile F (Fatima): **Alerts** shows "Noor invited you to play", from Abdulla's booking a minute ago (`83e06a7`; API `be6c2d8`). Reload the page: she stays logged in.
   > "I built Alerts and the notifications API; the email goes out only after the transaction commits. I also built login and sessions: a short-lived access token in memory, the refresh token in an HttpOnly cookie, one silent refresh on reload (`9b303da`, `3b43f30`, `49a0d75`). Lockout and the login rate limits were Abdulla's backup (`f248ff5`)."
2. Keyboard: Profile F, Saar club page. **Tab** to the time tiles → **arrow keys**, **Home/End** → **Tab** into the courts → arrows (`13a0cac`).
   > "One tab stop per picker, arrows move; my keyboard-only E2E test books a court without a mouse (`e686af4`). The 3D picker mode was Abdulla's backup (`4095970`)."
3. Profile X (the admin account is named Ziyad in the seed; Hussain demos it): **Admin → Pending clubs** (`1852f4d`, API `e9a3c48`): Sitra and Hamad Town with **Approve / Reject**. **Do not click.** Full tour only: **Audit log**, filter `booking.create` ("the audit service was Abdulla's backup, `c41ede7`").

**DB, ~1:45** (Laptop D, Git Bash at the repo root; security and recovery):
```bash
(cd backend && uv run python ../docs/deliverables/_shared/evidence/scripts/injection.py)
bash docs/deliverables/412-presentation/demo/backup_restore_drill.sh
```
4. **Injection** (`cf2e69a`, ~30 s): cases 1–4 (`$gt`, `$ne`, `$where`, dotted key) → 422 from my guard; summary: 13 cases, 0 × 5xx, "users with role admin after the run: 1". For RBAC, point at panel 06 (manager B gets 404 on club A).
   > "`--noscripting` on mongod, so even a `$where` that got through would fail, was Abdulla's commit (`eca351b`)."
5. **Encrypted backup → drop → one-collection restore** (`8d3aee9`, ~75 s). Pause on: `### 2-backup` (`first bytes: Salted__`, sha256) · `### 3-disaster` (`reviews count now: 0`; refresh the local Saar page: no reviews) · `### 4-restore` (`checksum ok`, `decrypted`, `reviews 27`, "checked 157 bookings, 123 card ledger rows, 7 clubs · integrity OK") · `### 5-after` (every line `match`; indexes and validator back).
   > Say: "I wrote `backup.sh`, `restore.sh` and our first restore drill (`8d3aee9`). The **encryption** (`781c8cf`) and the **one-collection restore** (`90a5ce7`) were **Abdulla's backup commits in my area**. On the server, the app's DB user can't even do this drop: it gets Unauthorized, so the poster's evidence used root for the disaster."
   Live restore takes about 4 s here (rehearsal: 4.1 s); the poster's 2.3 s is the evidence run.
6. Optional, for a 412 grader who asks for the D of CRUD (+30 s), run **after** the drill: `(cd backend && uv run python ../docs/deliverables/412-presentation/demo/crud_delete_review.py)` (reviews API `72e4611`): the review is gone, Saar's `ratingCount` 10 → 9, one `review_deleted` audit row, all in one transaction; a repeat DELETE gives 404. Then `seed --reset`. Full RBAC matrix on request: `evidence/scripts/rbac_matrix.py` (the route-policy test was Abdulla's backup, `7c416ed`, `e462c84`).

---

## 3. Showing DB proof live: where and what to expect

**Where:** Laptop D, the local Docker stack (`docker-compose.yml` + `412-presentation/demo/compose.demo.yml`): the same MongoDB 8 replica set, validators, 34 indexes and seed as production. **Differences, say them if asked:** the dev MongoDB has no auth (ports bound to `127.0.0.1` only), and the override turns rate limits and background jobs off. The production-only proofs (app user `Unauthorized` on drop, keyFile auth) are shown from the evidence PNGs (section 5).

**Start-up, T-30** (Git Bash, repo root; images built the day before):
```bash
export COMPOSE_PROJECT_NAME=padelhub
docker compose -f docker-compose.yml -f docs/deliverables/412-presentation/demo/compose.demo.yml up -d
docker compose exec -T api python -m app.cli setup-db        # "14 collections, 34 indexes ready"
docker compose exec -T api python -m app.cli seed --reset
(cd frontend && pnpm dev)                                    # second terminal: http://127.0.0.1:5173
export MSYS_NO_PATHCONV=1                                    # third terminal: mongosh with helpers
docker compose cp docs/deliverables/412-presentation/demo/mongosh-demo.js mongo:/tmp/mongosh-demo.js
docker compose exec mongo mongosh padelhub --shell /tmp/mongosh-demo.js
```
Check `docker ps`: `127.0.0.1:27017`, `127.0.0.1:8000`, `127.0.0.1:8025`, never `0.0.0.0`. **Don't create the race fixture early**: its 50 tokens expire after 15 minutes, so create it per run (section 2.2).

| Command / helper | Who | Expected (rehearsal, 16 Nov) | Poster evidence run |
|---|---|---|---|
| `concurrency.py` §1 race | Abdulla | 1 × 201, 49 × 409, 0 × 5xx, PASS; p95 **0.9–3.5 s** on this laptop | p95 1,134 ms (panel 09: "1.1 s") |
| `concurrency.py` §3 rollback | Abdulla | 402 CARD_DECLINED, counts unchanged, retry 201 | panel 05 "Declined card: 402" |
| `showBooking` / `badInsert` / `guard` | Abdulla | confirmed booking, 11.000 BHD; code 121; the unique partial index | panel 04 |
| `backup_restore_drill.sh` | Hussain (encryption, one-collection restore: Abdulla's backup) | `.enc` ~23 KB, `Salted__`, backup 1.6 s; restore **~4.1 s**; 14/14 `match` | panel 07: 27 → 0 → 27, 2.3 s |
| `concurrency.py` §2 + two windows | Ziyad | first save 200 (version 2), second 409 VERSION_CONFLICT | panel 04 `version` |
| `explainAvailability()` | Ziyad | IXSCAN `club_day`, 3 keys / 2 docs (varies by day) | 5 keys / 4 docs, 1 ms |
| `injection.py` | Hussain | 13 cases, 0 × 5xx, 1 admin | panel 07 "13 attacks, 0 errors" |
| `rbac_matrix.py` | Hussain | the panel 06 pattern | panel 06 |
| `crud_delete_review.py` | Hussain | 200; ratingCount 10 → 9; 1 audit row; repeat 404 | `demo/rehearsal-delete.txt` |

Rehearsal outputs to show if a run misbehaves: `412-presentation/demo/rehearsal-*.txt` and `rehearsal-ui-conflict.png`.
**Recovery:** `docker compose exec -T api python -m app.cli seed --reset` (~10 s) fixes any broken demo data. Always run it before a new race (otherwise §3 can print FAIL because its "+1 day" slot is already booked).

---

## 4. Accounts and safety

> **[[TODO-TEAM 1: decide whether to hide the public one-click Admin/Manager demo buttons on the live site during the session.]]**
> Production is built with `VITE_DEMO_MODE=true`, so `/login` shows "jump in as a demo" with one-click Player, Club manager and Admin logins, and the login page's public JS chunk contains the shared seed password `PadelHub2026`. Anyone scanning the QR could approve or reject the pending clubs, deactivate users, block Saar's courts or change prices, or log in as a presenter. Options: (a) rebuild with `VITE_DEMO_MODE=false` for the session; (b) keep only the Player button. Either way, **change the presenter accounts' passwords on production** to a non-public value. If the buttons stay, the T-10 check (section 8) and the "changed by a visitor" fallback are the only safeguards.

| Rule | Detail |
|---|---|
| **Phone hotspot**, never venue Wi-Fi | Login is limited to `5/minute;20/hour` per IP (`AUTH_LIMIT`, `core/ratelimit.py`); a shared venue IP shares that limit with every visitor. |
| **Log in ahead, staggered** | At T-60, one profile every 15 s, admin last. Refresh sessions last 7 days, so **no live logins**. Never mistype a password more than twice: 5 failures lock the account for 15 min. |
| **Presenter accounts (live)** | Abdulla: `noor@padelhub.bh` (booker), `ali@padelhub.bh` (slot-taken view), spare `yousif@padelhub.bh`. Ziyad: `abbas@juffairsmash.bh` (manager, Juffair Smash Arena). Hussain: `fatima@padelhub.bh` (invited player) and admin `ziyad@padelhub.bh` (the seed's only admin). |
| **Local stack accounts** | `mariam@saarpadel.bh` in windows A and B (Ziyad's conflict); password `PadelHub2026` (local only). |
| **QR visitors** | Send them to the **logged-out tour**: Play and the club pages work as a guest. "Browse as a guest; booking needs an account." |

**[[TODO-TEAM 2: confirm what production holds and choose the seed plan.]]** The seed places data relative to the day it ran (`app/seed.py`, `local_today()`), so by session day the seeded bookings, invites and "this week" reports are weeks old. Pick one at T-90:
- **(a) Re-seed the morning of the session**, only if production has no real sign-ups (`seed --reset` wipes everything): `docker compose run --rm setup python -m app.cli seed --reset --password <new non-public password>` (hosting guide step 6).
- **(b) Keep the data and adapt:** in Reports press **Previous week** to reach seeded weeks; Today at Juffair will be mostly empty (fine, the walk-in uses an empty slot); check the pending clubs are still pending.

---

## 5. Evidence table (v1.1 snapshot, 16 Nov)

| Claim | Poster | Show live / file | Explains |
|---|---|---|---|
| 50 requests → 1 booking, 49 × 409, 0 errors | 05, 08, 10 | `concurrency.py` live; `_shared/evidence/after-fixes-2026-11-15/concurrency.png` | Abdulla |
| Fence cost: 8 requests for 8 slots on one court → 7 bookings (one slot already taken), 22–28 retries | 09 | `412-presentation/demo/rehearsal-race-retries.txt` | Abdulla |
| Peak speed p95 1.1 s vs 0.5 s goal | 09 | `concurrency.png` | Abdulla |
| 14 collections, strict `$jsonSchema`, 34 indexes, IXSCAN | 04 | `setup-db` output; `explainAvailability()`; `after-fixes-2026-11-15/db/explain-availability.png` | Abdulla (model), Ziyad (queries) |
| Optimistic versioning, 409 VERSION_CONFLICT | 04 | two windows live; `demo/rehearsal-ui-conflict.png` | Ziyad |
| Reports computed live from bookings; nightly roll-up next | 09 | Reports screen; `services/manager_ops.py` `_period` | Ziyad |
| RBAC: 94 routes deny by default; app user can't drop | 06 | `rbac_matrix.py` live; `after-fixes-2026-11-15/rbac-matrix.png`, `db/app-user-denied.png` | Hussain (matrix), Abdulla (DB role `eca351b`) |
| 13 attacks, 0 errors; no JavaScript in MongoDB | 07 | `injection.py` live; `after-fixes-2026-11-15/injection.png`, `db/noscripting.png` | Hussain |
| Encrypted backup, reviews 27 → 0 → 27, 2.3 s, 14/14, integrity OK | 07 | drill live; `after-fixes-2026-11-15/backup/1-before.png` … `6-integrity.png`; first drill `docs/evidence/restore-drill.md` | Hussain (scripts, first drill; demos it), Abdulla (encryption, one-collection restore: backup commits) |
| 247 backend tests (89 %), 129 frontend, 95/95 E2E on 5 browsers | 08 | `after-1.1-2026-11-16/tests/` | Each for their own tests; E2E: Hussain (AC1–2, 9, 11, 12), Ziyad (AC10), Abdulla (AC3–8, backup) |
| Lighthouse phone 91–93, desktop 99–100, accessibility 100; axe 0 on 16 runs; W3C 0 errors on 7 public pages (8 states) | 08 | `after-1.1-2026-11-16/lighthouse/deployed-lighthouse-before-after.html`, `axe/deployed-axe-summary.png`, `w3c/w3c-summary.png` | Hussain |
| Phone speed 53 → 93 (3D loads late, then 1.1) | 10 | same Lighthouse before/after | Hussain (light tier `5763b57`), Abdulla (late 3D `eeb1474`, backup) |
| CI on each PR; green build auto-deploys, 6 of 6 | 03, 10 | Actions: CI `43768490197`, Deploy `43768825517` (both on `2846050`, deploy job 35 s) | Abdulla |
| 8 PRs merged (#1, #8–#14), 0 reviews | 03, 11 | GitHub → Pull requests (closed) | Abdulla |
| 185 commits: Abdulla 59 owned + 25 backup + 42 shared, Hussain 38, Ziyad 21; one Git identity | 11 | `docs/commit-ownership.md` (rows up to `5f292b0`, tag v1.1) | Each member opens one owned commit. [[TODO-TEAM 5: each member picks the commit to open.]] |
| Server hosting and runner (not in commits) | 03, 11 | `curl -sI https://padelhub.devziyad.top` for headers; `/api/v1/health` | Ziyad |

If asked about today's count: the log has grown since v1.1 (it now lists 189 rows, and PR #26 was merged after the tag). The poster states the v1.1 snapshot.

---

## 6. Q&A: about 15 likely questions (the owner answers first)

1. **Why MongoDB?** (Abdulla) The data is document-shaped: a booking is read with its 1–4 players, and a club with its schedule and price bands. We embed those, validate with strict `$jsonSchema`, and still get multi-document ACID transactions on a replica set.
2. **How do you stop double booking?** (Abdulla) A unique *partial* index `{courtId, slotStart}` where `status: "confirmed"`, so a cancelled booking frees the slot. The insert runs in a majority-concern transaction; a duplicate is 409 `SLOT_TAKEN` with alternatives.
3. **Why also a fence?** (Abdulla) The index stops two bookings for one slot. The fence stops write skew between a booking and a block or schedule change, which share no unique key. The cost: one court's bookings queue up. 8 requests for 8 slots on one court gave 7 bookings (one slot already taken) and needed 22–28 retries. Next step: a fence per court and day.
4. **Is it fast under the race?** (Abdulla) Correct, but not fast: p95 1.1 s against a 0.5 s goal, still open. Browsing load is p95 112 ms (Ziyad's k6).
5. **Card declined halfway? Charged twice on a retry?** (Abdulla) The transaction aborts: 402, no rows left. The charge goes through a charge-once wrapper outside the retried callback, and it's refunded only if the transaction really rolled back.
6. **Has deploy rollback ever fired?** (Abdulla) No. All 6 deploys up to v1.1 were healthy, so the rollback step in `deploy.yml` is scripted but never triggered. Testing it with a deliberate failure is a next step. (The 402 transaction rollback is different, and it's shown live.)
7. **Two managers edit at once?** (Ziyad) The update filters on `{_id, version}`; a stale save gets 409 `VERSION_CONFLICT` with the latest data and a **Load latest** sheet. No locks, because edits are rare.
8. **How are manager reports computed? Aggregation pipeline?** (Ziyad) Computed live on every request: one `find` on the period's bookings (via `club_day`), summed in the API (`manager_ops._period`), not a `$group` pipeline. A nightly roll-up into `club_daily_stats` is the next step; it wasn't needed at this volume.
9. **Do your indexes get used? Is search a scan?** (Ziyad) Availability: IXSCAN `club_day`, 1 ms in the evidence. Search is an escaped, length-capped regex, so it scans the approved clubs; a text index or Atlas Search is the fix at scale.
10. **How would you scale or shard?** (Ziyad) First a 3-node replica set (no code change; majority concern is already set). A shard key must prefix every unique index, so keep `bookings` whole and shard audit and alerts first (panel 09).
11. **How do you stop NoSQL injection?** (Hussain) My middleware rejects keys starting with `$` or containing `.` (422); `extra="forbid"` models; escaped regex; strict validators; and `mongod --noscripting`. 13 cases, 0 × 5xx, still one admin.
12. **Who can do what?** (Hussain) Deny by default on all 94 routes, enforced on the API. A manager's club is re-read from the DB on every request, so manager B gets 404 on club A. In MongoDB the app user has a CRUD-only custom role, so a drop is `Unauthorized`.
13. **Backups: encrypted? Point-in-time?** (Hussain; encryption and one-collection restore were Abdulla's backup) Hourly `mongodump --gzip` → AES-256-CBC with PBKDF2, plus sha256, kept 7 days on the same server. Not point-in-time (no `--oplog`, so one collection can be restored), so up to 1 h can be lost. A drill on the production server is still to do.
14. **Accessibility and validation?** (Hussain) Lighthouse accessibility 100; axe 0 violations on 16 live runs; W3C 0 errors on 7 public pages (8 states: /play empty and with clubs). Logged-in pages weren't W3C-checked.
15. **Were the 3D pages slow on phones?** (Hussain) Yes. My light tier for phones, plus Abdulla's backup that loads 3D after the page settles, took home-on-phone from 53 to 88; the 1.1 fixes took it to 93. Still open: phone LCP 2.8–3.2 s against 2.5 s.
16. **Who wrote what, if every commit is Abdulla's?** (Anyone) Team rule: one Git identity, and the owner of every commit is logged in `docs/commit-ownership.md`. At v1.1: 185 commits; Abdulla 59 owned + 25 backup + 42 shared, Hussain 38, Ziyad 21. The work was uneven, and our 8 merged PRs had 0 reviews. Next time: share earlier and review each other's PRs.
17. **How is it different from Playtomic?** (Anyone) We don't claim to beat it. We aim at small Bahraini clubs: a browser site, WhatsApp share links, shares in BHD to the fils, governorate search, and special schedules for Ramadan. It's a course prototype with sample clubs and simulated payments; no usability sessions with real users have run yet.

---

## 7. Fallbacks

Switch after **20 seconds** without progress. Never debug in front of a visitor. Evidence paths are relative to `docs/deliverables/_shared/`.

| Failure | Do instead |
|---|---|
| Hotspot slow / venue Wi-Fi only | The second presenter's hotspot. Never venue Wi-Fi (shared login limit). DB parts are unaffected: Laptop D is offline. |
| Live site down | Web parts from `screenshots/`: `90-deployed-home.png`, `94-deployed-play.png`, `93-deployed-club.png`, `08-checkout-invites-cost-split.png`, `10-booking-confirmed.png`, `13-notifications-invitation.png`, `20-manager-daily-schedule.png`, `27-manager-reports.png`, `31-admin-clubs.png`, `31-admin-audit.png`. Or the same click paths on Laptop D (`127.0.0.1:5173`; same accounts and test card). Ziyad checks the server over SSH: `docker compose ps`, `docker compose logs --tail 50 app` in `/home/ziyad/padelhub-deploy/deploy`. |
| Race / conflict / explain fails | `evidence/after-fixes-2026-11-15/concurrency.png` and `db/explain-availability.png`; `evidence/db/sample-booking.png`, `evidence/db/validator-reject.png` (code 121); `412-presentation/demo/rehearsal-ui-conflict.png` |
| Injection / RBAC / delete fails | `after-fixes-2026-11-15/injection.png`, `rbac-matrix.png`; `412-presentation/demo/rehearsal-delete.txt` |
| Drill fails | `after-fixes-2026-11-15/backup/1-before.png` … `6-integrity.png`; then `seed --reset` |
| 429 "Too many attempts" | Use the pre-logged-in profile; if a session was lost, wait 60 s. |
| Something changed by a visitor | Use another W date or club, or the screenshot. Say what happened. |
| Laptop dies | Walk the poster panel by panel and show the evidence PNGs on a phone. [[TODO-TEAM 3: record a fallback screen video of the full 9-minute walk-up (live site + local DB proof) after a rehearsal; copy it to two phones and a USB stick.]] |

---

## 8. Checklists

**The day before** (whole team, with network):
- [ ] Build and pull, so nothing downloads on the day: `docker compose -f docker-compose.yml -f docs/deliverables/412-presentation/demo/compose.demo.yml build`, then `… pull mongo mailpit`, `(cd backend && uv sync)`, `(cd frontend && pnpm install --frozen-lockfile)`.
- [ ] Rehearse the 9-minute walk-up with a stopwatch on the real laptop(s); cut lines rather than speed up. Then test Laptop D once with Wi-Fi off.
- [ ] Resolve TODO-TEAM 1 (demo buttons, passwords) and TODO-TEAM 2 (seed plan). Rehearsal bookings only in the week before; cancel them straight away; never on session dates.
- [ ] Each member re-reads their station and Q&A lines, and picks the owned commit to open (TODO-TEAM 5).
- [ ] Print or pin the poster; check the QR opens the site logged out.

**T-60 min** (on the hotspot):
- [ ] Laptop L: log in N (Noor, on `/clubs/saar-padel-club`), A (Ali, private window), F (Fatima, `/alerts`), M (Abbas, `/manager`), X (Admin, `/admin/audit`), **one every 15 s, admin last**.
- [ ] `https://padelhub.devziyad.top/api/v1/health` returns `{"status":"ok"}`.
- [ ] Open the evidence tabs: Actions CI `43768490197` and Deploy `43768825517`; `after-1.1-2026-11-16/lighthouse/deployed-lighthouse-before-after.html`, `axe/deployed-axe-summary.png`, `w3c/w3c-summary.png`; `after-fixes-2026-11-15/concurrency.png`; `docs/commit-ownership.md`.
- [ ] Laptop D: the section 3 start-up (T-30 at the latest); `docker ps` shows only `127.0.0.1` ports; windows A/B logged in as Mariam on Club → Profile; mongosh helpers loaded.
- [ ] **T-10 check:** every profile still logged in; Saar has 4 courts, no blocks or closures on today's W dates, prices as usual; Admin → Pending clubs lists Sitra and Hamad Town; Noor, Ali, Fatima and Abbas are active; Noor has no booking on the next W date.

**After the session:** cancel every walk-up booking (tally) and Ziyad's walk-ins; check Juffair's address and Saar's settings; check the pending clubs and reviews are untouched; on Laptop D run `seed --reset`, `docker compose -f docker-compose.yml up -d api`, `rm -rf backups/drill`.

---

## TODO-TEAM (open items)

1. Hide or keep the public one-click Admin/Manager demo buttons; change the presenter passwords away from the public seed password.
2. Confirm what production holds and choose seed plan (a) or (b).
3. Record the fallback screen video; copy it to two phones and a USB stick.
4. Confirm one or two laptops, and which one runs the local stack.
5. Each member picks one owned commit to open if asked about the single Git identity.
