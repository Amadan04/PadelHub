# 01 · Product

## What it is

PadelHub is a responsive web app for booking padel courts across Bahrain's clubs. Players find a free court, book it, invite up to three friends, split the cost to the fils, pay by card or at the club, and share it to WhatsApp. Club managers run their day on a live floor and schedule. Administrators approve clubs and keep the platform clean.

Signature of the product: **3D**. A real-time padel court on the splash and onboarding, a 3D court picker on each club page, a live 3D floor for managers, a 3D celebration after booking, and 3D page transitions.

Built for Bahrain: English UI, BHD with 3 decimals, Bahrain time (UTC+3), governorates, Friday–Saturday weekend, Ramadan and holiday schedules, `+973` mobiles, `wa.me` sharing.

## Roles

| Role | Can do | Home |
|---|---|---|
| **Guest** | Splash/onboarding, search clubs, see availability, prices, reviews; register / log in. Picking a slot asks them to log in and keeps the selection | `/` |
| **Player** | Book, pay (card / share / at club), invite, accept/decline invites, cancel, waitlist, alerts, share, calendar, review, profile | `/play` |
| **Club manager** (one club) | Club settings (courts, hours, slot grid, pricing, special schedules, maintenance, cancellation deadline), Today floor + schedule, check-in/complete/no-show, walk-ins, cancel club bookings, reports + CSV | `/manager` |
| **Administrator** | Approve / reject / suspend clubs, search users, change role, deactivate/reactivate, moderate reported reviews, audit log, cancel any booking | `/admin` |
| Email service (secondary) | SMTP (Brevo relay in production, Mailpit locally; the SRS planned Gmail): verification, reset, notifications | — |
| Card gateway (secondary, simulated) | Approves only the test card; issues refunds | — |

## Scope

**In scope** (all are built): UC1–UC11 from [docs/03-requirements.md](../docs/03-requirements.md), FR01–FR24, NFR01–NFR11, plus the decisions in [00](00-decisions.md) (simulated card payments, per-player reviews, slot-grid settings).

**Out of scope**: real payment processing (card, BenefitPay), WhatsApp/SMS business APIs, "near me" and maps, native apps, tournaments, coaching, live scoring, matchmaking, Arabic UI (future: layout must not block RTL later; use logical CSS properties).

## Objectives and success measures

| # | Objective | Measure |
|---|---|---|
| O1 | A guest finds a free court across all clubs fast | ≤ 1 min to see a free court; find-and-book ≤ 2 min (NFR06) |
| O2 | A slot is never sold twice | 50 simultaneous booking requests → exactly 1 succeeds (NFR03) |
| O3 | Groups organise without chasing money | Shares add up exactly; card or paid-at-club per share; waitlist alerts |
| O4 | Everyone hears about changes | In-app + email for confirmations, invites, cancellations, freed slots, payment reminders; one-tap WhatsApp |
| O5 | Secure by default | JWT, RBAC deny-by-default, server-side validation, 0 high ZAP findings |
| O6 | Fast, accessible, standard | Lighthouse Perf ≥ 90 mobile, A11y ≥ 95, 0 critical axe, W3C 0 errors, current Chrome/Safari/Firefox/Edge, 360–1920 px |
| O7 | Shipped properly | Public deploy via CI/CD, backend coverage ≥ 60 %, frontend ≥ 40 %, README |

## Non-functional targets

Copied from the SRS so this folder stands alone. Verification in [10](10-testing-quality.md).

| ID | Target |
|---|---|
| NFR01 | Lighthouse Performance ≥ 90 (mobile), LCP ≤ 2.5 s |
| NFR02 | API p95 ≤ 500 ms at 50 concurrent users (availability + booking) |
| NFR03 | 50 simultaneous requests for one slot → exactly 1 succeeds |
| NFR04 | 0 high-risk findings: OWASP ZAP baseline, `pnpm audit`, `pip-audit`, Dependabot |
| NFR05 | WCAG 2.1 AA; Lighthouse Accessibility ≥ 95; 0 critical/serious axe issues; keyboard-only works |
| NFR06 | Find and book ≤ 2 min; SUS ≥ 70 (≥ 3 users) |
| NFR07 | Latest Chrome, Safari (incl. iOS), Firefox, Edge; 360–1920 px |
| NFR08 | Site up during weeks 12–14 (UptimeRobot) |
| NFR09 | Backend coverage ≥ 60 %, frontend ≥ 40 %, lint passes, OpenAPI docs |
| NFR10 | W3C HTML + CSS validators: 0 errors |
| NFR11 | Bahrain PDPL: phone visible only to the club of a booking; users can delete their account |

## Glossary

| Term | Meaning |
|---|---|
| Slot | A 90-minute block on one court, starting on the club's grid |
| Business date | The club day a slot belongs to (see D4b) |
| Share | A player's part of the court price, in fils; shares sum exactly to the price |
| Fils | 1/1000 BHD |
| Late cancellation | A player cancelling after the club's deadline (default 6 h before start) |
| Hot | Almost-full slot (D6) |
| Freed slot | A slot released by a cancellation, announced to its waitlist |
| Walk-in | A booking the manager adds for someone without an account |
