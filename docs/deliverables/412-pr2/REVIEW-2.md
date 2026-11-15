# Instructor review 2: COSC 412 Progress Report 2 (PadelHub)

**Reviewed:** `COSC412-Progress-Report-2-PadelHub.pdf` (7 pages, A4, built 16 Nov 00:28 UTC+3) and its source `index.html`, which matches the PDF.

**Graded against:**
- the brief `COSC412_Fall-2026_Final_Project.pdf`: §3 item 3, the detailed "Progress Report 2" section, the evaluation notes and Rubric C;
- `rubrics.md` §C;
- a 5–6 page limit.

**Fact-checked against:**
- `EVIDENCE.md` ("Re-run after fixes", 15–16 Nov) and `FACTS.md`;
- the code on `main` at **94f39f2**;
- the evidence files in `_shared/evidence/after-fixes-2026-11-15/`;
- `gh pr list`;
- the submitted Progress Report 1 and Proposal.

**Rendering:** all 7 pages were rendered with PyMuPDF at 110 dpi (whole page) and 200 dpi (Figures 1 and 2), and font sizes were measured from the PDF text layer.

---

## 1. Scores (Rubric C, each criterion 33.3 %)

| Criterion | Score | Justification against the level descriptors |
|---|---|---|
| **A2: Database Integration and Advanced Implementation** | **4 / 5 (borderline 5)** | Every element of the 5-point descriptor is implemented and backed by real output: CRUD through the API (Table 2), `run_txn` with majority concerns, the 50-request race, the version conflict, the rollback, the RBAC matrix, a database-level privilege probe, injection tests, and an encrypted backup with a restore drill that ran through `restore.sh`. Three things hold it at 4 for a strict marker. (a) The brief's expected output is "screenshots of tested operations", but the report has just one figure with two cropped UI screenshots; every database test is re-typed into a table. (b) The report describes the booking transaction (§5, C3, §8.1) as it was **before** the write-skew fix, not as the code that produced the numbers (E1, E2). (c) "Every multi-document write runs in a transaction" is not true of the code (E3). Fix (a) and (b) and this is a 5. |
| **B1: Critical Analysis of Reliability and Security** | **4 / 5 (borderline 5)** | Section 8 is genuinely critical. It covers index vs. locks, write skew, a side effect inside a retryable callback, the limits of single-node "majority", `directConnection`, point-in-time dumps, lockout as denial of service, and a gap/risk/mitigation table. It is "sound evaluation with minor omissions". It falls short of 5 for three reasons. (1) The headline paragraph "How the race actually resolves" is wrong for the deployed code: the first write is now the court fence, so the conflict happens there, not at the index insert. (2) The cost of the team's own fix is never evaluated: every booking on a court, for any slot, is now serialised. (3) The read-concern claim is imprecise (E6), and the backup checksum is presented as tamper protection although it sits on the same host (E10). |
| **C1: Team Collaboration and Reporting Quality** | **3 / 5** | The report's own figures show uneven participation, and the real figures are more uneven (E7): Abdulla 113 of 172 logged commits (55 owned, 23 "backup" in teammates' areas, 35 shared), Hussain 38, Ziyad 21. All commits use one identity. None of the five merged PRs has a GitHub review (E8), and the report misstates what Report 1 said about reviews. No section authorship is shown (TEAM-NOTES item 4 is still a TODO). On reporting quality: 7 pages against a 5–6-page limit with "Page x of 7" printed on every page, four tables broken across pages with orphaned rows, and two references never cited. Presentation fixes can lift this to 4. The participation numbers will keep it from 5 unless the report shows coordination some other way (§6, fix 9). |

**Estimated mark (strict): (4 + 4 + 3) / 15 × 15 = 11 / 15.** A lenient marker would give 12–13. With fixes 1–9 below, A2 → 5, B1 → 5 and C1 → 4 are realistic, for **14 / 15**.

---

## 2. Brief requirements: met, thin or missing

| Requirement (brief §3 item 3 + detailed PR2 section) | Status | Where / note |
|---|---|---|
| MongoDB connection and CRUD through the API | **Met** | §2 "Connection"; Table 2 (C/R/U/D with the MongoDB operation and evidence); Table 1 (94 operations) |
| Demonstrate transaction safety / concurrency handling | **Met** | §5, Tables 4–5 (C1–C5) |
| Define and test RBAC (admin/user privileges) | **Met** | §4, Table 3 (5 identities × 16 endpoints, live codes), route-policy test, DB-level role probe |
| Plan and document backup & recovery (mongodump/mongorestore) | **Met** | §6, Table 6 (encrypted backup → drop → `restore.sh` → verify), RPO stated |
| Propose data-validation and input-sanitisation techniques | **Met** | §7 (five layers) and Table 7 (13 cases, 6 shown) |
| Report 5–6 pages | **Over by one page** | 7 pages including the cover, with "Page 1 of 7" in every footer (§4) |
| Architecture diagram | **Met** | Figure 1, legible at print size (≈7.9 pt text) |
| API endpoints accessing MongoDB | **Met** | Tables 1–2 |
| Security plan | **Met** | Table 8 checklist (Done/Partial) + Table 9 (gaps, risks, mitigations) + "Fixed" box |
| Concurrency and recovery considerations | **Met** | §5, §6, §8 |
| **Testing screenshots** / "Screenshots of tested operations" | **Thin** | The only screenshots are Figure 2: two cropped UI captures, a declined card and a login warning. There are no screenshots of the database-level tests: the race result, the rollback counts, the RBAC run, the `Unauthorized (13)` probe, the restore drill, or `explain`. The team has these as PNGs (`after-fixes-2026-11-15/concurrency.png`, `rbac-matrix.png`, `db/app-user-denied.png`, `backup/4-restore.png`, `db/explain-availability.png`) but re-typed them into tables. |
| Integrate CRUD endpoints with **Express** API | **Deviation, justified** | §1 "FastAPI instead of Node/Express" (decision T7). Fine, but "Both proposals" is confusing to a COSC 412 reader (§5). |
| Authentication middleware and RBAC | **Met** | §4 + Figure 1 layers 1–3 |
| Test concurrency: simulate simultaneous updates, describe conflict handling | **Met** | C1, C2 and C4 + Table 4. The description of *how* C1 resolves is outdated (E1). |
| Backup/restore script or Atlas snapshot demo | **Met** | `backup-loop.sh` + `padelhub_db/restore.sh`; drill on a production-style stack. Not on the production server (stated honestly in 8.5). |
| Security checklist (input validation, encryption, access control) | **Met** | Table 8, mapped to the MongoDB Security Checklist and OWASP |
| Follow industry best practice | **Met** | MongoDB checklist, OWASP Top 10, NIST 800-63B cited. Refs [1] and [3] are never cited in the text. |
| Evaluation notes: clarity, logical flow, conciseness | **Mostly met** | Dense but clear. Internal jargon (T7/T17, "item 5", evidence folder paths) and stale "fixed after" wording hurt the flow (§5). |

---

## 3. Factual and technical errors (with page numbers)

38 claims were checked against code and evidence. Errors come first, in order of how much a database marker would care. The verified claims follow.

### Errors

**E1. p6 §8.1 "How the race actually resolves" and p4 §5 transaction order: they describe the code before the write-skew fix.**
In `backend/app/services/bookings.py` at 94f39f2, the booking callback's **first** step is `fence_and_recheck()`. It does a `find_one_and_update` on the **court** document (`$inc: {fence: 1}`), re-reads the club, and re-checks bookability (lines 54–69 and 189). Only then come the booking insert (215), the counter upsert (216), the charge (223), the payment, the notifications, the waitlist delete and the audit entry.

So the report is wrong in two places:
- §5: "The booking transaction runs in this order: insert the booking … upsert the daily counter, charge …" leaves out the fence and re-check.
- §8.1: "When two transactions insert the same index key, the second hits a write conflict at the insert, not at commit." In C1 (16 Nov, on 94f39f2) all 50 transactions write the **same court document first**, so they conflict on the fence. `with_transaction` retries the losers with back-off (PyMongo 4.19 does back off: `client_session.py:407-413`). Each retry then passes the fence after the winner commits and gets E11000 from `uniq_confirmed_slot`. The unique index is still the final guard, but it is no longer where the conflict happens.

The analysis also leaves out the cost: the fence **serialises every booking on a court, for every slot**. Two players booking 18:00 and 21:00 on court 1 now write-conflict, and one of them retries. That is a real throughput trade-off, and it is exactly the kind of decision B1 asks you to justify. Note too that §8.1 Limit 1 still says, in the present tense, "The booking transaction does not read or write the court or club document". Then it says "Fixed after the evidence run", although the evidence was re-run after the fix (p2 says all results are from 94f39f2).

**Fix:**
- §5 order: "fence the court and re-check the slot → insert the booking → upsert the counter → charge → payment, notifications, audit".
- §8.1: "Every booking first increments a `fence` field on its court, so two bookings on the same court write-conflict on that document; the driver retries the loser with back-off, and once the winner has committed the retry fails with E11000 on `uniq_confirmed_slot`. The index remains the guarantee if the fence is ever bypassed (walk-ins, a future code path). Cost: bookings on one court are serialised even for different slots; at ≤ 10 slots a day per court this is acceptable, and the C1 p95 includes these retries."
- Limit 1: past tense ("did not … ; now writes a fence (item 5)").

**E2. p5, C3 explanation: "C3 rolls back the two writes made before the decline."**
There are **three**: the court fence `$inc`, the booking insert and the counter upsert. The decline is raised at `card.charge()` (line 223), after all three.

The same sentence says the idempotency key "and its 402 response are saved after the abort". That is half right. Since fix 6, the key row is **inserted before** the transaction, outside it (`services/idempotency.py` `_reserve`), and the 402 body is written into that row afterwards. That is why it survives the rollback.

**Fix:** "C3 rolls back the three writes made before the decline (court fence, booking, day counter) … idempotency_keys grew by one (50→51) because the key is reserved before, and outside, the transaction, and its 402 response is stored after the abort."

**E3. p2 §1 and p4 §5: "Every multi-document write runs in a majority-acknowledged transaction" / "Every multi-document write goes through one helper, run_txn."**
This is not true of the code. These multi-document writes run outside any transaction:
- `jobs.complete_finished`: `bookings.update_many` (`services/jobs.py:39`);
- refresh-reuse revocation: `sessions.update_many` (`services/auth.py:319`);
- mark all read: `notifications.update_many` (`api/v1/notifications.py:69`);
- waitlist expiry: `delete_many` (`jobs.py:175`).

Each of these is safe on its own: idempotent, single-collection, and per-document atomic. But a MongoDB marker reads "multi-document write" literally.

**Fix:** "Every write that must change several documents *together* (across documents or collections) runs in one transaction through `run_txn`; idempotent bulk updates on one collection (session revocation, marking bookings completed) run without one, because each document's update is atomic and safe to repeat."

**E4. p4 §5: "There are 36 transactional service functions: 33 behind API routes and 3 in the background jobs loop."**
`grep "await run_txn("` over `backend/app/services` finds **37** call sites at both e17f816 and 94f39f2: 34 outside `jobs.py`, plus 3 in it. FACTS' "36" appears to be an off-by-one.

**Fix:** recount, and write "37 (34 behind API routes, 3 in the jobs loop)", or say "about 35 behind API routes" if some are counted differently. Either way, state how they were counted.

**E5. p5 Table 6, "Restore" row: `COLLECTION=reviews padelhub_db/restore.sh`.**
As printed, this restores into the default target `padelhub_restore`, not the live database. So "reviews 0 → 27" in the live collection would not follow from it. The drill actually ran `COLLECTION=reviews ALLOW_LIVE_RESTORE=yes padelhub_db/restore.sh <archive>.enc padelhub` (`backup/4-restore.txt`). §6 also undersells `check_integrity.py` as checking only "that shares match prices and payments match the ledger". It also checks "at most one confirmed booking per (court, slot)" and "club ratingSum/ratingCount = visible reviews" (`check_integrity.py` docstring, checks 4–5). That second check is exactly the one that matters after a **one-collection** restore of `reviews`: the club rating counters live in another collection and could disagree with the restored reviews.

**Fix:**
- Print the real command: `COLLECTION=reviews ALLOW_LIVE_RESTORE=yes restore.sh <archive> padelhub`.
- In §6: "…checks shares, the payment ledger, one confirmed booking per slot, and that each club's rating counters match its reviews. That last check matters for a one-collection restore, because the counters live in `clubs`."

**E6. p6 §8.2: "Majority read concern, committed at majority, gives each transaction a consistent snapshot."**
This is imprecise MongoDB semantics. Per the MongoDB "Transactions and Read Concern" docs, the read concern level that *guarantees* a snapshot of majority-committed data is `"snapshot"`. `"majority"` inside a transaction guarantees majority-committed reads **only if the transaction commits with `w: "majority"`**. That is the case here, so the system is fine; the sentence is what is wrong. "committed at majority" also reads like a typo.

**Fix:** "Reads use read concern `majority` and the transaction commits with `w: majority`, so what a transaction read was majority-committed and cannot be rolled back. MongoDB's documented snapshot guarantee is read concern `snapshot`, which we would switch to if a transaction ever reads several documents that must agree."

**E7. p7 §9: "docs/commit-ownership.md records each one's owner (163 rows). Owned: Abdulla 51, Hussain 38, Ziyad 21; Abdulla also has 20 'backup' … and 33 shared."**
These numbers are stale. The log on `main` (94f39f2) has **172 rows** and its own totals table says: Abdulla 55 owned + 23 backup + 35 shared = **113**, Hussain 38, Ziyad 21.

**Fix:** update the numbers. Expect the marker to divide 113 by 172 (66 %) and 21 by 172 (12 %), and see §6, fix 9.

**E8. p7 §9: "The proposal and Report 1 promised one reviewer per pull request, but the four merged pull requests have no recorded GitHub reviews."**
Two problems:
- There are **five** merged PRs (#1, #8, #9, #10 and **#11**, merged 15 Nov 20:29 UTC), all with 0 reviews (`gh pr list --state merged`).
- Report 1 did not *promise* reviews. It stated as fact, in its Team Contributions section, that "each task was done on a feature branch … and merged through a pull request reviewed by a second member". A marker who compares the two reports will see a contradiction that the wording hides.

**Fix:** "five merged pull requests"; and "Report 1 said each pull request was reviewed by a second member; those reviews happened outside GitHub [if true: say how, e.g. in the Sunday stand-up], so none is recorded." Do not call it a promise.

**E9. p3 Table 3, p5 Table 7, p3 Table 2 (explain) and Figure 2: run dates.**
The captions say "15 Nov", but the files used are the re-run outputs, stamped **2026-11-16 00:18** (`rbac-matrix.txt`, `injection.txt`), and p2 says every result is from the 16 Nov re-run. Separately, Figure 2's caption says "the declined test card from C3". C3 was a scripted API call (`concurrency.py`); the screenshot comes from the separate `screens.mjs` UI run on 15 Nov (EVIDENCE §A, `11-card-declined-nothing-booked.png`).

**Fix:** use "16 Nov" consistently, or "re-run 15–16 Nov". For Figure 2: "the same decline as C3, made through the UI".

**E10. p5 §6 / p6 Table 8: the backup checksum presented as tamper detection.**
"One byte appended to an archive made restore.sh stop with 'checksum mismatch'" is correct. But the `.sha256` file sits next to the archive on the same host, so anyone who can change the archive can rewrite the checksum too. That protects against corruption, not tampering. Also, the backups use AES-256-**CBC** (`backup-loop.sh`: `openssl enc -aes-256-cbc -pbkdf2 -iter 600000`), which has no authentication tag.

Encryption is also inconsistent across the report:
- §6 says off-site copies are "optionally age-encrypted";
- Table 8 and fix 3 say AES-256;
- Figure 1 shows neither;
- nowhere does it say whether `BACKUP_PASSPHRASE` is set **in production**. `compose.yaml` defaults it to empty, which means plain archives.

**Fix:**
- One line in Table 9: "checksum detects corruption, not tampering; sign or store the checksum off-host".
- In §6: "Local archives: OpenSSL AES-256-CBC with PBKDF2 when `BACKUP_PASSPHRASE` is set (set in production: yes/no); off-site copies: optionally `age`".

**E11. p2 §1 "From Atlas …": the 4 dropped indexes are not named.**
Two of them, `geo_location` (2dsphere) and `club_text`, are Report 1's "clubs near me" and keyword-search indexes (PR1 Table 3, queries R1–R2). A marker comparing the two reports will ask where "near me" went.

**Fix:** "(the 2dsphere and text indexes from Report 1, a user text index and a payments index; 'near me' was dropped and keyword search uses an escaped regex)".

**E12. p6 §8.1 Limit 3 (sharding): correct, but incomplete now.**
A unique index on a sharded collection must be prefixed by the shard key, and `{clubId, courtId, slotStart}` matches Report 1 §6.1–6.2. Verified. But Report 1 §6.2 also noted that the booking transaction would become a distributed transaction. With the fence on `courts` (unsharded, on the primary shard) and the counter in `booking_day_counters`, every booking would touch at least two shards.

**Fix:** add "…and the booking transaction would span the bookings shard and the primary shard (court fence, day counter), so it becomes a distributed transaction with two-phase commit, as Report 1 §6.2 anticipated."

**E13. Minor wording that a marker may flag.**
- p2: "Both proposals chose FastAPI". A COSC 412 marker has seen one proposal. Write "Our proposal chose FastAPI".
- p6 §8.1: "Both likely explain the C1 p95". It is unclear what "both" refers to. Say "the retries and the alternatives lookup", and add the fence (E1).
- p4: Figure 2's login screenshot shows the warning text, not the 423 lock. The caption is honest, but the 423 itself is shown nowhere (it is only in `auth-security.txt`).

### Claims verified as correct

| # | Claim (page) | ✔/✘ | Source |
|---|---|---|---|
| 1 | `run_txn` = `with_transaction(read_concern majority, write_concern majority, primary)` (p4) | ✔ | `db/transactions.py:21-28` |
| 2 | Driver retries the callback on transient errors, with back-off (p4, p6) | ✔ | PyMongo 4.19.0 `client_session.py:407-413` (exponential back-off) |
| 3 | One `AsyncMongoClient(retryWrites=True)` per process, as `padelhub_app` (p2) | ✔ | `db/client.py:15`; `deploy/compose.yaml` app URI |
| 4 | `uniq_confirmed_slot` `{courtId, slotStart}` unique, partial `{status:"confirmed"}` (p4) | ✔ | `db/schema.py:409-414` |
| 5 | Daily limit: upsert `{_id:"user:day", count:{$lt:2}}` + `$inc`; full → duplicate `_id` → DAILY_LIMIT, whole booking rolls back (p4) | ✔ | `bookings.py:28, 216-221`; correct upsert semantics (no match → insert with the same `_id` → E11000) |
| 6 | Version filter + `$inc version` → 409 VERSION_CONFLICT with latest doc (p3, p4) | ✔ | `manager_settings.py`; C2 output |
| 7 | Charge once per booking even if the callback retries (p6, p7) | ✔ | `payments/gateway.py:135-161` `ChargeOnce` (reuse + void) |
| 8 | Write-skew fence (fix 5) | ✔ exists | `bookings.py:54-75` (but the report's description is outdated, E1) |
| 9 | Idempotency key reserved before the work (fix 6); parallel duplicate gets replayed 201 (C4) | ✔ | `services/idempotency.py`; `concurrency.txt` §4 |
| 10 | Booking order (p4) | ✘ | E1 |
| 11 | "Every multi-document write in a transaction" (p2, p4) | ✘ | E3 |
| 12 | 36 transactional functions (p4) | ✘ | E4 (37 call sites) |
| 13 | `padelhubApp` = find/insert/update/remove (+ list/stats/killCursors), no drop/createIndex/collMod (p4, p6) | ✔ | `deploy/mongo/init.js`, `app/db/roles.py` |
| 14 | drop, dropIndex, createIndex, collMod, dropDatabase → Unauthorized (13) (p4) | ✔ | `db/app-user-denied.txt` |
| 15 | `--noscripting`; `$where` → "no globalScriptEngine…" even as root (p4) | ✔ | `entrypoint.sh`; `db/noscripting.txt` |
| 16 | Single-node RS, keyFile auth, `--bind_ip_all` on the private network only, no published Mongo port, app on 127.0.0.1:8088 only (p2, p6) | ✔ | `entrypoint.sh`, `compose.yaml` |
| 17 | Root used only by the one-off setup container (p2) | ✔ | `compose.yaml` `setup` service |
| 18 | `directConnection=true` in the URI (p6) | ✔ | `compose.yaml` |
| 19 | Hourly `mongodump --gzip --archive` as `padelhub_backup` + SHA-256; keep 168 (p5) | ✔ | `backup-loop.sh`, `compose.yaml` |
| 20 | Backups AES-256 when a passphrase is set; wrong passphrase → "bad decrypt" (p5) | ✔ | `backup-loop.sh` (AES-256-CBC, PBKDF2 600k); `backup/2-backup.txt` |
| 21 | `restore.sh`: checksum → decrypt → restore into `padelhub_restore` unless explicit flag → counts → integrity (p5) | ✔ | `padelhub_db/restore.sh` |
| 22 | Restore drill numbers: 23,424 B, ~1.4 s, reviews 27→0→27, 2.3 s, 14/14 counts, "checked 157 bookings, 123 card ledger rows, 7 clubs · integrity OK" (p5) | ✔ | EVIDENCE re-run; `backup/4-restore.txt`, `6-integrity.txt` |
| 23 | Table 6 restore command (p5) | ✘ | E5 |
| 24 | Not point-in-time; `--oplog` needs a whole-instance dump (p7) | ✔ | correct mongodump semantics |
| 25 | 94 operations; 18/25/16/21/14 policies; per-router 8/9/7/13/10/4/5/21/14/3 (p2–p3) | ✔ | `rbac-route-policies.txt`; FACTS §5 recount |
| 26 | RBAC matrix cells (p3–p4) | ✔ | `rbac-matrix.txt` (identical to EVIDENCE D) |
| 27 | bcrypt cost 12; JWT 15 min; refresh 7 days, HttpOnly, SHA-256 stored (p3) | ✔ | `core/security.py:20`, `core/config.py:21-22`, FACTS §8 |
| 28 | 5 failures → 423 for 15 min; login 5/min + 20/h → 429 (p3) | ✔ | `services/auth.py:245-268`; `core/ratelimit.py:18` |
| 29 | Input guard `$`/dot → 422; body > 256 KB → 413 (p5) | ✔ | `core/input_guard.py:14` |
| 30 | explain: IXSCAN `club_day`, 5 keys, 4 docs, 1 ms (p3) | ✔ | `db/explain-availability.txt` |
| 31 | C1: 1×201, 49×409, 0×5xx, 1 row, p50 866 / p95 1,134 ms, 1.3 s (p4) | ✔ | `concurrency.txt` |
| 32 | C2, C3 counts (158/158, 159/159, 1/1), C4 201/201/201 (p4–p5) | ✔ | `concurrency.txt` |
| 33 | C5 runs in CI on MongoDB 7.0 (p5) | ✔ | `ci.yml:20` `MONGO_IMAGE: mongo:7.0` |
| 34 | 241 tests, 89.1 % coverage; 14 collections; 34 secondary indexes (p2) | ✔ | EVIDENCE re-run (241, 89.09 %, 34) |
| 35 | Shard key `{clubId, courtId, slotStart}` = Report 1's; unique index must be prefixed by it (p6) | ✔ | PR1 §6.1–6.2 |
| 36 | Commit-ownership numbers, "four" PRs (p7) | ✘ | E7, E8 |
| 37 | Run dates 15 Nov (Tables 2, 3, 7) | ✘ | E9 |
| 38 | MongoDB auditing Enterprise-only; Community has no encrypted storage engine (p6, p7) | ✔ | MongoDB docs |

### Consistency with Report 1

| Topic | Report 1 | Report 2 | Verdict |
|---|---|---|---|
| Collections / indexes | 7 / 11 | 14 / 34 (38 − 4) | Consistent, but name the 4 dropped indexes: two were PR1's geo and text indexes (E11) |
| Double-booking guard | `{courtId, slotStart}` unique partial | same | ✔ |
| Shard key and the unique-index rule | `{clubId, courtId, slotStart}`, distributed txn noted | same key; distributed txn not mentioned | Add one clause (E12) |
| Wallet, embedded waitlist | wallet debit in txn; `courts.waitlist[]` ≤ 20 | simulated card + ledger; `waitlist_entries` | Explained in §1 and §8.5 ✔ |
| Lockout | mock data: 30-minute lock | 15 minutes | Not mentioned; trivial, but one word in §1 avoids a query |
| Backups | hourly, kept 30 days, RTO < 30 min, RPO < 1 h | hourly, kept 7 days, RTO unmeasured | Acknowledged in §8.5 ✔ |
| `club_daily_stats` nightly `$merge` | planned | still open | Acknowledged ✔ |
| PR reviews | "merged through a pull request reviewed by a second member" | "promised … no recorded reviews" | **Contradiction, softened by wording** (E8) |

---

## 4. Legibility, layout and page limit

**Page limit.** The PDF has 7 pages: a cover and six dense content pages. Every footer prints "Page n of 7", so the marker does not have to count. Many markers exclude a cover, but a strict one will apply "5–6 pages" to the file. This is the cheapest mark to protect.

**Type sizes (measured).**

| Element | Size |
|---|---|
| Body | 10 pt |
| Tables | 8.5 pt |
| Code in tables | 7.6–7.9 pt |
| Captions | 7.6 pt |
| Figure 1 text | about 7.9 pt equivalent |
| Footer | 6.4 pt |

All are legible on paper at 100 %. Captions and in-table code are at the lower limit, and pages 3–7 have almost no white space.

**Figures.**
- **Figure 1** is clear and correct. The arrows run cloudflared → app → MongoDB, setup → MongoDB, MongoDB → backup → host folder. The backup box says "mongodump + SHA-256 file" but not "encrypted (AES-256)", although the report treats encryption as a fix.
- **Figure 2** is sharp at 200 dpi. But it sits in §5 while half of it (the lockout) belongs to §4, and neither crop shows a database operation.

**Broken tables and orphans.**

| Page break | What is left behind |
|---|---|
| p2 → p3 | Table 1 leaves only its header and one row ("auth") at the foot of p2 |
| p3 → p4 | Table 3 carries its last two rows to p4 |
| p4 → p5 | Table 5 is split between C3 and C4 |
| p5 → p6 | Table 7 carries a single row ("Stored XSS") to p6 |

Headers repeat, which helps, but a marker reads four broken tables as unpolished layout. Use `break-inside: avoid` on tables of eight rows or fewer, or move the table.

**Code block, p4 ("Database level").** "DENIED reviews.drop(), …, dropDatabase ->" wraps so that "Unauthorized (13)" lands alone on the next line. Shorten the line or break it on purpose.

**Contents line on the cover.** It has no page numbers. That is fine for a progress report (the brief requires a table of contents only for the final report), but the cover could absorb the title block and free a page (§6, fix 1).

---

## 5. Writing quality

Clear, plain, mostly concise. Sentences are short, claims carry numbers, and each test names its script and run. This is well above the usual standard. What costs marks:

- **Internal jargon.**
  - Decision codes: "decision T17 in our decision log", "decision T7".
  - Bare cross-references: "item 4", "item 5", "item 6".
  - Repository paths: `after-fixes-2026-11-15/db/app-user-denied.txt`, `docs/deliverables/_shared/FACTS.md §5`.
  - A marker cannot open these. Keep one "evidence index" sentence and drop the inline paths.
- **Stale "fixed after the evidence" phrasing** in §8.1 Limits 1–2, next to p2's statement that all results are post-fix (E1).
- **Ambiguities.** "Both proposals" (p2); "Both likely explain" (p6); "committed at majority" (p6).
- **Mixed tenses.** "The booking transaction does not read or write the court" is followed straight away by "Fixed …".
- **References [1] and [3] are listed but never cited.** Cite [1] in §8.1 (write conflicts) and [3] at Table 4 (partial index), or remove them.
- **No closing line.** The report ends on §9 and the references. One sentence of "what PR2 proves, what remains for the final report" would help the logical flow the evaluation notes ask for. It is optional if space is tight.

---

## 6. Fixes, ordered by impact on the mark

| # | Fix | Criterion and effect | Effort |
|---|---|---|---|
| 1 | **Fit the report into 6 pages, cover included.** Merge the cover into a compact title block at the top of p1 (university, course, title, team table, date, links: about 1/3 page). Then: shorten Table 1 to 6 rows, or merge it into Table 2; cut Table 7 to 4 rows; drop the inline evidence paths. Keep the footer "Page n of 6". | C1: removes the page-limit deduction | Medium |
| 2 | **Add real screenshots of the database tests.** One figure with 2–3 tight crops from the existing PNGs: `concurrency.png` (C1 lines + C3 count table), `db/app-user-denied.png` (Unauthorized 13), `backup/4-restore.png` (checksum ok → reviews 27). Crop to about 6 lines each, at ≥ 8 pt equivalent. Pay for the space by replacing the login crop in Figure 2, or by shrinking Table 6 to two rows. | A2: closes the only "thin" brief item; this is the main thing holding A2 at 4 | Medium |
| 3 | **Rewrite §8.1 "How the race resolves" and §5's order for the fenced transaction**, and evaluate the fence's cost (per-court serialisation) (E1). Fix the Limit 1 tense. | B1 and A2: corrects the headline analysis and adds the missing trade-off; the main thing holding B1 at 4 | Small |
| 4 | **Fix C3's "two writes" → three, and the idempotency explanation** (E2). | A2 / B1 accuracy | Trivial |
| 5 | **Reword "every multi-document write"** (E3), and recount the `run_txn` sites (E4). | A2 / B1 accuracy | Trivial |
| 6 | **Fix Table 6's restore command and describe the full integrity check**, including rating counters after a one-collection restore (E5). | A2 / B1 | Trivial |
| 7 | **Correct §8.2's read-concern sentence** (E6). Optionally switch `run_txn` to `ReadConcern("snapshot")` and say so. | B1 (MongoDB rigour) | Trivial |
| 8 | **Backups:** state whether production sets `BACKUP_PASSPHRASE`, reconcile the AES-256 and `age` wording, add "encrypted" to Figure 1, and add the "checksum ≠ tamper-proof" row to Table 9 (E10). | B1 / A2 | Small |
| 9 | **C1 evidence of coordination.** Update the commit numbers (172 rows; 113/38/21) and the PR count (5) (E7, E8). Restate the Report 1 review claim honestly. **Add a "Section owner" column to Table 10**, so each member authored and ran evidence for named sections (fill TEAM-NOTES item 4). If Ziyad and Hussain ran the 16 Nov evidence, say who ran which script. Have one teammate leave a real approving review on the next PR before submission, and cite it. | C1: 3 → 4. A 5 needs visible coordination, which only these additions can show. | Small (needs team input) |
| 10 | **Fix the orphaned table rows** (Tables 1, 3, 5, 7) and the wrapped code line (§4). | C1 presentation | Small |
| 11 | **Dates and captions:** use "16 Nov" consistently for the re-run, and change Figure 2's "from C3" to "the same decline as C3, through the UI" (E9). | C1 / accuracy | Trivial |
| 12 | **Name the 4 dropped indexes and the "near me" change; add the distributed-transaction clause to the sharding limit** (E11, E12). Mention the 30 → 15-minute lockout change. | B1 / consistency with Report 1 | Trivial |
| 13 | **Writing:** "Our proposal", resolve "Both likely explain", drop the T7/T17 codes and inline paths, and cite refs [1] and [3] (§5). | C1 | Trivial |

### Does anything still keep a criterion below 5?

**Yes, as submitted, all three criteria are below 5:**

- **A2 (4).** The thin "screenshots of tested operations" (fix 2), plus the outdated transaction description (fixes 3–5). Fixing these makes A2 a solid 5.
- **B1 (4).** The §8.1 race explanation is wrong for the deployed code, and the fence's cost is not evaluated (fix 3), plus the read-concern imprecision (fix 7). These are small text changes, and with them B1 is a 5.
- **C1 (3).** Uneven participation in the team's own numbers, no recorded PR reviews, no section ownership, and 7 pages. Fixes 1, 9, 10 and 11 make this a defensible 4. A 5 is unlikely unless the report shows each member authoring and testing named parts, because the commit split (66 % / 22 % / 12 %) is visible to the marker.
