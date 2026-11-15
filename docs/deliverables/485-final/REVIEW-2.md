# Grader review 2: COSC 485 Final Report & Code Submission (PadelHub)

**Reviewed:** `COSC485-Final-Report-PadelHub.pdf` (25 pages, A4, built 16 Nov 00:37) and its source `index.html`.

**Grading authority:**
- The brief `COSC485_001_Fall2026_FinalProject_V2.docx`: the "Final Report and Code Submission" deliverable, the Final Report Requirements, the rubric and the Evaluation Notes.
- `rubrics.md` §C.

**Ground truth:**
- `_shared/EVIDENCE.md`, especially "Re-run after fixes".
- `_shared/FACTS.md`.
- The repo: `main` = `94f39f2`, and `origin/main` is the same commit.
- `docs/03-requirements.md`.
- The submitted SRS PDF.
- The live site, public pages only. No login was used.

**Method:**
- Extracted the full text with pypdf.
- Rendered every page with PyMuPDF at 90 dpi, with 110–220 dpi crops of every figure.
- Measured image placement in the PDF and font sizes in the diagram SVGs.
- Checked claims against the code, git, evidence files and the live site. **52 claims were checked; see the Appendix.**

**Placeholders:** the report has 12 `[[TODO-TEAM]]` occurrences (11 in the body, plus the legend on p2) and 3 `tbd-metric` spans. They are not scored as errors unless the writer could have closed them (§4.4).

---

## 1. Scores (Final Report & Code Submission rubric)

| Criterion (CLO) | Score | Justification against the level descriptors |
|---|---|---|
| **Documentation Quality (B3)** | **4 / 5**. It drops to **3** if submitted with the TODO markers and the missing `v1.1` tag. | **Level 5 is "Comprehensive, professional, and detailed documentation".** The structure is strong: Parts A/B/C, "In plain terms" openings for non-technical readers, numbered tables, and figure and reference lists. Every reference is cited. **It sits at 4 ("minor gaps in detail or professionalism")** because: <br>• Three figures contradict the text because they were not regenerated after the fixes (F2, F3). <br>• `§6.6` is cited three times but does not exist, and sections 8.1 and 8.2 are missing. <br>• Figures 4–7 cannot be read at print size (§4.2). <br>• The cover, §1.2, §1.3 and Appendix B all cite a release tag `v1.1` that does not exist (F1). <br>• Table 19 cites a stale ownership file (F6). <br>• A final report should not carry a legend saying values "are still being improved". <br>**It drops to 3** if it is submitted with the visible TODOs. Group number, repo access, WAVE and real-device checks would then be "missing some required elements". |
| **Challenge Analysis (B1)** | **5 / 5** | **It meets "thoroughly identified, analysed, and well-explained with insightful solutions".** <br>• All ten challenges follow Problem → Analysis → Solution → Evidence, and each cites commits and tests. <br>• Every SRS challenge, C1–C8, is closed out (p18). <br>• The analyses are genuinely insightful: the overlap problem reduced to a uniqueness constraint, StrictMode's double refresh tripping reuse detection, the X-Forwarded-For spoofing, and SERVER-121912 on new runner kernels. <br>• A process challenge is included (Challenge 10). <br>**Minor gaps that do not lower the score:** <br>• Challenge 10's "Solution" is a protocol, not a resolution. <br>• The open /play CLS problem is not framed as a challenge. <br>• No time or cost impact is given for any challenge. |
| **User Requirement Analysis (B2)** | **4 / 5** | **The substance is at level 5.** It has a UC → FR → business rule → endpoint → screen → test chain, Table 4 "user need → technical spec", Table 5 (UCs), Table 6 (NFRs), Appendix A (every FR) and a "What we learned" section. **It sits at 4 ("minor gaps in detail or relevance")** because: <br>• NFR02 is marked "Met (local)". The SRS target covers **availability + booking**, but the load test only reads, and the booking burst p95 is 1,134 ms (F4). <br>• Traceability to the *feature* (the screen) is missing for 9 of 24 FRs in Appendix A. <br>• UC6 and FR14 point at the wrong tests (F8). <br>• Table 3 says "Figma → HTML handoff, reason: see §3", but §3 gives no reason. <br>• The repo's own traceability doc, which the report names as its source, still shows the old numbers (F7). |
| **Technical Design & Testing Documentation (A2)** | **4 / 5** | **Strong evidence:** <br>• The architecture, stack (with alternatives) and decisions (with trade-offs) are justified. <br>• Test levels, tools and results match the evidence exactly: 241/125/95, coverage 89.1/72.3 %, R1–R4, the RBAC matrix, injection tests, the restore drill, and Lighthouse/axe/W3C before and after. <br>**It sits at 4 ("minor gaps in justification or test evidence")** because: <br>• The brief names WAVE, and WAVE was not run. <br>• There are no real-device checks. <br>• E2E runs only by hand, locally, with rate limiting off. <br>• ZAP evidence is from 8 Nov, before self-hosting and every later change. <br>• The CSS validator was not re-run after the fixes. <br>• The deployed /play audit ran when no club cards were shown, and the report does not say so (F9). <br>• /play desktop performance and CLS *regressed* (86 → 81, 0.276 → 0.402) without comment (F10). <br>• "Live RBAC matrix" was in fact run on localhost (F5). <br>• The architecture and CI/CD diagrams contradict the measured results (F2, F3). <br>• The 485 report has no data-model figure; it defers to "the COSC 412 submission". |

**Indicative total: 17 / 20.**

**Can each criterion reach 5?**
- **B1** is already at 5.
- **B2 and B3** can reach 5 with writer-only fixes, provided the team supplies the placeholders and creates the tag.
- **A2 cannot reach 5 until someone runs WAVE**, because the brief names it and SRS objective 6 promised it. Real-device checks are a smaller drag.
- **B3 cannot reach 5 while any `[[TODO-TEAM]]` marker is visible.**

---

## 2. Brief requirements: met, thin or missing

| Requirement (brief) | Status | Finding |
|---|---|---|
| Report **includes the previous progress reports** | **Thin** | **PR1:** one page summarises the 23-page SRS (§2). The SRS page images used in the previous build were deleted from `img/srs/`; the deletion is uncommitted. <br>**PR2:** two pages, reconstructed from the repo (§3). The report says "the Prototype report is on Canvas", but `docs/01-deadlines.md` says PR2 was "not yet posted on Canvas". No PR2 document exists in `docs/cosc485-web-engineering/submitted/`, which holds only the SRS PDF. <br>**Strict reading:** "including the previous progress reports" means the reports are inside this one. **Fix:** add the submitted SRS as an appendix, or include its PDF in the zip and list it in Table 2. State plainly what PR2 consisted of. |
| **Code zip** named with the group number | **Missing (team) and at risk** | The group number is a TODO, which is legitimate. **However, the zip is defined as "the full repository at release tag v1.1", and that tag does not exist**, locally or on `origin`. `git ls-remote` shows no tags at all; even `v1.0` is local only. <br>The cited evidence is also missing from the repo. 187 files under `_shared/evidence/after-fixes-2026-11-15/` and `screenshots/after-fixes-2026-11-15/` are **untracked**. These are all the "A/" paths in Appendix B and the source of nearly every number in §8–§9. The current PDF and `index.html` are uncommitted modifications. <br>A zip built from `94f39f2` would therefore lack most of the evidence the report cites. |
| **Repository link** | **Thin** | The link is correct, but the repository is **private**. FACTS lists the collaborators as Amadan04, devZiyad, Hhumood and Keops-Abdulla; the instructor is not one of them. The report leaves this as a TODO. A link the grader cannot open fails the requirement. |
| **Public URL** | **Met** | `/api/v1/health` returns `{"status":"ok"}`. `/api/docs` returns 200. The live OpenAPI has **94 operations**. http→https returns 301. |
| **Automated tests** | **Met** | 241 pytest, 125 Vitest (30 files) and 19 Playwright tests × 5 projects, all matching the evidence. The weakness is that E2E is manual-dispatch only (P-30) and was run locally with rate limiting off. |
| **Security** | **Met (strong)** | Table 9 maps the measures to OWASP Top 10:2025, and Tables 12–13 test them. Every parameter checked against the code is correct (Appendix). One wording problem: the "Live" RBAC matrix was run against `localhost:8000` (F5). |
| **README** (setup and maintenance) | **Met** | `README.md` on `main` has §1–§10, and the report's citations of §3–§9 and §8 step 6 all resolve. **Gap:** `CHANGELOG.md`, cited in §11.1 as part of maintenance, still reads "[Unreleased]". It has no 1.1 entry and does not mention the PR #11 audit fixes. |
| **Traceability** (each requirement to the feature that implements it) | **Met, with gaps** | Tables 4–6 and Appendix A cover it. **Gaps:** <br>• 9 of 24 FRs have no screen or feature in Appendix A: FR02, FR03, FR09, FR11–FR14, FR18/19 (only "services/…") and FR22. The brief asks for the *feature*. <br>• UC6 and FR14 cite the wrong tests (F8). <br>• The repo's `docs/03-requirements.md` disagrees with the report (F7). |
| **Quality audit** | **Partly met** | **W3C:** HTML has 0 errors on 7 rendered pages plus the shell. The CSS figures are from 15 Nov and were not re-run. <br>**Lighthouse:** before and after on 4 pages × 2 form factors, which is good. <br>**axe:** 0 violations on 14 runs. <br>**WAVE:** not run; TODO. <br>**Cross-browser:** 5 Playwright projects, including Edge 157. Real devices are a TODO, and it is all emulation. <br>**Improvements:** reported in Table 17, which is good. The /play desktop regression is not reported (F10). |

---

## 3. Factual errors and inconsistencies (with page numbers)

Ordered by impact on the mark.

| # | Page(s) | Report says | Reality / evidence | Fix |
|---|---|---|---|---|
| **F1** | 1, 4 (Table 2, §1.3), 21 (§11.1), 25 (App. B) | The submission is "release tag **v1.1**", and the evidence is "all in the repository at tag v1.1 (and the zip)". | `git tag -l` shows only `v1.0`, and `git ls-remote origin` shows **no tags**. 187 evidence files under `after-fixes-2026-11-15/` are untracked, so they are not at any commit. | Commit the evidence, report and images. Then `git tag -a v1.1` and `git push origin v1.1`, and build the zip from the tag. Until then, say "main at 94f39f2". |
| **F2** | 12 (Fig. 5) | The architecture diagram, "Verified against … commit e17f816", says: "setup … 14 collections … **+ 38 indexes**"; "users: padelhub_app (**readWrite** on padelhub)"; backups are "mongodump --gzip … off-site … optional **age** encryption". | The text on p13 says **34** secondary indexes, and the code has 34 `IndexModel`s in `db/schema.py`. Table 9 and Challenge 2 say the app user has a **custom `padelhubApp`** role in which drop and schema changes are refused. §7 and §8.5 say backups are **OpenSSL AES-256** (`deploy/mongo/backup-loop.sh`). The diagram (`diagrams/src/d_arch.py`, last committed in 52ebeac) was never regenerated after the fixes. | Update `d_arch.py`: 34 indexes, the custom role, `--noscripting`, AES-256 backups when `BACKUP_PASSPHRASE` is set, and commit 94f39f2. Re-render the diagram. |
| **F3** | 21 (Fig. 7) | The CI/CD diagram says "pytest --cov (**218 tests**…)", "vitest coverage (**124 tests**…)", "E2E … **19 tests × 4 projects**" and "live … (runs on 11 Nov 2026: **2 deploys**, both green)". | The text and Tables 10/16/18 say 241, 125 and 5 projects, and the latest deploy is 43758665194 on 15 Nov. | Regenerate `d_cicd.py` with the current numbers, or remove the counts from the diagram. |
| **F4** | 10 (Table 6, NFR02) | "NFR02 API p95 ≤ 500 ms at 50 users: **Met (local)**; k6 load.js, p95 112 ms". | The SRS and `docs/03-requirements.md` define NFR02 as "p95 ≤ 500 ms with 50 concurrent users **(availability + booking)**". `backend/load/load.js` only issues GETs on `/clubs`, `/clubs/{slug}` and `/availability`. The only 50-user booking run is R1, at **p95 1,134 ms**, and the report concedes on p23 that this misses the 500 ms target. | Mark NFR02 **Partial**: reads p95 112 ms, booking burst p95 1.13 s. Make the same change in Table 1 if it is referenced there. |
| **F5** | 16 (§8.4, Table 12 caption) | "Table 12 is a **live run**…", "**Live** RBAC matrix". | `rbac-matrix.txt` is headed "local API http://localhost:8000", and EVIDENCE says nothing that logs in was run on production. A grader will read "live" as "on the deployed site". | Say "RBAC matrix, run against the local API at 94f39f2". |
| **F6** | 22 (Table 19) | "`docs/commit-ownership.md`, **163 rows**", Abdulla **51 / 20 / 33**. | The file on `main` says "Counted from the **172** rows", with Abdulla **55 / 23 / 35** (113), Ziyad 21, Hussain 38 and a total of 172. | Copy the totals from the file, or recount after the final commit. |
| **F7** | 9 (§5: "Requirements come from the SRS (docs/03-requirements.md)") | The report's statuses and numbers come from the 15–16 Nov re-run. | `docs/03-requirements.md` on `main` (the zip) still says 218 tests / 88.94 %, 124 tests, 76/76 on 4 browsers, 3D pages "about 50", and `/play` 87. The code submission therefore contradicts the report. | Update the NFR rows in `docs/03-requirements.md`, or add a line saying the report supersedes it. P-19 is still open in EVIDENCE. |
| **F8** | 10 (Table 5 UC6), 24 (FR14) | UC6 is proved by `test_jobs.py`, and FR14 "Notify the whole waitlist" is tested by `test_manager_settings.py`. | `test_jobs.py` only tests closing waitlists at slot start. The cancellation → waitlist alert test is `test_booking_flows.py::test_waitlist_join_rules_and_freed_slot_alert`. `test_manager_settings.py` covers the block/unblock path. | UC6 and FR14 should cite `test_booking_flows.py::test_waitlist_join_rules_and_freed_slot_alert`, plus E2E AC8. |
| **F9** | 3, 17–18 (§9) | "Every audited page scores 100 for accessibility, has no automated accessibility violations" (p3). Table 17 marks label-content-name-mismatch "Done". | EVIDENCE: the deployed audit ran at about 23:40, when "/play … showed 0 clubs · 0 courts free and no club cards". The deployed audit therefore never rendered the /play club cards whose names were fixed, and the /play Lighthouse/CLS run was in an empty state. | Add one sentence to §9: "/play was audited at 23:40 with no free courts, so the club cards were covered by the E2E axe sweeps, not the deployed audit; /play will be re-measured in the afternoon." |
| **F10** | 17 (Table 14), 18 (Table 17) | Table 14: /play "70 / 81 (66 / 86)", with no comment. Table 17: "/play layout shift (CLS 0.47 mobile) … in progress". | Desktop /play **regressed** from 86 to 81, and desktop CLS got **worse**, 0.276 → 0.402 (EVIDENCE N-02). The report never says a fix made a page worse, and Table 14 has no CLS column. | Add a CLS column to Table 14, or a note saying "/play desktop regressed 86 → 81 (CLS 0.276 → 0.402) after the fixes". Mark the Table 17 status "Open", not "in progress". |
| **F11** | 3, 9, 13 | "§6.6" is cited three times (Key findings, Table 4, Table 8). | §6 ends at **6.4**, and the guard is explained in §6.4. | Change each to §6.4. |
| **F12** | 15–16 | §8 has subsections **8.3, 8.4, 8.5** only; 8.1 and 8.2 do not exist. | The headings were lost when the section was restructured. | Add "8.1 Strategy and tools" before Table 10 and "8.2 Results by level", or renumber to 8.1–8.3. |
| **F13** | 4, 6 | "The submitted … **Prototype report** [is] on Canvas." | `docs/01-deadlines.md` says PR2 was "In the brief but **not yet posted on Canvas**". The repo has no PR2 document. | Say what was actually submitted for PR2, or "PR2 was not posted as a separate Canvas assignment; this chapter is its record". |
| **F14** | 17 (Table 15, WAVE row) | "axe-core was used … as **both test the same WCAG success criteria**." | WAVE and axe overlap, but they do not test the same criteria. WAVE reports alerts, structure and contrast in its own rule set, and the two tools' rule sets differ. A web-engineering grader will catch this. | Say "axe-core covers the automated WCAG A/AA checks; WAVE has not been run yet." Better still, run WAVE (15 minutes). |
| **F15** | 17 (Table 15, CSS row) | "60 errors / 68 warnings" spans the "before" and "after" columns. | That is the 15 Nov count (`evidence/w3c/w3c-summary.html`). The after-fixes summary gives no CSS counts, so the CSS was not re-validated. | Label it "15 Nov; not re-run", or re-run the jigsaw validator on the new CSS bundle. |
| **F16** | 10–11 (NFR04) | "OWASP ZAP 0 warnings … Met (local)". p16: "ZAP … (8 Nov, local)". | The 8 Nov scan predates self-hosting, the Play redesign, the new endpoints (`/clubs/glance`, `/me/usual`) and the fixes. | Re-run the ZAP baseline against the deployed site (passive, logged out), or label the evidence "8 Nov, v1.0-era code". |
| **F17** | 21 (§11.1) | "semantic tags (v1.0, v1.1) and a **changelog**". | `CHANGELOG.md` has `[Unreleased]` and `[1.0.0]` only. Its "Self-hosting" entry still describes Caddy with automatic HTTPS as the main path. | Add a `[1.1.0] – 2026-11-15` entry for PR #11. |
| **F18** | 21 (§11.1) | "Backups: hourly **encrypted** mongodump". | `deploy/compose.yaml:113`: `BACKUP_PASSPHRASE` is optional ("empty = plain archives"). §7 correctly says "when a passphrase is set". Nothing shows the passphrase is set on the production server. | "hourly mongodump, encrypted with AES-256 when `BACKUP_PASSPHRASE` is set (it is / is not on the server)". |
| F19 | 4 (§1.1) | "The seven measurable objectives come **unchanged** from SRS §1.4". | Table 1 rewords objective 6 and drops "(axe, WAVE)" and "Chrome, Safari, Firefox and Edge", which are exactly the parts still open. | Quote objective 6 verbatim. |
| F20 | 5 (Table 3, Prototype row) | Reason for leaving Figma: "See §3". | §3.1 says "not in Figma" but gives no reason. The PR2 brief requires Figma. | Add one sentence of justification, e.g. a coded HTML prototype gave real interaction, 3D and the shared state that Figma could not. |
| F21 | 10 (Table 4) | "services/cancellation.py; **::test_late_cancel_keeps_payment**". | The test is in `tests/integration/test_booking_flows.py`, so the bare `::` path is wrong. Also, "test_phones_only_reach_…" truncates the name. | Write `test_booking_flows.py::test_late_cancel_keeps_payment` and give the full test name. |

**Correct and noteworthy:** the earlier review's F1–F7 are fixed. The audit fixes are now merged and deployed, the waitlist wording is consistent, objective 6 is "partly met", the README sections exist on `main`, and the RBAC, concurrency and Lighthouse numbers match the evidence exactly.

---

## 4. Writing, structure, length, legibility and redundancy

### 4.1 Structure and length

- **Length:** 25 pages is proportionate to the brief's "comprehensive … while maintaining conciseness". The previous 39-page version was cut well.
- **Wasted space:** page breaks leave large gaps.
  - p7: about 55 % of the page is blank.
  - p11: about 40 %.
  - p13: about 30 %.
  - p17 and p18: about 20 % each.
  - Moving Fig. 5 (or allowing it to float) and splitting Table 4 would save about 1.5 pages.
- **Lists:** the List of figures is a single run-on line with no page numbers. There is no list of tables, although the report has 21.
- **Missing figure:** the 485 report has **no data-model figure**. §6.3 defers to "the COSC 412 submission", but the grader of *this* course will not open another course's report. `diagrams/er-diagram.png` already exists, and a half-page ER diagram would close an A2/B2 gap.
- **Cross-course content:** §12.1's note about the "COSC 412 proposal" ownership is cross-course detail that adds confusion here.

### 4.2 Legibility at print size (A4, 100 %)

Effective font sizes were computed from each diagram's SVG viewBox (1100 units) and its placed width in the PDF:

| Figure | Placed width | Body text at print | Verdict |
|---|---|---|---|
| Fig. 5 architecture (p12) | 374 pt | 12.5 units → **≈ 4.2 pt** (small notes ≈ 3.7 pt) | Illegible on paper |
| Fig. 6 booking sequence (p14) | 404 pt | ≈ **4.2–4.6 pt** | Illegible. **The lane headers are cropped off** (the crop starts at `run_txn`), so the caption's "lanes: API layer, booking service, MongoDB, card gateway, SMTP" cannot be matched to anything. |
| Fig. 7 CI/CD (p21) | 305 pt | ≈ **3.5 pt** | Illegible |
| Fig. 4 manager/admin screens (p9) | 242 pt per screenshot | ≈ 2.5–3 pt; the schedule, pricing grid and peak-hours labels cannot be read | Only the headings are legible |
| Fig. 1 flow map (p6) | 493 pt | ≈ 4–5 pt | Borderline |
| Fig. 3 phone screens (p8) | 159 pt each | Headlines are fine; the small labels are about 4 pt | Acceptable |

**Fix:**
- Render Figs. 5, 6 and 7 at full text width (≈ 483 pt) on their own page, or in landscape.
- Raise the SVG base font to 16–18 units, aiming for at least 7 pt printed.
- For Fig. 6, include the lane-header row.
- Give Fig. 4 two screenshots per row at full width, or crop to the relevant region.

### 4.3 Typography and professionalism

- **Long code identifiers break mid-word inside table cells:**
  - "services/manager_settings.p | y" (p24, FR18 and FR19)
  - "::test_late_cancel_keeps_paymen | t" (p10)
  - "test_phone | s_only_reach_…" (p10)
  - Fix by allowing breaks at `/`, `_` and `.` (`overflow-wrap:anywhere` with `<wbr>`), or by shortening the paths.
- **The p2 legend** ("Values shown highlighted like this are still being improved and will be re-measured") tells the grader the report is unfinished. The two highlighted values are *measured*: /play "70 / 81" is a result, not a placeholder. Remove the highlight and report them as measured.
- **The executive summary** puts "94 operations" and "14 strictly validated collections" in front of the non-technical reader. Move them to "What was built" for technical readers, or drop them.
- **Table 1** uses an ad-hoc status, "Proxy met". "Partly met (no user timing yet)" is clearer and is consistent with NFR06 being "Not done".
- **Table 8** lists "36 multi-document transactions, majority read/write concern" as a *decision*. The decision is "use multi-document transactions for every multi-collection write". The count belongs in the justification. (The code now has 37 `run_txn(` call sites in `services/`. That is close enough, but it is another stale number.)
- **Table 3:** the "Waitlist" row says the SRS promise was kept, so it is not a change. Fold it into a footnote.
- **Figure 3 (p8)** mixes two bookings: Saar, Thu 19 Nov, in a–d, and Juffair, 16 Nov, in e. f shows 25 Nov. Either note that the frames come from different bookings or use one booking throughout.
- **References:** web references have no access dates. Most IEEE-style course templates expect them.

### 4.4 TODO markers the writer could have closed

| Page | Marker | Why it is writer-resolvable |
|---|---|---|
| 22 | "describe how changes were reviewed in practice … **or acknowledge this as a process gap**" | The same paragraph and Challenge 10 already acknowledge the gap. Delete the marker, or add one line on the team-testing sessions (P-26 to P-29 are already cited). |
| 17 | "run the restore drill on the production server itself, **or remove this sentence**" | The sentence already says "production-style throwaway stack", which is accurate. Remove the marker. |
| 4 | "confirm instructor has repo access" | FACTS shows the instructor is **not** a collaborator. Turn this into a definite action item, or say "made public on <date>". |
| 18 | `tbd-metric` "in progress" (/play CLS) | No fix for it exists in any commit. The truthful status is "Open". |

The remaining eight markers are genuinely the team's to close: group number, date, usability study, Brevo key, WAVE, real devices, UptimeRobot, and contribution confirmation.

### 4.5 Redundancy

- **The double-booking guard is explained five times:** the executive summary, Table 4, §6.4, Challenge 1 (whose Analysis repeats §6.4) and §13. §6.4 even says "This is the one place the guard is explained in full". Cut Challenge 1's Analysis to one clause plus "see §6.4".
- **The headline numbers (241/125/95/1-of-50) appear four times:** the executive summary, Table 10, the conclusion and Table 1. That is acceptable; the conclusion could reference rather than restate.
- **The WAVE, real-device, uptime and usability gaps are listed four times:** the executive summary "Still open", Table 6, §9 and §13 "Future work". Keep the executive summary and §13; let the tables carry only the status.

---

## 5. Fixes, ordered by impact on the mark

1. **Make the code submission real (B3, A2; brief items "zip" and "repo link").**
   - Commit the after-fixes evidence (187 files), the report, its images and the deletions.
   - Tag `v1.1` and push both the tag and `v1.0`.
   - Build `<group>_PadelHub.zip` from the tag.
   - Give the instructor read access, or make the repository public, and state which.
   - *Without this, Table 2, Appendix B and the cover are false, and the grader cannot open the repo.*
2. **Run WAVE on 4 pages and add a screenshot or summary row to Table 15 (A2).** This is the only item that keeps A2 below 5 on its own. Also fix the "same WCAG success criteria" sentence (F14).
3. **Regenerate Figs. 5 and 7 from the current facts (F2, F3) and make Figs. 4–7 legible (§4.2).** Include Fig. 6's lane headers. Two diagrams currently contradict the text on indexes, the DB role, backup encryption and test counts.
4. **Correct the overstated statuses (B2, A2):**
   - NFR02 → Partial (F4).
   - Disclose the /play desktop regression and CLS (F10).
   - Add the empty-/play caveat (F9).
   - "Live" RBAC → local (F5).
   - Label CSS and ZAP with their run dates, or re-run them (F15, F16).
   - "hourly encrypted backups" → conditional (F18).
5. **Fix the structure errors (B3):** §6.6 → §6.4 ×3 (F11); add 8.1/8.2 (F12); fix the broken code identifiers (§4.3).
6. **Close the writer-resolvable TODOs (§4.4) and remove the "still being improved" legend and highlights.**
7. **Strengthen traceability (B2):**
   - Add the screen or feature for the 9 FRs in Appendix A that lack one.
   - Fix the UC6 and FR14 test references (F8).
   - Update `docs/03-requirements.md` to the re-run numbers (F7).
   - Give the Figma-to-HTML reason (F20).
   - Quote objective 6 verbatim (F19).
8. **Previous progress reports (brief).** Append the SRS, or reference its PDF inside the zip and list it in Table 2. State truthfully what PR2 was (F13).
9. **Add a compact ER / data-model figure to §6.3 (A2)**, using the existing `diagrams/er-diagram.png` at legible size.
10. **Fix Table 19's ownership counts (F6). Add a CHANGELOG 1.1.0 entry (F17).**
11. **Tidy up:** reclaim the white space; add page numbers to the list of figures; add a list of tables; cut the redundant explanations (§4.5).

**What still keeps a criterion below 5 after all writer fixes:**
- **A2:** WAVE not run, and no real-device check. Both are team actions; WAVE is decisive.
- **B3:** any visible `[[TODO-TEAM]]` marker, a missing group number, or a non-existent `v1.1` tag keeps it at 4, or 3.
- **B2:** reaches 5 once items 4 and 7 are done. NFR06 remaining "Not done" is honest reporting and does not by itself cap B2, as long as it is clearly stated.
- **B1:** already 5.

---

## Appendix: claims verified (52)

✔ = confirmed, ✘ = wrong, ~ = partly or needs a caveat.

| # | Claim (page) | Result | Source |
|---|---|---|---|
| 1 | Live URL works; `/api/v1/health` returns ok (1, 4) | ✔ | curl, 16 Nov |
| 2 | 94 API operations (3, 13) | ✔ | live `/api/openapi.json` counts 94 |
| 3 | 11 routers (13) | ✔ | `backend/app/api/v1/*.py` has 11 files |
| 4 | `/api/docs` is public (4) | ✔ | HTTP 200 |
| 5 | HSTS, CSP `script-src 'self'`, nosniff, XFO DENY, Referrer, Permissions, COOP (15, 17) | ✔ | live response headers |
| 6 | http → 301 → https (17) | ✔ | curl |
| 7 | Real robots.txt with `Disallow: /api/`, plus a Cloudflare managed block (17) | ✔ | live `/robots.txt` |
| 8 | 14 collections, named as listed (13) | ✔ | `db/schema.py` VALIDATORS keys |
| 9 | 34 secondary indexes (13) | ✔ | 34 `IndexModel(` in `db/schema.py`; Fig. 5 says 38 (✘) |
| 10 | bcrypt cost 12 (14) | ✔ | `core/security.py:15` |
| 11 | Password policy 8–128 characters, common passwords refused (14) | ✔ | `core/passwords.py` |
| 12 | 5 failures → locked 15 min (14) | ✔ | `services/auth.py:246-259` |
| 13 | Auth 5/min and 20/h; default 120/min (14) | ✔ | `core/ratelimit.py:18,21` |
| 14 | Body limit 256 KB (14) | ✔ | `core/input_guard.py:14` |
| 15 | 256-bit refresh token (14) | ✔ | `new_token(nbytes=32)` |
| 16 | 15-min JWT, 7-day refresh (14, 24) | ✔ | `core/config.py:21-22` |
| 17 | Cookie HttpOnly, SameSite=Lax, Secure in production (14) | ✔ | `api/v1/auth.py:25-27`; `compose.yaml:56` `ENV: production` |
| 18 | App container read-only, cap_drop, loopback-only 127.0.0.1:8088 (15, 20) | ✔ | `deploy/compose.yaml:74-79` |
| 19 | Backups AES-256 when a passphrase is set (15) | ✔ | `deploy/mongo/backup-loop.sh:31`. "Hourly encrypted" on p21 is ~ |
| 20 | 7-day retention (21) | ✔ | `BACKUP_KEEP=168` hourly |
| 21 | Stack versions: React 18.3, Vite 8, TS 5.9, Tailwind 4, RR 6.30, TanStack 5, R3F 8, drei 9 (12) | ✔ | `frontend/package.json` |
| 22 | FastAPI 0.162, pytest 9.2 (12, 15) | ✔ | `backend/uv.lock` |
| 23 | Vitest 5, Playwright 1.65, axe 4.14 (15) | ✔ | `package.json` |
| 24 | 241 pytest, coverage 89.1 % (3, 15) | ✔ | `A/tests/backend-pytest.txt` (89.09 %) |
| 25 | 125 Vitest in 30 files, lines 72.3 % (3, 15) | ✔ | EVIDENCE; `find` gives 30 test files |
| 26 | 19 E2E tests (15, 18) | ✔ | counted from `frontend/e2e/*.spec.ts` |
| 27 | E2E sweeps now include wcag21a and wcag22aa (18) | ✔ | `ac03-06-booking.spec.ts:11`, `ac12-keyboard-a11y.spec.ts:138` |
| 28 | 95/95 in 5 projects including Edge 157 (3, 18) | ✔ | EVIDENCE re-run table |
| 29 | R1: 1×201, 49×409, p50 866 / p95 1,134 ms (16) | ✔ | `A/concurrency.txt` |
| 30 | R3: declined card leaves nothing behind (16) | ✔ | `A/concurrency.txt` (only `idempotency_keys` +1, which the report does not list) |
| 31 | RBAC matrix values (16) | ✔ values / ✘ "live" | `A/rbac-matrix.txt` header says localhost |
| 32 | 423 lockout, still locked 61 s later (16) | ✔ | `evidence/auth-security.txt:8-12` |
| 33 | k6 load p95 112 ms at 50 VUs (10) | ✔ number / ✘ "Met" | `backend/load/results/load-summary.json`; `load.js` issues GETs only |
| 34 | Lighthouse table values (17) | ✔ | EVIDENCE before/after table |
| 35 | W3C Nu: 0 errors on every page after the fixes (17) | ✔ | `A/w3c/w3c-summary.txt` |
| 36 | CSS 60 errors / 68 warnings (17) | ~ | 15 Nov run only (`evidence/w3c/css-index.json`) |
| 37 | Earlier CI runs: 19 listed, 11 success / 5 cancelled / 3 failed (21) | ✔ | `evidence/ci/ci-runs.txt` |
| 38 | CI 43758339612 and Deploy 43758665194 on 94f39f2 (21) | ✔ | EVIDENCE |
| 39 | PR #8–#10 merged on 11 Nov; audit fixes merged 15 Nov at 94f39f2 (4) | ✔ | `git log --merges` (the audit fixes are PR #11, which the report does not name) |
| 40 | v1.0 tagged on 9 Nov (4) | ✔ | tag date 9 Nov 01:46 (local only) |
| 41 | Release tag v1.1 exists (1, 4, 21, 25) | ✘ | no such tag, locally or on the remote |
| 42 | All 29 cited commit hashes exist, with matching subjects (7, 19–20, 22) | ✔ | `git log -1` on each |
| 43 | Cited backend tests exist, including `test_phones_only_reach_the_booking_club_and_admins` and `test_late_cancel_keeps_payment` (10, 24) | ✔ (path ✘ in Table 4) | `backend/tests/**` |
| 44 | Cited frontend files and tests exist (AuthPage, SlotTakenSheet, AuditTab, whatsapp.test, AuthProvider.test …) (10, 20, 24) | ✔ | `find frontend/src` |
| 45 | Decision IDs D1–D15, T1–T17, P-01–P-32 (22) | ~ | `spec/00-decisions.md` now runs to **P-42** |
| 46 | `docs/challenges.md` has 50+ entries (18) | ✔ | 55 rows |
| 47 | Commit ownership: 163 rows, 51/20/33 (22) | ✘ | the file says 172 rows, 55/23/35 |
| 48 | README §3–§9 and §8 step 6 (4) | ✔ | `README.md` on main |
| 49 | SRS: 23 pages; objective 6 wording (5, 3) | ✔ / ~ | SRS PDF has 23 pages; objective 6 includes "(axe, WAVE)" and names the browsers |
| 50 | SRS comms: WhatsApp group, Teams, OneDrive (22) | ✔ | SRS text |
| 51 | Usability protocol: ≥ 3 participants, T1 ≤ 2:00, SUS ≥ 70 (7) | ✔ | `docs/evidence/usability/protocol.md` |
| 52 | Reduced motion gives 260 ms fades (7) | ✔ | `frontend/src/lib/motion.test.ts:4` |
