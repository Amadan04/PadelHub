# PadelHub · CEC Poster Session · Offline demo script (COSC 412 + COSC 485)

**Sunday 13 Dec 2026, 12:00–14:00. All team members attend.** One 48×36 in trifold poster (`poster-trifold.html`) serves both courses:

| Left wing | Centre | Right wing |
|---|---|---|
| **Problem · Solution · How we built it · Architecture** | **Data model · The race · Who may do what · Attacks & recovery** | **Testing · Trade-offs & scaling · Challenges · Team** |

The COSC 485 rules shape this script: a fully charged laptop with the app **installed and tested beforehand**, **no internet during the demo**, the app **running live on the laptop and managed with Git**, **evidence of testing** (automated tests, Lighthouse), and **each member demos and answers questions about their own feature**. So everything below runs on the **local Docker stack** at `http://127.0.0.1:5173`. The live site is never used and nobody logs in to it.

Each member's ~3-minute station has a **DB part** (COSC 412: CRUD, transactions and concurrency, security, recovery) and a **web part** (COSC 485). Each step uses commits that `docs/commit-ownership.md` lists as **owned** by the presenter. Where a step touches one of Abdulla's **backup** commits in a teammate's area, the presenter says so, unprompted. Numbers come only from `_shared/FACTS.md`, `_shared/EVIDENCE.md` and the rehearsal files in `412-presentation/demo/`.

---

## 0. Timeline

| When | What | Who |
|---|---|---|
| **Thu 10 Dec** | Poster PDF submitted **to both courses** by 23:59, with all names, IDs and the group number. **Printed the same day**: COSC 412 asks for printing at least 3 days before the session, and we print it ourselves. | [[TODO-TEAM 1: who submits to each course, and which print shop (48×36 in, book ahead).]] |
| **Fri 11 Dec** | Day-before checklist (section 8) while still online: images, installs, build, seed, test run, saved evidence pages. | Laptop owner(s) |
| **Sat 12 Dec** | **Full offline rehearsal** with Wi-Fi off: the 9-minute walk-up, the tests, the fallbacks. Charge the laptop(s) to 100 %. | Whole team |
| **Sun 13 Dec, morning** | Re-seed the local stack so every date is fresh (section 3). | Laptop owner(s) |
| **Sun 13 Dec, 11:00 (T-60)** | Set-up checklist at the poster (section 8). | Whole team |
| **Sun 13 Dec, 12:00–14:00** | Session. | Whole team |

[[TODO-TEAM 2: add our group number to the poster (Team section) and to the PDF file name before submitting.]]

---

## 1. Setup at the poster

**One laptop runs the stack; three presenters share it by switching browser profiles.** [[TODO-TEAM 3: one laptop or two? If two, both run the full local stack (each is its own offline world), and the second is the hot spare; decide whose laptop runs what.]]

| Window | What runs there | Used by |
|---|---|---|
| Browser profiles on `http://127.0.0.1:5173`: **N** Noor, **A** Ali (private window), **F** Fatima, **M** Abbas, **X** Admin, **C** Mariam (two windows A/B) | Every web part | Ziyad (M, C), Abdulla (N, A), Hussain (F, X) |
| Git Bash 1, repo root (font 18+) | Scripts, `git log` | DB parts |
| Git Bash 2 | `pnpm dev` (keep it open, never type here) | — |
| Git Bash 3 | mongosh with the demo helpers | Ziyad, Abdulla |
| Tabs, opened from disk | Lighthouse report, test evidence, Mailpit `http://127.0.0.1:8025` | Testing evidence (section 4) |

Hand-over between presenters = the next presenter switches to their own profile window. Nobody logs in during a walk-up: every profile is logged in at T-60.

**Offline gotchas (checked in the code):**

| Area | Finding | What we do |
|---|---|---|
| **Emails** | `docker-compose.yml` sends all mail to **Mailpit** (`SMTP_HOST: mailpit`, UI `127.0.0.1:8025`); notification emails go out after commit (`services/notifications.py`). Nothing leaves the laptop. | Show the invite email in Mailpit if asked. Its links point to `localhost:5173` (`APP_BASE_URL`), a different cookie host from `127.0.0.1`: show the email, don't click it. |
| **Fonts** | `@fontsource-variable/archivo`, `manrope`, `@fontsource/ibm-plex-mono` are npm packages, bundled by Vite. `frontend/index.html` and the CSS load nothing external (only `/favicon.svg` and a local `.avif`). | Nothing; `pnpm install` must have run. |
| **Maps / external links** | No map library or tiles. The only external links are WhatsApp `wa.me` share links (`services/bookings.py:553`) and manager photo URLs; the seed has no photos (`"photos": []`). | Don't press **Open WhatsApp**; **Copy link** works offline. |
| **3D court** | Procedural: geometry and textures generated in code (`components/three/textures.ts`), studio lighting built at runtime (`environment.ts`); drei only for `Instances`, `ContactShadows`, `PerformanceMonitor`. No model, HDR or font downloads. | Nothing; check it once with Wi-Fi off. |
| **Payments** | `backend/app/payments/gateway.py` is a simulated gateway: only `4242 4242 4242 4242` is approved, any other Luhn-valid number is declined. No network calls. | Nothing. |
| **Login rate limit** | `AUTH_LIMIT = "5/minute;20/hour"` per IP (`core/ratelimit.py:18`): on one laptop every login shares one IP. The demo override sets `RATE_LIMIT_ENABLED: "false"` (`412-presentation/demo/compose.demo.yml`). **Account lockout still applies**: 5 failed logins lock that account for 15 min (`services/auth.py:245`). | Always start with the override. Log in with the one-click demo buttons (`VITE_DEMO_MODE=true pnpm dev`, password `PadelHub2026`, local only), so no typos. |
| **`seed --reset` logs everyone out** | It empties every collection, including `sessions` (`app/seed.py:769`). User ids are fixed, so open pages keep working until the next reload, then go to `/login`. | Reset only **between groups**, then reload each profile and log in again with the demo buttons (~1 min). |
| **Docker images** | `mongo:8.0`, `axllent/mailpit:latest` and the built `api` image must be on disk. | Pull and build the day before (section 8). |
| **Python / Node packages** | `uv run` and `pnpm` may try to resolve packages. | Day before: `uv sync`, `pnpm install`. On the day: `export UV_OFFLINE=1`; `pnpm --offline`. |
| **CI/CD and GitHub** | The Actions pages need internet; the saved views in `_shared/evidence/ci/` are older runs, not `43768825517`. | Day before: save the Deploy run `43768825517` and CI `43768490197` pages as PDF to the laptop. Show Git history locally with `git log`. |
| **Lighthouse report** | The saved reports in `_shared/evidence/after-1.1-2026-11-16/lighthouse/` are self-contained HTML (no external `src`/`href`). | Open from disk. |

**Visitors' phones:** the QR on the poster opens the public site. Say: "Try it on your own phone later, as a guest." It is not part of the demo.

---

## 2. Opener and pitch

**30-second opener** (whoever is free; point at **Problem → Solution → Team**):
> "Hi! This is PadelHub. Padel clubs in Bahrain still take bookings by WhatsApp, so courts get given away twice and one player pays for all four. We built a website where you find a court, split the cost with friends, and the database guarantees a slot is never sold twice. It's one project for two courses, Databases and Web Engineering. Each of us shows what we built, running right here on this laptop. Do you want the two-minute tour, or shall I go straight to one part?"

**1-minute pitch, non-technical** (**Problem, Solution, The race, Testing**):
> "Today you message a club, wait hours for a reply, and sometimes two groups turn up for the same court. On PadelHub you open the website, with nothing to install, pick a club, a time and a court, invite your friends, and each pays their share. Clubs get a live schedule and weekly reports. The key promise: if 50 people press 'book' on the same slot at the same moment, exactly one gets it and the other 49 are told straight away. We'll run exactly that for you. It's a working prototype with sample clubs and test card payments. Scan the QR later to look around on your own phone."

**1-minute pitch, technical** (**How we built it, Architecture, Data model, The race, Who may do what**):
> "React 18 and TypeScript in front, FastAPI on Python 3.12, MongoDB 8 as a replica set, all in Docker; the public copy runs on one server behind a Cloudflare Tunnel, deployed by GitHub Actions. What you see here is the same stack running offline on this laptop. 14 collections with strict `$jsonSchema` validators and 34 secondary indexes. Bookings embed their 1–4 players; payments and audit logs are referenced. Double booking is stopped at the storage level by a unique partial index on `{courtId, slotStart}` for confirmed bookings, inside a majority-concern multi-document transaction. A per-court fence field stops write skew with blocks. RBAC is deny-by-default on all 94 routes, and the app's DB user has a CRUD-only custom role. Backups are encrypted, and one collection can be restored on its own."

---

## 3. Seed plan and stack start-up

The seed places data relative to the day it runs (`app/seed.py`, `local_today()`), so **re-seed the local stack on the morning of 13 Dec**: today's schedule, "this week" reports, the pending clubs (Sitra, Hamad Town) and the open invites are then fresh. Production data plays no part in the demo.

**Morning of the session / T-60** (Git Bash 1, repo root; no network needed):
```bash
export COMPOSE_PROJECT_NAME=padelhub MSYS_NO_PATHCONV=1 UV_OFFLINE=1
docker compose -f docker-compose.yml -f docs/deliverables/412-presentation/demo/compose.demo.yml up -d
docker compose exec -T api python -m app.cli setup-db        # "14 collections, 34 indexes ready"
docker compose exec -T api python -m app.cli seed --reset    # ~10 s
docker ps --format '{{.Names}} {{.Ports}}'                   # only 127.0.0.1 ports, never 0.0.0.0
```
Git Bash 2: `cd frontend && VITE_DEMO_MODE=true pnpm --offline dev` → `http://127.0.0.1:5173` (demo buttons on; local only).
Git Bash 3 (mongosh with helpers):
```bash
export COMPOSE_PROJECT_NAME=padelhub MSYS_NO_PATHCONV=1
docker compose cp docs/deliverables/412-presentation/demo/mongosh-demo.js mongo:/tmp/mongosh-demo.js
docker compose exec mongo mongosh padelhub --shell /tmp/mongosh-demo.js
```
Then click through Play, a club page (3D court) and the manager pages once, so Vite has compiled them before the first visitor.

**Between groups (~1 min):** `docker compose exec -T api python -m app.cli seed --reset`, then reload each profile and log in again with the demo button. This clears walk-up bookings, the daily limit (`DAILY_LIMIT = 2` per booker per business day, `services/bookings.py:28`), the race users and the drill output. If groups arrive back to back with no time to reset, use a **new date from Day +5 to Day +14** for each walk-up, and switch the booker to `yousif@padelhub.bh` after two bookings on one business day.

---

## 4. Per-member walk-up stations (~3 min each)

Default order for a group: **Ziyad (find) → Abdulla (book) → Hussain (invite arrives, admin, attacks and recovery)**. One booking, end to end, in about 9 minutes. A visitor with only a minute gets the web part of whoever is free.

### 4.1 Ziyad · search and availability, versioned settings, manager tools, k6 (Solution, Data model, Trade-offs & scaling)

**Web, ~1:30:**
1. Profile N, `/play`: type `Saar`; show the governorate and indoor/outdoor filters (`97fb092`). Open **Saar Padel Club** (`d69aa9e`).
2. In the date strip pick a date, tap a time tile, then **Court 1**. Point at the "Peak from … · BHD …" line and the **All courts** grid (`4e0729d`, `8ea230d`). **Leave the selection for Abdulla.**
   > "Every slot is a fixed 90 minutes from the club's first slot of the day, priced by time bands the club sets. I built search, this page and the availability API. The batched availability query behind the grid was Abdulla's backup work (`c0a4240`)."
3. Profile M (Abbas, Juffair Smash Arena): **Today** (`868e03d`). Tap an **empty slot** → "Add a walk-in or phone booking" → Name, **Source: Walk-in** → **Add to schedule** (`71d4885`).
   > "Walk-ins hit the same unique index as online bookings, so the front desk can't double-book. The fence that stops a walk-in racing a court block was Abdulla's backup in 1.1 (`0d1d72a`)."
4. If asked: **Reports** (`fc070a8`) → **Export CSV**. "The reports API was Abdulla's backup (`3229eb0`)."

**DB, ~1:30** (the U and R of CRUD):
5. Profile C, windows A and B side by side, both on **Club → Profile** (`/manager/club/profile`) as `mariam@saarpadel.bh`:
   - A: **Address** = `Building 101, Road 45, Saar`. B: **Address** = `Building 202, Road 45, Saar`.
   - **Save** in A → toast "Saved." **Save** in B → "**Someone else changed these settings. Here's the latest version. Reapply your change.**" → **Load latest** (`943603d` API, `3bdd96e` sheet).
   - Keep both windows visible: switching tabs refetches the club and hides the conflict.
   > "The update filters on `{_id, version}` and does `$inc` on the version. If nothing matches, it's a 409 `VERSION_CONFLICT` with the latest document. That's optimistic concurrency: manager edits are rare, so locks would only add waiting. Keeping unsaved edits on refetch was Abdulla's backup (`2bfe099`)."
6. mongosh: `explainAvailability()` → `FETCH ← IXSCAN club_day` (rehearsal: 3 keys, 2 docs; the poster's evidence day was 5 keys, 4 docs, so the numbers depend on the day). Optional, for honesty: `explainSearch()` → IXSCAN `status_gov`, then the regex examines every approved club.
7. k6 (point, don't run): `backend/load/README.md` (`1d14310`, `162f49d`). "Browsing load: 50 virtual users, 95 % within 112 ms, 0 % errors; race: 1 created, 49 refused. Both ran locally on 8 Nov."

### 4.2 Abdulla · booking transaction and the race, CI/CD (How we built it, Data model, The race)

**Web, ~1:00** (continuing from Ziyad's selection in Profile N):
1. **Continue** → **Who's playing?** → "+ Invite by username or email": `fatima@padelhub.bh` → point at **Cost split** (`035fc01`, `ed7f01a`).
2. **Pay my share now** → **Confirm & pay BHD …** → card `4242 4242 4242 4242`, any future expiry, any CVC → "**Locked in, Noor.**" (`dc838d8`, `51920a1`, `b1349f2`). Note the PH-code.
   > "One transaction writes the booking, the payment, the invite, the notifications and the audit row. A declined card rolls all of it back. The card gateway is simulated, so no real money moves."
3. Optional (full tour): Profile A (Ali) had the same slot open with **Pay at the club** → **Confirm booking** → the slot-taken sheet with other open slots. "Seconds apart, so not a real race; the real race is next."
4. CI/CD, 15 s: the saved PDF of Deploy run **`43768825517`** on `2846050` (`1802dfa`, `9e260c7`, `fb18783`).
   > "When CI passes on main, a runner on Ziyad's server pulls the build and waits for the health check. All 6 deploys up to v1.1 were green, so the rollback step is scripted but has never fired."

**DB, ~2:00** (Git Bash 1; the C of CRUD, plus transactions and rollback; the stack was reset before this group):
```bash
docker compose exec -T api python -m app.cli load-fixture --users 50 > fixture.json
(cd backend && uv run python ../docs/deliverables/_shared/evidence/scripts/concurrency.py ../fixture.json); rm fixture.json
```
5. Script output §1: `201 created 1`, `409 SLOT_TAKEN 49`, `5xx responses: 0`, `confirmed=1`, `RESULT: PASS`, `winner: player #N -> booking PH-XXXX`. Output §3: `402 CARD_DECLINED`, counts unchanged, retry → 201 (the **transaction** rollback).
   > "The 49 losers first collide on the court fence and are retried. Once the winner commits, each one hits the unique index: E11000, so 409." The p95 printed here varies by run (0.9–3.5 s on this laptop); the poster's evidence run is p95 1.1 s.
   Don't create the fixture early: its 50 tokens expire after 15 minutes. If §3 prints FAIL (its "+1 day" slot already booked by an earlier run), say so, show the rehearsal file, and reset between groups.
6. mongosh: `showBooking("PH-XXXX")` (Decimal128 price, embedded players), `badInsert()` → code 121, `guard()` (the unique partial index).
   > "The **Data model** section is mine: embed the 1–4 players, reference what grows (payments, audit), strict validators on all 14 collections. Hussain shows recovery next."

### 4.3 Hussain · injection guard, backup and restore, auth, notifications, admin console, keyboard access (Who may do what, Attacks & recovery, Testing, Challenges)

**Web, ~1:15:**
1. Profile F (Fatima): **Alerts** shows "Noor invited you to play", from Abdulla's booking a minute ago (`83e06a7`; API `be6c2d8`). Optional: the same invite email in Mailpit. Reload the page: she stays logged in.
   > "I built Alerts and the notifications API; the email goes out only after the transaction commits. Here it lands in Mailpit, a local mail catcher. I also built login and sessions: a short-lived access token in memory, the refresh token in an HttpOnly cookie, one silent refresh on reload (`9b303da`, `3b43f30`, `49a0d75`). Lockout and the login rate limits were Abdulla's backup (`f248ff5`)."
2. Keyboard: Profile F, Saar club page. **Tab** to the time tiles → **arrow keys**, **Home/End** → **Tab** into the courts → arrows (`13a0cac`).
   > "One tab stop per picker, arrows move; my keyboard-only E2E test books a court without a mouse (`e686af4`). The 3D picker mode was Abdulla's backup (`4095970`)."
3. Profile X (the admin account is named Ziyad in the seed; Hussain demos it): **Admin → Pending clubs** (`1852f4d`, API `e9a3c48`): Sitra and Hamad Town with **Approve / Reject**. Locally, clicking is safe (the reset restores them). Full tour only: **Audit log**, filter `booking.create` ("the audit service was Abdulla's backup, `c41ede7`").

**DB, ~1:45** (Git Bash 1; security and recovery):
```bash
(cd backend && uv run python ../docs/deliverables/_shared/evidence/scripts/injection.py)
bash docs/deliverables/412-presentation/demo/backup_restore_drill.sh
```
4. **Injection** (`cf2e69a`, ~30 s): cases 1–4 (`$gt`, `$ne`, `$where`, dotted key) → 422 from my guard; summary: 13 cases, 0 × 5xx, "users with role admin after the run: 1". For RBAC, point at **Who may do what** (manager B gets 404 on club A).
   > "`--noscripting` on mongod, so even a `$where` that got through would fail, was Abdulla's commit (`eca351b`)."
5. **Encrypted backup → drop → one-collection restore** (`8d3aee9`, ~75 s). Pause on: `### 2-backup` (`first bytes: Salted__`, sha256) · `### 3-disaster` (`reviews count now: 0`; refresh the Saar page: no reviews) · `### 4-restore` (`checksum ok`, `decrypted`, `reviews 27`, "checked 157 bookings, 123 card ledger rows, 7 clubs · integrity OK") · `### 5-after` (every line `match`; indexes and validator back).
   > Say: "I wrote `backup.sh`, `restore.sh` and our first restore drill (`8d3aee9`). The **encryption** (`781c8cf`) and the **one-collection restore** (`90a5ce7`) were **Abdulla's backup commits in my area**. On the server, the app's DB user can't even do this drop: it gets Unauthorized, so the poster's evidence used root for the disaster."
   Restore takes about 4 s here (rehearsal: 4.1 s); the poster's 2.3 s is the evidence run.
6. Optional, for a 412 grader who asks for the D of CRUD (+30 s), **after** the drill: `(cd backend && uv run python ../docs/deliverables/412-presentation/demo/crud_delete_review.py)` (reviews API `72e4611`): the review is gone, Saar's `ratingCount` 10 → 9, one `review_deleted` audit row, all in one transaction; a repeat DELETE gives 404. Full RBAC matrix on request: `evidence/scripts/rbac_matrix.py` (the route-policy test was Abdulla's backup, `7c416ed`, `e462c84`).

---

## 5. Testing evidence and Git, offline (~1 min, any member; the **Testing** section)

Each member shows the tests for their own area; the commands are the same.

```bash
(cd backend && uv run pytest -q tests/integration/test_booking_race.py tests/test_input_guard.py)   # ~5 s: 12 passed
(cd backend && uv run pytest -q tests/integration/test_booking_race.py tests/integration/test_write_skew.py \
   tests/integration/test_charge_once.py tests/test_input_guard.py tests/unit/test_rbac_policy.py \
   tests/integration/test_auth_hardening.py)                                                       # ~20–30 s: 31 passed
(cd frontend && pnpm --offline test src/lib src/auth)                                              # ~5 s: 23 passed
```
Timed on 6 Dec on the dev laptop with the local MongoDB up. The backend tests use their own database `padelhub_test` (`backend/tests/conftest.py`), so they never touch the demo data. The full Vitest suite (129 tests) takes ~35–45 s: run it only if asked. Full backend suite and coverage: show `_shared/evidence/after-1.1-2026-11-16/tests/backend-pytest-summary.html` (247 tests, 89 %) rather than run it.

- **Lighthouse:** open `_shared/evidence/after-1.1-2026-11-16/lighthouse/deployed-lighthouse-before-after.html` (and one full report, e.g. `deployed-home-mobile.report.html`) from disk.
- **Accessibility / validation:** `after-1.1-2026-11-16/axe/deployed-axe-summary.png`, `w3c/w3c-summary.png`.
- **Git:** `git log --oneline --graph -15` and `git log --oneline | wc -l` in Git Bash 1; `docs/commit-ownership.md` for who owns what. Each member opens one owned commit with `git show --stat <hash>`. [[TODO-TEAM 4: each member picks that commit.]]

---

## 6. Evidence table (v1.1 snapshot, 16 Nov)

| Claim | Poster section | Show live / file | Explains |
|---|---|---|---|
| 50 requests → 1 booking, 49 × 409, 0 errors | The race, Testing, Challenges | `concurrency.py` live; `_shared/evidence/after-fixes-2026-11-15/concurrency.png` | Abdulla |
| Fence cost: 8 requests for 8 slots on one court → 7 bookings (one slot already taken), 22–28 retries | Trade-offs & scaling | `412-presentation/demo/rehearsal-race-retries.txt` | Abdulla |
| Peak speed p95 1.1 s vs 0.5 s goal | Trade-offs & scaling | `concurrency.png` | Abdulla |
| 14 collections, strict `$jsonSchema`, 34 indexes, IXSCAN | Data model | `setup-db` output; `explainAvailability()`; `after-fixes-2026-11-15/db/explain-availability.png` | Abdulla (model), Ziyad (queries) |
| Optimistic versioning, 409 VERSION_CONFLICT | Data model | two windows live; `demo/rehearsal-ui-conflict.png` | Ziyad |
| Reports computed live from bookings; nightly roll-up next | Trade-offs & scaling | Reports screen; `services/manager_ops.py` `_period` | Ziyad |
| RBAC: 94 routes deny by default; app user can't drop | Who may do what | `rbac_matrix.py` live; `after-fixes-2026-11-15/rbac-matrix.png`, `db/app-user-denied.png` | Hussain (matrix), Abdulla (DB role `eca351b`) |
| 13 attacks, 0 errors; no JavaScript in MongoDB | Attacks & recovery | `injection.py` live; `after-fixes-2026-11-15/injection.png`, `db/noscripting.png` | Hussain |
| Encrypted backup, reviews 27 → 0 → 27, 2.3 s, 14/14, integrity OK | Attacks & recovery | drill live; `after-fixes-2026-11-15/backup/1-before.png` … `6-integrity.png`; first drill `docs/evidence/restore-drill.md` | Hussain (scripts, first drill; demos it), Abdulla (encryption, one-collection restore: backup commits) |
| 247 backend tests (89 %), 129 frontend, 95/95 E2E on 5 browsers | Testing | pytest/Vitest subsets live; `after-1.1-2026-11-16/tests/` | Each for their own tests; E2E: Hussain (AC1–2, 9, 11, 12), Ziyad (AC10), Abdulla (AC3–8, backup) |
| Lighthouse phone 91–93, desktop 99–100, accessibility 100; axe 0 on 16 runs; W3C 0 errors on 7 public pages (8 states) | Testing | `after-1.1-2026-11-16/lighthouse/deployed-lighthouse-before-after.html`, `axe/deployed-axe-summary.png`, `w3c/w3c-summary.png` | Hussain |
| Phone speed 53 → 93 (3D loads late, then 1.1) | Challenges | same Lighthouse before/after | Hussain (light tier `5763b57`), Abdulla (late 3D `eeb1474`, backup) |
| CI on each PR; green build auto-deploys, 6 of 6 | How we built it, Challenges | saved PDFs of CI `43768490197` and Deploy `43768825517` (both on `2846050`, deploy job 35 s) | Abdulla |
| 8 PRs merged (#1, #8–#14), 0 reviews | How we built it, Team | `git log --merges --oneline` | Abdulla |
| 185 commits: Abdulla 59 owned + 25 backup + 42 shared, Hussain 38, Ziyad 21; one Git identity | Team | `docs/commit-ownership.md` (rows up to `5f292b0`, tag v1.1); `git log` | Each member opens one owned commit (TODO-TEAM 4) |
| Server hosting and runner (not in commits) | Architecture, Team | `deploy/compose.yaml`; the poster's Architecture diagram | Ziyad |

If asked about today's count: the log has grown since v1.1 (`git log` shows the newer commits, and PR #26 was merged after the tag). The poster states the v1.1 snapshot. If asked why the demo is local: "The course asked for a live app on a laptop without internet; the same Docker images run on our server."

---

## 7. Q&A: about 15 likely questions (the owner answers first)

1. **Why MongoDB?** (Abdulla) The data is document-shaped: a booking is read with its 1–4 players, and a club with its schedule and price bands. We embed those, validate with strict `$jsonSchema`, and still get multi-document ACID transactions on a replica set.
2. **How do you stop double booking?** (Abdulla) A unique *partial* index `{courtId, slotStart}` where `status: "confirmed"`, so a cancelled booking frees the slot. The insert runs in a majority-concern transaction; a duplicate is 409 `SLOT_TAKEN` with alternatives.
3. **Why also a fence?** (Abdulla) The index stops two bookings for one slot. The fence stops write skew between a booking and a block or schedule change, which share no unique key. The cost: one court's bookings queue up. 8 requests for 8 slots on one court gave 7 bookings (one slot already taken) and needed 22–28 retries. Next step: a fence per court and day.
4. **Is it fast under the race?** (Abdulla) Correct, but not fast: p95 1.1 s against a 0.5 s goal, still open. Browsing load is p95 112 ms (Ziyad's k6).
5. **Card declined halfway? Charged twice on a retry?** (Abdulla) The transaction aborts: 402, no rows left. The charge goes through a charge-once wrapper outside the retried callback, and it's refunded only if the transaction really rolled back.
6. **Has deploy rollback ever fired?** (Abdulla) No. All 6 deploys up to v1.1 were healthy, so the rollback step in `deploy.yml` is scripted but never triggered. Testing it with a deliberate failure is a next step. (The 402 transaction rollback is different, and it's shown live.)
7. **Two managers edit at once?** (Ziyad) The update filters on `{_id, version}`; a stale save gets 409 `VERSION_CONFLICT` with the latest data and a **Load latest** sheet. No locks, because edits are rare.
8. **How are manager reports computed? Aggregation pipeline?** (Ziyad) Computed live on every request: one `find` on the period's bookings (via `club_day`), summed in the API (`manager_ops._period`), not a `$group` pipeline. A nightly roll-up into `club_daily_stats` is the next step; it wasn't needed at this volume.
9. **Do your indexes get used? Is search a scan?** (Ziyad) Availability: IXSCAN `club_day`, 1 ms in the evidence. Search is an escaped, length-capped regex, so it scans the approved clubs; a text index or Atlas Search is the fix at scale.
10. **How would you scale or shard?** (Ziyad) First a 3-node replica set (no code change; majority concern is already set). A shard key must prefix every unique index, so keep `bookings` whole and shard audit and alerts first (**Trade-offs & scaling**).
11. **How do you stop NoSQL injection?** (Hussain) My middleware rejects keys starting with `$` or containing `.` (422); `extra="forbid"` models; escaped regex; strict validators; and `mongod --noscripting`. 13 cases, 0 × 5xx, still one admin.
12. **Who can do what?** (Hussain) Deny by default on all 94 routes, enforced on the API. A manager's club is re-read from the DB on every request, so manager B gets 404 on club A. In MongoDB the app user has a CRUD-only custom role, so a drop is `Unauthorized`.
13. **Backups: encrypted? Point-in-time?** (Hussain; encryption and one-collection restore were Abdulla's backup) Hourly `mongodump --gzip` → AES-256-CBC with PBKDF2, plus sha256, kept 7 days on the same server. Not point-in-time (no `--oplog`, so one collection can be restored), so up to 1 h can be lost. A drill on the production server is still to do.
14. **Accessibility and validation?** (Hussain) Lighthouse accessibility 100; axe 0 violations on 16 live runs; W3C 0 errors on 7 public pages (8 states: /play empty and with clubs). Logged-in pages weren't W3C-checked.
15. **Were the 3D pages slow on phones?** (Hussain) Yes. My light tier for phones, plus Abdulla's backup that loads 3D after the page settles, took home-on-phone from 53 to 88; the 1.1 fixes took it to 93. Still open: phone LCP 2.8–3.2 s against 2.5 s.
16. **Who wrote what, if every commit is Abdulla's?** (Anyone) Team rule: one Git identity, and the owner of every commit is logged in `docs/commit-ownership.md`. At v1.1: 185 commits; Abdulla 59 owned + 25 backup + 42 shared, Hussain 38, Ziyad 21. The work was uneven, and our 8 merged PRs had 0 reviews. Next time: share earlier and review each other's PRs.
17. **How is it different from Playtomic?** (Anyone) We don't claim to beat it. We aim at small Bahraini clubs: a browser site, WhatsApp share links, shares in BHD to the fils, governorate search, and special schedules for Ramadan. It's a course prototype with sample clubs and simulated payments; no usability sessions with real users have run yet.

---

## 8. Fallbacks

Switch after **20 seconds** without progress. Never debug in front of a visitor. Evidence paths are relative to `docs/deliverables/_shared/`.

| Failure | Do instead |
|---|---|
| A page hangs on first open | Vite is compiling it: wait 5 s. Warm-up at T-60 prevents this. |
| Profile logged out (after a reset or a reload) | Demo button on `/login` (rate limit is off locally). Never type a password more than twice: 5 failures lock the account for 15 min; use the spare `yousif@padelhub.bh` meanwhile. |
| API or MongoDB down | `docker compose ps`; `docker compose -f docker-compose.yml -f docs/deliverables/412-presentation/demo/compose.demo.yml up -d`; meanwhile web screenshots from `screenshots/` (`94-deployed-play.png`, `93-deployed-club.png`, `08-checkout-invites-cost-split.png`, `10-booking-confirmed.png`, `13-notifications-invitation.png`, `20-manager-daily-schedule.png`, `27-manager-reports.png`, `31-admin-clubs.png`, `31-admin-audit.png`). |
| Race / conflict / explain fails | `evidence/after-fixes-2026-11-15/concurrency.png`, `db/explain-availability.png`; `evidence/db/sample-booking.png`, `evidence/db/validator-reject.png` (code 121); `412-presentation/demo/rehearsal-ui-conflict.png`, `rehearsal-concurrency.txt` |
| Injection / RBAC / delete fails | `after-fixes-2026-11-15/injection.png`, `rbac-matrix.png`; `412-presentation/demo/rehearsal-delete.txt` |
| Drill fails | `after-fixes-2026-11-15/backup/1-before.png` … `6-integrity.png`; then `seed --reset` between groups |
| A test fails live | Say so honestly; show `after-1.1-2026-11-16/tests/backend-pytest-summary.html` / `frontend-vitest-summary.html`. |
| Laptop dies | Second laptop if we have one (TODO-TEAM 3); otherwise walk the poster section by section and show the evidence PNGs on a phone. [[TODO-TEAM 5: record a screen video of the full offline 9-minute walk-up at the Sat 12 Dec rehearsal; copy it to two phones and a USB stick.]] |

---

## 9. Checklists

**Day before, Fri 11 Dec (still online, on the demo laptop(s)):**
- [ ] `git pull` on main, so the demo runs the submitted code.
- [ ] Images and build: `docker compose -f docker-compose.yml -f docs/deliverables/412-presentation/demo/compose.demo.yml pull mongo mailpit`, then `… build api`.
- [ ] Packages: `(cd backend && uv sync)`, `(cd frontend && pnpm install --frozen-lockfile)`.
- [ ] Start the stack, `setup-db`, `seed --reset`, `VITE_DEMO_MODE=true pnpm dev`; run every command in sections 4–5 once and check the outputs against section 6.
- [ ] Save as PDF: GitHub Actions CI `43768490197` and Deploy `43768825517`. Open the Lighthouse and test evidence files once to check they render.
- [ ] Turn Wi-Fi off, `docker compose down` (keep the volume), start again from section 3, and repeat the walk-up once.
- [ ] Each member re-reads their station and Q&A lines, and picks the owned commit to open (TODO-TEAM 4).

**Sat 12 Dec:** full offline rehearsal (Wi-Fi off) with a stopwatch; cut lines rather than speed up; record the fallback video (TODO-TEAM 5); charge the laptop(s) and pack the charger and an extension lead.

**Sun 13 Dec, T-60 (11:00):**
- [ ] Wi-Fi off. Docker Desktop running; section 3 start-up (`up -d`, `setup-db`, `seed --reset`); `docker ps` shows only `127.0.0.1` ports.
- [ ] `pnpm dev` running; warm-up clicks done; mongosh helpers loaded.
- [ ] Log in the profiles with the demo buttons: N (Noor, `/clubs/saar-padel-club`), A (Ali, private window), F (Fatima, `/alerts`), M (Abbas, `/manager`), X (Admin, `/admin/audit`), C (Mariam, windows A/B on Club → Profile).
- [ ] Tabs open: Mailpit, the Lighthouse before/after and one full report, test summaries, the CI/Deploy PDFs, `docs/commit-ownership.md`.
- [ ] **T-10 check:** every profile still logged in; Saar has 4 courts and usual prices; Pending clubs lists Sitra and Hamad Town; Noor has no booking on the date you'll use; screen brightness up, sleep and notifications off, laptop on the charger.

**After the session:** `rm -rf backups/drill`; `docker compose -f docker-compose.yml up -d api` (rate limits back on); `docker compose stop`.

---

## TODO-TEAM (open items)

1. Who submits the PDF to each course on Thu 10 Dec, and which print shop prints the 48×36 in poster that day.
2. Add the group number to the poster (Team section, with all names and IDs) and to the PDF file name.
3. One laptop or two? Whose laptop runs the stack, and is the second a full spare?
4. Each member picks one owned commit to open with `git show` (single Git identity question).
5. Record the offline walk-up video on Sat 12 Dec; copy it to two phones and a USB stick.
6. Public site only, not the demo: production is built with `VITE_DEMO_MODE=true`, so `/login` there shows one-click Player/Manager/Admin buttons and the public seed password `PadelHub2026`. Visitors who scan the QR could use them. Decide whether to rebuild with `VITE_DEMO_MODE=false` (or keep only the Player button) and change the production passwords before the session.
