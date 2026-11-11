# Changelog

All notable changes, by build phase (`spec/11-build-plan.md`). Dates are Bahrain time.

## [Unreleased]

### Automatic deployment (P-31)
- `deploy.yml`: after CI passes on `main`, a self-hosted runner on the server deploys the tested commit, checks health and rolls back on failure. Manual redeploys from the Actions tab.
- `deploy/compose.yaml`: app published on `127.0.0.1:8088` for a Cloudflare Tunnel, Caddy behind `--profile caddy`, app container read-only with no capabilities.
- CI browser tests run only when started by hand (P-30).

### Play tab: court band, net seam, quick-book modules, heatmap (P-29)
- Full-bleed court-blue band with a court-line drawing; the header, a white Next-game panel, a "Free at {time} · right now" carousel and a "Your usual" card sit on it, and a padel net (branded tape, perspective mesh, posts, shadow) marks its bottom edge.
- "Tonight at a glance": free courts per club for six slots around the chosen time; a tap picks the time and opens the club.
- "Your usual" books the next free date of the player's repeat game with the same crew already invited.
- New read-only endpoints `GET /clubs/glance` and `GET /me/usual`; the seed adds a repeat game for the demo player.
- The soft gradient background now sits behind every page with the app chrome.

### Fixes and changes after team testing
- **3D court picker no longer turns into a white box.** When the browser drops the 3D graphics context (GPU reset, driver hiccup), the canvas is rebuilt up to 3 times, then the court picture is shown; before, the picker stayed blank for the rest of the visit.
- **Continue bar on the club page stays put on phones.** The page wrapper kept a permanent GPU layer (`will-change: transform` and perspective) that made the sticky bar jump and miss taps while scrolling; it is now applied only while a page transition runs.
- **Password policy (P-26):** at least one letter and one number, and not the username or email; a strength bar and rule checklist on sign-up, reset and change password.
- **Login attempts:** the login form warns after the second wrong password that 5 in a row lock the account for 15 minutes. `CLIENT_IP_HEADER` (P-28) makes the per-IP limits work behind Cloudflare.
- **Profile pictures (P-27):** add, change or remove a photo on the Me page; it shows in the top bar.

### Self-hosting (spec T17)
- One production image (`Dockerfile`): the built React app served by the FastAPI process, on one origin.
- `deploy/compose.yaml`: MongoDB 8 replica set with access control and three users, one-off schema setup, Caddy with automatic HTTPS, hourly backups.
- CI builds the image and smoke-tests the stack over HTTPS; `release.yml` publishes the image to GHCR on version tags. Vercel, Render and Atlas configs removed.
- The E2E suite runs against the self-hosted stack (`E2E_BASE_URL`, `E2E_IGNORE_HTTPS_ERRORS`).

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
