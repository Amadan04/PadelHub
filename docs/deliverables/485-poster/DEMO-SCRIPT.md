# PadelHub: live demo script (COSC 485 poster session)

The brief says "each member demonstrates his/her own feature and answers questions on it". So every click path below shows mainly commits that `docs/commit-ownership.md` (185 rows at v1.1, 16 Nov) gives to the presenter as **owned**. Where a step touches Abdulla's **backup** commits in a teammate's area, the presenter says so out loud, without being asked, using the line given in the script.

> ## ⚠ Decide before the session: the public demo buttons
>
> [[TODO-TEAM 1: decide whether to hide Admin/Manager demo buttons on the live site during the session]]
>
> **What the risk is, concretely.** Production is built with `VITE_DEMO_MODE=true`, so `/login` on https://padelhub.devziyad.top shows "jump in as a demo" with **one-click Player, Club manager and Admin logins**. The public JS chunk for the login page also contains the shared seed password `PadelHub2026`.
>
> Anyone who scans the poster's QR code can therefore, during the session:
> - **as Admin:** approve or reject the pending clubs, deactivate Noor, Fatima or Abbas, remove reviews, or cancel any booking;
> - **as Club manager (Mariam, Saar Padel Club):** block Court 1, close Saar for a day, or change its prices. Every demo booking is at Saar.
> - **as any seeded account:** log in with the password from the JS bundle. Every seeded account shares it, presenters' included.
>
> A grader who tries the site will also see one-click admin on a production site.
>
> **Options** (a product decision, so no app code was changed here):
> - (a) Rebuild production with `VITE_DEMO_MODE=false` for the session.
> - (b) Keep only the Player button.
> - Either way, change the passwords of the presenter accounts (noor, ali, fatima, abbas, ziyad) on production to a non-public value.
>
> If the buttons stay, the T-10 check and the "changed by a visitor" fallback below are the only safeguards.

There are two versions:

| Version | When | Length |
|---|---|---|
| **A. Walk-up** | A grader or visitor arrives mid-session | **3 min** demo (1 min each), then questions |
| **B. Full** | A scheduled slot, or a grader who wants everything | **6 min** demo (2 min each) + **3 min** questions (1 min per member) = **9 min** |

Ziyad opens and Hussain closes, so each member talks for about the same time.

**Time both versions with a stopwatch in rehearsal**, including the switches between browser profiles, and cut lines rather than speeding up. The story is one booking, end to end: Ziyad finds the court, Abdulla books and pays, and Hussain shows the invite arriving in Alerts, the keyboard pickers and the admin console (in version B he also accepts the invite as the friend).

---

## Who demos what

Generated from `docs/commit-ownership.md` (185 rows at v1.1, 16 Nov; the log grows with every commit, so recount before the session). All 25 of Abdulla's backup commits are listed: 6 in Ziyad's area and 19 in Hussain's.

| Presenter | Owned commits shown in the demo | Abdulla's **backup** commits in this area: say "that part was Abdulla's backup" when a step touches one |
|---|---|---|
| **Ziyad** (21 owned) | Find a court `97fb092`, `9777631`; club page `d69aa9e`, `2e2d634`; slot grid and time-band pricing `4e0729d`; search and availability API `8ea230d`; manager settings API with versioning `943603d`; settings UI with the version-conflict sheet `3bdd96e`; Today API and screen with walk-ins `71d4885`, `868e03d`; Reports screen `fc070a8`; E2E AC10 `cc5801c`; k6 race and load `1d14310`, `162f49d`; privacy test `de78bf6`; the production server and runner (not in commits) | `c0a4240` batched availability matrix · `f1f91cd` 50-request booking-race pytest · `3229eb0` reports API · `ec52c1f` hours and pricing editors · `2bfe099` settings keep unsaved edits on refetch · `0d1d72a` walk-in fence (1.1) |
| **Abdulla** (59 owned) | Booking transaction `dc838d8`; card gateway `51920a1`; split `035fc01`; invites and split payments `7130b89`; checkout `ed7f01a`; confirmation `b1349f2`; My bookings `a5f31ae`; cancellation and refunds `cea873a`; waitlist `f894d99`; CI, self-hosting, auto-deploy `1802dfa`, `bc085e1`, `9e260c7`, `fb18783`; security headers `c151cd5`; password policy, login limits, avatars `ab056ef` (owned, team-testing fixes) | n/a: his backup work is listed in the other two rows |
| **Hussain** (38 owned) | Auth API `9b303da`; API client and silent refresh `3b43f30`, `49a0d75`; `$`/dot injection guard `cf2e69a`; notifications API `be6c2d8`; Alerts `83e06a7`; WhatsApp sheet `13c3ea2`; email templates `3c9cc01`; reviews `72e4611`, `d6a3d1d`, `2229753`; Me `0e2f8da`, `a7c5984`; admin API and console `e9a3c48`, `1852f4d`; 3D court and CourtScene `3860719`, `a74badd`, `5b02723`; keyboard pickers and a11y `13a0cac`, `005694c`; Lighthouse light tier `5763b57`; W3C fixes `511f3f4`, `2a5ebf5`; E2E AC1–2, AC9, AC11, AC12 + axe `dcf3f5a`, `a7cf09d`, `bec5679`, `e686af4`, `eb8a9b3`; backup and restore scripts with the 8 Nov drill `8d3aee9` | `c41ede7` audit service and email service · `f248ff5` lockout, refresh-reuse detection, auth rate limits · `7c416ed`, `e462c84` RBAC route-policy test · `24206fc` ledger rebuild and integrity check, encrypted backup workflow · `81b5c22` motion presets · `9a7600d` Sheet, Toast, CardInput · `1ccf741`, `de8ab1a` page transitions · `4095970` 3D picker and celebrate modes · `942976e`, `40c111e` CourtCanvas lazy WebGL and fallback · `e19ef7c` E2E harness + AC3–6 · `2906a0e` E2E AC7–8 · `913a944`, `122b8bc` delete account · `781c8cf` encrypted backups · `eeb1474` 3D loads late, layout shift, WCAG 2.5.3 labels, W3C, robots.txt · `90a5ce7` one-collection restore |

**Commit snapshot** (the same as poster panel 07): ownership log at v1.1 (16 Nov), 185 commits.
- **Abdulla:** 59 owned + 25 backup in teammates' areas + 42 shared = 126.
- **Hussain:** 38.
- **Ziyad:** 21.
- Everyone commits under one Git identity (team rule T16), and each commit's owner is logged.
- **Not in commits:** Ziyad's server hosting and runner setup.
- **Honest reflection** (also on the poster): the work was uneven, and all 8 PRs merged by v1.1 (16 Nov) had 0 reviews. Next time we'd spread the work earlier and review each other's PRs.

Have `docs/commit-ownership.md` open on screen.

---

## Accounts and safety

| Rule | Detail |
|---|---|
| **Presenters run on a phone hotspot from the start**, never on venue Wi-Fi | A separate IP: visitors can't use up our login limit (`AUTH_LIMIT = "5/minute;20/hour"` per IP). |
| **Presenters log in ahead**, staggered | At T-60, log in one profile every 15 s, with the admin last; 5 logins fit the 5-per-minute limit only with no typos. Refresh sessions last 7 days, so the live demo needs **no logins**. |
| **Presenter accounts** | Abdulla: `noor@padelhub.bh`, plus `ali@padelhub.bh` for the "slot taken" view (spare booker: `yousif@padelhub.bh`). Hussain's invited player: `fatima@padelhub.bh`. Ziyad's manager: `abbas@juffairsmash.bh` (Juffair Smash Arena). Admin: `ziyad@padelhub.bh`, the seed's only admin. Hussain only *views* admin screens. |
| **Visitors who scan the QR** | Point them to the **logged-out tour**: Play and a club page work without logging in. Say "browse as a guest; booking needs an account." |

[[TODO-TEAM 2: before the session, confirm what production holds and choose the seed plan below. The seed places all data relative to the day it ran (`app/seed.py`, `local_today()`), so by 7–20 Dec the seeded bookings, invites and "this week" reports are weeks old.]]

**Seed plan, pick one at T-90:**
- **(a) Re-seed on the morning of the session.** Only do this if the team confirms production has no real sign-ups, because `seed --reset` wipes everything. Run `docker compose run --rm setup python -m app.cli seed --reset --password <new non-public password>`, following the hosting guide step 6 with a changed password. Saar's Today grid, the reports for this week, the pending clubs and the reported review are then all fresh. Make booking B afterwards.
- **(b) Keep the data and adapt.** In Reports, press **Previous week** until the seeded weeks with data appear. Abbas's Today at Juffair will be mostly empty; that's fine, because the walk-in step uses an empty slot. Check that the pending clubs are still pending.

---

## Dates and slots

These rules keep within:
- **the daily limit:** at most 2 bookings per booker per business day (`DAILY_LIMIT = 2`, `services/bookings.py:28`, keyed on the slot's date);
- **the free-cancellation window:** 6 h before the slot at the seeded clubs (`seed.py:294`);
- **the booking horizon:** **14 days** ahead at the seeded clubs (`bookingHorizonDays: 14`, `seed.py:295`).

Day 0 is the session day.

| Name | Date | Use |
|---|---|---|
| **B-run 1: D1 / D2** | Day +1 / Day +2 | Version B run 1. **D1:** live booking A (Noor, Saar, **Pay my share now**, inviting Fatima). **D2:** pre-made booking B (Noor, Saar, **Pay the full court now** by card 4242), cancelled live so the card refund shows. |
| **B-run 2: D3 / D4** | Day +3 / Day +4 | Only if a second grader asks for Version B. Make a second pre-made booking B on D4 at T-60. |
| **W1 … W10** | Day +5 … Day +14 | One new date per walk-up, so Noor never has more than 1 booking per date. This gives at most 10 walk-ups. After that, switch the booker to `yousif@`, who has his own daily limit. |

- **Rehearsals:** only in the week before the session, and cancel every rehearsal booking straight afterwards; cancelling gives the day count back. Never rehearse on session dates.
- **Ali's "slot taken" attempt** is rolled back, so it never counts towards his limit.
- **Card refunds:** an on-time cancellation of a card booking refunds through the ledger (`refund_all`, `services/cancellation.py:142`). A pay-at-club booking has nothing to refund, which is why B is paid by card.

---

## Before the session

**T-60 min** (on the hotspot):
1. Log in to one browser profile per role, **one every 15 s, admin last**:
   - **N:** Noor, on `/clubs/saar-padel-club`
   - **A:** Ali (private window), same page
   - **F:** Fatima, on `/alerts`
   - **M:** Abbas, on `/manager`
   - **X:** Admin, on `/admin/audit`
2. Make booking **B** as Noor on **D2**: a 20:30 or later slot, **Pay the full court now**, card `4242 4242 4242 4242`, any future expiry and CVC. Note its code.
3. Open the evidence tabs:
   - GitHub Actions → CI run **`43768490197`** and Deploy run **`43768825517`**, both on **`2846050`** (Merge PR #12), the release 1.1 app code that is still live. The deploy job took 35 s. The later deploys up to v1.1 (`43774689124`, `43775127293`) only added docs.
   - From `_shared/evidence/after-1.1-2026-11-16/`: `lighthouse/deployed-lighthouse-before-after.png`, `axe/deployed-axe-summary.png`, `w3c/w3c-summary.png`.
   - From `_shared/evidence/after-fixes-2026-11-15/`: `concurrency.png`.
   - From `_shared/evidence/after-1.1-2026-11-16/tests/e2e/`: the E2E results on 1.1.
4. Check that `https://padelhub.devziyad.top/api/v1/health` returns `{"status":"ok"}`.

**T-10 min check** (stop and fix anything that fails):
- [ ] Health is OK. Every profile is still logged in; reloading keeps the session.
- [ ] **Saar settings unchanged.** On the public Saar page (any profile): 4 courts listed, none blocked on D1/D2 or today's walk-up date, no special-day closure, and prices as usual (peak BHD 14.000, off-peak BHD 12.000).
- [ ] Admin → **Pending clubs** still lists Sitra and Hamad Town. In **Users**, Noor, Ali, Fatima and Abbas are active.
- [ ] Booking **B** is still confirmed (Noor → **Bookings**).
- [ ] Noor has no booking on D1 or on the next walk-up date.
- [ ] Fatima's **Alerts** loads. Spare invite: add Fatima to booking B (**Bookings → B → invite**) if an invite is used up early.
- [ ] Reports: Abbas's **Reports** shows data. If it doesn't, press **Previous week** to reach the seeded weeks (seed plan b).

---

## A. Three-minute walk-up version

| Time | Who | Click path | Say |
|---|---|---|---|
| 0:00–1:00 | **Ziyad** | Profile N: on `/play`, type `Saar`, open **Saar Padel Club**. In the date strip pick the next W date, then a time tile, then **Court 1**. Stop at the bar "Court 1 · time · BHD price". | "Booking by WhatsApp means waiting and double-bookings. I built search and this club page. Every slot is 90 minutes, and the price comes from time bands the club sets." |
| 1:00–2:00 | **Abdulla** | **Continue** → **Who's playing?** → invite `fatima@padelhub.bh` → **Pay my share now** → **Confirm & pay** → card 4242 → **Locked in**. Then point at poster panel 05, "50 → 1". | "I built the booking. One database transaction writes the booking, the payment and the invite, and a unique index means a slot can only be sold once. Fifty requests at once gave exactly one booking." |
| 2:00–3:00 | **Hussain** | Profile F: **Alerts** shows "Noor invited you to play" (`83e06a7`). Don't accept it here. Switch to the Saar club page tab in Profile F: press **Tab** until focus reaches the time tiles, then use the **arrow keys** and **Home/End**; Tab into the courts and arrow across them (`13a0cac`). Then Profile X: **Admin → Pending clubs** (`1852f4d`) shows Sitra and Hamad Town with **Approve / Reject**. **Do not click.** | "I built this Alerts screen, so Fatima sees the invite as soon as it's sent. I also built this keyboard pattern: one tab stop per picker, and the arrow keys move; the 3D picker mode that highlights the court was Abdulla's backup. And I built the admin console: a new club stays pending until an admin approves it. It's a prototype with sample clubs and simulated payments; scan the QR to look around as a guest." |

Then take questions, each member answering on their own part. Use a new W date for each walk-up, and keep a tally of booking codes for clean-up.

---

## B. Full version (6 min demo + 3 min questions)

### 0:00–2:00 · Ziyad: find a court, then run a club

**Opening** (15 s):
> "Many padel clubs in Bahrain still take bookings by WhatsApp, phone or a paper sheet. PadelHub is a working prototype that puts many clubs on one website. Each of us will show what we built."

**Player side** (Profile N, about 40 s):
1. On `/play`, type `Saar` in search and show the governorate and indoor/outdoor filters.
   > "Search is by governorate, indoor or outdoor, and a keyword. The keyword is escaped and length-capped. We dropped 'near me' (decision D3)."
2. Open **Saar Padel Club** and pick **D1** in the date strip. Under "1 · Pick a time", tap a tile. Under "2 · Tap a court", tap **Court 1**. Show the **All courts** grid and the "Peak from … · BHD …" line.
   > "Slots are a fixed 90 minutes from the manager's first slot of the day, priced by time bands. I built this page and the search and availability API. The batched availability query behind the grid was Abdulla's backup work."
3. Leave the selection in place for Abdulla.

**Manager side** (Profile M, Abbas at Juffair Smash Arena, about 60 s):
4. **Today:** tap an **empty slot** on any court. The sheet "Add a walk-in or phone booking" opens. Enter a **Name**, keep **Source: Walk-in**, then **Add to schedule**.
   > "I built Today and walk-ins. Walk-ins hit the same unique index as app bookings, so the desk can't double-book. The extra fence that stops a walk-in racing a court block was Abdulla's backup in 1.1."
5. **Club → Profile:** open it in a second tab too.
   - In tab 1, add a word to **Address** and save.
   - In tab 2, change **Address** differently and save. Tab 2 shows the version-conflict sheet with the latest data.
   - Remove the added word.
   > "I wrote the versioning API and this conflict sheet. A save only applies if the version still matches; otherwise it's a 409 with the latest data. Abdulla's backup fix keeps your unsaved edits when the page refetches."
6. **Reports:** press **Previous week** if needed, then show occupancy and peak hours and tap **Export CSV**.
   > "I built this screen; the reports API was Abdulla's backup. And the whole site runs on my server: Docker Compose behind a Cloudflare Tunnel, so no web ports are open."

### 2:00–4:00 · Abdulla: book, pay, cancel

**Book** (Profile N, about 55 s):
1. Beforehand, in **Profile A** (Ali), open the **same D1 slot and court**, tap **Continue**, choose **Pay at the club** and wait.
2. Profile N: **Continue** → **Who's playing?** → in "+ Invite by username or email", add `fatima@padelhub.bh`. Point at **Cost split**.
3. **Pay my share now** → **Confirm & pay BHD …** → card `4242 4242 4242 4242`, any future date, any CVC → **Locked in**.
   > "One transaction writes the booking, the payment, the invite, the notifications and the audit entry. A declined card rolls all of it back."

**The slot is gone** (Profile A, about 20 s):
4. Press **Confirm booking · BHD …** in Ali's window. The slot-taken sheet appears with other open slots.
   > "This is what the second person sees. These requests were seconds apart, so it isn't a true race. The real test released 50 at once: 1 booking, 49 refused, no errors. It's honest about speed too: 95 % were answered within 1.1 s, which misses our 0.5 s goal." Show `concurrency.png`.

**Cancel with refund** (Profile N, about 25 s):
5. **Bookings** → booking **B** → **Cancel booking**. The sheet shows "free cancellation until 6 hours before" and the refund. Confirm, then show the toast "Cancelled. Slot released, waitlist notified." and the **Refunded** badge.

**Deploy** (about 15 s): show Deploy run `43768825517`.
> "When CI passes on main, a runner on Ziyad's server pulls the build, builds it and waits for the health check. All 6 deploys up to v1.1 were healthy, so the rollback step is scripted but has never actually fired."

### 4:00–6:00 · Hussain: the invited friend, keyboard access, admin, and close

**The invite** (Profile F, about 30 s):
1. **Alerts**: "Noor invited you to play" → **Accept** → **I'll pay at the club** → toast "Added to My bookings. Your share is BHD …".
   > "I built the notifications API and this Alerts screen. The email goes out only after the transaction commits. Accepting the invite runs Abdulla's invitation code."

**Keyboard access and 3D** (switch tab to the Saar club page in Profile F, about 30 s):
2. Press **Tab** until focus reaches the time tiles, then use the **arrow keys** and **Home/End**. Tab into the courts and arrow across them.
   > "I built this keyboard pattern, one tab stop per picker, and the 3D court model. The picker mode that highlights the court, and loading the 3D late for speed, were Abdulla's backup work. Our keyboard-only E2E test, which I wrote, books a court without a mouse."

**Admin** (Profile X, about 35 s):
3. **Audit log**: filter `booking.create`. Noor's booking from two minutes ago is there, and so is `booking.cancel` for B.
   > "The admin account is named Ziyad in the sample data, but I'm demoing it. I built the admin API and this console. The audit service it writes through was Abdulla's backup."
4. **Pending clubs**: Sitra and Hamad Town with **Approve / Reject**. **Do not click.**

**Close** (about 25 s): show the E2E results in `after-1.1-2026-11-16/tests/e2e/` (my AC1–2, AC9, AC11 and AC12 specs; 95/95 on 1.1 across 5 browsers).
> "To keep it running: Dependabot, a CI gate, hourly backups kept 7 days, and health-checked deploys. Still open: phone load time is 2.8 to 3.2 seconds against a 2.5-second goal, and tests with real users. Scan the QR to look around as a guest. Questions? Each of us takes the ones about our part."

### 6:00–9:00 · Questions: about 1 min per member (see the lists below)

---

## After the session: clean-up on production

- [ ] Cancel booking A (each D1 or D3 used) and every walk-up booking, using the tally.
- [ ] Cancel the walk-ins from Ziyad's demos: Today → the walk-in → status sheet → club cancel.
- [ ] Check Juffair Smash Arena's **Address** is back to its original text.
- [ ] Check that Sitra and Hamad Town are still pending, and that no review was removed.

---

## Fallback plan

| Failure | What to do |
|---|---|
| **Hotspot slow** | Switch to the second presenter's hotspot. Don't move to venue Wi-Fi: its shared IP shares the login limit. |
| **429 "Too many attempts"** | You shouldn't be logging in live; use the pre-logged-in profile. If a session was lost, wait 60 s. Never enter a wrong password more than twice: 5 in a row locks the account for 15 minutes. |
| **Something was changed by a visitor** (invite gone, club approved, Saar court blocked, user deactivated) | Use the spare invite, or a W date at another club, or skip the step and show its screenshot from `_shared/screenshots/`. Say what happened. |
| **Live site down** | Re-run the last green Deploy from GitHub Actions; it needs no inbound access. Ziyad can also SSH in: the server keeps **SSH** open for administration (hosting guide, setup A), and only the web ports are closed. Run `docker compose ps` and `docker compose logs --tail 50 app` in `/home/ziyad/padelhub-deploy/deploy`. Meanwhile, use the local stack. |
| **No internet** | Use the **local stack**, started before the session as in `docs/getting-started.md`: `docker compose up -d`, `python -m app.cli setup-db`, `seed --reset`, `pnpm dev` → `http://127.0.0.1:5173`. It has the same accounts and test card, with fresh seed dates. |
| **Laptop fails** | Walk the poster and show the screenshots and evidence PNGs on a phone. [[TODO-TEAM 3: record a screen video of version B on the live site after a full rehearsal; copy it to two phones and a USB stick]] |
| **Daily limit message** | Use the next unused date, or switch to the spare booker `yousif@`. |

---

## Evidence to show when asked

| Evidence | Where | Who explains it |
|---|---|---|
| CI on every PR | GitHub → Actions → CI **`43768490197`** on `2846050`: Backend, Frontend, Production image + smoke test, Secret scan. E2E is run by hand (P-30). | Abdulla |
| Auto-deploy | Actions → Deploy, at v1.1 (16 Nov): **6 runs, all green**. `42986489184` and `42988784116` (`e17f816`, 11 Nov), `43758665194` (`94f39f2`, 15 Nov), **`43768825517`** (`2846050`, 16 Nov, 35 s: the release 1.1 app code, still live), then `43774689124` (`21242cc`) and `43775127293` (`5f292b0`, tag `v1.1`), which only added docs. The rollback step has never been triggered. | Abdulla |
| Version control | At v1.1 (16 Nov), **8 PRs** merged (**#1, #8–#14**), all with 0 reviews. Build phases P0–P8 were merged locally and reached GitHub in PR #1 (about 100 commits). Tags `v1.0` and `v1.1` (`5f292b0`, 16 Nov). Release 1.1 app code is `2846050` (PR #12); PRs #13 and #14 added the deliverables. Ownership: `docs/commit-ownership.md`. | Abdulla |
| Backend tests | 247 passed on 1.1 (16 Nov) | Each presenter for their own test files |
| Frontend tests | 129 passed on 1.1 (16 Nov); live: `cd frontend && pnpm vitest run` (~25 s) | Hussain |
| E2E | `_shared/evidence/after-1.1-2026-11-16/tests/e2e/`: on 1.1 (`2846050`, 16 Nov), 19 tests × 5 projects (Chromium desktop and mobile, Firefox, WebKit iPhone, Microsoft Edge) = 95/95. Be open about it: on the first pass Firefox lost one test to a browser tab crash during the axe scan of /play; the re-run passed 19/19 (EVIDENCE.md N-07). | Hussain (AC1–2, 9, 11, 12), Ziyad (AC10), Abdulla (AC3–8, backup) |
| Concurrency | `concurrency.png`: 1 × 201, 49 × 409; 95 % within 1,134 ms, which misses the 0.5 s goal. The race pytest `f1f91cd` is Abdulla's backup. | Abdulla |
| k6 | `backend/load/README.md`: browsing load with 50 users, 95 % within 112 ms, 0 % errors; race 1 created and 49 refused (local, 8 Nov) | Ziyad |
| Lighthouse / axe / W3C | `after-1.1-2026-11-16/`. Lighthouse speed /100, phone/desktop: home 93/100, login 91/100, club 91/99, Play 92/100. Lighthouse accessibility 100. axe 0 violations on 16 runs (8 page states × 2 viewports). W3C HTML 0 errors on 7 public pages (8 states: /play both empty and with club cards); logged-in pages weren't W3C-checked. | Hussain |
| Backup drill | Hussain's 8 Nov drill: `docs/evidence/restore-drill.md`. The 16 Nov encrypted, one-collection drill (`after-fixes-2026-11-15/backup/`) used Abdulla's backup commits `781c8cf` and `90a5ce7`. | Hussain (scripts), Abdulla (encryption) |
| Security headers | `curl -sI https://padelhub.devziyad.top` | Abdulla |

---

## Likely questions, with crisp answers

### Ziyad (search, availability, pricing, manager tools, k6, hosting)

- **How are slots made?** Fixed 90-minute slots from the manager's first slot of each day; a business day can cross midnight. Times are stored in UTC and shown in Bahrain time.
- **How is the price worked out?** Time bands per slot: club bands, then court overrides, then special days (D5). I wrote the pricing service; the pricing *editor* screen was Abdulla's backup.
- **Is availability fast?** The day query uses the `club_day` index, and `explain()` shows an index scan in 1 ms with no collection scan. The batched matrix aggregation (`c0a4240`) was Abdulla's backup in my area.
- **Why no "near me"?** D3: governorate plus keyword fits Bahrain.
- **Two managers edit at once?** The update filters on `{_id, version}`. A stale save gets 409 `VERSION_CONFLICT` with the latest settings. I wrote this API and the conflict sheet.
- **Can a manager see another club's data?** No. The manager's club is re-read from the database on every request; another club's booking returns 404. My privacy test proves phone numbers only reach the club that was booked, and admins.
- **k6 results?** Race: 1 created, 49 refused. Browsing load: 50 virtual users, 95 % within 112 ms, 0 % errors. Both ran locally on 8 Nov, with the rate limit off so it measured the database, not the limiter.
- **Where does it run?** On my Linux server: Docker Compose, with Cloudflare Tunnel for visitors and the GitHub runner for deploys. MongoDB has no published port. Only SSH is open, for administration.
- **Why fewer commits than Abdulla?** The log counts commits, not effort, and the server work isn't in commits. To be accurate: Abdulla made **six** backup commits in my area: the availability matrix, the booking-race pytest, the reports API, the hours and pricing editors, keeping unsaved settings edits, and the walk-in fence.

### Abdulla (booking transaction, payments, waitlist, DevOps)

- **How do you stop double booking?** A unique *partial* index on `{courtId, slotStart}` for confirmed bookings, with the insert inside a majority-concern transaction. A duplicate becomes 409 `SLOT_TAKEN` with alternatives.
- **Why partial?** So a cancelled booking doesn't block the slot. The API also refuses any slot that has already started.
- **Is it fast under the race?** Correct but not fast: 95 % of the 50 racing requests were answered within 1.1 s, against our 0.5 s goal. The losers compute alternatives after the clash, and that's the cost. Browsing load is 112 ms (Ziyad's k6).
- **Card declined halfway?** The whole transaction aborts, so nothing is left behind.
- **Money?** BHD with 3 decimals, stored as Decimal128; shares are integer fils; payments are an append-only ledger.
- **Why a simulated card?** D1: it shows a real payment flow and the rollback without real money.
- **Why self-host instead of Vercel, Render and Atlas?** T17: one platform we control, with no third-party accounts. The cost is that we run backups ourselves and get no preview site per PR.
- **Has rollback ever fired?** No. All 6 deploy runs up to v1.1 (16 Nov) were healthy. The steps are in `deploy.yml` (retag the previous image, then `up --no-build`), but they've never been triggered; a deliberate failure test is a next step.
- **Version control?** 8 merged PRs at v1.1 (16 Nov), all with 0 reviews; phases P0–P8 were merged locally first. That's our main process lesson.
- **Why so many of the commits?** At v1.1 (16 Nov): 59 owned, 25 backup (19 in Hussain's area, 6 in Ziyad's) and 42 shared (spec, CI, merges, docs). Every backup row is labelled in the log.

### Hussain (auth API, alerts, reviews, admin, 3D court, keyboard access, E2E, backup scripts)

- **What did you build in login?** Register, login, refresh sessions, email verification and password reset (`9b303da`), plus the client's silent refresh (`3b43f30`, `49a0d75`).
  - Abdulla added lockout, refresh-reuse detection and the auth rate limits as backup (`f248ff5`).
  - The password policy and checklist are Abdulla's own commit (`ab056ef`).
- **Why not keep the token in localStorage?** Any script on the page can read localStorage. The access token is short-lived and kept in memory; the refresh token is an HttpOnly cookie.
- **NoSQL injection?** My middleware (`cf2e69a`) rejects JSON keys that start with `$` or contain `.`, with a 422, before routing.
- **Notifications?** Stored in-app; the email goes out after the transaction commits; users can switch email off; WhatsApp sharing uses `wa.me` links.
- **Reviews?** Only after a completed game, once per player per booking (unique index → 409); reported reviews go to the admin queue.
- **Accessibility, exactly?**
  - **Mine:** the a11y fixes, including the keyboard pickers (`13a0cac`); the keyboard-only test and axe sweep (`e686af4`); the W3C fixes (`511f3f4`).
  - **Abdulla's backup (`eeb1474`, 1.1):** the WCAG 2.5.3 label fix, and adding `wcag21a` and `wcag22aa` to the sweep.
  - **Results now:** Lighthouse accessibility 100; axe 0 violations on 16 live runs; W3C 0 errors on 7 public pages (8 states).
- **Were the 3D pages slow on phones?** Yes.
  - **Mine:** the light tier for phones (`5763b57`).
  - **Abdulla's backup (`eeb1474`):** loading 3D after the page settles. That took home-on-phone speed from 53 to 88; the 1.1 fixes then took it to 93.
  - **Still open:** phone LCP is 2.8–3.2 s.
- **Backups?** I wrote `backup.sh`, `restore.sh` and the 8 Nov drill (`8d3aee9`): checksum, restore into a separate database, count comparison, and a tampered archive rejected. Abdulla added encryption (`781c8cf`), one-collection restore (`90a5ce7`) and the ledger integrity check (`24206fc`) as backup. A drill on the live server is still to do.
- **E2E?** 19 Playwright tests × 5 browser projects incl. Edge = 95/95. My specs are AC1–2, AC9, AC11 and AC12. They run by hand in CI because a run took about 25 minutes (P-30).
- **Does a reload keep me logged in?** Yes. On reload, the client calls refresh once (single-flight) and gets a new access token from the cookie. I can show it live if asked.

### Questions for anyone

- **How is this different from Playtomic?**
  - Playtomic is a strong global platform, with many clubs and split payments; our SRS (§1.2) compared it.
  - Its gap for small Bahraini clubs is that it's international and built around its own app, so clubs and players have to move their WhatsApp habits onto it.
  - PadelHub is a browser site aimed at those clubs: WhatsApp share links, shares in BHD to the fils, governorate search, and special schedules for Ramadan and holidays.
  - We don't claim to beat Playtomic. As a course prototype, we show a database-level guarantee against double booking and a WhatsApp-first flow.
- **How did the team work?**
  - Spec and decision log first, then 8 build phases, one owner per area, CI on every PR.
  - Honest lessons: the work was uneven (126 / 38 / 21 commits at v1.1, 16 Nov), and our 8 PRs to v1.1 had no reviews.
- **What didn't go to plan?**
  - Phone LCP is 2.8–3.2 s against a 2.5 s goal.
  - Race latency is 1.1 s against a 0.5 s goal.
  - Usability sessions haven't run yet.
  - Rollback has never been triggered.
  - Backups are kept on the same server.
  - There's no uptime monitor.

---

## Update checklist

- [ ] Re-run Lighthouse, axe and W3C on the live site within 48 h of the session, and update poster panel 05 if anything moved.
- [ ] Rebuild the PDF and run `node docs/deliverables/485-poster/check-poster.mjs`. It must print `OK` and `PDF pages: 1`.
