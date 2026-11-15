# Review 2: COSC 412 Poster/Presentation + Project Demo (PadelHub)

Reviewed on 16 Nov 2026 against main 94f39f2. Sources:
- the brief (`docs/course-briefs/COSC412_Fall-2026_Final_Project.pdf`, §3 item 5, the Final Report "Presentation" bullet and rubric E);
- `docs/cosc412-databases/rubrics.md` §E;
- `_shared/EVIDENCE.md` ("Re-run after fixes") and `FACTS.md`;
- the backend code.

What I read or rendered:
- every slide of the PDF;
- every slide and speaker note in the PPTX, including the 10 hidden appendix slides;
- the A1 poster;
- `DEMO-SCRIPT.md` and every file in `demo/`.

No files other than this one were changed.

**Bottom line:** the deck is much stronger than in Review 1. The weak point is now the newest fix. The deck added the P-38 fence as step 1 of the booking transaction but kept the old explanation of the race. That explanation is now wrong in the slide 8 subtitle, the slide 8 notes, slide 13 ("0 retries measured"), the poster and the Q&A answers. An examiner who asks "so what happens to the 49 losers at step 1?" will expose it. That issue alone keeps **A2** and **B1** below 5. Stale contribution numbers keep **C1** at 4.

---

## 1. Scores (rubric E, 5 points each)

| Criterion | CLO | Score as submitted | Justification against the level descriptors |
|---|---|---|---|
| Demonstration of Advanced Database Knowledge | A2 | **4** | **What reaches the 5 descriptor:** CRUD (all four letters live, each by its owner), transactions and rollback, two kinds of concurrency control, RBAC, injection and backup/restore are all demonstrated live and rehearsed on 94f39f2. **What keeps it at 4 ("few technical gaps"):** (a) the explanation of the headline transaction is out of date. With the fence, the losers conflict on the court document and are retried, but the deck still says the index decides the winner and that no retries happen (§3.1). (b) The live drill is not the encrypted `restore.sh` path that slide 11 shows (§5.3). (c) "No write skew" is claimed for every booking, but the manager walk-in path does not use the fence (§3.2). |
| Analytical Depth and Reflection on DB Challenges | B1 | **4** | **Strengths:** the "honest" boxes, the P-40 oplog trade-off, partial-restore drift, the sharding prefix rule and the 2PC cost are 5-level material. **What keeps it at 4 ("lacks some analytical detail"):** (a) the scaling insight on slide 13 rests on a measurement taken before the fence ("0 retries"), so the latency analysis is unsupported for the code being presented. (b) The default 15-minute plan skips slide 14 (scaling out) and slide 12 (security still open). The rubric names scaling explicitly, and slide 13 points to "shard plan on slide 14", a slide that is never shown. (c) The new fence is never analysed as a design trade-off: it serialises every booking on a court, even for different slots. |
| Team Collaboration and Presentation Delivery | C1 | **4** | **Strengths:** speaking time is balanced (5:05 / 5:05 / 4:55), each member presents and demos their own code, and the hand-over lines are scripted. **What keeps it at 4 ("minor lapses"):** (a) slide 16, the poster and the Q&A say 163 commits and 51/20/33 for Abdulla. `docs/commit-ownership.md` on main says **172 rows, Abdulla 55 owned / 23 backup / 35 shared (113)**. An examiner who opens the log sees different numbers on the one slide that proves teamwork. (b) Team TODOs are still open: group number, which commit each member opens, the projector test and the fallback video. (c) The 15:05 plan has no time for hand-overs (§5.2), so the closing team slides are the ones that get cut. |

**Projected: 12/15.** The deck can reach 15/15 with fixes 1 to 8 in §7. All of them are text, rebuild or rehearsal changes; none needs code. Fix 4 (walk-in) is a code change only if the team chooses to close the gap rather than disclose it.

---

## 2. Brief requirements that are missing or thin

| Requirement (brief) | Status | Fix |
|---|---|---|
| §3.5 "Submit the code in zip folder with your **group number**" | **Missing.** There is no group number on slide 1, on the poster or in any zip name. It is still `[[TODO-TEAM]]` in DEMO-SCRIPT §0 and §6. | Get the number, rebuild with `GROUP="Group N"`, add it to the poster header, and name the file `Group<N>-PadelHub.zip`. |
| §3.5 "Prepare a poster and present in the college event" / "PowerPoint if no poster event" | Both are prepared. Whether a poster event exists is unconfirmed (TODO 1). | Ask the instructor this week, because the poster has its own fixes (§4.2). |
| "Every team member must present and explain their own contribution" | Met (slide 16 plus per-slide owners). The numbers are stale (§3.4). | Update the numbers (fix 5). |
| Final-report bullet: presentation demonstrates "database architecture, application/database integration, security, concurrency, and recovery testing" | All are covered live. **In the 15-minute plan, security is shown only as RBAC and injection.** Slide 12 (DB role, `--noscripting`, encryption, still open) is skipped. | Fold the 3 strongest slide 12 items into slide 10 or 11 (for example "app DB user: drop → Unauthorized"), or show slide 12 for 30 s in place of the 45 s slide 6 (CRUD is already shown live). |
| Rubric B1 names "concurrency, **scaling**, security" | Scaling out is skipped in the 15-minute plan (§1, B1). | Add one line to the slide 13 Scaling card: "Next: 3-node RS → keep bookings unsharded, shard audit/notifications; cross-shard txn = 2PC". Change "shard plan on slide 14" to "plan in appendix", or show slide 14 in place of slide 6. |

---

## 3. Technical and factual errors

### 3.1 The race is described as it was before the fence (most important)

The code on main (`services/bookings.py:189`, `fence_and_recheck`) runs `courts.find_one_and_update({_id: courtId}, {$inc: {fence: 1}})` as the **first write** of every booking transaction. Inside a multi-document transaction, MongoDB does not wait for a write conflict; it aborts at once with `WriteConflict` labelled `TransientTransactionError`. So with 50 concurrent bookings for one court:

1. The first transaction to write the fence holds an uncommitted write on the court document.
2. The other 49 get `WriteConflict` **at step 1**, not at the insert. `with_transaction` re-runs their callbacks.
3. A retry also conflicts with any other loser that is holding the fence at that moment, so the losers pass through the court document roughly one at a time.
4. A retry that starts after the winner commits passes the fence, re-checks the rules (`check_bookable` does not look at existing bookings), and only then hits E11000 on `uniq_confirmed_slot`, which gives 409 `SLOT_TAKEN`.

Consequences for the deck:

| Where | What it says | Why it is wrong now | Fix |
|---|---|---|---|
| Slide 8 subtitle | "The unique partial index decides the winner" | The fence decides who goes first. The index is the guarantee that rejects the losers, and it would still hold without the fence. | "The court fence puts the bookings in order; the unique partial index guarantees one winner." |
| Slide 8 notes, "Precise mechanics" | "the losers' inserts conflict on the unique key … If the winner is still uncommitted, MongoDB can raise a WriteConflict …" | Losers no longer reach the insert while the winner is uncommitted. They conflict on the court document at step 1. | Rewrite using steps 1 to 4 above. |
| Slide 8 notes and DEMO-SCRIPT §5 | "serverStatus 58 started, 54 aborted, 4 committed … i.e. no retries; the time goes into queueing … not into retries" | The measurement is `demo/rehearsal-txn-counters.txt`, which DEMO-SCRIPT line 218 itself labels "before the fixes". The fence commit is 8bbbe80 (15 Nov 23:18). On 94f39f2, retries are expected. | Re-measure on 94f39f2 (`db.serverStatus().transactions` before and after `concurrency.py`) and quote the new `totalStarted`. Until then, say "retries are expected with the fence; correctness is unchanged". |
| Slide 13, Ziyad card | "INSIGHT: 0 retries measured: queueing + alternatives." | Same stale measurement, now in large text on a visible slide. | Replace it with the re-measured figure. For example: "Fence serialises one court: N retries, p95 1.1 s; cap alternatives, more workers." |
| Poster, "50 players, one slot" | "…{courtId, slotStart} where status: confirmed decides the winner." | Same as the slide 8 subtitle. | Same wording fix. |

**Also not analysed anywhere:** the fence is per court, so two bookings for **different slots on the same court** now conflict and retry too. That is a real throughput cost on the busiest courts in the evening, and it is the obvious follow-up question. Prepare an answer: it is acceptable because a court has at most about 10 bookable slots a day; a finer fence key (court + businessDate document) is the next step; `with_transaction` gives up after 120 s.

### 3.2 "No write skew" does not cover walk-in bookings

`manager_ops.add_walk_in` (lines 313–378) does `check_bookable` **outside** the transaction and inserts the booking **without** `fence_and_recheck`. A walk-in committed while a co-manager adds a block, or closes a special day, on that court can still produce write skew. The block reads "no bookings affected" and the walk-in reads the old court document, and both commit. `test_write_skew.py` has 3 tests, and none covers walk-ins.

Places that claim it for all bookings:
- slide 12 ("Fence: no write skew with schedule changes");
- slide 8 notes ("a booking and a concurrent manager change always touch the same document");
- DEMO-SCRIPT §5 ("No (decision P-38)");
- the poster.

**Fix (choose one):**
- Call `fence_and_recheck(s, club["_id"], court["_id"], slot.start, now)` at the top of `add_walk_in`'s `work` and add a fourth test. This is a code change for the owner, outside this folder.
- Or scope the claim: "app bookings are fenced; walk-ins are entered by the club's own staff (open)".

### 3.3 Hidden appendix slides contradict the visible slides

These are the slides the team plans to show during Q&A.

- **Appendix B, architecture (`image-19-1.png`)** is labelled "commit e17f816" and shows:
  - "padelhub_app (**readWrite** on padelhub)": slide 3 and slide 12 say custom CRUD-only `padelhubApp`;
  - "+ **38** indexes": slides 3 and 5 say 34;
  - backup "mongodump --gzip --archive" with "off-site copy is manual (scp, optional age encryption)": slides 11 and 12 say AES-256 `.enc`, and the off-site copy is an rclone cron;
  - no `--noscripting`.

  **Fix:** regenerate the diagram from 94f39f2.
- **Appendix A, full ER, and the slide 4 ER excerpt:**
  - `clubs` shows "location GeoJSON (2dsphere)", but the 2dsphere index was dropped (P-33; `schema.py:482`). The field still exists, but the label claims an index.
  - `courts` has no `fence` field, although it is now the centre of slide 8 (`schema.py:243`).

  **Fix:** change the label to "location GeoJSON (no index, D3)" and add "fence (P-38)" under courts. Regenerate both images.

### 3.4 Numbers that do not match the ground truth

| Claim | Where | Ground truth | Fix |
|---|---|---|---|
| "163 commits up to 15 Nov"; Abdulla "51 owned · 20 backup · 33 shared" | Slide 16, slide 16 notes, poster, DEMO-SCRIPT §5 | `docs/commit-ownership.md` "Totals by owner": **172 rows up to 52ebeac; Abdulla 55 / 23 / 35 (113), Ziyad 21, Hussain 38** | Use the log's current totals, or recount at 94f39f2 and update the log first. The slide must match the file an examiner can open. |
| "36 operations run in a transaction" | Slide 6, notes | `grep "await run_txn("` gives **37** call sites in `backend/app` (excluding the docstring). FACTS.md's own table lists 37 (1+2+1+5+12+3+7+3+3); its headline "36" is a miscount, and Review 1 repeated it. | Say 37. |
| "Every write goes input guard → … → run_txn" | Slide 6 subtitle | The notes themselves list writes outside a transaction (lockout counter, review reports, idempotency rows). | "Every multi-document write goes …". |
| Local demo "port 27017 on localhost only" | Slide 3 notes | `docker-compose.yml` publishes `"27017:27017"`, `"8000:8000"` and `1025/8025` on **all interfaces**, with no auth. | Fix the override (§5.1), then the note becomes true. |
| "Duplicate key replays 201" | Slide 12 | It means a duplicate **Idempotency-Key**. On a database slide, "duplicate key" reads as E11000, the exact opposite outcome. | Change it to "Duplicate Idempotency-Key → replayed 201". |

Verified correct:
- 14 collections; 34 secondary indexes, 6 TTL; 94 routes, 0 without a policy;
- race 1/49/0, p50 866 / p95 1,134 ms; rollback counts 158/159/7/6/1, idempotency 50→51;
- RBAC excerpt cells; 13 injection cases; codes 6108304 and 31264; Unauthorized (13);
- drill 27→0→27, 2.3 s, 14/14, "157 bookings, 123 card ledger rows, 7 clubs";
- 241 tests at 89.09 %; E2E 95/95 on 5 projects;
- embedded array caps (players 1–4, priceBands ≤ 30, blocks ≤ 50);
- `run_txn` = majority/majority/primary.

### 3.5 Smaller technical points to tighten

- **Slide 8, "a failed commit voids it":** `create_booking` calls `card.void()` on *any* exception from `_run_create`. If the commit actually succeeded but the driver gave up (UnknownTransactionCommitResult retries exhausted, or a network error after commit), the booking exists and the charge is refunded. That is safe for the player but loses money for the club. Have one sentence ready (see §6).
- **Slide 9:** the graphic shows "A saves 200, B 409". In the script output that Ziyad points to (§3.3 step 1), **session A gets 409 and B gets 200** (`rehearsal-concurrency.txt`, appendix C). Say "whichever save arrives second gets 409", or label the boxes "first save" and "second save".
- **Slide 5 vs live:** the slide says 5 keys → 4 docs; the live `explainAvailability()` gives 3 keys → 2 docs (a different date). The script says "e.g."; the presenter should say "numbers depend on the day, the plan is the point".

---

## 4. Slide and poster design

### 4.1 Deck
1. **Slide 4: the ER excerpt cannot be read when projected.** The diagram fills about 45 % of a 960 × 540 pt slide, so its text is about 5–6 pt. Crop it to `bookings`, `courts` and `clubs` only, at 2× scale, and keep the yellow guard box. The full diagram stays in appendix A.
2. **Slides 8–11: the "LIVE" pill sits on the footer line,** running from about x = 495 to 1020 and down to y ≈ 590 of 600 px. On projectors that overscan, the bottom edge gets clipped. Move it up 20 px, or into the title bar next to the presenter pill.
3. **Slide 12:** "Blue = fixed and re-tested on 15 Nov" depends on colour alone. The blue ticks are also bold, which helps, but add "(new)" after each blue line for colour-blind viewers and grayscale printouts. Fix "Duplicate key" (§3.4).
4. **Slide 13:** after fix 1 the Scaling card needs new text. Keep each cell to 2 lines; the current cells are already at the limit.
5. **Appendix slides:** regenerate B and A (§3.3), and the slide 4 crop with them.
6. Good as is: contrast, the presenter pills, the 404-in-italics cue on slide 7 and consistent footers.

### 4.2 Poster (A1, 594 × 841 mm)
1. **The bottom 20–25 % of all three columns is empty.** It looks unfinished at a poster event. Use the space for:
   - a "Challenges and insights" panel (the slide 13 content: B1 evidence the poster currently lacks);
   - a "Conclusion / next steps" line.
2. **The ER diagram is about 4 pt at 1:1.** It cannot be read from 1 m. Enlarge the crop (as on slide 4) or replace it with a 5-box diagram.
3. The same stale content: "…decides the winner", "163 rows / 51 owned", "fence blocks write skew" (scope it, §3.2), no group number.
4. Body text is 24 pt and captions 14–15 pt. Acceptable for A1, but the 14 pt RBAC table caption and the footer are too small. Use at least 18 pt.

---

## 5. Demo script problems

### 5.1 An unauthenticated MongoDB on the room network (fix before the day)
`compose.demo.yml` overrides only the API environment. The dev stack publishes MongoDB on `0.0.0.0:27017` with **no auth**, along with the API (8000) and Mailpit. On campus Wi-Fi, during a talk about database security, anyone on the network can connect to the demo database. Slide 3's notes also say the port is localhost-only, which is untrue.

**Fix:** in `compose.demo.yml` (Compose ≥ 2.24):

```yaml
services:
  mongo:  { ports: !override ["127.0.0.1:27017:27017"] }
  api:    { ports: !override ["127.0.0.1:8000:8000"], environment: { RATE_LIMIT_ENABLED: "false", JOBS_ENABLED: "false" } }
  mailpit: { ports: !override ["127.0.0.1:8025:8025"] }
```

Then re-run the rehearsal once.

### 5.2 Timing
- The plan totals **15:05 with zero transition time**. There are about 8 driver changes (laptop hand-overs between speakers) and 4 live segments, each with terminal switching. Realistically it will run to 16:30–17:00, and the slides that get cut are 13 and 16, the B1 and C1 slides.
- **Fix:** aim for 13:30. Cut slide 6 to 20 s (it is a map of the live demo); cut the slide 10 table read-out (the live injection output shows it); fold slide 13 into 45 s.

### 5.3 The live drill is not the drill on slide 11
- Slide 11 shows an encrypted `.enc`, a sha256 check, `restore.sh COLLECTION=reviews` and 2.3 s.
- The live `backup_restore_drill.sh` makes an **unencrypted** archive and calls `mongorestore` directly; the rehearsal took 1.6 s.
- Its echo line still says "(same command as deploy/mongo/backup-loop.sh)", but production now pipes through `openssl enc` (`backup-loop.sh:30-31`).
- The notes admit the difference, but the audience sees the slide.

**Fix (preferred):** run the real scripts on the dev stack:

```
BACKUP_PASSPHRASE=demo padelhub_db/backup.sh
COLLECTION=reviews ALLOW_LIVE_RESTORE=yes BACKUP_PASSPHRASE=demo padelhub_db/restore.sh <file>.enc padelhub
```

This works because `restore.sh` defaults to `localhost:27017`. Rehearse it once.

**Fallback fix:** add a caption on slide 11, "live: dev stack, unencrypted · encrypted run: appendix F", and correct the echo line.

### 5.4 Stale rehearsal evidence
- `rehearsal-txn-counters.txt` predates the fence (§3.1). Re-run it on 94f39f2 and add the result to the rehearsal table.
- The rehearsal used `COMPOSE_PROJECT_NAME=ph412demo`. On the day the project name comes from the folder name. If the repo is run from an unzipped `Group<N>-PadelHub` folder, the project becomes `group<n>-padelhub`, and the drill's `-p ${COMPOSE_PROJECT_NAME:-padelhub}` targets a stack that does not exist. **Fix:** put `export COMPOSE_PROJECT_NAME=padelhub` as the first line of §2.

### 5.5 Offline and preparation gaps
- §4 says "only 3.1 needs the network". But §2 runs `up -d --build`, and the first `uv run` and `pnpm dev` may need to download packages. **Fix:** the day before, run `docker compose … build`, `cd backend && uv sync` and `cd frontend && pnpm install --frozen-lockfile`. On the day, drop `--build`.
- Open TODO-TEAM items that affect the mark:
  - group number;
  - laptop and projector test;
  - **no recorded fallback video**;
  - **each member's "own commit to open" not chosen**;
  - `fixture.json` not in `.gitignore`. It is written inside the repo; if a run aborts before `rm`, 50 live tokens are left in the working tree. Write it to `backend/.fixture.json` and gitignore it.

### 5.6 Commands checked and correct
- `app.cli setup-db`, `seed --reset` and `load-fixture --users 50` exist (`backend/app/cli.py:98-110`).
- `concurrency.py`, `rbac_matrix.py` and `injection.py` exist in `_shared/evidence/scripts/`. `crud_delete_review.py` and the mongosh helpers (`showBooking`, `badInsert`, `explainAvailability`, `explainSearch`, `guard`) exist in `demo/`.
- `JOBS_ENABLED` is honoured (`main.py:43`, `jobs.py:202`).
- Every script asserts localhost.

---

## 6. Examiner questions the team is not yet ready for

1. **"Your booking writes the court fence first. With 50 concurrent bookings, what happens at step 1, and how many retries is that?"** The prepared answer (no retries, the index decides) is wrong for 94f39f2. Owner: Abdulla. Prepare the four-step answer from §3.1 and a re-measured `serverStatus().transactions` delta.
2. **"Doesn't the per-court fence make two bookings for *different* slots on the same court conflict? What does that cost?"** There is no prepared answer. Owner: Abdulla or Ziyad. Answer: yes, they serialise per court; the cost is bounded (about 10 slots per court per day, short transactions); the next step is fencing a per-(court, day) document.
3. **"Does a manager walk-in also take the fence?"** No, and the slides imply yes (§3.2). Fix the code or the claim before the day.
4. **"Why fence at all if the unique index already prevents double booking?"** Owner: Abdulla. Answer: the index prevents two bookings for the same slot. The fence prevents a *different* anomaly, write skew between a booking and a block or schedule change, where no unique key is shared. Snapshot isolation alone allows that, because neither transaction writes what the other read.
5. **"What if the commit succeeds but the driver reports an error, so `card.void()` refunds a booking that exists?"** No answer is prepared. Answer: it is a known edge case of charging inside the callback. The fix is authorise inside and capture after commit, with an outbox (already named as the real-gateway plan); `check_integrity.py` would flag a booking whose ledger does not match.
6. **"Your appendix says the app user has readWrite and you have 38 indexes. Which is it?"** The team will be caught out by its own appendix B (§3.3). Regenerate it.
7. **"The commit log I'm looking at says 172 commits and 55 for Abdulla. Your slide says 163 and 51."** Fix the slide (§3.4) and have each member's chosen commit ready.
8. **"Is your demo database reachable from this room's network right now?"** Today the answer is yes (§5.1).

---

## 7. Fix list, ordered by impact on the mark

| # | Fix | Criterion | Effort |
|---|---|---|---|
| 1 | Rewrite the race description for the fence on: slide 8 subtitle, slide 8 notes, slide 13 Scaling card, poster, DEMO-SCRIPT §5. Re-measure retries on 94f39f2 and quote the number. Add the per-court serialisation trade-off. | A2, B1 | 1–2 h |
| 2 | Make the live drill the encrypted `backup.sh` + `restore.sh COLLECTION=reviews` path, or caption slide 11 honestly. Correct the drill's echo line. | A2 | 1 h |
| 3 | Put scaling and security back into the 15-minute plan (one line on slide 13; slide 12 highlights merged into 10 or 11; or swap slide 6 for slide 14). Retime the plan to about 13:30. | B1, C1 | 1 h |
| 4 | Walk-in write skew: add `fence_and_recheck` to `add_walk_in` plus a test, or scope the claim on slides 8 and 12, the poster and the Q&A. | A2, B1 | 30 min (scope) / 1 h (code) |
| 5 | Update the contribution numbers to the ownership log (172; 55/23/35; 21; 38) on slide 16, the notes, the poster and DEMO-SCRIPT. Each member picks one commit to open. | C1 | 20 min |
| 6 | Regenerate appendix A and B and the slide 4 ER crop: 34 indexes, `padelhubApp`, encrypted backups, `--noscripting`, rclone off-site, `fence` on courts, no 2dsphere. Make the slide 4 crop readable. | A2 | 1 h |
| 7 | Bind the demo stack to 127.0.0.1 (§5.1) and fix the slide 3 note. | A2 (security credibility) | 15 min |
| 8 | Group number on slide 1, the poster and the zip; confirm with the instructor whether there is a poster event; projector test; record the 4-minute fallback video. | Brief §3.5, C1 | 1 h |
| 9 | Change "36" to 37; slide 6 "every multi-document write"; slide 12 "Idempotency-Key"; slide 9 "first save / second save". | A2 | 15 min |
| 10 | Poster: fill the empty bottom band with Challenges/Insights and Conclusion; enlarge the ER crop; 18 pt minimum for captions. | B1 (poster) | 1 h |
| 11 | Demo hygiene: set `COMPOSE_PROJECT_NAME`, pre-build and pre-install the day before, write the fixture to a gitignored path. | A2 (demo risk) | 15 min |

**What still keeps a criterion below 5:**
- **A2:** fixes 1, 2 and 4 (and 6 for Q&A).
- **B1:** fixes 1 and 3.
- **C1:** fix 5, plus fix 3's retiming so slides 13 and 16 are not cut.

Everything else is polish.
