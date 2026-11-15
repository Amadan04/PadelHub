# Requirements and Traceability

Source: COSC 485 Project Proposal & SRS (submitted 24 Oct), §2. The COSC 485 final report must **trace every requirement to the feature that implements it**: the tables below give, for every use case, FR and NFR, its status, where it is implemented and what tests or evidence prove it. Status is checked against release 1.1 (`main` at `2846050`, deployed 16 Nov 2026). Test, security and database results are from the re-run on `94f39f2` (15–16 Nov); deployed audits are from the re-run after 1.1 (16 Nov) (`docs/deliverables/_shared/EVIDENCE.md` → "Re-run after fixes" and "Re-run after 1.1"). Paths are relative to `backend/app/` (API) and `frontend/src/` (UI); backend tests are in `backend/tests/`, E2E specs in `frontend/e2e/`. The finer requirement → business rule → endpoint → screen mapping is in [spec/12-traceability.md](../spec/12-traceability.md).

Status: **Done** = implemented and tested · **Changed** = implemented differently from the SRS, with the decision that changed it · **Partial** = target only partly met · **Not done**.

Priorities use MoSCoW. **Must** items are built first. **Should** items are planned but can be cut if time runs out.

## Use cases

| ID | Use case | Primary actor | Priority | Owner (485) | FRs | Status | Implemented in | Tested by |
|---|---|---|---|---|---|---|---|---|
| UC1 | Register and log in | Guest, all users | Must | Hussain | FR01, FR02, FR03, FR24 | Done | API `/auth/*`, `/me*` (`api/v1/auth.py`, `services/auth.py`, `auth/deps.py`); UI `pages/auth/AuthPage.tsx`, `pages/me/MePage.tsx` | `test_auth.py`, `test_auth_hardening.py`, `test_me.py`; `auth.test.tsx`, `me.test.tsx` |
| UC2 | Search clubs and view live availability | Guest, Player | Must | Ziyad | FR04, FR05 | Done (no "near me", D3) | API `GET /clubs`, `/clubs/{slug}`, `/clubs/{slug}/availability`, `/availability/alternatives`, `/clubs/glance` (`services/clubs.py`, `availability.py`); UI `pages/play/Play.tsx`, `pages/club/ClubPage.tsx` | `test_availability.py`, `test_play.py`, `test_slots_pricing.py`; `play.test.tsx`, `club.test.tsx`; E2E `ac01-02-discovery.spec.ts` |
| UC3 | Book a court slot | Player | Must | Abdulla | FR06, FR07, FR08 | Changed (D1: simulated card or pay at club) | API `POST /payments/tokens`, `POST /bookings` (transaction T1 in `services/bookings.py`), `/b/{code}`, `.ics`; UI `pages/book/BookPage.tsx`, `ConfirmedPage.tsx` | `test_bookings.py`, `test_booking_race.py`, `test_gateway.py`; `book.test.tsx`, `confirmed.test.tsx`; E2E `ac03-06-booking.spec.ts`; k6 `backend/load/race.js` |
| UC4 | Invite friends and split the cost | Player | Should | Abdulla | FR09, FR10 | Done | API `/bookings/{id}/invitees`, `/payments`, `/players/{i}/cash`, `/invitations/*`, `/users/search` (`services/invitations.py`, `splits.py`, `booking_money.py`); UI BookPage invite picker, Alerts | `test_booking_flows.py`, `test_splits.py`; `lib.test.ts`; E2E AC5 |
| UC5 | Cancel a booking | Player, Club Manager | Must | Abdulla | FR11, FR12 | Done | API `/bookings/{id}/cancel`, manager and admin cancel (`services/cancellation.py`); UI `features/booking/CancelSheet.tsx` | `test_booking_flows.py`, `test_manager_ops.py`; `bookings.test.tsx`; E2E AC7 |
| UC6 | Join a waitlist | Player | Should | Abdulla | FR13, FR14 | Changed (D2: notify everyone) | API `/waitlist*` (`services/waitlist.py`, `cancellation.notify_waitlist`); UI `features/booking/WaitlistSheet.tsx` | `test_booking_flows.py::test_waitlist_join_rules_and_freed_slot_alert`, `test_jobs.py`; E2E AC8 |
| UC7 | Notifications and share to WhatsApp | Player, Club Manager | Should | Hussain | FR15, FR16 | Done | API `/notifications*`, `/bookings/{id}/share` (`services/notifications.py`, `email.py`, `templates.py`); UI `pages/alerts/AlertsPage.tsx`, `features/booking/WhatsAppSheet.tsx` | `test_notifications.py`, `test_templates.py`; `alerts.test.tsx`, `whatsapp.test.tsx` |
| UC8 | Review a club | Player | Should | Hussain | FR17 | Changed (D7: one per player per booking) | API `/bookings/{id}/review`, `/reviews/{id}`, `/reviews/{id}/report` (`services/reviews.py`); UI `pages/review/ReviewPage.tsx` | `test_reviews.py`; `review.test.tsx`; E2E `ac09-reviews.spec.ts` |
| UC9 | Manage courts, pricing and opening hours | Club Manager | Must | Ziyad | FR18, FR19 | Done | API `/manager/club*`, `/manager/courts*` (`services/manager_settings.py`); UI `pages/manager/club/*` | `test_manager_settings.py`; `settings.test.tsx`; E2E `ac10-manager-hours.spec.ts` |
| UC10 | Run the daily schedule and view reports | Club Manager | Must | Ziyad | FR20, FR21 | Done | API `/manager/today`, `/manager/bookings*`, `/manager/flags`, `/manager/reports(.csv)` (`services/manager_ops.py`); UI `pages/manager/TodayPage.tsx`, `ReportsPage.tsx` | `test_manager_ops.py`; `manager.test.tsx` |
| UC11 | Approve clubs and manage users | Administrator | Must | Hussain | FR22, FR23 | Done | API `/admin/*` (`services/admin.py`, `services/audit.py`); UI `pages/admin/AdminPage.tsx` and its tabs | `test_admin.py`, `test_db_infra.py`; `admin.test.tsx`; E2E `ac11-admin-approval.spec.ts` |

### Key flow details to implement

**UC1: Register and log in**
- Register as a Player or a Club Manager. A manager also enters the club's name, location and contact details, and the club is saved as `pending approval`.
- Fields: name, email, Bahraini mobile (+973), password (≥ 8 chars). Email and mobile must be unique. bcrypt hash. A verification email is sent.
- Login returns a 15-minute access token + a 7-day refresh token in an HttpOnly cookie, then redirects to the home page for that role.
- 5 failed logins in a row → locked for 15 min. Password reset is a single-use link that expires in 30 min.

**UC2: Search**
- Filters: date, preferred time, governorate, indoor/outdoor (+ keyword, FR04).
- Returns approved clubs with free **90-minute** slots, slot price in BHD, and times in Bahrain time.
- Club page: photos, amenities, opening hours, rating, and a slot grid per court.
- A guest who picks a slot is asked to log in, and the chosen slot is kept.
- No free slots → show the nearest free times at this club and others, and offer the waitlist.

**UC3: Book**
- Summary (club, court, date, time, price) → optionally add up to 3 players → confirm.
- The unique DB index on court + slot rejects a duplicate → show "This slot was just taken" and offer the next free slot or the waitlist.
- Max active bookings per player per day: default 2.
- Confirmation shows a booking code, an "Add to calendar" `.ics` file and a Share to WhatsApp button, and sends notifications.

**UC4: Invite and split**
- Invite up to 3 players by email or username. They get an in-app + email invitation and can accept or decline.
- Equal shares in BHD (3 decimals); leftover fils go to the booker's share. Shares always add up exactly to the price.
- The booker ticks each player "paid at club". If someone declines → invite another and shares are recalculated. An invitee with no account gets a sign-up link that returns them to the invitation.

**UC5: Cancel**
- Shows the club's deadline (default: free until 6h before start). Cancelling after it is allowed but recorded as a late cancellation.
- Cancellations by a manager (e.g. a court repair) never count as late.
- Releases the slot and notifies everyone on the booking + everyone on the waitlist.

**UC6: Waitlist**
- One entry per player per slot. Players can leave at any time.
- On cancellation, notify everyone at the same time; the first to complete booking wins.
- Once the slot has started, the waitlist is closed and no notifications are sent.

**UC7: Notifications + WhatsApp**
- Events: booking confirmed, invitation received, booking cancelled, waitlist slot freed.
- An in-app notification (bell) is always saved, plus email unless the user has turned it off. If the email fails, the in-app notification still shows and the failure is logged.
- WhatsApp: a `wa.me` link prefilled with the club, court, date, time and booking link.

**UC8: Reviews**
- Only after a booking marked completed, one per booking. 1–5 stars, comment ≤ 500 chars.
- Players can edit or delete their own review. Admins can remove reviews. The club rating updates.

**UC9: Club settings**
- Courts: name, indoor/outdoor, surface, photos. Weekly hours, time-band pricing, special schedules (Ramadan, holidays), maintenance blocks, cancellation deadline.
- Version conflict between two managers → show the latest settings and ask the manager to reapply their change.
- A maintenance block that overlaps bookings → list the affected bookings so the manager can cancel them (players are notified).
- Every change is written to the audit log.

**UC10: Schedule and reports**
- "Today" timeline of all courts with each booking and players' names. Mark checked in / completed / no-show. Add walk-in or phone bookings.
- Reports: occupancy per court, booking count, no-show rate, peak hours, estimated revenue from completed bookings, CSV export.
- 3 no-shows in 60 days → flag the player to that club's managers.

**UC11: Admin**
- Approve or reject pending clubs with a reason (a rejected club can be edited and resubmitted). Search users, change roles, deactivate or reactivate accounts. Moderate reported reviews. Audit log filtered by user, action and date.

## Functional requirements

| ID | Requirement | Pri | UC | Status | Implemented in | Tested by |
|---|---|---|---|---|---|---|
| FR01 | Register as Player or Club Manager with name, email, Bahraini mobile, password | Must | UC1 | Done | API: `services/auth.py`, `api/v1/auth.py` | `test_auth.py` |
| FR02 | Email+password auth, 15-min JWT access, 7-day refresh in HttpOnly cookie, logout, email password reset | Must | UC1 | Done | API: `services/auth.py`, `core/security.py` | `test_auth.py`, `test_auth_hardening.py` |
| FR03 | Restrict every page and endpoint by role (Guest/Player/Manager/Admin); **deny by default** | Must | All | Done | API: `auth/deps.py` (policies on every route) | `test_rbac_policy.py`, `test_manager_settings.py::test_players_and_other_managers_are_refused` |
| FR04 | Search approved clubs by date, time, governorate, court type, keyword | Must | UC2 | Done | API: `services/clubs.py` search; UI: `pages/play/Play.tsx` | `test_availability.py`, `play.test.tsx`, E2E `ac01-02-discovery.spec.ts` (AC2) |
| FR05 | Per-court availability as 90-min slots with prices, computed live from hours, pricing, blocks, bookings | Must | UC2 | Done | API: `services/availability.py`, `slots.py`, `pricing.py`; UI: `pages/club/ClubPage.tsx`, `AvailabilityGrid.tsx`, 3D picker | `test_slots_pricing.py`, `test_availability.py`, `club.test.tsx`, E2E `ac03-06-booking.spec.ts` (AC3) |
| FR06 | Book a free slot instantly. SRS: payment at the venue. **As built (D1):** the booker pays the full court or their share with the simulated card gateway (only the test card is approved), or chooses pay at club | Must | UC3 | Changed (D1) | API: `services/bookings.py` (T1), `payments/gateway.py`; UI: `pages/book/BookPage.tsx`, `features/booking/PaymentSheet.tsx`, `ConfirmedPage.tsx` | `test_bookings.py::test_book_pay_at_club`, `::test_declined_card_rolls_everything_back`, `test_gateway.py`, `book.test.tsx`, E2E AC6 |
| FR07 | Reject a second booking for the same court+slot and offer an alternative | Must | UC3 | Done | API: unique index `uniq_confirmed_slot`, `clubs.alternatives`; UI: `features/booking/SlotTakenSheet.tsx` | `test_booking_race.py`, k6 `backend/load/race.js`, `book.test.tsx` (SLOT_TAKEN), E2E AC4 |
| FR08 | Booking code + downloadable `.ics` | Should | UC3 | Done | API: `bookings.ics`, `new_code`; UI: `ConfirmedPage.tsx` (ICS download), `WhatsAppSheet.tsx` | `test_bookings.py`, `confirmed.test.tsx`, `whatsapp.test.tsx` |
| FR09 | Booker invites up to 3 players who accept or decline | Should | UC4 | Done | API: `services/invitations.py`; UI: `features/booking/InvitePicker.tsx` | `test_booking_flows.py` (invitations), `book.test.tsx` (max 4) |
| FR10 | Show each player's equal share; booker marks "paid at club" | Should | UC4 | Done | API: `services/splits.py`, `booking_money.py`; UI: split + pay modes in `BookPage.tsx`, `lib/split.ts` | `test_splits.py`, `test_booking_flows.py`, `lib.test.ts`, `book.test.tsx`, E2E AC5 |
| FR11 | Players cancel own, managers cancel own club's, admins cancel any | Must | UC5 | Done | API: `services/cancellation.py`, manager blocks/schedule cancel; UI: `features/booking/CancelSheet.tsx`, 1h | `test_booking_flows.py`, `test_manager_settings.py`, E2E `ac07-08-cancel-waitlist.spec.ts` (AC7) |
| FR12 | Apply club cancellation deadline; record late cancellations | Must | UC5 | Done | API: `cancellation.is_late`, `refund_all`; UI: cancel sheet late / on-time copy | `test_booking_flows.py`, `bookings.test.tsx`, E2E AC7 |
| FR13 | Join and leave a waitlist for a full slot | Should | UC6 | Done | API: `services/waitlist.py`; UI: `features/booking/WaitlistSheet.tsx` (from 1d/1e and the race sheet) | `test_booking_flows.py` (waitlist), `play.test.tsx`, `club.test.tsx` |
| FR14 | On cancellation, notify the whole waitlist at once | Should | UC6 | Done | API: `cancellation.notify_waitlist`, `manager_settings.remove_block`; UI: `pages/alerts/AlertsPage.tsx`, `app/shell/UnreadToasts.tsx`; `notifications.freed_link` | `test_booking_flows.py`, `test_manager_settings.py`, `alerts.test.tsx`, E2E AC8 |
| FR15 | In-app + email notifications for confirmations, invitations, cancellations, freed slots; users can turn email off | Should | UC7 | Done | API: `services/notifications.py`, `email.py`; UI: 1i Alerts, Me email switch; `services/templates.event` (per-event emails); jobs `payment_reminders` | `test_notifications.py`, `test_templates.py`, `test_jobs.py`, `me.test.tsx` |
| FR16 | Share to WhatsApp button with details prefilled | Should | UC7 | Done | API: `bookings.share_text` (`GET /bookings/{id}/share` returns a `wa.me` link); UI: `features/booking/WhatsAppSheet.tsx` | `test_bookings.py::test_view_list_share_ics_and_public_link`, `whatsapp.test.tsx` |
| FR17 | Review only after a completed booking, one per booking | Should | UC8 | Done | API: `services/reviews.py`, `api/v1/reviews.py`; jobs `review_prompts`; UI: `pages/review/ReviewPage.tsx`, `features/clubs/ReportReviewSheet.tsx` | `test_reviews.py`, `review.test.tsx`, E2E `ac09-reviews.spec.ts` |
| FR18 | Managers create, edit, deactivate courts; weekly hours, time-band pricing, cancellation deadline | Must | UC9 | Done | API: `services/manager_settings.py`, `api/v1/manager.py`; UI: `pages/manager/club/*` (Profile, Courts, Hours & slots, Pricing, Policies), `features/manager/slots.ts` | `test_manager_settings.py`, `settings.test.tsx`, E2E `ac10-manager-hours.spec.ts` (AC10) |
| FR19 | Special schedules (Ramadan, holidays) and maintenance blocks | Should | UC9 | Done | API: `manager_settings.upsert_special`, `add_block`; UI: `SpecialSection.tsx`, `MaintenanceSection.tsx` | `test_manager_settings.py`, `settings.test.tsx` (conflict sheet) |
| FR20 | Daily schedule: check in, completed, no-show, walk-in bookings | Must | UC10 | Done | API: `services/manager_ops.py` (today, set_status, add_walk_in), `api/v1/manager.py`; UI: `pages/manager/TodayPage.tsx`, `StatusSheet.tsx`, `WalkInSheet.tsx` | `test_manager_ops.py`, `manager.test.tsx` |
| FR21 | Occupancy, booking, no-show, estimated revenue reports per court with CSV export | Should | UC10 | Done | API: `manager_ops.reports`, `report_csv`, `flags`; UI: `pages/manager/ReportsPage.tsx` | `test_manager_ops.py::test_reports_week_kpis_deltas_and_csv`, `test_csv_neutralises_formulas`, `manager.test.tsx` |
| FR22 | Admins approve, reject, suspend clubs; manage roles and account status | Must | UC11 | Done | API: `services/admin.py` (club_action, patch_user), `api/v1/admin.py`; UI: `pages/admin/ClubsTab.tsx`, `UsersTab.tsx` | `test_admin.py`, `admin.test.tsx`, E2E `ac11-admin-approval.spec.ts` (AC11) |
| FR23 | Audit log of every create/update/delete on users, clubs, courts, bookings; admin-only | Must | UC11 | Done | API: `services/audit.py` (written inside transactions), `admin.list_audit`; UI: `pages/admin/AuditTab.tsx` | `test_admin.py::test_audit_filters_and_redaction`, `admin.test.tsx` |
| FR24 | Users view and edit profile, notification preferences, booking history | Must | UC1 | Done (+ profile picture, P-27) | API: `services/profile.py`, `services/account.py`, `services/avatars.py`, `api/v1/me.py`; UI: `pages/me/MePage.tsx`, `DeleteAccount.tsx`, `pages/bookings/` (1h) | `test_me.py`, `test_account.py`, `test_avatar.py`, `me.test.tsx`, `bookings.test.tsx` |

## Non-functional requirements

| ID | Category | Target | Verified with | Status | Result and evidence |
|---|---|---|---|---|---|
| NFR01 | Page performance | Lighthouse Performance ≥ 90 (mobile), LCP ≤ 2.5 s | Lighthouse | **Partial (LCP only)** | Lighthouse 12.6 on the deployed site after 1.1, 16 Nov (mobile / desktop; `/play` medians of 3 runs): home 93 / 100, `/login` 91 / 100, club page 91 / 99, `/play` empty 92 / 100, `/play` with 5 club cards 91 / 100. Accessibility 100, best practices 93, SEO 91 on every page; `/play` CLS 0.002 / 0.001. **Performance ≥ 90 is met on every page; LCP is not:** mobile LCP 2.8–3.2 s against 2.5 s (`_shared/evidence/after-1.1-2026-11-16/lighthouse/`) |
| NFR02 | API performance | p95 ≤ 500 ms with 50 concurrent users (availability + booking) | k6 | **Partial** | Reads: k6 `load.js` 8 Nov (local, 50 VUs on clubs and availability): p95 112 ms, 0 % errors. Booking: the 50-request burst on one slot (local, 16 Nov) has p50 866 ms, p95 1,134 ms, so the booking half of the target is not met |
| NFR03 | Data integrity | 50 simultaneous requests for one slot → **exactly 1** succeeds | k6 + Pytest integration test | Done | Pytest 50 concurrent → 1×201, 49×409; k6 `race.js` 8 Nov: 1 created, 49 SLOT_TAKEN |
| NFR04 | Security | 0 high-risk findings | OWASP ZAP baseline, npm audit, Dependabot | Done (local scans) | 0 high: ZAP baseline 0 warn / API scan 0 warn (8 Nov, local, v1.0-era code; not re-run since); pip-audit clean; pnpm audit 3 moderate (1 mitigated by `safeNext`, 2 not applicable) (`docs/evidence/security.md`) |
| NFR05 | Accessibility | WCAG 2.1 AA; Lighthouse Accessibility ≥ 95; 0 critical/serious axe issues | axe DevTools, WAVE, keyboard-only test | Done (WAVE pending) | Deployed site after 1.1, 16 Nov: axe-core 0 violations on 16 runs (7 pages and `/play` with club cards, × 2 viewports; wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa); Lighthouse Accessibility 100 on every page; E2E axe sweeps of every role's routes and keyboard-only AC12 pass in 5 browsers. WAVE not run yet (the team runs it by hand) |
| NFR06 | Usability | Find and book in ≤ 2 min; SUS ≥ 70 | Task-based test with ≥ 3 users | **Not done** | **Not run yet.** Protocol and SUS form are ready (`docs/evidence/usability/protocol.md`, `sus-form.md`); `docs/evidence/usability/results.md` stays empty until sessions with 3+ participants are held (Q11) |
| NFR07 | Compatibility | Latest Chrome, Safari (incl. iOS), Firefox, Edge; 360–1920 px | Playwright (Chromium, Firefox, WebKit, Edge) + real devices | Partial | Playwright on release 1.1 (`2846050`, 16 Nov): 19/19 on each of Chromium desktop 1280, Chromium mobile 390, Firefox desktop 1280, WebKit (Safari engine) mobile 390 and Microsoft Edge 157 (`msedge` channel) 1280, 95/95. Firefox failed 1 test on the first pass (tab crash during the axe scan of `/play`, N-07) and passed 19/19 when re-run (`_shared/evidence/after-1.1-2026-11-16/tests/e2e/`). Real-device checks (phones, Safari on iOS) not recorded yet |
| NFR08 | Availability | Site responds during Weeks 12–14 | UptimeRobot | Partial | Live at https://padelhub.devziyad.top (Cloudflare Tunnel to the self-hosted stack; `/api/v1/health` returned `{"status":"ok"}` on 15 Nov 2026). Containers have health checks and restart policies; a deploy that fails its health check rolls back automatically. **No UptimeRobot monitor evidence yet**: `/api/v1/health` is the target for Weeks 12–14 |
| NFR09 | Maintainability | Backend coverage ≥ 60%, frontend ≥ 40%, lint passes, OpenAPI docs | CI fails below thresholds | Done | Release 1.1 (`2846050`, 16 Nov): backend 247 tests passed, coverage 89.02 % (security subset 42); frontend 129 tests passed, statements 70.49 %, lines 72.49 %, branches 65.84 %, functions 62.52 % (`_shared/evidence/after-1.1-2026-11-16/tests/`). Ruff, mypy, ESLint, `tsc` clean; OpenAPI at `/api/docs`; thresholds enforced in CI |
| NFR10 | Standards | 0 errors | W3C Nu HTML Checker, CSS Validator | Done | W3C Nu: 0 errors on every audited deployed page after 1.1, including `/play` with club cards (16 Nov). CSS (15 Nov, not re-run): 0 authoring errors; 60 errors / 68 warnings are modern CSS the validator profile does not know (`@property`, `cqw`, `container-type`) |
| NFR11 | Privacy (Bahrain PDPL, Law 30/2018) | Phone visible only to the club of a booking; users can delete their account | Role-based tests, privacy checklist | Done | `test_manager_ops.py::test_phones_only_reach_the_booking_club_and_admins` (D15), `test_account.py` (deletion anonymises, BR-112), `test_rbac_policy.py` |

## Project objectives (measurable, SRS §1.4)

1. A guest finds a free court across all clubs within **1 minute**.
2. A slot is never sold twice: **50 simultaneous requests → exactly 1 succeeds**.
3. Invitations with automatic cost shares + a waitlist that notifies when a slot frees up.
4. In-app + email notifications for confirmations, invitations, cancellations, freed slots + one-tap WhatsApp share.
5. JWT auth, RBAC for every role, server-side validation on every request.
6. Meet quality targets on the main pages: Lighthouse scores of 90 or more, zero critical accessibility issues (axe, WAVE), valid HTML (W3C), and support for current Chrome, Safari, Firefox and Edge.
7. Public deploy via CI/CD with automated tests (≥ 60% backend coverage) and a README.

## Anticipated challenges (SRS §3)

| # | Challenge | Plan |
|---|---|---|
| C1 | Double booking under concurrent requests | Fixed 90-min grid + unique index on court+slotStart; proven with a 50-request k6 test |
| C2 | No online payments | SRS plan: pay at venue. As built (D1): a simulated card gateway plus pay at club; no real money moves |
| C3 | No WhatsApp/SMS business messaging | In-app + SMTP email (SRS: Gmail; as built: Brevo SMTP relay in production, Mailpit locally) + `wa.me` share link |
| C4 | Server downtime (self-hosted, T17) | Containers restart automatically; UptimeRobot alerts during evaluation weeks; hourly backups with a tested restore |
| C5 | Auth across two hosts | Avoided: the API serves the built app, so there is one origin; strict CORS allowlist (dev only), SameSite cookies |
| C6 | Dates and time zones | Store UTC; build the slot grid on the server only; display in Asia/Bahrain (UTC+3, no DST) |
| C7 | Performance and a11y on data-heavy pages | Code splitting, lazy-loaded WebP images, paginated API, accessible grid (ARIA roles, keyboard nav) |
| C8 | Scope and time | MoSCoW, Must first, weekly replanning, a backup member for every area |

## Out of scope (future work)

Online payments (card, BenefitPay, app wallet) · automated WhatsApp/SMS via business APIs · location-based "near me" search and maps · native iOS/Android apps · tournaments, coaching, live scoring, skill matchmaking.

The demo uses sample clubs, courts and accounts created by the team.
