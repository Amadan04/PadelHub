# PadelHub: live demo script (COSC 485 poster session)

The brief requires that "each member demonstrates his/her own feature and answers questions on it". So every click path below uses only features that `docs/commit-ownership.md` (163 rows, 15 Nov) assigns to the person presenting. Where a feature is shared, the presenter says so openly.

There are two versions:

| Version | When | Length |
|---|---|---|
| **A. Walk-up** | A grader or visitor arrives mid-session | **3 min** demo (1 min each), then questions |
| **B. Full** | A scheduled slot, or a grader who wants everything | **6 min** demo (2 min each) + **3 min** questions (1 min per member) = **9 min** |

Ziyad opens and Hussain closes, so talk time is about equal: 2 min each in B, 1 min each in A. **Time both versions with a stopwatch in rehearsal** and cut lines rather than speeding up.

The story is one booking, end to end: Ziyad finds the court, Abdulla books and pays, and Hussain (as the invited friend) accepts, then shows the admin trail.

---

## Who demos what

All IDs are from `docs/commit-ownership.md`.

| Presenter | Demos (owned commits) | Does **not** claim (built by Abdulla as backup) |
|---|---|---|
| **Ziyad** | Find a court `97fb092`; club page with time tiles, court chips and availability grid `d69aa9e`; slot grid and time-band pricing `4e0729d`; search and availability API `8ea230d`; manager settings API with versioning `943603d`; settings UI with the version-conflict sheet `3bdd96e`; Today API and screen with walk-ins `71d4885`, `868e03d`; Reports screen `fc070a8`; k6 race and load `1d14310`; the production server (not in commits) | Hours and pricing editors `ec52c1f`; reports API `3229eb0` |
| **Abdulla** | Booking transaction `dc838d8`; card gateway `51920a1`; invites and split payments `7130b89`; Who's playing and checkout `ed7f01a`; confirmation `b1349f2`; My bookings `a5f31ae`; cancellation and refunds `cea873a`; waitlist `f894d99`; CI, self-hosting, auto-deploy `1802dfa`, `bc085e1`, `fb18783`; security headers `c151cd5` | n/a |
| **Hussain** | Auth API: register, login, refresh sessions, verify, reset `9b303da`; API client with silent refresh `3b43f30`, `49a0d75`; `$`/dot injection guard `cf2e69a`; notifications API `be6c2d8` and Alerts screen `83e06a7`; WhatsApp sheet `13c3ea2`; reviews `72e4611`, `2229753`; admin API and console `e9a3c48`, `1852f4d`; 3D court `3860719`, `a74badd`; keyboard pickers `13a0cac`; E2E AC1–2, AC9, AC11, AC12 + axe; backup and restore drill `8d3aee9` | Lockout and refresh-reuse detection `f248ff5`; RBAC route-policy test `7c416ed`; audit service `c41ede7`; password policy and checklist `ab056ef` |

**Commit snapshot** (the same on poster panel 07), from the ownership log, 15 Nov, 163 commits:
- Abdulla: 51 owned + 20 backup (inside teammates' areas) + 33 shared = 104
- Hussain: 38
- Ziyad: 21
- Everyone commits under one Git identity (team rule T16), and each commit's owner is logged. Ziyad's server hosting and runner setup are real work that doesn't show in commits.

Have `docs/commit-ownership.md` open on screen when asked.

---

## Accounts and safety

Problem: the live `/login` page shows public demo buttons (Player = `hussain@`, Club manager = `mariam@`, Admin = `ziyad@`). Anyone who scans the QR code can use those accounts, and logins are limited to 5 per minute and 20 per hour per IP (`core/ratelimit.py`).

How the demo avoids depending on them:

| Rule | Detail |
|---|---|
| **Presenters run on the phone hotspot from the start**, never on venue Wi-Fi | This gives a separate IP, so visitors can't exhaust our login limit, and it's independent of venue network problems |
| **Presenters log in ahead** (at T-60, on the hotspot) and never log in live | Refresh sessions last 7 days, so the live demo needs zero logins |
| **Presenter accounts are not behind demo buttons** | Abdulla: `noor@padelhub.bh`, plus `ali@padelhub.bh` for the "slot taken" view. Hussain's invited player: `fatima@padelhub.bh`. Ziyad's manager: `abbas@juffairsmash.bh` (Juffair Smash Arena). The password for all is `PadelHub2026`. |
| **Admin** | The seed has a single admin, `ziyad@padelhub.bh`, which *is* behind the Admin demo button. Hussain only *views* admin screens. The T-10 check confirms nothing was changed. |
| **Visitors who scan the QR** | Point them to the **logged-out tour**: Play (find a court) and a club page work without logging in. Say "browse as a guest; booking needs an account." |

[[TODO-TEAM: decide whether to hide Admin/Manager demo buttons on the live site during the session]]
This is a product decision, so no app code was changed. If the buttons stay, the T-10 check below is the safeguard.

[[TODO-TEAM: confirm on the server that production holds the seed (accounts noor, ali, fatima, abbas, ziyad; Sitra and Hamad Town still pending; test card 4242 approved), e.g. by logging in once on the hotspot at T-60. Do not re-seed if real users have signed up.]]

---

## Dates and slots

These rules keep within the daily limit, which is **at most 2 bookings per booker per business day** (`DAILY_LIMIT = 2`, `services/bookings.py:27`, keyed on the slot's `businessDate`). They also keep within the free-cancellation window, which is **6 h** before the slot at the seeded clubs (`cancellationDeadlineHours: 6`, `seed.py:294`).

| Name | Date | Use |
|---|---|---|
| **D1** | Tomorrow | Full version's live booking **A**: Noor at Saar Padel Club, a free court, paid with **Pay my share now**, inviting Fatima |
| **D2** | Day after tomorrow | Pre-made booking **B** (made at T-60): Noor, Saar, **Pay the full court now** by card 4242. Cancelled live, so the card refund shows. |
| **W1, W2, …** | D+3, D+4, … one new date per walk-up | Walk-up live bookings, so Noor never has more than 1 booking on any date |
| **R** | D+10 or later | **Rehearsals only.** Cancel every rehearsal booking afterwards; cancelling gives the day count back. |

How the limit plays out:
- On D1, Noor makes 1 booking (A).
- On D2, she makes 1 (B), and cancelling it releases it.
- Ali's "slot taken" attempt is rolled back, so it never counts.
- The on-time cancellation of a card booking refunds through the ledger (`refund_all`, `services/cancellation.py:142`). A pay-at-club booking has nothing to refund, which is why B is paid by card.

---

## Before the session

**T-60 min** (on the hotspot):
1. Log in to one browser profile per role:
   - **Profile N:** Noor, on `/clubs/saar-padel-club`.
   - **Profile A:** Ali, a private window, on the same club page.
   - **Profile F:** Fatima, on `/alerts`.
   - **Profile M:** Abbas the manager, on `/manager`.
   - **Profile X:** Admin, on `/admin/audit`.
2. Make booking **B** as Noor on **D2**: a 20:30 or later slot, **Pay the full court now**, card `4242 4242 4242 4242`, any future expiry and CVC. Note its code.
3. Open the evidence tabs:
   - GitHub Actions → CI run `43758339612` and Deploy run `43758665194` (both on `94f39f2`, the live commit).
   - From `_shared/evidence/after-fixes-2026-11-15/` (re-run after fixes): `concurrency.png`, `tests/e2e-summary.png`, `tests/backend-pytest-summary.png`, `backup/4-restore.png`, `lighthouse/deployed-lighthouse-before-after.png`.
4. Check that `https://padelhub.devziyad.top/api/v1/health` returns `{"status":"ok"}`.

**T-10 min check** (stop and fix anything that fails):
- [ ] Health is OK, and every profile is still logged in. A reload keeps the session.
- [ ] Admin → **Pending clubs** still lists Sitra and Hamad Town. **Users**: Noor, Ali, Fatima and Abbas are active.
- [ ] Booking **B** is still confirmed (Noor → **Bookings**).
- [ ] Noor has no booking on D1 or on the next walk-up date.
- [ ] Fatima → **Alerts** loads. Spare: if an invite gets used up early, a second pre-made invite can be created by adding Fatima to booking B (**Bookings → B → invite**).

---

## A. Three-minute walk-up version

| Time | Who | Click path | Say |
|---|---|---|---|
| 0:00–1:00 | **Ziyad** | Profile N: on `/play`, type `Saar`, open **Saar Padel Club**. Pick the walk-up date in the date strip, then a time tile, then **Court 1** (or tap it on the 3D court). Stop at the bar "Court 1 · time · BHD price". | "Booking by WhatsApp means waiting and double-bookings. I built search, availability and the club page. Every slot is 90 minutes, and the price comes from time bands the club sets." |
| 1:00–2:00 | **Abdulla** | **Continue** → **Who's playing?** → invite `fatima@padelhub.bh` → **Pay my share now** → **Confirm & pay** → card 4242 → **Locked in**. Point at `concurrency.png`. | "I built the booking. One database transaction writes the booking, payment, invites and audit row, and a unique index means a slot can only be sold once. Here, 50 requests at the same moment produced exactly 1 booking." |
| 2:00–3:00 | **Hussain** | Profile F: **Alerts** → Noor's invitation → **Accept** → **I'll pay at the club**. Then Profile X: **Audit log** shows the `booking.create` row. | "I built login, the alerts and the admin console. Fatima got the invite in her alerts and has accepted it. The admin sees the booking in the audit log. It's a prototype with sample clubs and simulated card payments. Scan the QR code to look around as a guest." |

Then take questions, each member answering on their own part. Use a **new date (W1, W2, …) for each walk-up**, and keep a tally of the booking codes for clean-up.

---

## B. Full version (6 min demo + 3 min questions)

### 0:00–2:00 · Ziyad: find a court, then run a club

**Opening (15 s):**
> "Many padel clubs in Bahrain still take bookings by WhatsApp, phone or a paper sheet. Courts get given away twice and one friend pays for everyone. PadelHub is a working prototype that puts many clubs on one website. Each of us will show what we built."

**Player side** (Profile N, about 45 s):
1. On `/play`: type `Saar` in search, and show the governorate and indoor/outdoor filters.
   > "Search uses governorate, indoor/outdoor and a keyword. The keyword is escaped and length-capped. We dropped 'near me' (decision D3)."
2. Open **Saar Padel Club** and pick **D1** in the date strip. Under "1 · Pick a time", tap a tile; under "2 · Tap a court", tap **Court 1**. Show the **All courts** grid and the "Peak from … · BHD …" line.
   > "Slots are a fixed 90 minutes from the manager's first slot of the day. The price comes from time bands, with court overrides and special days. The availability query uses the `club_day` index, which takes 1 ms with no collection scan."
3. Leave the selection in place for Abdulla.

**Manager side** (Profile M, Abbas at Juffair Smash Arena, about 60 s):
4. **Today**: the schedule per court. Tap **Walk-in**, enter a name, pick a free slot later today and save.
   > "Walk-ins hit the same unique index as app bookings, so the front desk can't double-book either."
5. **Club → Profile**: open the same page in a second tab. In tab 1, add a word to **Address** and save. In tab 2, change **Address** differently and save. Tab 2 shows the version-conflict sheet with the latest data. Then remove the added word.
   > "Every club document has a version number. A save only applies if the version still matches; otherwise the API returns 409 VERSION_CONFLICT with the latest data. I wrote that API and this sheet. The hours and pricing editors were Abdulla's backup work."
6. **Reports**: show occupancy, no-show rate, revenue and peak hours, then tap **Export CSV**.
   > "I built this screen; the reports API was Abdulla's backup. And this whole site runs on my server: Docker Compose behind a Cloudflare Tunnel, with no open ports."

### 2:00–4:00 · Abdulla: book, pay, cancel

**Book** (Profile N, about 60 s):
1. Before you start, in **Profile A** (Ali), open the **same D1 slot and court**, tap **Continue**, choose **Pay at the club** and wait.
2. Profile N: tap **Continue** → **Who's playing?** → in "+ Invite by username or email", add `fatima@padelhub.bh`. Point at **Cost split**: it's equal shares in fils.
3. Choose **Pay my share now** → **Confirm & pay BHD …** → card sheet: `4242 4242 4242 4242`, any future date, any CVC → **Locked in**: code `PH-…`, Share to WhatsApp, Add to calendar.
   > "One transaction writes the booking, the payment row, the invite, the notifications and the audit entry. If the card is declined, all of it rolls back."

**The slot is gone** (Profile A, about 20 s):
4. Press **Confirm booking · BHD …** in Ali's window. The slot-taken sheet appears with other open slots.
   > "This is what the second person sees. The requests here were seconds apart, so this isn't a true race. The true simultaneous test is this one: 50 requests released at the same instant gave 1 × 201 and 49 × 409, with no server errors." Show `concurrency.png`.

**Cancel with refund** (Profile N, about 25 s):
5. **Bookings** → booking **B** (D2, paid in full by card) → **Cancel booking**. The sheet shows "free cancellation until 6 hours before" and the refund. Confirm. The toast reads "Cancelled. Slot released, waitlist notified." The card now shows **Refunded**.
   > "Refunds come from the append-only payment ledger. Everyone on the waitlist is alerted, and the first to book gets the slot; the unique index decides."

**Deploy** (about 15 s): show the Deploy run `43758665194` tab.
> "When CI passes on main, a runner on Ziyad's server pulls the build. It keeps the old image, builds, waits for the health check, and rolls back if that fails. This deploy, of the commit that's live now, took about a minute."

### 4:00–6:00 · Hussain: the invited friend, keyboard access, admin, and close

**The invite** (Profile F, about 35 s):
1. **Alerts**: "Noor invited you to play" → **Accept** → **I'll pay at the club** → toast "Added to My bookings. Your share is BHD …".
   > "I built the notifications API and this Alerts screen. Each alert is stored in-app, and the email goes out only after the booking's transaction commits."
2. Reload the page. Fatima is still logged in.
   > "I built the login and refresh API and the client's silent refresh. The access token lives 15 minutes in memory, and a refresh cookie that scripts can't read renews it. Abdulla later added lockout and refresh-reuse detection on top."

**3D court and keyboard** (Profile F, about 25 s):
3. Open the Saar club page. Press **Tab** until focus reaches the time tiles, then use the **arrow keys** and **Home/End**. Tab once into the courts and arrow across them; the 3D court highlights the choice.
   > "I built the 3D court and this keyboard pattern: one tab stop per picker. Our keyboard-only E2E test books a court without a mouse, and axe checks every route against WCAG 2.0, 2.1 and 2.2 A/AA; the live site has 0 axe violations."

**Admin** (Profile X, about 30 s):
4. **Audit log**: filter `booking.create`. Noor's booking from two minutes ago is there, and so is `booking.cancel` for B.
   > "The admin account is named Ziyad in the sample data, but I'm the one demoing it. I built the admin API and this console. The audit service it writes through was Abdulla's backup work."
5. **Reviews**: the reported-reviews queue. **Pending clubs**: Sitra and Hamad Town with **Approve / Reject**. **Do not click.**
6. Evidence (10 s): `e2e-summary.png` (95/95: 19 tests × 5 browsers including Edge; the AC1–2, AC9, AC11 and AC12 specs are mine) and `backup/4-restore.png` (my `restore.sh` on an encrypted backup: drop `reviews`, restore 27, integrity OK).

**Close** (about 20 s):
> "To keep it running, Dependabot opens update PRs, CI blocks anything that fails, the database is backed up every hour and kept for 7 days, and a bad deploy rolls itself back. Still open: the Play page shifts while it loads, which is being fixed, and the usability sessions with real users are still to run. That's PadelHub. Scan the QR code to look around as a guest. Questions? Each of us will take the ones about our part."

### 6:00–9:00 · Questions: about 1 min per member (see the lists below)

---

## After the session: clean-up on production

- [ ] Cancel booking **A** (D1) and every walk-up booking (W1, W2, …), using the tally of codes.
- [ ] Cancel the **walk-in** from Ziyad's demo: Today → the walk-in → status sheet → club cancel.
- [ ] Check the **Address** of Juffair Smash Arena is back to its original text.
- [ ] Confirm Sitra and Hamad Town are still **pending**, and no review was removed.
- [ ] Cancel any rehearsal bookings on the R dates.

---

## Fallback plan

| Failure | What to do |
|---|---|
| **Hotspot slow** | Move closer to a window, or switch to the second presenter's phone hotspot. Don't move to venue Wi-Fi; the shared IP shares our login limit. |
| **429 "Too many attempts"** | You shouldn't be logging in live. Use the pre-logged-in profile. If a profile lost its session, wait 60 s on the hotspot. Never enter a wrong password more than twice: 5 in a row locks the account for 15 minutes. |
| **Something was changed by a visitor** (invite gone, club approved, user deactivated) | Use the spare invite from the T-10 step, or skip the step and show its screenshot from `_shared/screenshots/`. Say what happened; graders respect it. |
| **Live site down** | Ziyad: SSH in, then run `docker compose ps` and `docker compose logs --tail 50 app` in `/home/ziyad/padelhub-deploy/deploy`. If a bad deploy got through, re-run the last green Deploy run. Meanwhile use the local stack. |
| **No internet** | Use the **local stack** on the laptop, started before the session as in `docs/getting-started.md`: `docker compose up -d`, `python -m app.cli setup-db`, `seed --reset`, `pnpm dev` → `http://127.0.0.1:5173`. It has the same accounts and test cards; follow the same click paths. |
| **Laptop fails** | Walk the poster, then show the screenshots and evidence PNGs on a phone (`_shared/screenshots/` 01–32, `_shared/evidence/`). [[TODO-TEAM: record a screen video of version B on the live site after a full rehearsal, and copy it to two phones and a USB stick]] |
| **Daily limit message** | Pick the next unused date. Each booker can make at most 2 bookings per day (D10). |

---

## Evidence to show when asked

| Evidence | Where | Owner who explains it |
|---|---|---|
| CI on every PR | GitHub → Actions → CI → `43758339612` (on `94f39f2`, 3 min 17 s): Backend, Frontend, Production image + smoke test, Secret scan. E2E is run by hand (P-30). | Abdulla |
| Auto-deploy | Actions → Deploy → `43758665194`, "Deploy to production", 1 min 3 s | Abdulla |
| Version control | PRs #1, #8, #9, #10 merged, tag `v1.0`, `docs/commit-ownership.md`. Be honest: early phases were merged locally, and PR #1 carried 100 commits. | Abdulla |
| Backend tests | `_shared/evidence/after-fixes-2026-11-15/``tests/backend-pytest-summary.png`: 241 passed, 89.09 % coverage | Abdulla and Ziyad for their own test files |
| Frontend tests | `tests/frontend-vitest-summary.png`: 125 passed, 70.25 % statements. Live and fast: `cd frontend && pnpm vitest run` (~25 s) | Hussain |
| E2E | `tests/e2e-summary.png`: 19 tests × 5 projects (Chromium desktop and mobile, Firefox, WebKit iPhone, Microsoft Edge) = 95/95, 0 flaky | Hussain (AC1–2, 9, 11, 12), Ziyad (AC10), Abdulla (AC3–8, backup work) |
| Concurrency | `concurrency.png` (re-run: 1 × 201, 49 × 409, p95 1,134 ms), `test_booking_race.py` | Abdulla |
| k6 | `backend/load/README.md`: race 1 created, 49 SLOT_TAKEN; load 50 users, p95 112 ms, 0 % errors (local, 8 Nov) | Ziyad |
| Lighthouse / axe / W3C | `lighthouse/deployed-lighthouse-before-after.png`: mobile/desktop speed home 88/100, login 93/100, club 90/100, Play 70/81 (layout-shift fix in progress); accessibility 100 everywhere. `axe/deployed-axe-summary.png`: 0 violations on 14 runs. `w3c/w3c-summary.png`: 0 errors on every page. | Hussain |
| Backup drill | `evidence/backup/1-before.png` … `6-integrity.png` | Hussain |
| Security headers | `curl -sI https://padelhub.devziyad.top` | Abdulla |

---

## Likely questions, with crisp answers

### Ziyad (search, availability, pricing, manager tools, k6, hosting)

- **How are slots made?** Fixed 90-minute slots from the manager's first slot of each day. A business day can cross midnight (`businessDate`). Times are stored in UTC and shown in Bahrain time.
- **How is the price worked out?** Time bands per slot: club bands, then court overrides, then special days (D5). I wrote the pricing service; the pricing *editor* screen was Abdulla's backup work.
- **Is availability fast?** It uses the `club_day` index `{clubId, businessDate, status}`. `explain()` shows an IXSCAN, 1 ms, 4 documents examined, no collection scan.
- **Why no "near me"?** D3: governorate plus keyword fits Bahrain. The 2dsphere index stays in the schema but is unused, and we say so.
- **Is the keyword search safe?** It's escaped with `re.escape` and capped at 60 characters, so there's no regex injection or ReDoS.
- **Two managers edit at once?** The update filters on `{_id, version}` and increments the version. A stale save gets 409 `VERSION_CONFLICT` with the latest settings. We tested two simultaneous saves: one 200 and one 409.
- **Can a manager see another club's data?** No. The manager's club is re-read from the database on every request, and another club's booking returns 404, which doesn't even reveal that it exists. My privacy test also proves phone numbers reach only the club that was booked, and admins.
- **k6 results?** Race: 1 created and 49 `SLOT_TAKEN`. Load: 50 virtual users, p95 112 ms, 0 % errors. Both ran locally on 8 Nov. The rate limit was off for k6, because 50 requests from one IP would get 429 before ever reaching the database.
- **Where does it run?** On my Linux server: Docker Compose with app, MongoDB, backup and a one-off setup container. A Cloudflare Tunnel carries visitor traffic and the GitHub runner pulls deploys. MongoDB has no published port.
- **Why fewer commits than Abdulla?** The log counts commits, not effort, and the hosting and runner setup on my server doesn't appear in commits. Abdulla's 20 backup commits include two parts of my area, the pricing editor and the reports API.

### Abdulla (booking transaction, payments, waitlist, DevOps)

- **How do you stop double booking?** A unique *partial* index on `{courtId, slotStart}` for `status: "confirmed"`. The insert runs inside a majority-concern transaction; E11000 maps to 409 `SLOT_TAKEN` with alternatives. Proved with 50 concurrent requests → 1 × 201, 49 × 409, in pytest (runs in CI) and k6.
- **Why partial?** So a cancelled booking doesn't block re-booking the slot. Completed or no-show bookings leave the index too, so the API separately refuses any slot that has started.
- **Card declined halfway?** The whole transaction aborts: no booking, payment, notification, audit or day-counter change is left. We checked the counts before and after, then re-booked the same slot.
- **Double-tap on Pay?** `POST /bookings` requires an `Idempotency-Key`, and a replay returns the same booking. A known edge case: two identical requests *in flight together* give one 201 and one 409. The data stays correct, and the fix (reserve the key first) is logged.
- **Money?** BHD with 3 decimals, stored as Decimal128. Shares are integer fils. Payments are an append-only ledger (charge, refund, cash, cash reversal).
- **Why a simulated card?** D1: it shows a real payment flow and rollback without real money. The card number is checked and discarded; only a signed token with brand and last 4 is kept.
- **Why self-host instead of Vercel, Render and Atlas?** T17: one platform the team controls, with no third-party accounts. The cost is that we run backups ourselves (hourly, 7 days, off-site copy by hand).
- **Has rollback ever fired?** Not in production: both deploy runs were healthy, so the step was skipped. The logic is in `deploy.yml` (retag the previous image, then `up --no-build`).
- **Why so many of the commits?** The log shows it: 51 owned, 20 backup inside Hussain's and Ziyad's areas (lockout, RBAC test, audit service, pricing editors, reports API, among others), and 33 shared (spec, CI, merges, docs). Everyone commits under one identity by team rule T16, with the owner logged per commit.
- **Password policy and lockout?** Both are mine: the policy and checklist in `ab056ef`, and lockout with reuse detection as backup in `f248ff5`, built on Hussain's login API.

### Hussain (auth API, alerts, reviews, admin console, 3D and accessibility, E2E, backup drill)

- **What did you build in login?** Register, login, refresh sessions, email verification and password reset (`9b303da`), plus the client's silent refresh and the single-flight fix for reloads (`3b43f30`, `49a0d75`). Abdulla added lockout and refresh-reuse detection on top as backup work.
- **Why not keep the token in localStorage?** Any script on the page can read localStorage. The access token is short-lived and kept in memory, and the refresh token is an HttpOnly, SameSite=Lax cookie (Secure in production) scoped to `/api/v1/auth`.
- **NoSQL injection?** My middleware (`cf2e69a`) rejects any JSON key that starts with `$` or contains `.`, with a 422, before routing. Models also forbid extra fields, and the database has strict validators.
- **How do notifications work?** Alerts are stored in the app. Email is sent after the transaction commits, so a rolled-back booking never emails anyone, and users can switch email off. WhatsApp sharing uses the public `wa.me` link, so no business API is needed.
- **Reviews?** Only after a completed game, and once per player per booking, enforced by a unique index → 409. Reported reviews go to the admin queue.
- **Accessibility, exactly?** Lighthouse Accessibility is 100 on every audited page, axe finds 0 violations on 7 live pages at 2 viewports, and W3C finds 0 HTML errors on every page. On 15 Nov axe still flagged a label/visible-text mismatch; our E2E sweep had missed it because it lacked the WCAG 2.1 A tag. We fixed the labels and added `wcag21a` and `wcag22aa` to the sweep.
- **Were the 3D pages slow on phones?** Yes: three.js started before the page showed. Now 3D loads after the page settles, with a smaller first bundle (`eeb1474`). Mobile speed went from 53 to 88 on home and from 57 to 90 on the club page. Mobile LCP is still 2.8–3.1 s, above the 2.5 s target.
- **Backups?** I wrote `backup.sh`, `restore.sh` and the restore drill (`8d3aee9`): verify the checksum, restore into a separate database, compare counts and run the integrity check. On 8 Nov it restored everything in 7 s with matching counts, and a tampered archive was rejected. On 16 Nov, on a production-style stack with an encrypted backup, `restore.sh` restored the dropped `reviews` collection (27 documents) in 2.3 s with all 14 counts matching. A drill on the live server itself is still to do.
- **E2E?** 19 Playwright tests × 5 browser projects, including Microsoft Edge = 95/95. They're manual-dispatch in CI because running them on every PR took about 25 minutes (P-30).

### Questions for anyone

- **How did the team work?**
  - The spec and decision log came first; the build ran in 8 phases.
  - Each area had one owner, with Abdulla doing backup where needed.
  - Every commit's owner is logged, and CI gates every PR.
  - Honest lesson: we should have used smaller PRs with teammate reviews. PR #1 carried 100 commits and had no reviews.
- **Why FastAPI rather than Express?** Both proposals named FastAPI (T7). It fills the brief's Express role and gives typed models plus OpenAPI at `/api/docs`.
- **What didn't go to plan?**
  - The Play page still shifts while it loads (fix in progress), and mobile LCP is above 2.5 s.
  - Usability sessions not run yet.
  - No uptime monitor.
  - Backups on the same server.

  Each is in the decision log or report with its reason.

---

## Update checklist after the in-progress fixes

The 16 Nov re-run (main `94f39f2`) is already in. Only the **/play layout-shift fix** is still open. When it lands, re-run Lighthouse on /play, then update:
- [ ] Poster panel 05: the Play row and the "In progress" line (the only `tbd-metric` spans left). The Lighthouse colours follow the values automatically.
- [ ] This script: the Lighthouse row in the evidence table, the "Still open" line in Hussain's close, and "What didn't go to plan".
- [ ] Re-run Lighthouse, axe and W3C on the live site within 48 h of the session in any case.
- [ ] `one-minute-pitch.md`: the test counts, if they change.
- [ ] Rebuild the PDF and run `node docs/deliverables/485-poster/check-poster.mjs`. It must print `OK` and `PDF pages: 1`.
