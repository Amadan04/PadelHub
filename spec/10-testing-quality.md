# 10 · Testing and Quality

Both courses grade **evidence**, so every check below saves its output to `docs/evidence/<date>-<check>/` (screenshots, HTML/JSON reports) and is referenced in the reports.

## Test layers

| Layer | Tool | Scope | Target |
|---|---|---|---|
| Backend unit | Pytest | Pure services: slot grid (BR-02–05), pricing (BR-10/11), splits (BR-40/43), hot (BR-23), late/refund (BR-51/52), nearest (BR-22), validators | Every BR with logic has tests |
| Backend integration | Pytest + HTTPX + real MongoDB replica set (Docker in CI) | Every endpoint: happy path, validation, RBAC, errors; transactions roll back on each failure point | **Coverage ≥ 60 %** (aim 75) |
| Concurrency | Pytest (`asyncio.gather` 50 requests) + **k6** | NFR03: 50 concurrent bookings for one slot → exactly 1 × 201, 49 × 409, ledger has 1 charge; same for 2 players' daily-limit race; waitlist race after cancel | Must pass in CI (pytest) and once against prod-like env (k6, screenshot) |
| Load | k6 | NFR02: 50 VUs, availability + booking mix, p95 ≤ 500 ms | Report saved |
| Frontend unit/component | Vitest + React Testing Library + MSW | money/time/split helpers, form validation, CardInput, Sheet focus, slot tile states, cost split note, guards | **Coverage ≥ 40 %** (aim 60) |
| E2E | Playwright (Chromium, Firefox, WebKit; mobile 390×844 + desktop 1280×760) | Acceptance criteria 1–12 in [07](07-screens.md#acceptance-criteria-per-flow-used-by-e2e-tests) against seeded API | All green in CI on PRs |
| Accessibility | axe (`@axe-core/playwright`) on every route; Lighthouse; WAVE; manual keyboard + screen reader (VoiceOver/NVDA) pass | NFR05: 0 critical/serious, A11y ≥ 95 | Per route |
| Performance | Lighthouse CI (mobile) on `/`, `/play`, `/clubs/:slug`, `/bookings` | NFR01: Perf ≥ 90, LCP ≤ 2.5 s | CI budget assertions |
| Standards | W3C Nu HTML Checker + CSS Validator on built pages | NFR10: 0 errors | Before reports |
| Security | see [09](09-security.md#security-testing-evidence-for-both-courses) | NFR04 | |
| Usability | 3+ users, task script ("find a court tonight in Capital and book with a friend", "cancel", "join a waitlist"), SUS questionnaire | NFR06: ≤ 2 min, SUS ≥ 70 | Before 485 final |
| Cross-browser | Playwright 3 engines + real iPhone Safari + Android Chrome | NFR07 | Screenshots |
| Recovery | restore drill script | 412 | Before PR2 and final |

## Key test cases (must exist)

- **Guard:** 50 parallel `POST /bookings` same court/slot → 1 success; DB has 1 confirmed booking, 1 charge; 49 responses carry alternatives.
- **Rollback:** card declined after booking insert → no booking, no payment, no counter increment, no notification.
- **Idempotency:** same key twice → one booking, one charge, identical response.
- **Past slot:** booking a slot that started 1 min ago → 422 `past`; completed slot can't be re-booked.
- **Splits:** 14.000 / 3 → 4668, 4666, 4666; invitee declines after booker paid share → remaining redistributed; booker covers when nobody else owes; sums always = price (property-based test with Hypothesis).
- **Refunds:** on time (6 h 1 min before) refund; late (5 h 59 min) none; manager cancel refund; ledger balances.
- **Waitlist:** cancel → all N entries notified; started slot → none; joining a non-full slot → 422.
- **Schedule:** overnight close (01:00); first slot ≥ open; change rejected when bookings fall off grid; special schedule overrides; Ramadan prices.
- **Reviews:** only completed, once per player, rating sums correct after edit/delete/remove.
- **RBAC matrix:** every route × {guest, player, unverified player, manager own club, manager other club, admin, deactivated} → expected status.
- **Injection:** `{"email": {"$ne": null}}`, `{"$where": …}`, `{"a.b": 1}` → 422.
- **Auth:** lockout after 5, unlock after 15 min (time freeze), refresh rotation, reuse revokes family, tokenVersion revocation on role change.

## CI pipeline (`.github/workflows/ci.yml`)

On every PR and push to `main`:
1. **Lint/format:** ESLint + Prettier + `tsc --noEmit` (frontend); Ruff + Ruff format + mypy (backend, services strict).
2. **Unit + integration:** Vitest with coverage; Pytest with a MongoDB 8 replica-set service container, coverage → fail below 60 % / 40 %.
3. **Build:** `vite build` (bundle size check), Docker image build.
4. **E2E:** API + seeded DB + preview build, Playwright 3 browsers, axe on each route.
5. **Lighthouse CI** budgets (mobile).
6. **Security:** `pnpm audit --prod`, `pip-audit`, `gitleaks`; OpenAPI snapshot diff.
CI also builds the production image and smoke-tests the self-hosted stack over HTTPS; a `v*` tag publishes the image to GHCR, and the server updates with `docker compose pull && up -d` (T17). Weekly scheduled: ZAP baseline, dependency audit.

## Definition of done (every feature)

- Behaviour matches [03](03-business-rules.md) rules and [07](07-screens.md) copy; looks like the design at 390 and 1280 widths.
- Tests: unit for rules, integration for endpoints, E2E for the flow; CI green.
- Keyboard and screen-reader usable; axe clean; reduced motion respected.
- Traceability row in [12](12-traceability.md) updated (implemented in / tested by).
- Works in the deployed preview; no console errors.
