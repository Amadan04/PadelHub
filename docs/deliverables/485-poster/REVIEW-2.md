# COSC 485 Demo & Poster: second grader review

Reviewed on 16 Nov 2026 (about 01:40–02:40, UTC+3).

**What I reviewed**
- `COSC485-Poster-PadelHub.pdf`: 1 page, 594 × 841 mm. I rendered it with PyMuPDF, looked at the whole page and at each panel up to 300 dpi, listed the font sizes, and decoded the QR code with jsQR.
- `poster.html`, `DEMO-SCRIPT.md` and `one-minute-pitch.md`, all from the working tree.

**What I graded against**
- The brief `COSC485_001_Fall2026_FinalProject_V2.docx`, extracted with zipfile: the "Demo and Poster Presentation" deliverable, its requirements, the Evaluation Notes and the rubric.
- `rubrics.md` §D.

**Ground truth I checked against**
- `_shared/EVIDENCE.md`, mainly "Re-run after 1.1 (16 Nov)", and `_shared/FACTS.md`.
- `docs/commit-ownership.md`, parsed row by row.
- `main` at **2846050** (Merge PR #12), which is the commit that is live now.
- GitHub through `gh`: the runs, the PRs and their reviews.
- The live site, public pages only. I never logged in. I fetched `/api/v1/health`, the headers, `/api/v1/clubs` and the live JS bundles.

**What I re-ran myself**
- Frontend Vitest: **30 files, 129 passed**.
- `pytest --collect-only`: **247 tests**. A parallel run wrote `after-1.1-2026-11-16/tests/backend-pytest.txt` with **247 passed in 103 s, coverage 89.02 %**.
- `route_policies.py`: **94 routes, 0 without a policy**.

---

## 1. Scores

| Criterion | CLO | Score | Justification against the level descriptors |
|---|---|---|---|
| Implementation, Testing and Deployment | A2 | **4 / 5** | **Meets most of level 5:** the app is fully deployed and working (health `ok`, 1.1 live from Deploy run 43768825517 on 2846050). It uses industry-standard tools (React/Vite, FastAPI, MongoDB 8, Docker, GitHub Actions, Cloudflare Tunnel). The testing evidence is broad: 247 pytest, 129 Vitest, 95 Playwright runs on 5 browsers, Lighthouse, axe, W3C, a 50-request race and k6.<br><br>**Below 5 because of "minor gaps in test coverage, deployment or version control" (level 4):**<br>- One poster statistic is mislabelled (issue F1).<br>- The E2E result (95/95) is for 94f39f2, not the live code. E2E is skipped in CI.<br>- Version control is thin: all 6 merged PRs have **0 reviews**, PR #1 carried every build phase, and there is no `v1.1` tag although the code is meant to be submitted from `v1.1`.<br>- Production exposes one-click **Admin** and **Club manager** logins to anyone who scans the QR code (D1). A grader who tries the site sees this as an ops and security weakness.<br>- Mobile LCP of 2.8–3.2 s misses the team's own 2.5 s target. The poster says so honestly. |
| Poster Design and Content Delivery | B3 | **4 / 5** | **Strengths:**<br>- The poster is visually strong and well structured: 150 pt title, 42 pt numbered headings, nothing under 24 pt, and a consistent palette.<br>- It reads in a clear problem → users → solution → build → outcomes → challenges → team order.<br>- The QR code works, about 670 words is concise for A1, and the "prototype" disclaimer is honest.<br><br>**Below 5 ("minor lapses in engagement, organization, or formatting"):**<br>- The outcomes table never names **Lighthouse** and has no scale. The brief names Lighthouse explicitly.<br>- Two outcome numbers are mislabelled or under-scoped (F1, F2).<br>- The four screenshots can't be read beyond about 40 cm.<br>- Panels 04 and 05 carry jargon a non-technical visitor can't decode ("one origin", "p95", "k6", "image", "Desk").<br>- There is no "what we learned" or collaboration reflection, although the brief asks for both.<br>- The competitive claim isn't backed up and is contestable (Playtomic). |
| Challenge Explanation | B1 | **4 / 5** | **Strengths:** six real challenges, each with cause → fix → proof. That is better than most posters, and one challenge (phone load time) is openly left open.<br><br>**Below 5 ("thorough, with insight"):**<br>- One "proved" chip overstates its proof: rollback has never fired (F5).<br>- The MongoDB 8 challenge has no root cause (a kernel incompatibility, SERVER-121912). Without it, "CI uses Mongo 7" reads like a workaround.<br>- No challenge states a trade-off or lesson, for example "PR #1 carried 100 commits with no review, so we now…".<br>- In the demo, Hussain would explain the 3D-performance fix, but that fix is Abdulla's backup commit `eeb1474`. |
| Team / Individual Contribution | C1 | **4 / 5** (at real risk of 3) | **Strengths:**<br>- Talk time is balanced (2 / 2 / 2 min).<br>- Each member has their own demo slice, and the ownership log is public and transparent.<br>- The commit snapshot on the poster is arithmetically correct (59 + 25 + 38 + 38 + 21 = 181).<br><br>**Not 5, and at risk of 3:**<br>- The demo script still has members presenting Abdulla's backup work as their own, without saying so (section 5, D2–D4). That breaks the brief's "Each member demonstrates his/her own feature".<br>- One script answer has a wrong backup count ("two parts of my area"; it is 6).<br>- The poster shows a 122 / 38 / 21 split with no reflection to put it in context. The brief asks to "reflect on how the team collaborated".<br>- GitHub shows 0 PR reviews. |

**Estimated mark as it stands:** 16 / 20, which is 80 % of this deliverable. Every item below can be fixed before the session (weeks 13–14, 7–20 Dec).

---

## 2. Missing required content (brief: "Demo and Poster Presentation Requirements")

| # | Required by the brief | Status on the poster | Fix |
|---|---|---|---|
| M1 | "Lighthouse performance reports, W3C validation, and accessibility checks (WAVE/axe)" | axe and W3C are named. **Lighthouse is never named.** The table header is just "Speed / Phone / Desk", with no "/100", so a grader can't tell what was measured. | Retitle it **"Lighthouse performance (/100), live site"**, use "Desktop" instead of "Desk", and write "Lighthouse accessibility: 100". |
| M2 | "Present evidence of … unit or end-to-end tests (Jest, Cypress, Playwright)" | "browser runs pass" never names Playwright. | Write "**Playwright** E2E: 95/95 (19 tests × 5 browsers incl. Edge)". |
| M3 | "managed with version control (e.g. Git/GitHub)", and "Walk through how the application was … version-controlled" | It has only "Branch per build phase, then a pull request" in panel 04. There is no GitHub link, PR count or CI run. Also, the phases P0–P8 were merged locally and only PR #1 went to GitHub (see F7). | Add one line, for example "GitHub: 12 PRs, 6 merged (0 reviewed), CI on every PR, 4/4 deploys green". If the repo is public, add a small second QR code to it. |
| M4 | "reflect on how the team collaborated" | The "How we worked" line describes the process, not a reflection. | Add one honest lesson, for example "Lesson: smaller PRs with a teammate review; PR #1 carried 100 commits." This also lifts C1. |
| M5 | "summarizes … key findings" (rubric B3) | The outcomes are numbers only. There is no finding about users or the problem (usability sessions not run yet), and no "what we learned". | Add one "Findings" line to panel 05, for example "Correctness has to live in the database, not the app (race test). 3D costs phones 40 Lighthouse points unless it is deferred." |
| M6 | "Explain the technologies used and the reasons" | Panel 04 gives reasons for 4 boxes, but **Docker, GitHub Actions, TypeScript/Vite/Tailwind and three.js are not named** on the poster. Docker appears only in the team panel. | Add a one-line stack strip under the panel 04 title: "React 18 · TypeScript · Vite · Tailwind · three.js · FastAPI (Python 3.12) · MongoDB 8 · Docker · GitHub Actions". |
| M7 | Evidence of the problem (B3 "findings", and the proposal's novelty) | "Many padel clubs in Bahrain still take bookings by WhatsApp…" has no source. Competitors aren't named, and the "Unlike one-club or install-first apps" line is contestable: Playtomic is multi-club and has web booking and split payment. | Name the competitor and the real difference, for example "Unlike Playtomic: Bahrain-only, no install, WhatsApp-native invites, split to the fils, governorate search", or soften the claim. Add the "How is this different from Playtomic?" answer to the Q&A (it is missing). |

The poster does cover these requirements:
- problem, users and value;
- methodology (spec → phases → decision log → CI gate);
- deployment and maintenance (the "Upkeep" line);
- challenges;
- per-member demo labels;
- a working QR code that decodes to `https://padelhub.devziyad.top`.

---

## 3. Factual errors and overstated claims

Each claim was verified against the code on main 2846050, EVIDENCE.md, the ownership log, GitHub and the live site.

| # | Where | Claim | Truth | Severity |
|---|---|---|---|---|
| F1 | Poster panel 05, "50 → 1" tile | "1 gets it · **k6 p95 112 ms**" | 112 ms is the p95 of the **k6 read-load test** (50 VUs browsing, local, 8 Nov). It is **not** the race. The race's p95 is **1,134 ms** (C1 re-run, `after-fixes/concurrency.txt`), which is **above** the 500 ms target (P-12, still open). Putting 112 ms under "tap one court at once" suggests the race was fast. A technical grader who reads the DEMO-SCRIPT evidence table will see both numbers. | **High**: it reads as cherry-picking |
| F2 | Poster panel 05 | "**W3C: 0 errors, all pages**" | Only the **8 public, logged-out documents** were validated. No logged-in page (booking, manager, admin) was W3C-checked, and the CSS validator reports 60 errors (modern CSS it doesn't know). | Medium. Write "W3C HTML: 0 errors on all 8 public pages". |
| F3 | Poster panel 05 subtitle | "Automated tests, plus audits of the live site (16 Nov)" | The live audits are 16 Nov on 2846050. The 247 pytest result is also 16 Nov. But the **95/95 E2E ran on 15 Nov on 94f39f2**, before 1.1 changed `Play.tsx`, `FreeNow.tsx` and the club settings page, and CI on 2846050 skipped E2E. | Medium. Either re-run E2E on 2846050 (best) or label it "E2E 15 Nov". |
| F4 | Poster panel 05, "Still open" | "phone load time **just above** 2.5 s" | Mobile LCP is 2.8–3.2 s, up to 28 % over. "Just above" plays it down. | Low. Write "phone LCP 2.8–3.2 s vs 2.5 s target". |
| F5 | Poster challenge 2 | "failed health check rolls back · **proved:** deploys green on main" | All 4 deploy runs succeeded, so the rollback step has **never run**. The chip proves auto-deploy, not rollback. | Low–medium. Write "proved: 4/4 deploys green; rollback scripted, not yet triggered", or show a staged rollback test. |
| F6 | Poster panel 03, "For clubs" | "cancelled slots **refilled** from the waitlist" | The waitlist is **notified**. Whoever books first gets the slot, and nothing is refilled automatically (`cancellation.py`, notify only). The pitch says it correctly ("the waitlist gets an alert"). | Low. Write "waitlist alerted when a slot frees up". |
| F7 | Poster panel 04, "Delivery" | "Branch per build phase, then a pull request" | Phases P0–P8 were merged **locally** ("Merge P0…P8" merge commits). Only one PR (#1, about 100 commits) went to GitHub for all of them. Every PR (#1, #8–#12) has **0 reviews**. | Medium (VCS honesty). Write "Branch per build phase · PRs into main with CI". |
| F8 | DEMO-SCRIPT l.89, l.209–210, l.153–154 | "CI run `43758339612` and Deploy run `43758665194` (both on `94f39f2`, **the live commit**)"; "This deploy, of the commit that's live now, took about a minute" | **Stale.** The live commit is **2846050**: CI **43768490197**, Deploy **43768825517**, and the deploy job took **35 s**. Line 283 of the same file already says "live merge `2846050`", so the file contradicts itself. | **High.** A grader who opens the run will see a different SHA from the live one. |
| F9 | DEMO-SCRIPT l.247 | "Has rollback ever fired? … **both** deploy runs were healthy" | There are **4** deploy runs, all successful. | Low |
| F10 | DEMO-SCRIPT l.211 | "PRs #1, #8, #9, #10 merged, tag `v1.0`" | #11 and #12 are also merged. There is still **no `v1.1` tag**, although `docs/01-deadlines.md` says the code is submitted from `v1.1`. | Medium (VCS) |
| F11 | DEMO-SCRIPT l.236 (Ziyad) | "Abdulla's 25 backup commits include **two parts of my area**, the pricing editor and the reports API" | The log has **6** backup commits in Ziyad's area: `c0a4240` availability matrix, `f1f91cd` booking-race pytest, `3229eb0` reports API, `ec52c1f` hours/pricing UI, `2bfe099` settings keep unsaved edits, `0d1d72a` walk-in fence. A grader holding the log will catch this. | **High** for C1 |
| F12 | DEMO-SCRIPT l.26, "Does not claim" column for Hussain | lists `ab056ef` as "built by Abdulla as backup" | The log marks `ab056ef` as Abdulla **owned** (team-testing fixes), not backup. | Low |
| F13 | DEMO-SCRIPT l.258 (Hussain) | "axe finds 0 violations on 7 live pages at 2 viewports" | The 1.1 run covered **8 page states × 2 = 16 runs** (with /play with cards). The poster's own source is the 16-run file. | Low |
| F14 | DEMO-SCRIPT l.218 | Backup drill evidence → `evidence/backup/1-before.png … 6-integrity.png` | That is the **8/15 Nov local, unencrypted** drill. The 16 Nov encrypted drill that Hussain describes (l.260) is in `after-fixes-2026-11-15/backup/`. The two disagree (176 vs 157 bookings). | Low |
| F15 | EVIDENCE.md (source for the poster) | — | The manifest still says **241 / 125** tests. It doesn't yet cite the 247 / 129 now on the poster. The 247 artifact appeared during this review, and no 129 artifact is saved. | Medium. A grader cross-checking finds an unsupported number. Save `frontend-vitest.txt` for 129 and add both to the "after 1.1" section. |

**Verified correct:**
- 247 backend tests pass (collection plus the run log); 129 frontend tests pass (my run).
- 19 × 5 = 95 E2E runs, Edge included.
- Lighthouse 93/100, 91/100, 91/99, 92/100 (the medians in `after-1.1/lighthouse`), with Accessibility 100.
- axe 0 violations (16 runs); W3C 0 errors on the public pages.
- 50 → 1 × 201 and 49 × 409; MongoDB 7 in CI (`ci.yml:20`); 8.0.34 locally.
- Mobile performance 53 → 93; hourly backups kept for 7 days (`backup-loop.sh`); 94 routes deny-by-default.
- Commits 59 / 25 / 38 / 38 / 21 = 181.
- Student IDs match FACTS.md.
- In the pitch, the word counts are 136 / 138, and "React 18" and "MongoDB 8" are correct.

---

## 4. Design and readability at about 1.5 m

| # | Issue | Fix |
|---|---|---|
| R1 | **The screenshots can't be read.** The phone frames are 54 × 104 mm and show a 390 px screen, so UI text inside them is about 1–1.5 mm tall. The desktop frame is 178 mm wide and shows 1440 px. Screens 3 (cost split) and 4 (booking code) are the money shots, and at 1.5 m they are just shapes. | Crop each one to the single element that matters: the "Cost split 4.000 / 4.000 / 4.000" block, and the "Locked in · PH-8PN7 · Share to WhatsApp" ticket. Show them at least 2× larger, or add a 24 pt callout label onto each screen. Panel 03 has room: the value column can narrow. |
| R2 | The **outcomes table is unlabelled** ("Speed / Phone / Desk"): no tool, no scale, and an abbreviation. | See M1. |
| R3 | **Jargon** in panels 04 and 05 that a non-technical visitor can't decode: "one origin, safe login cookie", "FastAPI + site, one image", "k6 p95", "pytest, real MongoDB", "Desk". The brief requires communication "in terms each audience understands". | Lead each box with the plain benefit and leave the term second, for example "**Login stays private** (site and API on one address)". Drop "p95" from the 50 → 1 tile. |
| R4 | **Text density** in panel 06: 6 cards of about 30 words each, all at the same 24 pt, plus the 24 pt mono proof chips. At 1.5 m it reads as a block. | Make each problem line 28 pt bold. Cut each solution to 15 words or fewer. Keep the proof chips; they are the best device on the poster. |
| R5 | **Redundancy**: the "Delivery" column in panel 04 (runner → health check → rollback) repeats challenge 2 almost word for word. | Use the Delivery column for the evidence instead (CI run, 4/4 deploys green, PR count), which fills M3. |
| R6 | **Weight is top-heavy.** All the imagery is in panel 03. Panels 06 and 07 (the lower 40 %) are text only, and about 18 mm of empty band sits under panel 07. | Add a small visual to panel 06, for example a 3-icon race diagram (50 requests → index → 1 booking) for the headline challenge. Or move the team panel's demo pills into a photo strip with the members' faces, which also helps visitors find who to ask. |
| R7 | **No institutional or academic markers.** There is no AUBH logo, no instructor name and no repo link. | Add the AUBH logo top-left, "Instructor: …" in the kicker, and a repo QR or URL in the footer. |
| R8 | Minor: "50 → 1 · tap one court at once" is ungrammatical. | "50 players tap the same court at once → 1 booking". |

**No issues found with:**
- Type sizes: the minimum span size in the PDF is 24.0 pt, and headings are 42 pt.
- Contrast: lime and blue-grey on navy, and muted grey (#4a5668) on white, are all well above 4.5 : 1.
- The QR code: 78 mm, high contrast, and it decodes.
- Image resolution: the screenshots are embedded at about 360 dpi.
- Page fit: 1 page, and the fonts are embedded.

---

## 5. Demo-script risks

### D1. Critical: anyone who scans the QR code gets one-click Admin and Club manager on production, mid-demo

The live login chunk `/assets/AuthPage-IkKB5IdX.js` contains:
- "jump in as a demo";
- `ziyad@padelhub.bh`, `mariam@saarpadel.bh`, `hussain@padelhub.bh`;
- the password `PadelHub2026`.

The cause is `VITE_DEMO_MODE=true` in `deploy/.env` and in the `Dockerfile` default.

The script's safeguards don't cover the real risks:

- **A visitor on "Admin"** can deactivate Noor, Fatima or Abbas, approve Sitra or Hamad Town, or remove reviews, at any moment during the 2 h session. The T-10 check runs once, before the session starts.
- **A visitor on "Club manager"** (Mariam, **Saar Padel Club**) can block Court 1, close Saar on a special day, or change its prices. Noor books at **Saar** in every walk-up and in booking A. No check covers Saar's settings.
- **Every seeded account shares `PadelHub2026`**, and that password ships in the public JS bundle. "Presenter accounts are not behind demo buttons" is therefore not real protection: noor@, fatima@ and abbas@ follow the same visible pattern.
- **Graders will notice it.** A grader who scans the code sees one-click admin on a production site (A2).

**Fix:**
- Rebuild production with `VITE_DEMO_MODE=false`, or keep only the Player button, before the session. Resolve the `[[TODO-TEAM]]` item at l.52.
- Change the presenter accounts' passwords on production to a non-public value.
- Add "Saar: Court 1 not blocked, no special day on D1/W dates, prices unchanged" to the T-10 check.

### D2. High: Hussain presents Abdulla's backup work as his own (C1, "each member demonstrates his/her own feature")

- **3D performance.** l.259: "Now 3D loads after the page settles, with a smaller first bundle (`eeb1474`)". `eeb1474` is **Abdulla, backup**. The same commit made the WCAG 2.5.3 label fix and added `wcag21a`/`wcag22aa` to the sweep, which Hussain also describes as "we fixed…" (l.258, l.166).
- **Backup drill.** l.172 and l.260: "my `restore.sh` on an encrypted backup … restored the dropped `reviews` collection". Encryption (`781c8cf`), one-collection restore (`90a5ce7`), the encrypted hourly backup workflow and the ledger integrity check (`24206fc`) are all **Abdulla, backup**. Hussain owns the original `backup.sh`/`restore.sh` and the drill (`8d3aee9`), which is the 8 Nov unencrypted drill.
- **3D picker.** l.165–166: "the 3D court highlights the choice … I built the 3D court". The picker and celebrate modes (`4095970`) and the CourtCanvas lazy-load and fallback layer (`942976e`, `40c111e`) are **Abdulla, backup**. Hussain owns the court (`3860719`), CourtScene (`a74badd`) and the keyboard pattern (`13a0cac`).

**Fix:**
- Add `eeb1474`, `781c8cf`, `90a5ce7`, `24206fc`, `4095970` and `942976e` to Hussain's "Does not claim" column.
- Reword l.259 to "Abdulla's backup commit `eeb1474` deferred the 3D…; my part was the light tier for phones (`5763b57`) and the W3C fixes (`511f3f4`)".
- Reword the backup answer to "I wrote the scripts and the 8 Nov drill; Abdulla added encryption and single-collection restore".

### D3. High: Ziyad's slice includes undisclosed backup work

- l.126 and l.229: the availability grid and "the availability query" use the batched availability matrix (`c0a4240`, **Abdulla, backup**).
- l.130–131: walk-ins. The 1.1 fence that stops walk-in write skew is `0d1d72a`, **Abdulla, backup**.
- l.132: the two-tab conflict demo runs through the 1.1 "keep unsaved edits when the data refetches" fix (`2bfe099`, **Abdulla, backup**).
- l.236: the "two parts of my area" count is wrong (F11).

**Fix:** add these three commits to Ziyad's "Does not claim" column, correct l.236 to "six backup commits in my area", and say one sentence about each one live.

### D4. Medium: the "Who demos what" table doesn't list all of Abdulla's backup work

The table claims to be complete ("All IDs are from `docs/commit-ownership.md`"), but the "Does not claim" column has 6 of 25 backup commits. A grader cross-checking will find the gaps above.

**Fix:** generate the column from the log: every `backup` row grouped by its "Backup for X" area.

### D5. High: stale evidence IDs

The CI and Deploy runs to open, and the "the commit that's live now" line, point to 94f39f2 (F8). Opening run 43758665194 in front of a grader shows a SHA that isn't live.

**Fix:** use CI **43768490197** and Deploy **43768825517**, both on 2846050 (deploy job 35 s). Re-check on the day.

### D6. Medium: the seed data will have aged by 7–20 Dec

The seed places everything relative to *the day it was run* (`seed.py:3`, `local_today()`), and the script forbids re-seeding production. By the session:
- Abbas's **Reports** "this week" (l.134) and **Today** grid at Juffair will probably be empty or zero, because the seed only built a Today grid for Saar.
- "Show occupancy, no-show rate, revenue and peak hours" then shows nothing.

**Fix:**
- In the T-10 check, open Reports and pick the seeded week with the week selector, or point at the screenshot.
- Or make a few bookings and walk-ins at Juffair at T-60.
- Add both to the checklist.

### D7. Medium: the walk-in click path doesn't match the UI

l.130: "Tap **Walk-in**, enter a name, pick a free slot". The Today page has no "Walk-in" button. The flow is *tap an empty slot* ("tap an empty slot for a walk-in", `TodayPage.tsx:287`) → WalkInSheet → choose source "Walk-in" → name → save.

**Fix:** rewrite the step in the UI's order.

### D8. Medium: the date plan breaks if Version B runs twice or there are many walk-ups

- `bookingHorizonDays: 14` (`seed.py:295`) caps the walk-up dates at D+14, so there are at most 12 walk-ups (W1 = D+3 to W12 = D+14).
- The rehearsal dates "R = D+10 or later" collide with W8 and later.
- If a second grader asks for Version B, Noor's D1 already has booking A. A second B gives 2 bookings on D1, and a third run fails with the daily limit.

**Fix:**
- Rehearse only in the week before the session, and cancel those bookings.
- Give each Version B run its own date pair (D1/D2, then D5/D6 …).
- Keep the tally sheet.

### D9. Medium: Hussain's Version B segment is over-full

It has 35 + 25 + 30 + 10 + 20 s = **120 s with zero switching time** across 3 browser profiles (F → club page → X), plus the close. The 1-minute walk-up segments are also tight: Abdulla has invite + card entry + evidence in 60 s.

**Fix:**
- Move the "reload, still logged in" step into the Q&A list.
- Cut the evidence step to one image.
- The rehearsal TODO at l.200 (screen video) is still open: do it.

### D10. Low: login limit at T-60

There are 5 profiles to log in on one hotspot IP, and `AUTH_LIMIT = "5/minute;20/hour"` (`ratelimit.py:18`) allows exactly 5 a minute. One typo means a 60 s 429.

**Fix:** log in one profile every 15 s, and log the admin in last.

### D11. Low: the fallback contradicts "no open ports"

"Ziyad: SSH in" (l.198) sits next to the poster's "no open ports" claim. If SSH goes through the tunnel or a LAN, say so. Otherwise a grader will ask.

### D12. Low: three `[[TODO-TEAM]]` items are still open

Demo buttons (l.52), confirm the production seed (l.55), backup video (l.200). Each is a single point of failure on the day.

### D13. Low: no prepared answer to the most likely question

There is no answer for "How is this different from Playtomic?". See M7.

**Verified OK:**
- Every UI string in the click paths exists in `frontend/src`: "Pay my share now", "Pay the full court now", "Pay at the club", "Confirm & pay", "Confirm booking · BHD", "+ Invite by username or email", "Cost split", "Locked in", "Share to WhatsApp", "Add to calendar", "Pick a time", "Tap a court", "All courts", "Peak from … · BHD …" (server `peak_text`), "I'll pay at the club", "Added to My bookings. Your share is BHD …", "Cancelled. Slot released, waitlist notified.", "Free cancellation until 6 hours before", "Refunded", "Pending clubs", "Audit log", "Export CSV".
- The seed matches: noor, ali, fatima and abbas@juffairsmash.bh exist; the single admin is ziyad@; Sitra and Hamad Town are pending; one Juffair review is reported.
- The code references are correct: `cancellationDeadlineHours: 6` (`seed.py:294`), `DAILY_LIMIT = 2` (`bookings.py:27`), `refund_all` (`cancellation.py:142`), `AUTH_LIMIT` 5/min and 20/h, and the `booking.create`/`booking.cancel` audit actions.
- The invite-accept sheet only offers "I'll pay at the club" in share-card mode, and that is the mode the script uses.
- Every evidence PNG the script opens exists.

---

## 6. Fixes in order of impact, and what still holds each criterion below 5

| Priority | Fix | Lifts | Effort |
|---|---|---|---|
| 1 | Turn off the Admin and Club manager demo buttons on production (`VITE_DEMO_MODE=false` or Player only). Change the presenter passwords. Add a Saar-settings line to T-10 (D1). | A2, demo safety | 20 min plus a deploy |
| 2 | Fix the ownership attributions in the DEMO-SCRIPT: Hussain's `eeb1474`, encrypted/one-collection restore and 3D picker; Ziyad's `c0a4240`, `0d1d72a`, `2bfe099` and the "six, not two" count. Regenerate the "Does not claim" column from the log (D2–D4, F11, F12). | **C1** | 30 min |
| 3 | Panel 05: replace "k6 p95 112 ms" with "race p95 1.1 s (target 0.5 s, open)", or drop the latency. Label the table "Lighthouse performance /100" and "Desktop". Scope W3C to "8 public pages". Name Playwright (F1, F2, M1, M2). | **A2, B3** | 15 min |
| 4 | Re-run Playwright on 2846050 (all 5 projects), save it in `after-1.1-2026-11-16/tests/`, save the 129 Vitest log, and update EVIDENCE.md with 247 / 129 / 95 (F3, F15). Tag `v1.1`. | **A2** | 1 h (mostly machine time) |
| 5 | Update the DEMO-SCRIPT run IDs to CI 43768490197 and Deploy 43768825517 (2846050, 35 s). Change "both deploy runs" to 4, and list PRs #1 and #8–#12 (F8–F10, D5). | A2, credibility | 10 min |
| 6 | Add a collaboration reflection and lesson line to panel 07, and a VCS evidence line to panel 04 (replace the redundant Delivery column) (M3, M4, F7, R5). | **C1, A2, B3** | 20 min |
| 7 | Rewrite challenge 2's chip as "4/4 deploys green; rollback scripted, untriggered". Add the MongoDB 8 root cause ("kernel bug SERVER-121912 on GitHub runners"). Add one trade-off or lesson to two of the cards (F5, B1). | **B1** | 15 min |
| 8 | Crop and enlarge screenshots 3 and 4 (or add callouts). Turn the jargon into plain benefits. Shorten the challenge solutions (R1, R3, R4). | **B3** | 1 h |
| 9 | Add a findings line, a named competitor with the real difference, and the stack strip (M5–M7). Add the Playtomic answer to the Q&A (D13). | B3, B1 | 20 min |
| 10 | Make the walk-in path match the UI, add the aged-seed checks (Reports week, Juffair data), the date plan per Version B run, the login pacing and a trimmed Hussain segment. Close all three TODO-TEAM items and record the video (D6–D12). | Demo safety | 1 h plus a rehearsal |
| 11 | Small wording fixes: "just above" → "2.8–3.2 s"; "refilled" → "alerted"; "50 players tap…"; the axe "16 runs"; the backup evidence path; the AUBH logo and instructor name (F4, F6, F13, F14, R7, R8). | B3 | 15 min |

**What still keeps each criterion below 5 after the fixes:**

- **A2:** if fixes 1, 3, 4 and 5 are done, the remaining gaps are mobile LCP above target and the 0-review PR history. The 0 reviews can't be fixed retroactively; disclose it as a lesson (fix 6). With E2E re-run on the live commit and the honest labels, a strict grader can justify a 5. Without fix 4, it stays at 4.
- **B3:** fixes 3, 6, 8 and 9 together are needed for 5. The screenshot legibility (R1) and the unnamed Lighthouse (M1) are the two most visible lapses.
- **B1:** fix 7 is needed. Without the root cause and a lesson or trade-off, it reads as "adequate", which is a 4.
- **C1:** fixes 2 and 6 are both needed, and each presenter has to say "that part was Abdulla's backup" unprompted when it comes up. The 122 / 38 / 21 split stays. It can only be put in context (reflection, Ziyad's server work), not changed, so a strict grader may still hold C1 at 4.
