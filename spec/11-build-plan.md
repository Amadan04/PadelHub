# 11 · Build Plan

Built by Abdulla with Claude Code. Every commit is made under Abdulla's name; each item is tagged with its **owner**, recorded per commit hash in [docs/commit-ownership.md](../docs/commit-ownership.md) ([14](14-team-workflow.md)): **[A]** Abdulla · **[Z]** Ziyad · **[H]** Hussain · **[A·b]** Abdulla's backup work in a teammate's area. Commit after each completed item.

Order follows the agreed sequence (tokens → 3D → player flow → bookings/alerts/review → manager → admin → polish), with the **backend running ahead**, because COSC 412 Progress Report 2 (**19 Nov**) grades a working API, transactions, concurrency, security and backup on real code.

## Calendar

| Dates (2026) | Phase | Course checkpoint |
|---|---|---|
| 9–10 Nov | P0 Scaffold | — |
| 10–17 Nov | P1 Backend core · P2 Tokens & UI kit (parallel) | 412 PR2 evidence by 17 Nov |
| 14–18 Nov | P3 3D court (time-boxed 4 days) | |
| **19 Nov** | | **412 PR2 due** |
| 17–24 Nov | P4 Player booking flow | |
| 24–28 Nov | P5 Bookings, alerts, invites, waitlist, review, email | |
| 28 Nov–2 Dec | P6 Manager | **1 Dec 412 poster + demo** |
| 2–4 Dec | P7 Admin | |
| **6 Dec** | | **412 final report + code zip** |
| 4–12 Dec | P8 Polish, audits, usability test | |
| 13 Dec | v1.0 release | **485 final report + code (weeks 13–14)** |
| 14–20 Dec | Demo rehearsal | **485 demo + poster** |

485 Progress Report 2 (prototype) is not posted yet; if it lands, P2 + P3 + the designed screens with mock data are the "coded front-end skeleton".

## P0 · Scaffold (9–10 Nov)

- [x] [A] Spec folder, repo hygiene, `.gitattributes`, `.prettierignore`.
- [x] [H] `frontend/`: Vite React TS (strict), Tailwind v4, React Router, TanStack Query, RHF + Zod, Framer Motion, Radix, Fontsource; ESLint + Prettier; Vitest + RTL + MSW; Playwright.
- [x] [Z] `backend/`: FastAPI app factory, settings, `/health`, error envelope, JSON logging; uv + Ruff + mypy + Pytest.
- [x] [H] `$`/`.` key-rejection middleware (input validation).
- [x] [A] `docker-compose.yml` (mongo:8 single-node replica set, mailpit, api), Dockerfile.
- [x] [A] Schema v2: validators + indexes in `backend/app/db/schema.py`, applied by `app.cli setup-db` / `padelhub_db/setup_db.py` ([04](04-data-model.md)).
- [x] [A] CI workflow; Vercel project with `/api` rewrite; Render service; Atlas users + IP list; `.env.example`. *(9 Nov: hosting replaced by self-hosted Docker, T17: `Dockerfile`, `deploy/`, image smoke test in CI, `release.yml`.)*
- **Done when:** `docker compose up` + `pnpm dev` shows a page calling `/api/v1/health`; CI green; preview URL live.
- **Status:** done locally (stack healthy, frontend → API proxy verified, all checks pass). CI run and the public preview URL wait for the first push and the Vercel/Render/Atlas accounts (see [13](13-open-questions.md) Q9). *(Superseded: CI runs on GitHub; the site is self-hosted at https://padelhub.devziyad.top, T17, P-31.)*

## P1 · Backend core (10–17 Nov)

- [x] [H] Auth: register (player / manager + club), login, logout, verify email, forgot/reset.
- [x] [A·b] Auth hardening: refresh rotation + reuse detection, lockout, `tokenVersion`.
- [x] [H] RBAC dependencies. [A·b] Route-policy test (every route has a policy).
- [x] [A·b] Email service (SMTP, after-commit, failure logging).
- [x] [Z] Services: slot grid, pricing, hot, nearest (pure + unit tests).
- [x] [A·b] Availability matrix aggregation + supporting indexes.
- [x] [Z] Clubs search + detail + availability endpoints.
- [x] [Z] Manager club / courts / schedule / pricing / special days / blocks API (versioned).
- [x] [A] Simulated gateway + `/payments/tokens`; payments ledger.
- [x] [A] Bookings: T1 create (guard, day counter, charge, idempotency), T2 cancel (late, refunds, waitlist notify), share payments, cash marks, invitations, ICS, share text.
- [x] [A] Waitlist endpoints. [H] Notifications endpoints.
- [x] [A·b] Audit logging inside transactions.
- [x] [A] `seed.py` v2 (D13).
- [x] [Z] k6 race + load scripts. [A·b] Pytest booking-race test.
- [x] [H] `restore.sh` + restore drill. [A·b] `backup.yml` + encryption; ledger rebuild check. *(Since T17: the `backup` container in `deploy/compose.yaml`; `backup.yml` was removed in `e97527a`.)*
- **412 PR2 evidence:** architecture diagram ([02](02-architecture.md)), endpoint list ([05](05-api.md)), RBAC test run, injection tests, k6 screenshot (1 of 50), transaction rollback demo, restore drill screenshots, security checklist ([09](09-security.md)), and the Δ list from [04](04-data-model.md) + decisions D1–D3/D7/D12 explained.

## P2 · Tokens and UI kit (11–15 Nov)

- [x] [H] `tokens.css`, fonts, base styles, text classes.
- [x] [H] Primitives ([06](06-frontend.md#components-componentsui)) + `/dev/ui` gallery compared side by side with the prototype. [A·b] Sheet, Toast, CardInput.
- [x] [H] AppShell (top nav ↔ bottom tabs at 900 px), guards. [A·b] Motion presets, page transitions, reduced-motion fallback.
- [x] [H] API client, auth context (silent refresh), query keys, error handling.
- **Done when:** gallery matches the prototype at 390 and 1280; axe clean.

## P3 · 3D court (14–18 Nov, time-boxed)

- [x] [H] `courtSpec`, textures, environment, `Court` (instanced steel), ball, players + rally, camera rig, hero mode with views 0–3.
- [x] [A·b] Picker mode (states, hover, outline, labels, pick callback) and celebrate mode.
- [x] [A·b] `CourtCanvas`: lazy load, poster, WebGL/low-power fallback, DPR, demand frameloop, visibility pause, reduced motion.
- [x] [H] Poster image rendered from the hero scene.
- **Done when:** ≥ 50 fps on a mid phone for hero, splash LCP ≤ 2.5 s (poster), no WebGL context leaks across 20 route changes.
- If over time-box: ship hero + picker without articulated players (simple capsules) and continue in P8.

## P4 · Player booking flow (17–24 Nov)

- [x] [H] 1a Splash, 1b Onboarding, 1c Auth + forgot/reset/verify screens.
- [x] [Z] 1d Find a court (filters in URL, 30-min chips, cards, nearest).
- [x] [Z] 1e Club page (picker sync with tiles/chips/grid, polling, sticky bar, reviews list).
- [x] [A] Waitlist sheet + join from 1d/1e.
- [x] [A] 1f Who's playing (recent players, invites, split, pay mode), Payment sheet, Slot just taken sheet, daily-limit and unverified states.
- [x] [A] 1g Confirmation (ticket, ICS). [H] WhatsApp sheet.
- [x] [A·b] E2E acceptance 3–6 (booking flows). [H] E2E acceptance 1–2.

## P5 · Bookings, alerts, review (24–28 Nov)

- [x] [A] 1h My bookings (paid/owes, cash marks, pay remaining / my share, cancel sheet, leave, invite more, waitlists, past).
- [x] [H] 1i Alerts (accept with pay sheet, decline, book freed slot, rate, pay reminder), unread polling + toasts, mark read.
- [x] [H] 1j Review (create / edit / delete / report). [A] `/b/:code`, `/invite/:token`.
- [x] [H] Me (profile, password, email pref, reduce motion). [A·b] Delete account + privacy pages.
- [x] [A] Jobs loop: auto-complete, payment reminders, waitlist close. [H] Review prompts.
- [x] [H] Email templates for all events.
- [x] [A·b] E2E acceptance 7–8. [H] E2E acceptance 9.

## P6 · Manager (28 Nov–2 Dec)

- [x] [Z] 1p Today (3D floor in-play, KPIs, flags, schedule grid, status + walk-in + cancel sheets).
- [x] [Z] 1q Reports (week selector, KPIs + deltas, bars, CSV). [A·b] Reports aggregations.
- [x] [Z] Club settings: Profile, Courts, Special days, Maintenance, Policies; version-conflict sheet; status banners; resubmit.
- [x] [A·b] Club settings: Hours & slots (preview + conflict sheet) and Pricing (preview).
- [x] [Z] E2E acceptance 10.

## P7 · Admin (2–4 Dec)

- [x] [H] Clubs (filters, approve, reject sheet, suspend/reinstate).
- [x] [H] Users (search, filters, role-change sheet, activate/deactivate).
- [x] [H] Reported reviews (remove/keep).
- [x] [H] Audit log (filters, detail sheet).
- [x] [H] E2E acceptance 11.

## P8 · Polish and audits (4–12 Dec)

- [x] [H] Full motion set, list stagger, card tilt, bars; reduced-motion audit.
- [x] [H] 3D polish: HDRI + ContactShadows, optional postprocessing on desktop. [A·b] Fallback still/video. *(ContactShadows + poster still; no HDRI file, postprocessing or video, per P-21.)*
- [x] [H] Lighthouse, axe, WAVE, W3C runs + fixes; evidence saved. [H] Acceptance 12 (keyboard-only). *(WAVE can't run locally; axe covers it; Lighthouse performance gap documented.)*
- [x] [A] ZAP, `pnpm audit`, `pip-audit`, headers check; evidence saved.
- [x] [Z] k6 load (NFR02) + integration coverage to target.
- [ ] [H] Usability test (3+ users, SUS); fixes. *(Kit ready in `docs/evidence/usability/`; sessions need outside participants, Q11. A hands-on walkthrough found and fixed 4 issues: `docs/evidence/manual-walkthrough.md`.)*
- [x] [A] README (setup, versions, run order, demo accounts, maintenance), CHANGELOG, tag `v1.0`.
- [x] [A] Fill [12](12-traceability.md) and `docs/03-requirements.md` "Implemented in / Tested by"; compile reports. *(Report write-ups themselves are the course deliverables.)*

## Review checkpoints (multi-agent workflows)

The build itself runs as one continuous thread, phase by phase, committing after each item. Multi-agent review workflows run **only at these checkpoints**, and each one is proposed and run only after Abdulla says yes:

| When | Workflow | Purpose |
|---|---|---|
| End of each phase (P1, P4, P5, P6, P7) | Bug review of that phase's changes, findings adversarially verified | Catch what a single pass misses before building on top |
| Before 19 Nov (412 PR2) and before the final reports | Security audit (RBAC, injection, auth, card data, headers) | NFR04 + 412 security evidence |
| Before the final reports | Requirements coverage check against [12](12-traceability.md) | 485 B2 traceability, nothing missing |

Confirmed findings are fixed and committed like any other work.

## Working rules

- Commits, the ownership log, branches and PRs follow [14](14-team-workflow.md). No Claude co-author lines.
- Never edit `docs/course-briefs/`, `docs/*/submitted/` or `design_handoff_padelhub/`.
- Keep a running **challenges log** (`docs/challenges.md`): graded in 3 of the 4 COSC 485 deliverables.
- When a decision changes, update [00](00-decisions.md) first, then code.
