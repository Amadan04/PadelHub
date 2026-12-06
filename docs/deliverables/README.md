# Deliverables: status and handover (16 Nov 2026)

This folder holds every remaining course deliverable for COSC 412 (Databases) and COSC 485 (Web Engineering). All of them are written, built and checked against the brief and rubric. **What is left is only what the team has to do in person** (Section 3). Every open item is also marked `[[TODO-TEAM: …]]` inside the source file, so a search for `TODO-TEAM` finds them all.

## 1. What exists

| Course | Deliverable | Due | File (in this folder) | Size | State |
|---|---|---|---|---|---|
| 412 | Progress Report 2: Integration & Security | **Thu 19 Nov** | `412-pr2/COSC412-Progress-Report-2-PadelHub.pdf` | 6 pages (brief: 5–6) | Ready once Table 9 owners are filled in (3.1) |
| 412 | Presentation slides + live demo | Tue 1 Dec | `412-presentation/COSC412-Presentation-PadelHub.pptx` (+ `.pdf`), `DEMO-SCRIPT.md` | 17 slides (+11 hidden backup), ~14 min | Ready; group number missing |
| 412 | A1 poster (only if there is a poster event) | Tue 1 Dec | `412-presentation/COSC412-Poster-PadelHub-A1.pdf` | 1 page | Ready; group number missing |
| 412 | Final report + code zip + README | Sun 6 Dec | `412-final/COSC412-Final-Report-PadelHub.pdf` | 20 pages | Has TODO-TEAM gaps (3.2) |
| 485 | Final report + code | Weeks 13–14 (7–20 Dec) | `485-final/COSC485-Final-Report-PadelHub.pdf` | 25 pages | Has TODO-TEAM gaps (3.3) |
| 485 | Poster + demo + Q&A | Weeks 13–14 (7–20 Dec) | `485-poster/COSC485-Poster-PadelHub.pdf`, `DEMO-SCRIPT.md`, `one-minute-pitch.md` | 1 page, A1 | Ready; decisions in 3.4 |
| **Both** | **Combined poster + demo (the one the team presents)** | Poster session | `combined-poster/PadelHub-Poster-COSC412-COSC485-A1.pdf`, `combined-poster/DEMO-SCRIPT.md` | 1 page, A1 | Ready; group number missing. Graded 14/15 (412) and 18/20 (485) before the last fixes. The two single-course posters above stay as fallbacks |
| Both | Code zip | with each final report | Today: tag `v1.1` (`5f292b0`). After the TODO-TEAM items are filled, tag a new release (e.g. `v1.2`) and build from it: `git archive --format=zip -o Group<N>-PadelHub.zip v1.2` | ~81 MB | Re-tag before submitting (3.5) |

Already submitted, for reference: 412 Proposal, 412 PR1, 485 Proposal & SRS, 485 UI/UX Prototype (see `docs/01-deadlines.md`).

**Shared material** (`_shared/`): `FACTS.md` (verified facts every report uses), `EVIDENCE.md` (what each screenshot and terminal output proves, with dates), `diagrams/`, `screenshots/`, `evidence/` (raw outputs and the scripts that produce them), `report.css` and `build-pdf.mjs`.

**State of the app the reports describe** (release 1.1, live at https://padelhub.devziyad.top):

- Lighthouse: mobile 91–93, desktop 99–100, accessibility 100.
- axe: 0 violations. W3C: 0 errors.
- Tests:
  - backend: 247 passed, 89.0 % coverage
  - frontend: 129 passed
  - end-to-end: 95/95 across 5 browsers
- Decision log: P-01 … P-42 in `spec/00-decisions.md`.

## 2. How each one was checked

Each deliverable was graded twice against the instructor's brief (`docs/course-briefs/`) and our rubric summaries (`docs/cosc412-databases/rubrics.md`, `docs/cosc485-web-engineering/rubrics.md`), and every finding was fixed. Many findings were real app problems, not writing problems. They were fixed in the code and deployed as release 1.1:

- the rate limit that was never applied
- double-booking holes through walk-ins and schedule changes
- a possible double card charge on a transaction retry
- an over-privileged database user
- unencrypted backups
- the dev database being reachable from the network
- layout shift on /play
- the axe and W3C errors

The graders' notes are kept out of git on purpose (`.gitignore`: `REVIEW*.md`), because the repo is what the instructor receives.

Page limits used: PR2 follows the brief's 5–6 pages. The final reports have no stated maximum in the briefs, so they were kept to a readable length (20 and 25 pages) with no attached appendices.

## 3. What the team still has to do

Suggested owners follow the per-member plan in `docs/01-deadlines.md`; swap them as you like.

### 3.1 Before Thu 19 Nov: 412 Progress Report 2

| # | Task | Owner | Where |
|---|---|---|---|
| 1 | Fill in who wrote each section: replace the "§ …" placeholders in the Sections column of Table 9, then rebuild. | All | `412-pr2/index.html` Table 9 |
| 2 | Confirm whether the server sets `BACKUP_PASSPHRASE`. Section 6 / Table 7 say "still being confirmed"; change that line to match. | Ziyad | server `deploy/.env` |
| 3 | Optional: run a restore drill on the production server and add the date and timings to Section 6 and 8.4. Otherwise leave the text as it is. | Ziyad / Hussain | `padelhub_db/restore.sh` |
| 4 | Add the group number to the cover (there is no placeholder for it yet). | Abdulla | `412-pr2/index.html` cover |

Rebuild: `node docs/deliverables/_shared/build-pdf.mjs docs/deliverables/412-pr2/index.html docs/deliverables/412-pr2/COSC412-Progress-Report-2-PadelHub.pdf "COSC 412 · Progress Report 2 · PadelHub"`. Afterwards, check that it is still 6 pages.

### 3.2 Before Tue 1 Dec (412 slides) and Sun 6 Dec (412 final)

| # | Task | Owner | Where |
|---|---|---|---|
| 1 | Ask the instructor whether 1 Dec is a poster event or class slides, and the slot length. The plan assumes 15 min. | Abdulla | `412-presentation/DEMO-SCRIPT.md` §6 |
| 2 | Group number on the slides, the poster, the final report cover (3 places) and the zip name. | Abdulla | `GROUP="Group N" bash 412-presentation/src/build.sh`; `poster/poster.html` `.meta`; `412-final/index.html` |
| 3 | Fill in the authorship table: one row per member, with the sections they wrote. | All | `412-final/index.html` ~line 575 |
| 4 | Describe how work was actually coordinated and reviewed: meetings, walkthroughs, testing each other's features. Write only what happened. All merged PRs show 0 reviews, and the report says so. A teammate approving the next PRs would help. | All | `412-final/index.html` ~line 565 |
| 5 | Confirm `BACKUP_PASSPHRASE` and the off-site backup copy on the server. | Ziyad | `412-final/index.html` ~line 524 |
| 6 | Confirm that the Brevo SMTP key was rotated. | Ziyad | ~line 535 (also 485 final) |
| 7 | Optional: run the restore drill on production, as in 3.1 #3. | Ziyad / Hussain | ~line 435 |
| 8 | Check three claims the writer removed because the commit log doesn't back them. Add back only what you confirm:<br>• "seven real defects"<br>• Ziyad's PR1 CRUD queries<br>• Abdulla's ER diagram and sharding plan | All | `412-final/index.html` |
| 9 | Confirm the slide 15 wording on how roles shifted. | All | `412-presentation/src/deck.js` |
| 10 | Test the laptop on the room projector (16:9). Record a 4-minute fallback video of the demo. | All | `412-presentation/DEMO-SCRIPT.md` |
| 11 | Each member picks one owned commit to open if asked about the single commit identity. | All | `docs/commit-ownership.md` |

Rebuild the final report with `bash docs/deliverables/412-final/make.sh`. It builds twice, fills the TOC page numbers and strips the cover footer.

The deck build (`412-presentation/src/build.sh`) needs `pptxgenjs`, `react`, `react-dom`, `react-icons` and `sharp` in a node_modules folder (`NODE_MODULES=`), and Python with `python-pptx` (`PY=`). Read its header first.

### 3.3 Before Weeks 13–14: 485 final report

| # | Task | Owner | Where |
|---|---|---|---|
| 1 | Group number and the submission date on the cover. | Abdulla | `485-final/index.html` lines 98–99 |
| 2 | Add the instructor as a collaborator on the private GitHub repo, or say the zip is the code submission. | Abdulla | line 211 |
| 3 | **Usability sessions:** at least 3 participants, SUS scores and T1 task times. If they are not run, say so plainly. This is the biggest open rubric item. | Hussain (all help) | line 254 |
| 4 | Run the WAVE extension on 4 pages and add one screenshot and the error counts. | Hussain | line 546 |
| 5 | Check the site on a real iPhone (Safari) and an Android phone, and write down what you saw. | Hussain | line 558 |
| 6 | Set up UptimeRobot (or similar) on `/api/v1/health` for weeks 12–14 and add a screenshot. | Ziyad | line 679 |
| 7 | Confirm that the Brevo key was rotated (same as 3.2 #6). This is an ops check; the 485 report no longer mentions it. | Ziyad | server |
| 8 | Each member reads and confirms their contribution summary. | All | line 693 |

Rebuild: `node docs/deliverables/_shared/build-pdf.mjs docs/deliverables/485-final/index.html docs/deliverables/485-final/COSC485-Final-Report-PadelHub.pdf "COSC 485 · Final Report · PadelHub"`. Then refresh the TOC page numbers if headings moved.

### 3.4 Before the 485 demo and poster session

| # | Task | Owner | Where |
|---|---|---|---|
| 1 | **Decide on the public demo buttons.** Production shows one-click Admin and Club-manager logins, and the shared seed password is in the public JS. Anyone who scans the QR code could act as admin during the demo. Recommended: rebuild with `VITE_DEMO_MODE=false` (or hide only those two buttons) and change the presenter passwords. | All, then Abdulla | `485-poster/DEMO-SCRIPT.md` TODO-TEAM 1 |
| 2 | Pick the seed plan. Re-seeding wipes data, so only do it if production has no real sign-ups. Otherwise keep the data and use "Previous week" in Reports. | Ziyad | DEMO-SCRIPT TODO-TEAM 2 |
| 3 | Record a fallback screen video of the demo and copy it to 2 phones and a USB stick. | All | DEMO-SCRIPT TODO-TEAM 3 |
| 4 | Run the demo on a phone hotspot, not venue Wi-Fi, and log presenters in ahead, staggered: the login limit is 5 per minute per IP. | All | DEMO-SCRIPT "Accounts and safety" |
| 5 | In Cloudflare, turn off the managed robots.txt and the injected scripts. They cost a few Lighthouse points and add a W3C warning. | Ziyad | Cloudflare dashboard |
| 6 | Print the combined A1 poster and check the QR code with a phone. Add the group number first (header of `combined-poster/poster.html`), rebuild and run `combined-poster/check-poster.mjs`. | Abdulla | `combined-poster/PadelHub-Poster-COSC412-COSC485-A1.pdf` |

### 3.5 Just before each final submission

1. Fill every TODO-TEAM in the report, rebuild it, and merge it to `main`.
2. Recount the numbers that grow over time and update them if they changed: commits in `docs/commit-ownership.md`, merged PRs, deploy runs. The reports quote them "at tag v1.1 (16 Nov)": 185 commits, 8 merged PRs, 6 deploys.
3. Tag the release (e.g. `v1.2`). Update the tag named in the 412 final (Appendix A) and the 485 final (§1.3, Table 2). Build the zip from that tag.

## 4. Rules that still apply when editing

- Truthfulness: a number goes in a report only if it comes from `_shared/FACTS.md`, `_shared/EVIDENCE.md` or a re-run of the evidence scripts (`_shared/evidence/scripts/`). Never invent participants, scores or meetings. If something wasn't done, delete its TODO-TEAM line or say it wasn't done.
- After any edit, rebuild the PDF and look at every page for overflow, cut tables and blank pages. Check the page count again; PR2 must stay within 6 pages.
- Do not edit `docs/course-briefs/` or `docs/*/submitted/`.
- Code changes go through a PR to `main`. Merging deploys straight to the live site, so test first.
