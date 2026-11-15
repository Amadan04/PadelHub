# COSC 412 Final Report: second instructor review

Reviewed: `COSC412-Final-Report-PadelHub.pdf` (19 pages, working-tree build) and `index.html`, against the brief (`docs/course-briefs/COSC412_Fall-2026_Final_Project.pdf`, all 12 pages), rubric section D, `EVIDENCE.md` (the "Re-run after fixes" section), `FACTS.md`, the code at `main` 94f39f2, the README, the submitted Proposal and PR1, and the PR2 draft. I rendered every page with PyMuPDF at 100 dpi and measured font sizes per page.

`[[TODO-TEAM]]` markers are ignored except where the writer could have resolved one (see C-2).

---

## 1. Scores (rubric D)

| Criterion | Score | Justification against the descriptors |
|---|---|---|
| **A2: Application of advanced DB management** | **4 / 5** | Schema, validators, indexing (with explain), transactions, concurrency, RBAC (API and database user), injection defence and backup/restore are all explained and backed by measured evidence. The README is complete: step-by-step install, a download link and version for every tool, the zip path, the dev-auth note and the evidence scripts. The code works (241 tests, CI green). It misses 5 because of "minor deficiencies" in the descriptor's sense. The central T1 diagram is stale and leaves out the step that now serialises bookings (the court fence). Two claims overstate the security posture (p.3, p.18). The README disagrees with the report in places (E2E 76/76 vs 95/95; restore drill "15 Nov, 4 s" vs "16 Nov, 2.3 s"). The evidence the report cites (`after-fixes-2026-11-15/`, three new scripts) is **not in commit 94f39f2**, which is the commit the zip is said to contain. |
| **B1: Critical evaluation and problem analysis** | **4 / 5** | §10 is well above typical student work. It measures scalability with a 730k-booking synthetic year, gives a shard-key analysis that handles the unique-index prefix rule, prototypes the warehouse, analyses write skew under snapshot isolation, and covers exactly-once side effects, a scored risk register and rejected controls (CSFLE, hash chain). It misses 5 for "minor depth issues". The concurrency analysis puts the race decision on the unique index, but in the code the court `fence` write serialises every booking on a court. §10.3 then says a per-court serialising document would be needed only for variable-length bookings, which contradicts the code. The cost of that serialisation (per-court throughput; the p95 of 1.1 s) is not analysed. The Table 12 / §10.2 measurements have no saved output. The guard index is unrepresented in the scale test. The WiredTiger cache formula is misstated. R1 and R2 contradict each other on host loss. |
| **C1: Team contribution and documentation quality** | **4 / 5** | The structure is clear: a TOC with lists of figures and tables, Parts A–D that map to the earlier deliverables, consistent captions, headers/footers with page numbers and 19 references. Contributions are reported honestly with numbers. It misses 5 on "polished... consistent formatting". About 1.1 pages are blank whitespace. Terminal figures wrap mid-record. The ER diagram is rotated with ~6.5 pt text. Fig. 4 uses 7.1–7.8 pt text. One `[[TODO-TEAM]]` the writer could have resolved is still in the Appendix. The ownership counts don't match the log (172/35 vs 171/34 rows). The prose is cluttered with decision IDs. The contribution evidence for Ziyad's *database* work is thin. With Table 18 filled in this is a strong 4 and could reach 5 with the fixes in §6. |

**Overall: about 12 / 15.** Every gap to 15 can be fixed in the document; none needs new features.

---

## 2. Brief requirements: met / thin / missing

| Requirement (brief p.3 and pp.4–5, "Final Report & Project Code Submission") | Status | Notes |
|---|---|---|
| Problem and requirements | Met | §1, Table 1. |
| Database design | Met | §2, Tables 2–3, Fig. 2. There is no sample document (e.g. one booking JSON), which a schema section normally shows. |
| Implementation | Met / thin | Table 5 lists API paths. Apart from the validator rejection and the design-only `$merge`, the report shows **no actual MongoDB operation** (the T1 insert/upsert, a `find_one_and_update` with a version filter). PR1's mongosh CRUD is described ("13 queries") but not shown. |
| Indexing | Met | §3, Table 4, Fig. 3; index audit; ESR discussion. |
| Security / RBAC | Met | §6, Tables 7–8, Fig. 5. **PR2's "security checklist (input validation, encryption, access control)" is not carried over as a checklist**; the content is spread across §6 and §10.4. |
| Transactions / concurrency | Met | §7, Tables 9–10. The T1 figure is stale (C-1). |
| Backup / recovery | Met | §8, Fig. 7, limits stated. |
| Testing and results | Met | §9, Table 11. All "screenshots" are terminal renders. There is no app or Compass screenshot, although PR1 and PR2 both asked for screenshots and the final report "includes" them. |
| Challenges / analysis | Met / thin | §10–11 are the analysis. No section is *named* "Challenges", and the 23 engineering challenges in `docs/challenges.md` (replica set + keyfile, the least-privilege user breaking `collMod`, Mongo 8 on CI runners, etc.) are almost absent. A grader looking for "challenges" finds only the 15 Nov fix list. |
| Team contributions | Met (placeholder) | §12, Tables 17–18; Table 18 is a known TODO. |
| Conclusion | Met | §13 contains an overclaim (F-2). |
| Headings, spacing, headers/footers, page numbers, references, TOC | Met | TOC page numbers checked: all 20 headings, 8 figures and 18 tables are correct. |
| **Concise, clear** | **Thin** | 19 pages is a reasonable length for proposal + PR1 (4–5 pp) + PR2 (5–6 pp) + evaluation. Clarity suffers from the density of internal IDs (P-05, P-32…P-42, D1–D4, T7, T17, R1–R15, C1–C5) in body prose, and from evidence file paths in almost every caption. A reader has to keep flipping to Appendix A. About 1.1 pages are empty (p.3, p.11, p.16, p.17). |
| **"Including the previous progress reports"** | **Thin** | Parts A–C are labelled "Proposal (updated)", "PR1 updated", "PR2 updated", and §2/§4/§10.1/§10.2 explicitly reconcile PR1 numbers (7 → 14 collections, 11 → 34 indexes, 115 docs, 730k projection, `club_daily_stats`). This is a defensible "incorporate and update" reading. But the committed version had the Proposal/PR1 pages appended (`img/pr1/*`, `img/prop/*` in HEAD), and this build has dropped them and points to Canvas instead ("are on Canvas", p.3, ref [13]). A literal-minded marker will say the reports are *not included*. PR1's mock-data / Compass evidence and PR2's testing screenshots appear nowhere. |
| README: stepwise install of DB, API, interface and tools | Met | §4 (Docker) and §5 (no Docker), numbered steps; zip path present (README lines 128–135); dev-auth note (line 137); evidence-scripts section (lines 260–271). |
| README: download links | Met | §3, every tool. |
| README: version of each major tool | Met | §3; cloudflared and the runner are "not pinned" (acceptable; stated). |
| README aligned with code and report | Thin | See F-9. |
| Code files | Met / risk | The code is in the repo. The **report's evidence outputs and three scripts are untracked** (git status: `after-fixes-2026-11-15/`, `rate_limit_default.py`, `db_prod_evidence.sh`, `backup_restore_prod.sh` are `??`), so a zip "at 94f39f2" (Appendix A) will not contain what Figures 3, 5 and 7 and Tables 4, 7, 8 and 10 cite. |

---

## 3. Factual and technical errors (verified against code and evidence)

### Errors that cost marks

| # | Page | Claim | What is true | Severity |
|---|---|---|---|---|
| F-1 | 11, 15 | "inserts the booking, so **the unique index decides the race**"; "if both are still open, the loser gets a WriteConflict" (implied at the index); §10.3 "nothing can lock a slot that has no booking yet … variable-length bookings **would need a per-court document that serialises bookings**" | `fence_and_recheck` (`services/bookings.py:54-69`) runs **first** in T1 and `$inc`s `courts.fence`. Every concurrent T1 on the same court writes that document, so they conflict at the fence and are serialised **per court** before the insert. The index then produces the 409 on the retried run. PadelHub already has the per-court serialising document that §10.3 says it would need. P-38 itself notes the fence was chosen per court so that *different* courts don't conflict. The analysis contradicts the code and misses the real trade-off: all bookings for one court, any slot, commit one at a time. That is the main cause of the C1 p95 of 1.1 s, and it is fine at ~10 slots per court per day. | High (B1 and A2) |
| F-2 | 18 | Conclusion: "the API's database role **cannot destroy data**" | `padelhubApp` grants `remove` and `update` on every `padelhub` collection (`deploy/mongo/init.js`). `deleteMany({})` on bookings, or `updateMany` on audit_logs, is allowed. §10.4 itself says the role "can still update" the audit log. Correct wording: "cannot drop collections, indexes or validators". | High (an overclaim in the conclusion) |
| F-3 | 3 | Exec summary: "hourly backups **are encrypted** and checksummed" | Encryption happens only when `BACKUP_PASSPHRASE` is set (`backup-loop.sh`). R2's own TODO says the team has not confirmed it is set on the server. Correct wording: "can be encrypted (shown on a production-style stack); [confirm on server]". | Medium |
| F-4 | 6 | Fig. 6 caption: "drawn before the fence and charge-once steps were added" | Admitting the diagram is stale does not fix it. The report's central transaction figure omits the step that serialises the race (F-1) and the charge-once wrapper it relies on in §10.3. | Medium (A2 and C1) |
| F-5 | 14 | "default WiredTiger cache (**50 % of RAM − 1 GB**)" | MongoDB's default is the larger of **50 % of (RAM − 1 GB)** or 256 MB. As written, 4 GB → 1 GB, not 1.5 GB. The conclusion still holds (171 MB of indexes). | Low–medium |
| F-6 | 14, 15 | Table 12 (696 MB / 99 MB / 171 MB, per-index sizes) and §10.2 (657,000 docs / 797 ms; 1,800 docs / 15 ms; 3.4 MB index) | Only the scripts (`412-final/evidence/scale.js`, `dw.js`, `dw2.js`, `stats.js`) exist; **no output was saved**, so none of these numbers can be checked. `scale.js` also gives the clones statuses that are 80 % `completed`, 10 % `cancelled`, 10 % `no_show` and 0 % `confirmed`, so the guard index `uniq_confirmed_slot` is essentially empty and missing from the index sizes. The scale test says nothing about the one index that matters most. | Medium (B1) |
| F-7 | 16 | R1: "host loss costs **up to an hour** of data" | R2 says backups are on the same host unless off-site is configured, and that is unconfirmed (TODO). If the host is lost without the off-site copy, **all** data since the last off-site copy is lost, which could be everything. R1's impact statement and R2's L = 1 are inconsistent. | Medium (B1) |
| F-8 | 4 | Table 1: "FR05 live availability; **NFR02 p95 ≤ 500 ms at 50 users** … Met in §3" | §3 shows only explain(). The only p95 ≤ 500 ms evidence is the **8 Nov k6 run, on code before the fence and ChargeOnce** (Table 11, last row). The final-code burst p95 is 1,134 ms (C1). NFR02 is unproven on 94f39f2 and Table 1 implies it is met. | Medium |
| F-9 | 19 / README | Appendix A: "README.md meets the brief's requirements" | Mostly true, but the README differs from the report. README §7: E2E "76/76 on 9 Nov" (report: 95/95, 5 projects, 16 Nov). README §9: "last drill (15 Nov…) restore + verify in 4 s" (report: 16 Nov, 2.3 s). README §4's zip example uses `PadelHub.zip` (the submitted name is `COSC412-Group<N>-PadelHub.zip`). README's evidence-scripts table omits `db_evidence.js` (explain, Fig. 3), `rate_limit_default.py`, `db_prod_evidence.sh`, `backup_restore_prod.sh` (Figs 5, 7) and `412-final/evidence/*.js` (Table 12, Fig. 8). Rubric D level 3 is "README … not fully aligned with the submitted code", so this matters. | Medium (A2) |
| F-10 | 17 | "`docs/commit-ownership.md`, which lists **172 commits** … and **35 shared**" | The log has **171** dated rows (34 shared). Its own "Totals" footer says 172 "up to 52ebeac", but 52ebeac has no row. A marker who counts finds the mismatch. Abdulla 55 + 23, Hussain 38, Ziyad 21 and the 57/28/15 % split are correct. | Low |

### Precision problems (a strict marker will circle these)

| # | Page | Issue |
|---|---|---|
| F-11 | 5 | "**Every** embedded array has a hard cap in the validator". `payments.allocations` is `{"bsonType": ["array","null"]}` with no `maxItems` (`schema.py:312`). Say "every embedded array in clubs, courts, bookings and reviews". |
| F-12 | 7 | "club_day serves availability with **equality on all three fields**". `load_day` uses `clubId: {$in: …}` and `status: {$in: ACTIVE_STATUSES}` (`availability.py:71-73`). These are multi-point equality, which is why explain shows 5 keys for 4 docs. Say so. |
| F-13 | 6 | "The runtime collections … each hold **one reference to users**". `booking_day_counters` and `idempotency_keys` use a composite *string* `_id` (`"userId:day"`, `"userId:key"`), not an ObjectId reference, and `tokens` also references `bookings`. |
| F-14 | 15 | "Client-side field-level encryption **works with Community Server**". Only *explicit* encryption does; automatic CSFLE needs Enterprise/Atlas. Name Queryable Encryption as the alternative. |
| F-15 | 15 | "ChargeOnce keeps the charge **outside** the callback". The object lives outside; `card.charge()` is still called inside `work()` and memoised (`gateway.py:135-165`). The in-memory `void()` also does not survive a process crash between charge and commit, a residual risk the report doesn't mention. |
| F-16 | 3, 19 | References are outdated: OWASP Top 10:**2021** [6] (the 2025 edition exists; injection is no longer A03) and NIST SP 800-63B (**2017**, rev 3) [7] (rev 4 is final). Fine to cite them, but say "2021 edition" deliberately or update. |
| F-17 | 3 | "Progress Report 2 (19 Nov) are on Canvas". PR2 is not submitted yet (today is 16 Nov). Fine at submission time, but **PR2 says "36 transactional service functions"** and this report says **37**. The code has 37 (`await run_txn` in 13 service files: 1+3+2+2+2+1+1+5+3+2+10+2+3). FACTS.md mis-summed 36. Fix PR2 before 19 Nov so the incorporated report does not contradict it. |
| F-18 | 12 | "[--oplog] cannot be combined with single-collection restore". More precisely, `--oplogReplay` cannot be combined with `--nsInclude`. A single collection can still be restored from a full `--oplog` dump without replay (P-40 states this correctly). |

### Claims verified as correct (37 checked)

Unless noted, each was checked against code at 94f39f2 or the after-fixes evidence:

1. 14 collections, each with a strict `$jsonSchema`, `additionalProperties: false` at top level (`schema.py` `doc()`/`obj()`).
2. The 34 secondary indexes, exact names; per-group counts 6 / 7 / 6 / 15 (`INDEXES`).
3. Six TTL indexes.
4. Four retired indexes (`RETIRED_INDEXES`) dropped by `apply_schema`.
5. 48 including `_id` (EVIDENCE).
6. Guard `{courtId, slotStart}` unique, partial on `status: "confirmed"`.
7. `reported_queue` is partial.
8. 37 `run_txn` call sites; the per-area split (4/5/12/3/7/3/3) is exact.
9. `run_txn` uses `with_transaction` with majority read/write and primary.
10. `retryWrites=True`, one `AsyncMongoClient`.
11. Day counter `{_id: "user:day", count: {$lt: 2}}` `$inc` upsert; `DAILY_LIMIT = 2`.
12. E11000 → `SLOT_TAKEN` with alternatives; code clash retried up to 5 times.
13. The ChargeOnce class and its void/refund.
14. Idempotency key reserved as pending before the work; different body → 422.
15. The fence is bumped by `fence_courts` from `_versioned_club_update`.
16. Rate limits: 120/min default, 5/min + 20/h auth, 10/min bookings and card; `Retry-After`.
17. Input guard: `$`/dot → 422; > 256 KB → 413.
18. bcrypt cost 12, dummy hash.
19. JWT 15 min, refresh 7 days, SameSite=Lax, Secure in production.
20. `padelhubApp` privileges exactly as stated (`init.js`).
21. `--noscripting` in both the prod entrypoint and the dev compose.
22. Backup: openssl aes-256-cbc, pbkdf2, 600k iterations, `.sha256`, `BACKUP_KEEP` 168, off-site hook.
23. App published on `127.0.0.1:8088`, `read_only`, `cap_drop`, `ENV: production`.
24. `restore.sh`: `COLLECTION=`, `ALLOW_LIVE_RESTORE`, integrity check including the rating counters (check 5).
25. 94 operations: router split 17/7/23/9/21/14/3; policy split 18/25/16/21/14.
26. RBAC matrix cells (EVIDENCE §D).
27. Injection: 13 cases, results as stated.
28. C1 1 × 201 / 49 × 409, p50 866 / p95 1,134 ms / 1.3 s.
29. C2 1 → 2 + 409 `VERSION_CONFLICT`.
30. C3 402, bookings 158 → 158, payments 159 → 159.
31. C4 201/201/201, PH-WVRS.
32. 241 passed, 89.09 %; 36-test security subset; Vitest 125 / 72.28 %; E2E 95/95 on 5 projects.
33. Backup drill: 23,424 B, `Salted__`, bad decrypt, 27 → 0 → 27, 14/14, 157 / 123 / 7, 2.3 s.
34. Seed counts 22/7/19/157/159/27/4/6/4 (≈ 405 docs, "about 400").
35. PR1: 7 collections, 11 indexes, 115 docs, 730,000/yr, `club_daily_stats` promise. Proposal: RTO < 30 min, RPO ≤ 1 h, M1–M7 dates.
36. No-show aggregation pipeline (`manager_ops.flags`) and waitlist `$match`/`$group` (`availability.py:78-83`).
37. CI on `mongo:7.0`; test files `test_indexes.py`, `test_write_skew.py` (3 tests), `test_app_role.py`, `test_charge_once.py` and `test_default_rate_limit.py` all exist.

TOC page numbers: all correct.

---

## 4. Depth of analysis

**Strong (keep):**
- §10.1: measured sizes rather than guesses, the cache-fit argument, and naming the real first limits (single node, one process with in-memory rate-limit counters, in-process jobs, reports on the primary).
- Table 13: the shard key reasoning works through the "unique index must be prefixed by the shard key" consequence for the guard and `uniq_code`, and the distributed-transaction cost.
- §10.2: designed and prototyped, with a cost/benefit verdict.
- §10.3: snapshot isolation vs write skew, with a real instance found and fixed; side effects under driver retries.
- §10.4: two controls weighed and rejected with reasons; what leaving Atlas cost.
- Tables 14–16: risk scoring, plan vs delivered, and the defects found by the evaluation itself.

**Gaps that keep B1 from 5:**
1. **Per-court serialisation (F-1).** This is the most important missing analysis: it explains the C1 latency, it is the actual concurrency-control design, and it is a deliberate trade-off (P-38). State it, quantify it (10 slots per court per day → negligible contention in practice; a 50-request burst on one court is the worst case) and fix §7 and §10.3 to match.
2. **Shard-key hot spots.** `{clubId, courtId, slotStart}` ranged puts one popular club's peak writes on one chunk/shard. Say why that is acceptable (bookings are small and infrequent) or mention zone/pre-split.
3. **The scale test does not cover the guard** (F-6). Re-run with a realistic share of `confirmed` future bookings, or state the limitation.
4. **NFR02 on the final code** (F-8). Run the k6 `load.js` once on 94f39f2 locally, or downgrade Table 1.
5. **Crash between charge and commit** (F-15): one sentence, and it belongs in the risk register.
6. **Mass delete by a compromised API** (F-2) is missing from the risk register. The custom role stops `drop` but not `deleteMany({})`; hourly backups bound the loss. Add it as a risk with L/I.

---

## 5. Legibility, layout and length

Measured on the rendered PDF (A4, 595 × 842 pt):

| # | Page | Problem |
|---|---|---|
| L-1 | 3, 11, 16, 17 | Large empty areas: p.3 about 20 % (Table 1 pushed to p.4), **p.11 about 33 %** (below Fig. 6), **p.16 about 35 %** (after Table 14), p.17 about 20 %. That is about 1.1 pages of blank space in 19, which looks unpolished and works against "concise". |
| L-2 | 7, 10, 13 | Terminal figures (Fig. 3, 5, 7) are set at 8 pt with `pre-wrap; overflow-wrap:anywhere`, so records wrap mid-line ("…returned ⏎ 4 keys 5 docs 4", "-> Unauthorized (13)" orphaned on the next line, "--⏎noscripting"). Hard to read on paper. |
| L-3 | 6 | Fig. 2 (ER) is rotated 90° on a portrait page; internal text is about 6–6.5 pt at print. The image resolution is adequate (≈ 276 dpi). The caption says "landscape", but the page isn't. |
| L-4 | 9 | Fig. 4 (architecture) uses 7.1–7.8 pt text; the footer is 7.5 pt. Below the usual 8 pt minimum for figures. |
| L-5 | 11 | Fig. 6 is scaled to about 56 % of the text width (332 pt), so its text is about 6 pt, and it sits above a third of a blank page. |
| L-6 | 9 | Table 6 merges "manager · admin" into one row with "21 · 14" and "M · A". Split it into two rows. |
| L-7 | all | Body text 10.5 pt, tables 8.8 pt. The brief sets no size, but many markers expect 11 pt; 8.8 pt tables are dense in print. |
| L-8 | all | The footer carries the group-number TODO on every page (known placeholder; it will disappear once filled). |
| L-9 | throughout | Clarity: IDs in prose. Count in body text alone: P-xx about 25, D-x about 6, T7/T17 about 5, R-x about 15, C1–C5 about 12. Appendix A explains only some (no R-ids, no C-ids, no T7). Keep R-ids and C-ids (they are defined in tables); remove most P-/D-/T- IDs from prose or put them in footnotes. |
| L-10 | captions | Almost every caption carries a repository path (`after-fixes-2026-11-15/db/...`). Shorten to "evidence: db/app-user-denied.txt" or move all paths to one evidence table in the appendix. |

Length: 19 pages (17 of content) is acceptable for a final report that absorbs a proposal and two progress reports. The problem is not page count but whitespace and ID density.

---

## 6. Fixes, ordered by impact

Each fix names what to do and which criterion it serves.

1. **Rewrite the concurrency story around the fence (F-1, F-4). [A2, B1]**
   - §7 p.11: "T1 first bumps the court's `fence`. Every concurrent booking on that court writes the same document, so MongoDB lets one proceed and gives the others a WriteConflict; the driver retries them, and on the retry the winner's committed booking makes their insert fail on the unique index (E11000 → 409)."
   - §10.3: replace "variable-length bookings would need a per-court document that serialises bookings" with "the fence already serialises bookings per court; the unique index is the invariant that holds even if a code path forgets the fence (walk-ins, waitlist). The cost is that bookings on one court commit one at a time: harmless at ~10 slots per court per day, visible only in the 50-on-one-slot burst (C1 p95 1.1 s). Variable-length bookings would keep the fence and drop the grid-based index."
   - Redraw Fig. 6 with the fence step at the top and the ChargeOnce wrapper. Enlarge it to full width so the text is at least 7.5 pt.
2. **Remove the two overclaims (F-2, F-3). [A2]**
   - p.18: "the API's database role cannot drop collections, indexes or validators".
   - p.3: "hourly backups are checksummed and, with a passphrase set, AES-256 encrypted (shown on a production-style stack)", until the server setting is confirmed.
   - Add risk "R16 compromised API can `deleteMany`/`updateMany` (role allows remove/update); bounded by hourly backups" with L/I.
3. **Make the evidence ship with the code (F-6, F-9, A2 "code"). [A2]**
   - Commit `_shared/evidence/after-fixes-2026-11-15/`, the three new scripts, and the outputs of `scale.js`, `dw.js`, `dw2.js` and `stats.js` (save them as `.txt`; re-run if needed).
   - Build the zip from that commit and say so in Appendix A ("code at 94f39f2; evidence added in <hash>").
   - Add the missing scripts to README §7's evidence table: `db_evidence.js`, `rate_limit_default.py`, `db_prod_evidence.sh`, `backup_restore_prod.sh`, `412-final/evidence/*.js`.
4. **Resolve the Appendix TODO the writer could have resolved (C-2).** README already has the unzip step (lines 128–135), the dev-auth note (line 137) and the evidence-scripts section (lines 260–271). Delete the `[[TODO-TEAM: if not already done…]]` note on p.19 and name these README locations instead. **[C1]**
5. **Align the README with the report (F-9). [A2]**
   - E2E row: "19 tests × 5 projects (incl. Edge), 95/95 on 16 Nov".
   - §9 last drill: "16 Nov, production-style stack, single-collection restore 2.3 s".
   - Zip example: `COSC412-Group<N>-PadelHub.zip`.
   - Change "Last result (15 Nov 2026)" to 16 Nov where it applies.
6. **Show the earlier reports properly ("including the previous progress reports").** Do either or both: **[brief compliance, C1]**
   - (a) Re-append the submitted Proposal and PR1 (and PR2 once submitted) as clearly labelled appendices B–D, outside the "concise" body. The committed build already had these images.
   - (b) Add a short "What changed since each report" table at the start of Parts A–C: report section → this section → changed/unchanged.
   Also carry over one Compass/mongosh screenshot from PR1 and PR2's security checklist as a table (Requirement · Control · Evidence · Status).
7. **Fix the risk-register inconsistency and NFR02 (F-7, F-8). [B1]**
   - R1: "host loss without the off-site copy loses all data since the last off-site copy; with it, up to 24 h (nightly) or 1 h (hook)".
   - Raise R2's L to 2 until the off-site copy is confirmed.
   - Table 1: change NFR02 "Met in" to "§9 (8 Nov, pre-fix code); burst p95 1.1 s, R13", or re-run k6 `load.js` on 94f39f2 locally and report it.
8. **Strengthen the scale test (F-6). [B1]** Re-run `scale.js` with, for example, 10 % `confirmed` future slots, so `uniq_confirmed_slot` appears in the index sizes and the guard lookup's explain is shown at 730k. Fix the cache formula (F-5).
9. **Close the precision points F-11 to F-18. [A2, B1]** These are one-line edits each. PR2 must say 37 transactional operations before it is submitted on 19 Nov.
10. **Layout pass. [C1]**
    - Fill or remove the whitespace on pp.3, 11, 16 and 17: let Table 1 split, enlarge Fig. 6, and move Table 15 up beside Table 14.
    - Set terminal figures with `white-space: pre`, reduce the column content so lines fit, or render them as images at full width.
    - Rotate Fig. 2's page to landscape (`@page` rule) or crop the ER to the four core collections at a readable size.
    - Raise Fig. 4 text to at least 8 pt.
    - Split Table 6's merged row.
    - Consider 11 pt body text.
11. **Reduce ID clutter (L-9, L-10). [C1 clarity]** Remove P-/D-/T- IDs from running prose (keep them in Table 16 and Appendix A). Define R- and C-ids where first used. Move evidence paths into one appendix table.
12. **Team section. [C1]**
    - Fix the counts to the log (171 rows; 34 shared), or fix the log.
    - Add one line on how work was coordinated and reviewed. The four merged PRs had 0 GitHub reviews; say how review happened (in person, pairing) rather than leaving it unexplained.
    - Make each member's *database* contribution concrete. Ziyad: optimistic versioning (C2), the slot grid that makes the unique guard possible, the k6 race, and running the production MongoDB host. Hussain: input guard (Table 8), validators and mock data in PR1, `check_integrity.py`, the 8 Nov drill.
    - Fill Table 18.
13. **Add a "Challenges" heading (or rename §11 "Challenges, risks and fixes")** with 4–5 of the database challenges from `docs/challenges.md`: replica set + keyFile + first user; least-privilege user vs `collMod` (setup as root); Mongo 8 on CI kernels; rate limit vs the k6 race; the strict validator rejecting a walk-in field. The brief lists "challenges/analysis" explicitly. **[brief compliance, B1]**
14. **Add a sample booking document and one real T1 code excerpt** (the insert + conditional upsert, about 12 lines) in §2/§7, so "thoroughly explains schema, transactions" is shown, not described. **[A2]**

### What still keeps each criterion below 5

- **A2:** F-1/F-4 (stale and misattributed T1), F-2/F-3 (overclaims), README misalignment (F-9), and evidence not in the submitted commit. Fixes 1, 2, 3 and 5 lift A2 to 5.
- **B1:** the missing per-court serialisation analysis (F-1), unverifiable/unrepresentative scale numbers (F-6), the R1/R2 inconsistency (F-7) and unproven NFR02 (F-8). Fixes 1, 7 and 8 (plus 13 for the brief's "challenges") lift B1 to 5.
- **C1:** whitespace and wrapped figures (L-1 to L-5), the resolvable Appendix TODO, ID clutter, ownership count mismatch, and the missing coordination/review statement. Fixes 4, 10, 11 and 12, with Table 18 filled, lift C1 to 5. Contribution imbalance (Abdulla 57 % of single-owner commits, all 15 Nov fixes) can't be fixed in writing, but it is honestly disclosed. Showing each teammate's concrete database deliverables is what keeps it from costing a mark.
