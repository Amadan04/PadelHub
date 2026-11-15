# PadelHub evidence manifest (COSC 412 + COSC 485)

Produced on **15 Nov 2026** from branch `deliverables` at commit **e17f816**. This is the same commit as `main` and the code the deployed site runs.

Paths below are relative to `docs/deliverables/_shared/`. The scripts that produced each artifact are in `evidence/scripts/`, and every command below can be re-run.

## Re-run after fixes (15–16 Nov 2026)

After the fixes were merged, everything was measured again on `main` at **94f39f2**, the commit that is now live at https://padelhub.devziyad.top. CI run 43758339612 and Deploy run 43758665194 both ran on that SHA. The run started on 15 Nov at 23:35 (UTC+3) and ended at about 00:25 on 16 Nov.

- **New outputs:** everything is in `evidence/after-fixes-2026-11-15/`, with deployed screenshots in `screenshots/after-fixes-2026-11-15/`. The 15 Nov files below were left as they were, as history.
- **Same rules as before.** The deployed site was only audited logged out (Lighthouse, axe, W3C, headers): no logins and no writes. Everything that logs in or writes data ran on the local stack.
- **Script changes:**
  - `deployed-public-audit.mjs` and `run_e2e.sh` can now write to another folder (`EVIDENCE_DIR`/`SHOT_DIR` and `E2E_OUT`/`E2E_CONFIG`).
  - `concurrency.py` now fails C4 if the duplicate gets `SLOT_TAKEN`.
  - New scripts: `rate_limit_default.py`, `db_prod_evidence.sh` and `backup_restore_prod.sh`.
- **Time-of-day caveat.** The deployed audit ran at about 23:40 Bahrain time, when no club had free courts. Deployed /play therefore showed "0 clubs · 0 courts free" and no club cards. The heatmap still rendered.

### Before / after

A = `evidence/after-fixes-2026-11-15/`

**Lighthouse 12.6.0, deployed** (`A/lighthouse/deployed-lighthouse-before-after.png`, `A/lighthouse/deployed-lighthouse-summary.png`)

| Page | Perf | A11y | Best pr. | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| home, mobile | 53 → **88** | 100 → 100 | 93 → 93 | 91 → 91 | 4.4 → **2.8 s** | 1,882 → **263 ms** | 0 → 0.040 |
| home, desktop | 68 → **100** | 100 → 100 | 93 → 93 | 91 → 91 | 0.9 → 0.6 s | 1,586 → **0 ms** | 0.022 → 0.022 |
| login, mobile | 90 → **93** | 100 → 100 | 93 → 93 | 91 → 91 | 3.3 → 3.0 s | 0 → 0 ms | 0 → 0 |
| login, desktop | 100 → 100 | 100 → 100 | 93 → 93 | 91 → 91 | 0.7 → 0.6 s | 0 → 0 ms | 0.005 → 0.005 |
| play, mobile | 66 → 70 | 100 → 100 | 89 → **93** | 91 → 91 | 3.3 → 3.1 s | 12 → 29 ms | 0.634 → **0.466** (still > 0.1) |
| play, desktop | 86 → **81** | 100 → 100 | 93 → 93 | 91 → 91 | 0.7 → 0.7 s | 0 → 0 ms | 0.276 → **0.402** (worse) |
| club, mobile | 57 → **90** | 100 → 100 | 89 → **93** | 91 → 91 | 3.3 → 3.1 s | 3,132 → **61 ms** | 0.015 → 0.016 |
| club, desktop | 70 → **100** | 100 → 100 | 93 → 93 | 91 → 91 | 0.9 → 0.7 s | 1,197 → **0 ms** | 0 → 0.010 |

The login-desktop and play-desktop reports needed `--chrome-flags=--headless`, because `--headless=new` kept failing with `NO_NAVSTART` (a Lighthouse trace error, see N-01). All 8 reports are in `A/lighthouse/`.

**Other deployed audits**

| Metric | 15 Nov | After fixes | Evidence |
|---|---|---|---|
| axe 4.14 (wcag2a/aa, 21a/aa, 22aa, best-practice), 7 pages × 2 viewports | 0 critical; **3 serious** (club ×2 viewports, play ×2 → `label-content-name-mismatch` 14 + 11 nodes), **2 minor** (`empty-table-header`) | **0 violations on all 14 runs** | `A/axe/deployed-axe-summary.png` |
| Console errors per deployed page | 3 (2 Cloudflare scripts blocked by the CSP + refresh 401) | **2**: the Cloudflare inline script and the beacon. The refresh 401 is gone because a guest refresh now answers 204. | `A/axe/deployed-axe-summary.txt` |
| W3C Nu, server shell | 0 errors, 6 info | 0 errors, 6 info | `A/w3c/w3c-summary.png` |
| W3C Nu, rendered DOM /, /login, /register, club, /privacy, /terms | 0 | 0 | same |
| W3C Nu, rendered /play | **27 errors** | **0** (the heatmap now has `<col span="6">` and no aria-label on role-less spans) | same |
| Security headers (HSTS, CSP, nosniff, XFO, Referrer, Permissions, COOP, http→https 301) | all present | all present, unchanged | `A/headers/deployed-headers-summary.png`, raw `A/headers/deployed-headers.txt` |
| HEAD on API routes | 404 | **200** | `A/headers/deployed-headers.txt` |
| /robots.txt | SPA index.html, 25 errors | real `text/plain` file (`Disallow: /api/`); **1 error** left (Cloudflare's `Content-Signal:` line) | same + Lighthouse |
| Court poster caching | `/court-poster.avif`, max-age=14400 | `/assets/court-poster-<hash>.avif`, `max-age=31536000, immutable` | same |
| Deployed screenshots | `screenshots/90–94-deployed-*` | `screenshots/after-fixes-2026-11-15/90–94-deployed-*` (desktop + mobile) | |

**Tests on main 94f39f2**

| Suite | 15 Nov | After fixes | Evidence |
|---|---|---|---|
| Backend pytest + coverage | 218 passed in 68.7 s; coverage 88.91 % (5,001 stmts) | **241 passed, 0 failed, 0 skipped in 79.2 s; coverage 89.09 %** (5,172 stmts, 409 missed) | `A/tests/backend-pytest-summary.png`, `backend-pytest.txt`, `backend-junit.xml`, `backend-coverage.json` |
| Backend security subset (`-vv`) | 19 passed in 7.9 s | **36 passed in 23.0 s**. Adds default rate limit, charge-once, write-skew, app role, index set and HEAD. | `A/tests/backend-security-tests-verbose.png` |
| Frontend Vitest + coverage | 124 passed in 24.9 s; stmts 70.13 / branch 65.41 / funcs 62.17 / lines 72.17 % | **125 passed (30 files) in 28.2 s; 70.25 / 65.51 / 62.25 / 72.28 %** | `A/tests/frontend-vitest-summary.png` |
| Playwright chromium-desktop | 19/19 (4.6 min) | **19/19 (5.4 min)** | `A/tests/e2e/chromium-desktop.png`, `.txt`, `.json` |
| Playwright webkit-mobile (iPhone 14) | 19/19 (3.3 min) | **19/19 (4.4 min)** | `A/tests/e2e/webkit-mobile.*` |
| Playwright firefox-desktop | 19/19 (5.1 min) | **19/19 (5.1 min)** | `A/tests/e2e/firefox-desktop.*` |
| Playwright chromium-mobile (Pixel 7) | 19/19 (3.0 min) | **19/19 (2.9 min)** | `A/tests/e2e/chromium-mobile.*` |
| **Microsoft Edge** 157.0.4341.60 (`msedge` channel, chromium-desktop settings) | not run | **19/19 (3.5 min)** | `A/tests/e2e/msedge-desktop.png`, `.txt`, `.json`; UA proof `msedge-browser-check.txt` ("Edg/157") |
| E2E total | 76/76 on 4 projects | **95/95 on 5 projects, 0 flaky**. The axe sweeps now include wcag21a + wcag22aa. | `A/tests/e2e-summary.png` |

How Edge was run: the repo config has no Edge project, and the repo config was not edited. A temporary config in the scratch folder imports the repo config and adds one project: chromium-desktop's `use` plus `channel: 'msedge'`. It ran with `E2E_CONFIG=<it> run_e2e.sh msedge-desktop`. A copy of that config is kept as `A/tests/e2e/playwright.edge.config.ts.txt`.

**Concurrency, RBAC, injection and rate limit (local stack)**

| Check | 15 Nov | After fixes | Evidence |
|---|---|---|---|
| C1: 50-request burst on one slot | 1 × 201, 49 × 409 SLOT_TAKEN, 0 × 5xx, 1 row; p50 1,307 / p95 2,161 ms, wall 2.4 s | **1 × 201, 49 × 409 SLOT_TAKEN, 0 × 5xx, 1 row; p50 866 / p95 1,134 ms, wall 1.3 s**. PASS. | `A/concurrency.png`, `.txt`, `concurrency-results.json` |
| C2: version conflict | 200 + 409 VERSION_CONFLICT, version 1→2 | same: 200 + 409 VERSION_CONFLICT carrying the latest document, version 1→2. PASS. | same |
| C3: rollback on a declined card | 402; no new rows; the 4242 retry gives 201 | same: 402 CARD_DECLINED; bookings 158→158, payments 159→159, notifications 7→7, audit 6→6, counters 1→1; retry 201. PASS. | same |
| C4: duplicate Idempotency-Key in parallel | 201, **409 SLOT_TAKEN**, 201 replay | **201 PH-WVRS, 201 PH-WVRS (replayed), 201 PH-WVRS**; 1 booking; no SLOT_TAKEN. PASS. | same |
| RBAC matrix, 5 roles × 16 endpoints | see section D | **identical to 15 Nov** (every cell the same) | `A/rbac-matrix.png`, `.txt`, `.json` |
| Route policies | 94 routes, 0 without a policy | 94 routes, 0 without a policy (public 18, logged_in 25, player 16, manager 21, admin 14) | `A/rbac-route-policies.png` |
| Injection, 13 cases | all rejected or escaped | identical results (422 input guard / extra_forbidden / types; 404 bad id; 400 bad JSON; XSS stored as text; still 1 admin) | `A/injection.png`, `.txt`, `.json` |
| Default limit on an undecorated route (`GET /clubs/stats`, 120/min) | not enforced (only decorated routes were limited) and no Retry-After | **120 × 200, then request #121 → 429 RATE_LIMITED with `Retry-After: 59`**; 2 s later `Retry-After: 57`; /health exempt (30 × 200) | `A/rate-limit-default.png`, `.txt` |
| Auth limit (decorated) | 5 × 401 then 429, no Retry-After | 5 × 401 then 429 RATE_LIMITED, **`Retry-After: 58`** | same file |

**Database**

The production-style checks ran on a throwaway stack: `docker compose -p ph-evid-prod -f deploy/compose.yaml`, with random secrets in a scratch `.env` outside the repo. It used the production entrypoint (access control, keyfile, `--noscripting`) and was seeded through the `setup` image with a random seed password. The stack, its volume and its image were removed afterwards, and no secret appears in any output.

| Check | 15 Nov | After fixes | Evidence |
|---|---|---|---|
| Indexes | 38 secondary (52 incl. `_id`) | **34 secondary (48 incl. `_id`)**. `user_text`, `geo_location`, `club_text` and `club_ledger` are gone (present: false). Same on the dev stack. | `A/db/indexes.png` (prod-style), `A/db-evidence.txt` (dev) |
| API user's role | `padelhub_app` = built-in `readWrite`, **drop ALLOWED** | `padelhub_app` = custom **`padelhubApp`** only: find, insert, update, remove, listCollections, listIndexes, collStats, dbStats, killCursors. No destructive or schema actions are granted. | `A/db/users-roles.png` |
| Drop/schema attempts as `padelhub_app` | drop allowed | `reviews.drop()`, `dropIndex("uniq_confirmed_slot")`, `createIndex`, `collMod`, `dropDatabase` → **Unauthorized (13)**. Normal find/update/insert/remove are allowed. Afterwards the collection, index and validator are all still there. | `A/db/app-user-denied.png` |
| Server-side JavaScript | enabled | `mongod ... --noscripting` (`security.javascriptEnabled: false`). `$where` → **`no globalScriptEngine in $where parsing` (6108304)**, even as root; `$function` → "Cannot run server-side javascript" (31264). The dev compose also runs with `--noscripting`. | `A/db/noscripting.png` |
| explain() on the hot queries | IXSCAN club_day (4/5/4), uniq_confirmed_slot (1/1/1), player_newest (20/20/20) | same plans and numbers, no COLLSCAN | `A/db/explain-availability.png` |

**Backup and restore** (prod-style stack, real `backup` service with `BACKUP_PASSPHRASE` set, then `padelhub_db/restore.sh`)

| Step | 15 Nov | After fixes | Evidence |
|---|---|---|---|
| Backup | plain `mongodump --gzip`, 40 KB, 804 ms (dev db) | **encrypted** `padelhub-20261115T212333Z.archive.gz.enc` (23,424 bytes) + `.sha256`. The file starts with `Salted__` (OpenSSL AES-256-CBC, PBKDF2). `gzip -t` → "not in gzip format", and a wrong passphrase → "bad decrypt". About 1.4 s including container start. | `A/backup/2-backup.png` |
| Disaster | root drops reviews | `padelhub_app` `reviews.drop()` → Unauthorized; root `reviews.drop()` → true, count 0 | `A/backup/3-disaster.png` |
| Restore | `mongorestore --nsInclude=padelhub.reviews` | `COLLECTION=reviews ALLOW_LIVE_RESTORE=yes padelhub_db/restore.sh <archive>.enc padelhub` → checksum ok, decrypted, reviews 27, **2.3 s** in total | `A/backup/4-restore.png` |
| Counts before → after | 14/14 match | **14/14 match** (reviews 27→0→27, bookings 157, payments 159, users 22…); reviews indexes and the strict `$jsonSchema` validator are back | `A/backup/1-before.png`, `5-after.png` |
| Integrity | OK (176 bookings) | **"checked 157 bookings, 123 card ledger rows, 7 clubs · integrity OK"** | `A/backup/6-integrity.png` |

The brief asked for `deploy/mongo/restore.sh`, but the restore script is `padelhub_db/restore.sh`. The backup container's `/backups` was bind-mounted to a scratch folder rather than `deploy/backups`, and the log shows it as `deploy/backups/`.

**CI/CD on 94f39f2** (`A/ci/runs-on-94f39f2.png`, `A/ci/ci-run-43758339612-card.png`, `A/ci/deploy-run-43758665194-card.png`, `A/ci/ci-runs.png`, `A/ci/deploy-runs.png`)

| Run | Result |
|---|---|
| CI 43758339612 (push to main, `headSha` 94f39f2…) | **success** in 3m17s: Frontend 1m36s ✓, Backend 1m50s ✓, Secret scan 17s ✓, Production image (build + smoke) 1m19s ✓, E2E skipped (manual dispatch only) |
| Deploy 43758665194 (workflow_run, `headSha` 94f39f2…) | **success**: "Deploy to production" 1m3s ✓ |
| PR run 43757603201 (deliverables branch) | failure: gitleaks "Leaks detected". The double-tap idempotency key in the booking test was allowlisted in b4ab6e3, and the next PR run 43757947021 passed. |

### Status of P-01 to P-19

| # | Status | Evidence |
|---|---|---|
| P-01 Lighthouse Perf < 90 | **Mostly resolved.** Mobile Perf: home 53→88, club 57→90, login 90→93, play 66→70. Desktop is 100 on home, login and club. TBT on the 3D pages fell from 1.9 s / 3.1 s to 263 ms / 61 ms. The poster is now a hashed asset with a 1-year immutable cache. **Still open:** mobile LCP is 2.8–3.1 s on every page (target ≤ 2.5 s); /play mobile 70 and home mobile 88 are below 90. | Lighthouse table above |
| P-02 /play CLS | **Still open.** Mobile 0.634 → 0.466; desktop 0.276 → **0.402** (worse). The culprit is still `div.page` in Play.tsx (one shift of 0.465 / 0.401). This run was at a time with 0 free courts, so an empty-state/skeleton height mismatch is the likely cause. | `A/lighthouse/deployed-play-*.report.json` (layout-shifts) |
| P-03 W3C 27 errors on /play | **Resolved**: 0 errors | `A/w3c/w3c-summary.png` |
| P-04 axe `label-content-name-mismatch` | **Resolved**: 0 serious on club and play, both viewports. The date strip label is now "Mon 16 Nov, tomorrow", which starts with the visible "Mon 16". The /play club cards weren't on screen at run time (0 free), so for them the proof is the removed aria-label in `FreeNow.tsx` plus the E2E axe sweeps, which now include wcag21a and pass on all 5 browsers. | `A/axe/deployed-axe-summary.png`, `A/tests/e2e-summary.png` |
| P-05 axe `empty-table-header` | **Resolved**: 0 minor | same |
| P-06 robots.txt / SEO 91 | **Partly resolved.** A real `frontend/public/robots.txt` is served (25 errors → 1). SEO is still 91, because Cloudflare's managed robots.txt adds a `Content-Signal:` line Lighthouse doesn't know. To fix: turn off "Manage robots.txt" / Content Signals in Cloudflare. | `A/headers/deployed-headers.txt`, Lighthouse |
| P-07 Best Practices 89–93 | **Partly resolved.** Now 93 on every page. The refresh 401 is gone, and play/club mobile now pass the font-size audit (play 82 % legible). **Still open:** the CSP still blocks the Cloudflare-injected scripts (2 console errors per page); disable JS injection / Web Analytics for the host. | `A/axe/deployed-axe-summary.txt` |
| P-08 "club photo" placeholder | **Resolved in code.** The placeholder text is removed from `Play.tsx`/`FreeNow.tsx`, and the deployed DOM has no "club photo". Not seen on screen, because /play had no club cards at 23:40. | `git diff e17f816..94f39f2 -- frontend/src/pages/play/` |
| P-09 no Retry-After on 429 | **Resolved**: `Retry-After: 59` on the default limit and `58` on the auth limit | `A/rate-limit-default.png` |
| P-10 refresh cookie Secure on production | **Still not observed live**, because the rules forbid logging in to production. Configuration evidence: `deploy/compose.yaml` hard-codes `ENV: production` for the app, and `auth.py` sets `secure=True` for production. | `deploy/compose.yaml` |
| P-11 parallel duplicate gets SLOT_TAKEN | **Resolved**: the duplicate now gets the replayed 201 with the same code; 1 booking | `A/concurrency.png` (C4) |
| P-12 burst latency p95 2.2 s | **Improved, still open**: p50 866 / p95 1,134 ms, still above the 500 ms p95 target (single local API process) | `A/concurrency.txt` |
| P-13 app user can drop collections | **Resolved**: custom `padelhubApp` role; drop, dropIndex, createIndex, collMod and dropDatabase are all Unauthorized | `A/db/app-user-denied.png`, `A/db/users-roles.png` |
| P-14 HEAD → 404 on API | **Resolved**: HEAD /api/v1/health and /api/v1/clubs → 200 on the deployed site | `A/headers/deployed-headers.txt` |
| P-15 CSP `style-src 'unsafe-inline'` | **Still open** (accepted risk, unchanged) | `A/headers/deployed-headers-summary.png` |
| P-16 flaky Vitest under load | **Not reproduced** (125/125 on an idle machine), but **still open**: no timeout or pool change was made, and it wasn't re-tested under load | `A/tests/frontend-vitest-summary.png` |
| P-17 CI history / Node 20 actions | **Mostly resolved.** The actions were moved to Node 24 versions (e48f9b3), and CI + Deploy are green on 94f39f2. **Still open:** E2E is still manual-dispatch only and was skipped on the main push, and the Dependabot node 26 PR (#4) is still open. | `A/ci/*` |
| P-18 E2E axe missing wcag21a | **Resolved**: both specs use wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, and they pass on all 5 browsers | `frontend/e2e/ac03-06-booking.spec.ts`, `ac12-keyboard-a11y.spec.ts` |
| P-19 stale numbers in `docs/evidence/` | **Still open, moved on.** fe96105 updated the docs to the 15 Nov figures (218 / 124), and this run now has 241 backend and 125 frontend tests. Point readers at this manifest. | — |

### New problems found in the re-run

- **N-01 Lighthouse `NO_NAVSTART` on login-desktop and play-desktop with `--headless=new`.** This is a tooling issue, not an app issue. Those two reports were made with `--headless` instead, after up to 3 attempts.
- **N-02 /play desktop CLS regressed (0.276 → 0.402)**, so desktop Perf for /play fell from 86 to 81. It may depend on the time of day (the empty state at night), so re-measure /play in the afternoon after fixing P-02.
- **N-03 A gitleaks false positive blocked one PR run** (43757603201). It was fixed by an allowlist in b4ab6e3. Worth one line in the CI discussion.
- **N-04 Dependabot PRs #2, #4 and #5 are open** (setup-uv 10, node 26 image, checkout 7). CI passed on #2 and #5. #4 is the node 26 base image noted in P-17.
- **N-05 E2E took longer on two projects** (chromium-desktop 4.6 → 5.4 min, webkit-mobile 3.3 → 4.4 min). Every test still passed with no retries. This is likely machine noise rather than a regression, so it isn't flagged as a defect.

## Re-run after 1.1 (16 Nov)

The deployed public pages were measured again after the 1.1 release, with live merge commit **2846050** at https://padelhub.devziyad.top. The run was on 16 Nov 2026, 01:23–01:33 (UTC+3), logged out only, with the same scripts and tools (Lighthouse 12.6.0, axe-core 4.14.0, W3C Nu). Outputs are in `evidence/after-1.1-2026-11-16/` (B below), and screenshots are in `screenshots/after-1.1-2026-11-16/`.

- **/play in both states.** Plain `/play` at 01:26 defaults to 06:00 today, when no court is free, so it shows the "No court free" card (the empty state). `/play?date=2026-11-16&time=18:00` shows **5 club cards** (Saar 4, Riffa 3, Amwaj 2, Juffair 2, Seef 1; 12 courts free). Lighthouse ran 3 times on each state and viewport, and the table shows the median of each metric. Both states are compared with the 15–16 Nov /play run, which was the empty state.
- **Script changes:** `deployed-public-audit.mjs` takes an optional `PLAY_FREE_QUERY` that adds a `play-free` page to the axe, W3C DOM and screenshot pass. The new `lighthouse-medians.py` builds the before/after table with medians.

**Lighthouse, deployed: 15–16 Nov re-run → after 1.1** (`B/lighthouse/deployed-lighthouse-before-after.png`, `B/lighthouse/deployed-lighthouse-summary.png`, run times in `B/lighthouse/run-log.txt`)

| Page | Perf | A11y | Best pr. | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| home, mobile | 88 → **93** | 100 → 100 | 93 → 93 | 91 → 91 | 2.8 → 2.8 s | 263 → **21 ms** | 0.040 → 0.025 |
| home, desktop | 100 → 100 | 100 → 100 | 93 → 93 | 91 → 91 | 0.6 → 0.6 s | 0 → 0 ms | 0.022 → 0.029 |
| login, mobile | 93 → 91 | 100 → 100 | 93 → 93 | 91 → 91 | 3.0 → 3.2 s | 0 → 24 ms | 0 → 0 |
| login, desktop | 100 → 100 | 100 → 100 | 93 → 93 | 91 → 91 | 0.6 → 0.6 s | 0 → 0 ms | 0.005 → 0.005 |
| club, mobile | 90 → 91 | 100 → 100 | 93 → 93 | 91 → 91 | 3.1 → 3.1 s | 61 → 59 ms | 0.016 → 0.015 |
| club, desktop | 100 → 99 | 100 → 100 | 93 → 93 | 91 → 91 | 0.7 → 0.6 s | 0 → 0 ms | 0.010 → **0.054** |
| play empty, mobile (median of 3: 92/93/87) | 70 → **92** | 100 → 100 | 93 → 93 | 91 → 91 | 3.1 → 3.0 s | 29 → 53 ms | 0.466 → **0.002** |
| play with cards, mobile (median of 3: 90/91/91) | 70 → **91** | 100 → 100 | 93 → 93 | 91 → 91 | 3.1 → 3.1 s | 29 → 43 ms | 0.466 → **0.002** |
| play empty, desktop (median of 3: 100 ×3) | 81 → **100** | 100 → 100 | 93 → 93 | 91 → 91 | 0.7 → 0.6 s | 0 → 0 ms | 0.402 → **0.001** |
| play with cards, desktop (median of 3: 100 ×3) | 81 → **100** | 100 → 100 | 93 → 93 | 91 → 91 | 0.7 → 0.6 s | 0 → 0 ms | 0.402 → **0.001** |

Only 1 of 19 Lighthouse attempts hit `NO_NAVSTART` (home mobile, first try), and the retry with `--headless=new` passed. The `--headless` fallback from N-01 wasn't needed.

**Other deployed audits**

| Metric | 15–16 Nov re-run | After 1.1 | Evidence |
|---|---|---|---|
| axe 4.14 (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa + best-practice) | 0 violations on 14 runs (7 pages × 2) | **0 violations on 16 runs** (7 pages + /play with cards, × 2 viewports) | `B/axe/deployed-axe-summary.png` |
| Console errors per page | 2 (Cloudflare inline script + beacon blocked by CSP) | 2, the same two | `B/axe/deployed-axe-summary.txt` |
| W3C Nu, server shell | 0 errors, 6 info | 0 errors, 6 info | `B/w3c/w3c-summary.png` |
| W3C Nu, rendered /, /login, /register, club, /privacy, /terms, /play (empty) | 0 | 0 | same |
| W3C Nu, rendered /play with club cards | not measured | **0** | `B/w3c/nu-dom-play-free.json` |
| Deployed screenshots | `screenshots/after-fixes-2026-11-15/90–94-*` | `screenshots/after-1.1-2026-11-16/90–94-*`, plus `94-deployed-play-free*.png` (cards) | |

**Tests on main 2846050 (local)**

The test suites ran on 16 Nov 2026, 01:37–01:41 (UTC+3), in a scratch `git worktree` at `origin/main` 2846050. The main checkout was left on its branch. MongoDB 8.0.34 (single-node replica set `rs0`, `--noscripting`) came from the root `docker-compose.yml` (`mongo` service only, separate compose project, bound to `127.0.0.1:27017`) and was removed afterwards. Tests used the db `padelhub_test`. The commands are the same as in the 15–16 Nov re-run. The security subset uses the same 10 files as before.

| Suite | 15–16 Nov re-run (94f39f2) | After 1.1 (2846050) | Evidence |
|---|---|---|---|
| Backend pytest + coverage | 241 passed in 79.2 s; coverage 89.09 % (5,172 stmts, 409 missed) | **247 passed, 0 failed, 0 skipped in 103.4 s; coverage 89.02 %** (5,203 stmts, 415 missed, 1,348 branches; gate 60 %) | `B/tests/backend-pytest-summary.png`, `backend-pytest.txt`, `backend-junit.xml`, `backend-coverage.json` |
| Backend security subset (`-vv`) | 36 passed in 23.0 s | **42 passed in 18.6 s**. The 6 new tests are 3 in `test_charge_once.py` (an error or unknown outcome after a committed charge keeps the charge) and 3 in `test_write_skew.py` (walk-in vs block / closed special day). | `B/tests/backend-security-tests-verbose.png`, `.txt` |
| Frontend Vitest + coverage | 125 passed (30 files) in 28.2 s; 70.25 / 65.51 / 62.25 / 72.28 % | **129 passed (30 files) in 28.8 s; stmts 70.49 / branches 65.84 / funcs 62.52 / lines 72.49 %** (threshold 40 %) | `B/tests/frontend-vitest-summary.png`, `frontend-vitest.txt` |

The 6 new backend tests in the full run are the same 6 as in the security subset. The full backend run was slower (103.4 s against 79.2 s). Other, unrelated containers were running on the machine, so treat this as a single timing, not a regression measurement.

**Playwright E2E on main 2846050 (local)**

The E2E suite ran on 16 Nov 2026, 01:51–02:14 (UTC+3), in another scratch `git worktree` at `origin/main` 2846050. The main checkout was left on its branch. The stack came from that worktree's `docker-compose.yml` (mongo, mailpit and api, separate compose project `padelhub-e2e11`, ports on `127.0.0.1`), with the API started as `RATE_LIMIT_ENABLED=false docker compose up -d --build`, as `docs/getting-started.md` says. Everything was removed afterwards. Playwright 1.65.0 ran one project at a time with 1 worker and no retries. The config's `webServer` served a `vite preview` build on :4173, and global setup ran `seed --reset` before each project. Commands: `E2E_OUT=<B/tests/e2e> bash run_e2e.sh chromium-desktop webkit-mobile firefox-desktop chromium-mobile`, then `E2E_CONFIG=<scratch>/playwright.edge.config.ts run_e2e.sh msedge-desktop`. Edge used the same temporary config approach as before (repo config plus one project: chromium-desktop's `use` with `channel: 'msedge'`). A copy is in `B/tests/e2e/playwright.edge.config.ts.txt`.

| Project | 15–16 Nov re-run (94f39f2) | After 1.1 (2846050) | Evidence |
|---|---|---|---|
| chromium-desktop | 19/19 (5.4 min) | **19/19 (3.4 min)** | `B/tests/e2e/chromium-desktop.png`, `.txt`, `-clean.txt`, `.json` |
| webkit-mobile (iPhone 14) | 19/19 (4.4 min) | **19/19 (3.5 min)** | `B/tests/e2e/webkit-mobile.*` |
| firefox-desktop | 19/19 (5.1 min) | **18/19 (4.6 min), 1 failed.** In "axe: player routes", the `axe /play` step failed with `frame.evaluate: Page crashed`, so the Firefox tab itself crashed during the axe scan. The project was run again alone straight after (02:09): **19/19 (5.0 min)**. | `B/tests/e2e/firefox-desktop.*` (failed run), `B/tests/e2e/firefox-desktop-rerun.*` |
| chromium-mobile (Pixel 7) | 19/19 (2.9 min) | **19/19 (3.3 min)** | `B/tests/e2e/chromium-mobile.*` |
| **Microsoft Edge** 157.0.4341.60 (`msedge` channel, chromium-desktop settings) | 19/19 (3.5 min) | **19/19 (2.7 min)** | `B/tests/e2e/msedge-desktop.*`; UA proof `msedge-browser-check.txt` ("Edg/157") |
| E2E total | 95/95 on 5 projects, 0 flaky | **First pass 94/95, 1 failed (Firefox page crash), 0 flaky, 0 skipped. With the Firefox re-run, all 5 projects are green.** | `B/tests/e2e/e2e-summary.png`, `.txt` |

- **N-07 Firefox page crash in the /play axe sweep (once).** It isn't a failed assertion: the browser tab crashed while axe was running on /play, which has the 3D court. The same test passed on the other 4 browsers and on the Firefox re-run, so this looks like an intermittent Firefox crash on this machine and not an accessibility regression. It hasn't been reproduced. The failure screenshot and trace were in `frontend/test-results/`, which the next project's run cleared, so only the log is kept. Watch for it in the next Firefox run.
- Durations: 4 of 5 projects were faster than the 15–16 Nov re-run, and chromium-mobile was 0.4 min slower. Other, unrelated containers were running on the machine, so treat these as single timings.

**What changed**

- **P-02 / N-02 (/play CLS): resolved on the deployed site.** CLS went from 0.466 to 0.002 on mobile and from 0.402 to 0.001 on desktop, in both the empty and the cards state. /play Perf is now 92 / 91 on mobile and 100 on desktop.
- **P-01: almost resolved.** Mobile Perf is now ≥ 90 on every page (91–93). **Still open:** mobile LCP is 2.8–3.2 s against the ≤ 2.5 s target.
- **P-04 / P-08 now seen live with club cards.** With 5 cards on screen, axe reports 0 violations (so no `label-content-name-mismatch`), W3C reports 0 errors, and the cards carry no "club photo" text.
- **Unchanged:** SEO is 91 because of the Cloudflare `Content-Signal:` line in robots.txt (P-06). Best practices is 93 because the CSP blocks the Cloudflare inline script and beacon (P-07).
- **New, minor: N-06 club desktop CLS 0.010 → 0.054** (Perf 100 → 99), one shift of `div.page` (0.053). This is still under the 0.1 target. It is a single run, so it may be noise.
- **Note:** at night, plain /play says "Free at 06:00 · right now", even though 06:00 is hours away. This is a wording point, not an audit failure.

---

## Where each artifact came from

| Environment | Used for | Details |
|---|---|---|
| **Local stack** | Logged-in screenshots and everything that writes data | Root `docker-compose.yml` (project `padelhub`): MongoDB 8.0.34 single-node replica set `rs0`, Mailpit, and the API (`ENV=local`). Vite dev server on `http://127.0.0.1:5173`, or `vite preview` on :4173 for E2E. Data comes from `python -m app.cli seed --reset`, with demo accounts from `docs/getting-started.md`. `RATE_LIMIT_ENABLED=false`, except for the auth-security run, which was done with it `true`. |
| **Deployed site** `https://padelhub.devziyad.top` | Public, logged-out pages only | Screenshots, Lighthouse, axe, W3C and headers. Nothing was logged into and no data was written. |
| **Throwaway MongoDB** `ph-evidence-mongo-auth` | DB users and roles | Started with the production entrypoint (`deploy/mongo/entrypoint.sh` + `init.js`, access control and a keyfile). The random passwords were never printed. The container was removed afterwards. |

Terminal output is saved as `.txt`, with a dark terminal-style render as `.html` + `.png`. Renders were made with `node evidence/scripts/render-terminal.mjs <txt> <png> "<title>" "<command>" [width]`.

---

## A. App screenshots (local, seeded): `screenshots/`

- **Viewports:** desktop is 1440x900. `-mobile` is 390x844 at DPR 2. `-full` is a full-page capture.
- **Command:** `node evidence/scripts/screens.mjs [scene ...]`. Scenes are home, register, login, play, search, club, slot, checkout, declined, bookings, invite, cancel, waitlist, alerts, profile, manager, admin and xss.
- **Browser:** Chromium (Playwright 1.65) with SwiftShader WebGL, so the 3D scenes render headless.
- `evidence/screens-log.json` lists the URL for every shot.

| File(s) | What it shows |
|---|---|
| `01-home.png`, `01-home-mobile.png` | Landing/splash page with the live 3D court hero and "18 courts free tonight" |
| `02-register-password-weak*.png`, `02-register-password-strong*.png` | Register form with the password strength bar and checklist, weak vs strong |
| `03-login.png`, `03-login-mobile.png` | Login page |
| `03-login-wrong-tries-warning.png` | After 2 wrong passwords: "After 5 wrong tries in a row the account is locked for 15 minutes." |
| `04-play*.png` (+ `-full`) | Play tab for player Noor: court band, "Free at 22:00 · right now" cards, next game, search, date/time and filters, "Tonight at a glance" heatmap. Your-usual is on the full-page shot. |
| `05-search-results*.png` | Search "Saar" on the Play tab |
| `06-club-page-3d-court*.png` (+ `-full`) | Saar Padel Club page: 3D court picker (4 courts with labels), time tiles, all-courts grid, reviews |
| `07-slot-selected*.png` | Time and court picked: tile highlighted, grid cell "Yours", "Court 1 · 07:00–08:30 · BHD 12.000" bar with Continue enabled |
| `08-checkout-invites-cost-split*.png` (+ `-full`) | "Who's playing?": two friends invited from recent players; cost split BHD 12.000 → 4.000 / 4.000 / 4.000; pay options (share now / full / at club) |
| `09-checkout-card-sheet*.png` | Simulated card sheet with test card 4242… |
| `10-booking-confirmed*.png` | Confirmation "Locked in, Yousif": code PH-NKUH, share paid BHD 4.000, friends owe BHD 8.000, invites sent, WhatsApp/calendar |
| `11-card-declined-nothing-booked.png` | Card 4000 0000 0000 0002 declined in the sheet; nothing is booked (see C3 for the DB proof) |
| `12-my-bookings*.png` | My bookings: upcoming bookings with shares and paid/owes |
| `13-notifications-invitation*.png` | Alerts showing "Fatima invited you to play" |
| `14-invitation-accept*.png` | After Accept: "Added to My bookings. Your share is BHD 6.000." |
| `15-cancel-booking-sheet*.png`, `15-cancel-booking-done*.png` | Cancel sheet (free cancellation until 6 h before, refund note, waitlist told), then the result |
| `16-waitlist-slot-full*.png`, `16-waitlist-joined*.png` | A slot where every court is booked shows "Full · waitlist"; joining shows "You're on the waitlist…" |
| `17-notifications*.png` | Notifications list (review prompts, invites, unread dots) |
| `18-profile-avatar*.png` (+ `-full`) | Profile (Me) with avatar, details and preferences |
| `20-manager-daily-schedule*.png` (+ `-full`, `-mobile`) | Manager "Today": daily schedule per court, check-in/status, walk-in |
| `21-manager-courts.png`, `22-manager-pricing.png`, `23-manager-hours.png`, `24-manager-club-profile.png`, `25-manager-special-schedules.png`, `26-manager-maintenance.png` | Club settings sections for manager Mariam (Saar Padel Club) |
| `27-manager-reports*.png` | Reports: occupancy, bookings, no-show rate, revenue, peak hours, occupancy by court, Export CSV |
| `evidence/manager-report-export.csv` | The CSV downloaded with the Export CSV button (2,401 bytes; columns code, date, start, end, court, status, checked_in, source, booked_by, players, pay_mode, price_bhd, paid_bhd, late_cancellation) |
| `30-admin-console.png`, `31-admin-clubs.png`, `31-admin-users.png`, `31-admin-reviews.png`, `31-admin-audit.png`, `32-admin-audit-log-full.png` | Admin console (Ziyad): pending clubs, users, reported reviews, audit log with filters (booking.create, user.role, pricing.update, club.approve…) |
| `60-xss-review-rendered-as-text.png` | The XSS review from E12 shown on the club page as literal text: `<script>alert("xss")</script><img src=x onerror=alert(1)> Great courts!`. No script runs. |

### Deployed public pages (logged out)

- **Command:** `node evidence/scripts/deployed-public-audit.mjs`. Every page returned HTTP 200.
- **Viewports:** desktop is 1440x900; `-mobile` is 390x844 at DPR 3.

| File(s) | What it shows |
|---|---|
| `90-deployed-home*.png` | `https://padelhub.devziyad.top/` with the 3D hero rendering |
| `91-deployed-login*.png` | `/login` |
| `92-deployed-register*.png` | `/register` |
| `93-deployed-club*.png` | `/clubs/saar-padel-club` with the 3D picker |
| `94-deployed-play*.png` | `/play`, logged out |

---

## B. Database evidence (local MongoDB 8.0.34, replica set rs0)

- **Command for every `evidence/db/*` section except users-roles:** `docker cp evidence/scripts/db_evidence.js padelhub-mongo-1:/tmp/ && docker compose -p padelhub exec -T mongo mongosh --quiet padelhub --file /tmp/db_evidence.js > evidence/db-evidence.txt`. Set `MSYS_NO_PATHCONV=1` in Git Bash.
- The output was split into one `.txt`/`.png` per section.

| File | What it shows | Key numbers |
|---|---|---|
| `evidence/db/collections.png` | `db.getCollectionNames()` | 14 collections: audit_logs, avatars, booking_day_counters, bookings, clubs, courts, idempotency_keys, notifications, payments, reviews, sessions, tokens, users, waitlist_entries |
| `evidence/db/counts.png` | Document count per collection after `seed --reset` | users 22, clubs 7, courts 19, bookings 157, payments 177, reviews 27, waitlist 4, audit 4 |
| `evidence/db/validator.png` | `bookings` `$jsonSchema` validator excerpt | validationLevel strict, validationAction error, additionalProperties false, 12 required fields, enums for status/payMode/source, Decimal128 price, code pattern `^PH-[A-Z2-9]{4}$`, players 1–4 |
| `evidence/db/validator-reject.png` | Direct `insertOne({status:'maybe', price:'free'})` that bypasses the API | `MongoServerError: Document failed validation`, code 121 |
| `evidence/db/indexes.png` | `db.bookings.getIndexes()` plus the index list for every collection | `uniq_confirmed_slot {courtId:1, slotStart:1} unique, partialFilterExpression {status:"confirmed"}`; 52 indexes in total incl. TTL (sessions, tokens, notifications 180 d, audit 1 y, idempotency 24 h), text (users, clubs), 2dsphere (clubs.location), unique (email, username, phone, slug, code, review per booking+user) |
| `evidence/db/explain-availability.png` | `explain('executionStats')` for the availability query (`load_day` in `backend/app/services/availability.py`), the double-booking guard lookup, and "my bookings" | Availability: `PROJECTION_SIMPLE <- FETCH <- IXSCAN (club_day)`, 4 returned / 5 keys / 4 docs examined, 1 ms. Guard: `IXSCAN (uniq_confirmed_slot)`, 1/1/1. My bookings: `IXSCAN (player_newest)`, 20/20/20. No COLLSCAN anywhere. |
| `evidence/db/sample-booking.png` | A sample booking document with 4 players, Decimal128 price and shares in fils | `PH-S7FC`, price `Decimal128('14.000')`, 4 × 3500 fils |
| `evidence/db/password-hash.png` | Hash prefix only | `$2b$12$…` (bcrypt, cost 12, 60 chars) for admin and managers |
| `evidence/db/replica-set.png` | `rs.status()` summary | set rs0, 1 member, PRIMARY, FCV 8.0 |
| `evidence/db/users-roles.png` (`evidence/db-users-roles.txt`) | DB users on a production-configured mongod, plus a least-privilege probe. Command: `docker exec -i ph-evidence-mongo-auth bash -s < evidence/scripts/db_users.sh` | Users: `padelhub_app` readWrite@padelhub, `padelhub_backup` backup@admin, `root` root@admin, SCRAM-SHA-256. Unauthenticated read → Unauthorized. `padelhub_app` is DENIED admin.system.users, createUser, other databases and shutdown. `padelhub_backup` is DENIED insert, drop and createUser. `mongodump` as `padelhub_backup` → exit 0. |

---

## C. Concurrency and transactions (local API, `RATE_LIMIT_ENABLED=false`)

**Commands:**
- `docker compose -p padelhub exec -T api python -m app.cli load-fixture --users 50 > fixture.json`
- `cd backend && JSON_OUT=../docs/deliverables/_shared/evidence/concurrency-results.json uv run python ../docs/deliverables/_shared/evidence/scripts/concurrency.py fixture.json`

**Outputs:** `evidence/concurrency.txt`, `evidence/concurrency.png`, `evidence/concurrency-results.json` (includes every request's status and latency).

| # | Test | Result |
|---|---|---|
| C1 | **Booking race:** 50 different verified players POST `/bookings` for the same court and slot, all released by one asyncio gate (connections pre-warmed) | **1 × 201, 49 × 409 `SLOT_TAKEN`, 0 × 5xx.** DB has exactly 1 confirmed booking for that court+slot. Latency min 624 / **p50 1307 / p95 2161** / max 2270 ms; all 50 finished in 2.4 s. Every 409 carries `alternatives`. **PASS** |
| C2 | **Optimistic concurrency:** two sessions PATCH `/manager/club` with the same `version` at the same time | One 200 (version 1→2) and one **409 `VERSION_CONFLICT`** that returns the latest document (version 2). DB version is 2 and only one write was applied. **PASS** |
| C3 | **Transaction rollback:** full-card booking with card 4000…0002, declined inside the booking transaction after the booking insert, day counter, notification and audit writes | **402 `CARD_DECLINED`.** bookings 158→158, payments 177→177, notifications 7→7, audit_logs 6→6, booking_day_counters 1→1, and no booking for that slot. Retrying with 4242… gives 201, proving the slot was left free (+1 booking, +1 payment, +1 notification, +1 audit). **PASS** |
| C4 | **Idempotency:** the same `Idempotency-Key` sent twice in parallel, then replayed | 201 PH-KXTB, then **409 SLOT_TAKEN** for the parallel duplicate, then 201 PH-KXTB on the later replay. DB has 1 booking. **PASS on data**; see Problem P-11. |
| C5 | pytest version of the race (CI): `tests/integration/test_booking_race.py::test_fifty_simultaneous_requests_exactly_one_succeeds` | PASSED (see H) |

The double-booking guard is the unique partial index `uniq_confirmed_slot`. In `create_booking` (`backend/app/services/bookings.py`), the transaction runs via `run_txn` (`backend/app/db/transactions.py`) with majority read/write concern, and E11000 on that index is mapped to 409 `SLOT_TAKEN`.

---

## D. RBAC (defined and tested)

| File | What it shows | How | Key numbers |
|---|---|---|---|
| `evidence/rbac-route-policies.txt/.png` | Every API route with its declared policy (`public`, `logged_in` or `roles:<role>`). This is the deny-by-default definition. | `cd backend && ENV=test PYTHONPATH=. uv run python ../docs/deliverables/_shared/evidence/scripts/route_policies.py` | **94 routes: 0 without a policy.** public 18, logged_in 25, roles:player 16, roles:club_manager 21, roles:admin 14. CI enforces this with `tests/unit/test_rbac_policy.py` (2 passed). |
| `evidence/rbac-matrix.txt/.png/.json` | Live status codes for 5 roles × 16 endpoints on the local API | `cd backend && JSON_OUT=../docs/deliverables/_shared/evidence/rbac-matrix.json uv run python ../docs/deliverables/_shared/evidence/scripts/rbac_matrix.py` | See the table below |

Roles: manager A is mariam@saarpadel.bh (Saar Padel Club). Manager B is abbas@juffairsmash.bh (Juffair Smash Arena).

| Endpoint | anonymous | player | manager A | manager B | admin |
|---|---|---|---|---|---|
| GET /clubs (search) | 200 | 200 | 200 | 200 | 200 |
| GET /clubs/saar-padel-club | 200 | 200 | 200 | 200 | 200 |
| GET /me | 401 | 200 | 200 | 200 | 200 |
| GET /bookings (mine) | 401 | 200 | 200 | 200 | 200 |
| GET /notifications | 401 | 200 | 200 | 200 | 200 |
| GET /bookings/{someone else's Saar booking} | 401 | 404 | 200 | 404 | 200 |
| DELETE /reviews/{someone else's} | 401 | 403 | 403 | 403 | 403 (admins use /admin/reviews/{id}/remove) |
| POST /bookings | 401 | **201** | 403 | 403 | 403 |
| GET /manager/club | 401 | 403 | 200 | 200 (own club) | 403 |
| GET /manager/today | 401 | 403 | 200 | 200 (own club) | 403 |
| GET /manager/reports.csv | 401 | 403 | 200 | 200 (own club) | 403 |
| GET /manager/bookings/{club A booking} | 401 | 403 | 200 | **404** | 403 |
| PATCH /manager/courts/{club A court} | 401 | 403 | 200 | **404** | 403 |
| GET /admin/users | 401 | 403 | 403 | 403 | 200 |
| GET /admin/audit | 401 | 403 | 403 | 403 | 200 |
| PATCH /admin/users/{id} | 401 | 403 | 403 | 403 | 400 (authorised; a no-op body is refused as "Nothing to change") |

**Reading the table:**
- **Deny by default.** No route answers anonymous requests unless it is explicitly public.
- **Roles.** Each role reaches only its own routes.
- **Club scope.** Manager B gets 404 on club A's resources: the club scope is checked against the DB, and a 404 doesn't leak that the resource exists.

---

## E. Injection and validation (local API)

- **Command:** `cd backend && JSON_OUT=../docs/deliverables/_shared/evidence/injection.json uv run python ../docs/deliverables/_shared/evidence/scripts/injection.py`
- **Outputs:** `evidence/injection.txt`, `evidence/injection.png`, `evidence/injection.json`. Screenshot: `screenshots/60-xss-review-rendered-as-text.png`.

| Case | Sent | Response |
|---|---|---|
| Operator injection on login | `{"identifier": {"$gt": ""}, "password": {"$gt": ""}}` | 422 `identifier/$gt`: "Keys may not start with $ or contain a dot." |
| `$ne` | `{"identifier": {"$ne": null}, …}` | 422 (input guard) |
| `$where` | top-level `"$where": "sleep(5000)"` | 422 (input guard) |
| Dotted key | `"a.b": 1` | 422 (input guard) |
| Extra field | `"role": "admin"` on login | 422 `extra_forbidden` (Pydantic `extra="forbid"`) |
| Wrong type | `identifier: 12345` | 422 `string_type` |
| Oversized | 300+ char identifier | 422 `string_too_long` (max 254) |
| Mass assignment | register with `role: "admin"` | 422, role must be `player` or `club_manager`; still exactly 1 admin user afterwards |
| Nested `$` in authenticated body | `courtId: {"$gt": ""}` on POST /bookings | 422 |
| Bad ObjectId path | `GET /bookings/not-an-id';drop` | 404 |
| Regex metacharacters | `GET /clubs?q=.*\|(a+)+$` | 200; the query is escaped with `re.escape` (no ReDoS) |
| XSS review | `<script>alert("xss")</script><img src=x onerror=alert(1)> Great courts!` | 201; stored verbatim as a string and rendered as text by React (screenshot 60) |
| Malformed JSON | `{not json` | 400 "Body is not valid JSON." |

---

## F. Authentication security (local API, `RATE_LIMIT_ENABLED=true`)

- **Command:** `cd backend && uv run python ../docs/deliverables/_shared/evidence/scripts/auth_security.py`
- **Outputs:** `evidence/auth-security.txt`, `evidence/auth-security.png`. Run started 21:01 (UTC+3).

| Check | Result |
|---|---|
| Lockout | 4 × 401 `INVALID_CREDENTIALS`, then the 5th wrong password → **423 `ACCOUNT_LOCKED`**, lockUntil = now + 15 min. 61 s later the **correct** password still gives 423. |
| Rate limit | 6 rapid logins from one IP: 5 × 401, then **429 `RATE_LIMITED`** (auth limit `5/minute;20/hour`) |
| Password policy | Too short → 422 "at least 8 characters"; no digit → 422; common (`password1`) → 422 "too common"; contains username → 422 |
| Refresh cookie | `Set-Cookie: ph_rt=<redacted>; HttpOnly; Max-Age=604800; Path=/api/v1/auth; SameSite=lax`. `Secure` is added when `ENV` is production/preview (`backend/app/api/v1/auth.py`); this run was ENV=local over http. The access token (JWT HS256) is in the response body only, held in memory by the SPA. `Cache-Control: no-store`. |
| Password hash | `$2b$12$…` bcrypt cost 12 (see B, password-hash) |
| Login UI warning | `screenshots/03-login-wrong-tries-warning.png` |
| pytest auth tests | `test_auth_hardening.py` (lockout + unlock, refresh rotation/reuse, tokenVersion…) all PASSED. See `evidence/tests/backend-security-tests-verbose.png` |

---

## G. Backup and restore drill (local MongoDB)

- **Command:** `bash docs/deliverables/_shared/evidence/scripts/backup_restore_drill.sh`, run from the repo root.
- **Outputs:** full log `evidence/backup-restore-drill.txt`; one screenshot per step in `evidence/backup/`.
- The drill uses the same `mongodump --gzip --archive` and `.sha256` step as `deploy/mongo/backup-loop.sh`.

| Step | File | Result |
|---|---|---|
| 1 Before | `evidence/backup/1-before.png` | Counts for 14 collections (reviews 27, bookings 176, payments 179…) |
| 2 Backup | `evidence/backup/2-backup.png` | `padelhub-20261115T183405Z.archive.gz`, 40,082 bytes, plus SHA-256; **804 ms** |
| 3 Disaster | `evidence/backup/3-disaster.png` | `db.reviews.drop()` → true; reviews 0; API `/clubs/saar-padel-club/reviews` → 0 items |
| 4 Restore | `evidence/backup/4-restore.png` | `sha256sum -c` OK; `mongorestore --nsInclude=padelhub.reviews` → "27 document(s) restored successfully. 0 failed"; **744 ms** |
| 5 After | `evidence/backup/5-after.png` | All 14 collection counts match the before counts; reviews indexes (`uniq_booking_user`, `club_reviews`, `reported_queue`) and the `$jsonSchema` validator (strict) are back; API shows 10 reviews again |
| 6 Integrity | `evidence/backup/6-integrity.png` | `check_integrity.py`: "checked 176 bookings, 125 card ledger rows, 7 clubs · integrity OK: ledger rebuild matches every booking" |

---

## H. Automated test suites

| Suite | Files | Command | Result |
|---|---|---|---|
| Backend pytest (unit + integration against a real MongoDB 8 replica set, db `padelhub_test`) | `evidence/tests/backend-pytest.txt` (full log), `backend-pytest-summary.txt/.png`, `backend-junit.xml`, `backend-coverage.json` | `cd backend && uv run pytest --cov=app --cov-report=term --cov-report=json:<…>/backend-coverage.json --junitxml=<…>/backend-junit.xml` | **218 passed, 0 failed, 0 skipped in 68.7 s. Coverage 88.91 %** (5,001 statements, 400 missed, branch coverage on; the CI gate is 60 %) |
| Backend security subset (verbose) | `evidence/tests/backend-security-tests-verbose.txt/.png` | `uv run pytest -vv tests/integration/test_booking_race.py tests/integration/test_auth_hardening.py tests/test_input_guard.py tests/unit/test_rbac_policy.py` | **19 passed in 7.9 s** (race, lockout, refresh reuse, tokenVersion, input guard, route policy) |
| Frontend Vitest + Testing Library + MSW | `evidence/tests/frontend-vitest.txt`, `frontend-vitest-summary.txt/.png` | `cd frontend && pnpm coverage` | **30 files, 124 tests passed in 24.9 s. Coverage: statements 70.13 %, branches 65.41 %, functions 62.17 %, lines 72.17 %** (threshold 40 %) |
| Frontend Vitest first attempt (machine under load) | `evidence/tests/frontend-vitest-first-run-under-load.txt` | same | 115/116 passed; 1 timeout and 2 worker-start timeouts. See Problem P-16. |
| Playwright E2E, cross-browser (local stack: `vite preview` build on :4173 + API, `seed --reset` before each project) | `evidence/tests/e2e-summary.txt/.png`; per project `evidence/tests/e2e/<project>.txt` (raw), `-clean.txt`, `.png`, `.json` (Playwright JSON reporter) | `bash docs/deliverables/_shared/evidence/scripts/run_e2e.sh chromium-desktop webkit-mobile firefox-desktop chromium-mobile` (per project: `npx playwright test --project=<p> --reporter=list,json`) | **76 / 76 passed, 0 failed, 0 flaky.** chromium-desktop 19/19 (4.6 min), webkit-mobile (iPhone 14) 19/19 (3.3 min), firefox-desktop 19/19 (5.1 min), chromium-mobile (Pixel 7) 19/19 (3.0 min). The 19 tests are AC1–AC12 + axe sweeps of guest/player/manager/admin routes + a smoke test. |

---

## I. Quality audits on the deployed public pages

These were produced by a parallel run on the same day.

### Lighthouse 12.6.0

- **Files:** `evidence/lighthouse/deployed-<page>-<mobile|desktop>.report.{html,json}`; tables `deployed-lighthouse-table.{txt,png}` and `deployed-lighthouse-summary.{txt,png}` (the summary includes failing audits); report header screenshots `*.report-top.png`.
- **Command:** `npx -y lighthouse@12.6.0 https://padelhub.devziyad.top<path> [--preset=desktop] --output=json --output=html --output-path=evidence/lighthouse/deployed-<page>-<ff> --chrome-flags="--headless=new"`. Mobile uses the default preset: Moto G Power emulation, slow 4G, 4× CPU slowdown.

| Page | Perf | A11y | Best pr. | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| home, desktop | 68 | 100 | 93 | 91 | 0.5 s | 0.9 s | 1,590 ms | 0.022 |
| home, mobile | 53 | 100 | 93 | 91 | 2.5 s | 4.4 s | 1,880 ms | 0 |
| login, desktop | 100 | 100 | 93 | 91 | 0.5 s | 0.7 s | 0 ms | 0.005 |
| login, mobile | 90 | 100 | 93 | 91 | 2.3 s | 3.3 s | 0 ms | 0 |
| play, desktop | 86 | 100 | 93 | 91 | 0.6 s | 0.7 s | 0 ms | 0.276 |
| play, mobile | 66 | 100 | 89 | 91 | 2.5 s | 3.3 s | 10 ms | 0.634 |
| club, desktop | 70 | 100 | 93 | 91 | 0.6 s | 0.9 s | 1,200 ms | 0 |
| club, mobile | 57 | 100 | 89 | 91 | 3.0 s | 3.3 s | 3,130 ms | 0.015 |

### axe-core 4.14.0

- **Tool:** @axe-core/playwright, tags wcag2a/aa, wcag21a/aa, wcag22aa and best-practice.
- **Files:** `evidence/axe/deployed-<page>-<viewport>.json`, summary `deployed-axe-summary.{txt,json,png}`.
- **Command:** `node evidence/scripts/deployed-public-audit.mjs`.
- **Results:** 7 pages × 2 viewports. **0 critical.**
  - home, login, register, privacy, terms: 0 violations.
  - club: 1 serious (`label-content-name-mismatch`, 14 nodes) + 1 minor (`empty-table-header`).
  - play: 1 serious (`label-content-name-mismatch`, 11 nodes).
- The E2E suite also runs axe on every guest, player, manager and admin route (logged in, local); see H.

### W3C validation

- **Files:** `evidence/w3c/` (`nu-raw-home.json`, `nu-dom-<page>.json`, `dom-<page>.html`, `w3c-summary.{txt,png}`, `css-index.json`).
- **HTML command:** `curl -s -H "Content-Type: text/html; charset=utf-8" --data-binary @<file> "https://validator.w3.org/nu/?out=json"`
- **HTML results:**
  - Server HTML shell: **0 errors**, 6 info.
  - Rendered DOM of /, /login, /register, /clubs/saar-padel-club, /privacy, /terms: **0 messages**.
  - /play: **27 errors** (P-03).
- **CSS:** the jigsaw validator (css3svg profile) reports 60 errors and 68 warnings on the Tailwind v4 build. All of them are modern CSS the validator doesn't know (`@property`, `cqw`, `container-type`, `margin-trim`), not authoring errors.

### Security headers

- **Files:** `evidence/headers/deployed-headers.txt` (raw `curl -sI` for /, /login, /api/v1/health, /api/v1/clubs, and http://), `deployed-headers-raw.png`, `deployed-api-get-headers.{txt,png}`, `deployed-headers-summary.{txt,png}`.
- **Results:**
  - HSTS `max-age=31536000; includeSubDomains`.
  - SPA CSP `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; … frame-ancestors 'none'`; API CSP `default-src 'none'`.
  - X-Content-Type-Options nosniff, X-Frame-Options DENY, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy `camera=(), microphone=(), geolocation=()`, COOP same-origin.
  - `Server: cloudflare`, so the origin version doesn't leak.
  - http → 301 → https.

---

## J. CI/CD

All commands ran with the env prefix `GH_TOKEN=$(gh auth token --user Amadan04)` and `-R Amadan04/PadelHub`.

| File | What it shows | Command | Key numbers |
|---|---|---|---|
| `evidence/ci/ci-runs.{txt,png}` | Last 20 CI runs | `gh run list --workflow ci.yml -L 20` | 11 success, 5 cancelled, 3 failure; the latest 4 (11 Nov) all succeeded |
| `evidence/ci/deploy-runs.{txt,png}` | Deploy workflow runs | `gh run list --workflow deploy.yml -L 20` | 2/2 success: 42986489184 (workflow_run after CI on e17f816) and 42988784116 (manual dispatch) |
| `evidence/ci/deploy-run-views.{txt,png}`, `deploy-run-42986489184-card.png` | Deploy job and its steps | `gh run view 42986489184`, plus `--json jobs` → `evidence/scripts/ci-run-card.py` | "Deploy to production" job took 41 s: checkout tested commit → keep running image for rollback → validate compose → build and start (setup applies schema and indexes) → wait healthy → rollback (skipped) → prune |
| `evidence/ci/ci-run-42986037560.{txt,png}`, `-card.png` | CI on main at e17f816 | `gh run view 42986037560` | Frontend 1m33s ✓, Backend 1m58s ✓, Secret scan 6s ✓, Production image (build + HTTPS smoke test) 1m18s ✓; E2E skipped by design (manual dispatch) |
| `evidence/ci/ci-run-42667682374-card.png`, `.txt` | CI on main at 5c77fa3 (v1.0, 9 Nov) incl. E2E | `gh run view 42667682374` | All 5 jobs ✓, incl. E2E (Playwright + axe) in 24m11s |

Workflows:
- `ci.yml`: backend, frontend, e2e, image, secrets.
- `deploy.yml`: deploy, on a self-hosted runner, triggered by workflow_run or workflow_dispatch.
- `release.yml`: image. It has no runs yet.

---

## Problems found

Each item says what's wrong and where, with enough detail to fix it. Nothing in the app code was changed.

### Below target (COSC 485 NFRs)

**P-01 Lighthouse Performance is below 90 on 3 of 4 deployed pages** (NFR01 target is mobile Perf ≥ 90, LCP ≤ 2.5 s).
- Scores: home 53 mobile / 68 desktop; play 66 / 86; club 57 / 70; login 90 / 100 (meets the target).
- 3D pages (home, club) have high TBT: 1.9 s and 3.1 s on mobile. Bootup is 4.1 s and 4.6 s; club TTI is 7.4 s.
- Unused JS is about 171 KiB on home and club mobile: `CourtStage-*.js` (~105 KB) and `index-*.js` (~70 KB).
- LCP element is the `<h1>` on every page: 4.4 s on home-mobile, 3.3 s on the other mobile pages. The client-rendered shell is the cause. Fix: prerender the static shell, and pre-bake the procedural textures.
- Render-blocking CSS: up to 600 ms of estimated savings on club-mobile.
- `/court-poster.avif` has only `max-age=14400`.

**P-02 /play layout shift: CLS 0.634 on mobile, 0.276 on desktop** (target < 0.1). The search/date/time panel (`div.page` in `frontend/src/pages/play/Play.tsx`) moves as data loads. Fix: reserve its height or render skeletons.

**P-03 W3C Nu: 27 HTML errors on /play**, all in the "Tonight at a glance" heatmap (`frontend/src/pages/play/Heatmap.tsx`):
- 21 × "aria-label must not be specified on a span with no role" on the not-bookable cells (about line 104), e.g. `aria-label="Amwaj Beach Padel at 16:00: not bookable"`. Fix: add `role="img"`, or put the text in a visually hidden span.
- 6 × "table row was 7 columns wide and exceeded the column count established using column markup (1)": the `<colgroup>` has a single `<col class="w-[26%]">`. Fix: add a `<col>` for each column, or use `span`.

**P-04 axe serious: `label-content-name-mismatch` (WCAG 2.5.3, level A).**
- /clubs/:slug date strip, 14 nodes: `aria-label="Tomorrow, 16 Nov"` while the visible text is "Mon 16".
- /play club cards, 11 nodes: `aria-label="Saar Padel Club, 4 courts free, …"` while the visible text is "4 free".
- Fix: start each aria-label with the visible text, or drop it in favour of aria-describedby.

**P-05 axe minor: `empty-table-header`.** The all-courts grid corner cell `<div role="columnheader" aria-label="Court"></div>` on the club page needs visible or visually hidden text.

**P-06 Lighthouse SEO is 91 everywhere: robots.txt is invalid (25 errors).** There is no `frontend/public/robots.txt`. The SPA fallback serves `index.html` for /robots.txt, and Cloudflare prepends its managed "Content-Signal" block to it. Fix: add a real `frontend/public/robots.txt`.

**P-07 Best Practices 89–93 because of console errors on deployed pages:**
- Cloudflare injects an inline challenge script and `static.cloudflareinsights.com/beacon.min.js`. The strict CSP `script-src 'self'` blocks both and logs CSP violations. Fix: disable Web Analytics / JS injection for the host.
- Every logged-out page load calls `/api/v1/auth/refresh` and logs a `401`. This is expected but counted as an error.
- play-mobile and club-mobile also fail the font-size audit: `.text-xs` is 11.25 px, so only about 51 % of text is legible size.

**P-08 Placeholder text visible on deployed /play.** The club cards show a striped box with the literal text "club photo" instead of an image (`screenshots/94-deployed-play*.png`, and locally `04-play.png`).

### Security and database observations

**P-09 The 429 response has no `Retry-After` header** (`backend/app/core/ratelimit.py`, `_limited` handler). Clients can't tell how long to wait. Fix: add `Retry-After` from slowapi's limit window.

**P-10 Refresh cookie `Secure` flag not verified on the deployed site.** Locally it is `HttpOnly; SameSite=lax; Path=/api/v1/auth` without `Secure`, because `secure=s.env in ("production","preview")`. I didn't log in to production (rules), so the production flag remains a configuration assumption. Check that the deployed `ENV` is `production`.

**P-11 A duplicate request with the same Idempotency-Key, sent in parallel, gets 409 `SLOT_TAKEN` instead of the replayed 201** (concurrency C4). A later replay correctly returns the original 201 and there is still only one booking, so no data is wrong. But a double-tap or network retry in flight would show the user "slot just taken" for their own booking. Fix: reserve the key (insert a pending idempotency row) before the transaction, and make concurrent duplicates wait or return 409 `IN_PROGRESS` (`backend/app/services/idempotency.py`).

**P-12 Booking latency under a 50-request burst: p50 1.3 s, p95 2.2 s** (local Docker Desktop, single API process). This is above the 500 ms p95 target, though that target is defined for the browse/booking mix (k6 `load.js`). Each of the 49 losers also computes `alternatives` after the E11000. Worth discussing as a scalability trade-off, or caching or limiting the alternatives lookup.

**P-13 `padelhub_app` (readWrite) can drop collections in `padelhub`** (`evidence/db/users-roles.png`: ALLOWED drop). The backup drill shows how much damage an accidental drop does. Least-privilege option: a custom role with find/insert/update/remove/createIndex but no `dropCollection`/`dropDatabase`.

**P-14 HEAD requests to API routes return 404 while GET returns 200** (e.g. `curl -I /api/v1/health`). 405 would be more correct. Minor.

**P-15 CSP `style-src` includes `'unsafe-inline'`.** This is documented in spec/09, but worth naming as an accepted risk.

### Tests and CI

**P-16 A Vitest test is flaky under CPU load.**
- The first run, made while Lighthouse and screenshot jobs were also running, failed `src/auth/AuthProvider.test.tsx > is a guest without a session, logs in and out` (timed out at 16.8 s), plus 2 "Failed to start forks worker" errors.
- A rerun on an idle machine passed 124/124.
- Consider a longer test timeout or `pool: 'threads'`/`vmThreads` for CI runners.

**P-17 CI history and runner setup:**
- 3 failed CI runs in the last 20:
  - 42667823202: Dependabot node 22 → 26-bookworm-slim, still unmerged.
  - 42654359799 and 42593923569: release/v1.0 PR on 9 Nov, later fixed.
- E2E is manual-dispatch only, so the 11 Nov main run skipped it. The last green E2E in CI is 42667682374 (9 Nov).
- Several actions target the deprecated Node 20 runtime and need bumping: checkout@v4, setup-node@v4, pnpm/action-setup@v4, setup-uv@v6, upload-artifact@v4, gitleaks-action@v2.

**P-18 The E2E axe sweeps do not check WCAG 2.1 level A rules,** so they pass while P-04 exists.
- `frontend/e2e/ac03-06-booking.spec.ts:10` and `frontend/e2e/ac12-keyboard-a11y.spec.ts:137` use `.withTags(['wcag2a','wcag2aa','wcag21aa'])`.
- `wcag21a` is missing, and `label-content-name-mismatch` is tagged `wcag21a`/`wcag253`.
- Fix: add `'wcag21a'` (and `'wcag22aa'`). That makes the P-04 violations fail the sweep until they are fixed.

**P-19 Older evidence in `docs/evidence/` is stale.** For example, `coverage.md` says 192 backend tests and 112 frontend tests; this run has 218 and 124. The figures in this manifest supersede the 9 Nov ones.

### Checked and not a problem

- No 5xx in any scripted run.
- No COLLSCAN in the explained queries.
- 0 routes without an RBAC policy.
- W3C 0 errors on all pages except /play.
- axe 0 critical.
- Lighthouse Accessibility 100 on every page.
- Backup and restore round trip with matching counts and integrity OK.

