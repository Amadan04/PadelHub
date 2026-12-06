# Changelog

All notable changes, by build phase (P0–P8). Dates are Bahrain time.

## [Unreleased]

## [1.2.0] — 2026-12-06

No change to the application. Repository prepared for the final submissions.

- **README:** what the app does, team and courses, quick start, a Configure section and the latest test results.
- **Database scripts:** `padelhub_db/evidence/` (concurrency, RBAC, injection, rate-limit, backup/restore, scale and warehouse measurements) and `padelhub_db/demo/` (the live database demo).
- **History:** each commit is authored by the member who did the work; course reports and internal notes are kept out of the repository.

## [1.1.0] — 2026-11-16

Everything merged after 1.0.0: team-testing fixes and the Play tab (PR #8), browser tests started by hand (PR #9), automatic deployment (PR #10), the audit fixes (PR #11, deployed 15 Nov at `14033e7`) and the follow-up fixes (PR #12, deployed 16 Nov at `789dc90`).

### Audit fixes (PR #11)
- **Performance:** 3D loads after the page settles, a smaller first bundle, a prerendered static shell and pre-baked textures; the hero poster is a hashed asset with a 1-year cache. Mobile Lighthouse Performance on the deployed site: home 53 → 88, club page 57 → 90, login 90 → 93 (P-36).
- **Accessibility and HTML:** accessible names start with the visible text (WCAG 2.5.3), a hidden "Court" header in the heatmap corner, valid heatmap markup on `/play`; E2E axe sweeps now include `wcag21a` and `wcag22aa`. axe 0 violations and W3C 0 errors on every audited page. A real `robots.txt`; a guest session refresh answers 204 instead of 401.
- **API:** the default rate limit (120/min) is enforced with `Retry-After`; HEAD works on GET routes; a repeated `Idempotency-Key` replays the first response; cards are charged once; a write-skew fence on bookings (P-37, P-38, P-42).
- **Database:** four unused indexes dropped (34 secondary indexes, pinned by a test, P-33); the API user has the custom `padelhubApp` role with no drop, index or schema rights; server-side JavaScript disabled with `--noscripting` (P-35, P-39).
- **Backups:** archives are encrypted with AES-256 when `BACKUP_PASSPHRASE` is set, with an off-site hook and single-collection restore (P-34, P-40).
- **CI:** GitHub Actions moved to Node 24 versions; a gitleaks allowlist for the test idempotency key.
- **Docs:** README install guide, traceability of every UC, FR and NFR.

### Follow-up fixes (PR #12)
- **Club settings keep unsaved edits** when the club data refetches in the background.
- **`/play` layout shift:** the page reserves space for its panels while they load. Deployed CLS 0.002 on phones and 0.001 on desktop; Lighthouse Performance 91–92 on phones and 100 on desktop.
- **Walk-in fence:** manager walk-in bookings take the same booking fence as player bookings (P-38).
- **Safe void after an ambiguous commit:** a card is refunded only after the API confirms that the booking transaction really rolled back (P-37).
- **Development ports on localhost:** the development Compose file publishes its ports on `127.0.0.1` only.

## [1.0.0] — 2026-11-08

First complete release: every phase P0–P8 of the build plan.

### P8 · Polish and audits
- Soft contact shadow under the 3D court; list stagger on bookings, alerts and admin lists; reduced-motion audit (`docs/evidence/reduced-motion-audit.md`).
- Keyboard: the time and court pickers follow the ARIA radio-group pattern (one tab stop, arrow keys select). Acceptance 12 runs keyboard-only from search to cancel.
- axe sweep of every route for guests, players, managers and admins: 0 critical/serious issues. Fixes: missing `<h1>` on invite, shared-booking and review states; focusable scroll regions; audit-log contrast.
- W3C HTML validation clean on every checked page (phone autocomplete, alert timestamps, review headings fixed); CSS checked, with validator gaps documented.
- Security headers on the API and the SPA; open-redirect guard on `?next=`; ZAP, `pip-audit` and `pnpm audit` evidence.
- Usability-test protocol and SUS form (sessions pending).
- Release fixes from the final E2E run and a hands-on walkthrough: page transitions no longer widen the page on phones; cancelled bookings show refunds instead of debts; Next game skips cancelled games; a clearer empty state when nothing is open; plain-sentence form errors.
- README with setup, versions, demo accounts and maintenance notes; Dependabot; E2E in CI runs without rate limits.

### P7 · Admin console
- Club lifecycle: approve, reject with reason (manager notified, can fix and resubmit), suspend and reinstate.
- Users: search by name, email, username or phone; role changes (managers need a club); deactivate (sessions ended, future bookings cancelled with full refunds) and reactivate; admins can't demote or deactivate themselves.
- Reported reviews: remove (rating recalculated, author told) or keep (reports cleared). Audit log with filters and redacted before/after.

### P6 · Club manager
- Today: live 3D floor, KPIs, no-show flags (BR-95), schedule grid, check-in / completed / no-show with undo, walk-ins and phone bookings, club cancellations with reasons.
- Reports: weekly occupancy, bookings, no-show rate and revenue with week-over-week deltas, peak hours, occupancy by court, CSV export (formula-safe).
- Club settings: profile, courts, hours and slots with live preview, pricing bands with a week preview, special days, maintenance blocks, policies; version-conflict and booking-conflict sheets.

### P5 · Bookings, alerts and reviews
- My bookings (paid/owes, cash marks, pay remaining, cancel, leave, invite more, waitlists, past games), Alerts with unread polling and toasts, reviews (create, edit, delete, report), Me (profile, password, preferences, delete account), shared booking and invite links.
- Jobs: auto-complete, payment reminders, invite expiry, waitlist close, review prompts. Email templates for every event.

### P4 · Player booking flow
- Find a court with URL filters, club page with synced time/court/grid/3D picker, checkout with exact fils splits, simulated card payments, idempotent booking with the race-safe partial unique index, "Slot just taken" alternatives, confirmation.

### P3 · 3D court
- React Three Fiber court (hero, picker, celebration), poster fallback without WebGL or on low-memory devices, lazy 3D chunk under its budget.

### P2 · Tokens and UI kit
- Design tokens from the handoff, Tailwind v4 theme, buttons, chips, fields, sheets, toasts, KPI tiles and bars, motion helpers.

### P1 · Backend core
- FastAPI app, MongoDB replica set with JSON-schema validators and indexes, auth (JWT + rotating refresh cookie, lockout, verification and reset), RBAC on every route, availability, pricing, bookings with transactions, audit log, rate limits, seed data.

### P0 · Scaffold
- Monorepo layout, Docker Compose (MongoDB, Mailpit, API), Vite app, CI, deploy configs for Vercel, Render and Atlas.
