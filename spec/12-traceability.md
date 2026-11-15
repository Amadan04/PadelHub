# 12 · Traceability

FR/NFR → rules → API → screens → tests. COSC 485 grades this (B2: "trace each requirement to the feature that implements it"). Fill **Implemented in** (path or PR) and **Tested by** (test file/name) as you build; mirror into `docs/03-requirements.md` before the final report.

## Functional requirements

| FR | Requirement | Rules | API | Screens | Implemented in | Tested by |
|---|---|---|---|---|---|---|
| FR01 | Register as Player or Club Manager | BR-110, BR-91, D9 | `POST /auth/register`, `/auth/verify-email` | 1c, Verify email | API: `services/auth.py`, `api/v1/auth.py` | `test_auth.py` |
| FR02 | JWT auth, refresh cookie, logout, password reset | BR-111, D12, 09 | `/auth/*` | 1c, Forgot/Reset | API: `services/auth.py`, `core/security.py` | `test_auth.py`, `test_auth_hardening.py` |
| FR03 | Role restriction, deny by default | 09 RBAC | all (dependencies) | guards, shell | API: `auth/deps.py` (policies on every route) | `test_rbac_policy.py`, `test_manager_settings.py::test_players_and_other_managers_are_refused` |
| FR04 | Search by date, time, governorate, type, keyword | BR-21, D3, D4a | `GET /clubs` | 1d | API: `services/clubs.py` search; UI: `pages/play/Play.tsx` | `test_availability.py`, `play.test.tsx`, E2E `ac01-02-discovery.spec.ts` (AC2) |
| FR05 | Live per-court 90-min availability with prices | BR-01–08, BR-10–13, BR-20, BR-23 | `GET /clubs/{slug}/availability` | 1e | API: `services/availability.py`, `slots.py`, `pricing.py`; UI: `pages/club/ClubPage.tsx`, `AvailabilityGrid.tsx`, 3D picker | `test_slots_pricing.py`, `test_availability.py`, `club.test.tsx`, E2E `ac03-06-booking.spec.ts` (AC3) |
| FR06 | Book a free slot instantly; pay (card/share/at club) | BR-30–36, BR-41, D1 | `POST /bookings`, `/payments/tokens` | 1f, Payment sheet, 1g | API: `services/bookings.py` (T1), `payments/gateway.py`; UI: `pages/book/BookPage.tsx`, `features/booking/PaymentSheet.tsx`, `ConfirmedPage.tsx` | `test_bookings.py`, `test_gateway.py`, `book.test.tsx`, E2E AC6 |
| FR07 | Reject a second booking for the same slot + alternative | BR-33, BR-22 | 409 `SLOT_TAKEN`, `/availability/alternatives` | Slot just taken sheet | API: unique index `uniq_confirmed_slot`, `clubs.alternatives`; UI: `features/booking/SlotTakenSheet.tsx` | `test_booking_race.py`, k6 `backend/load/race.js`, `book.test.tsx` (SLOT_TAKEN), E2E AC4 |
| FR08 | Booking code + `.ics` | BR-34 | `/bookings/{id}/calendar.ics` | 1g, 1h | API: `bookings.ics`, `new_code`; UI: `ConfirmedPage.tsx` (ICS download), `WhatsAppSheet.tsx` | `test_bookings.py`, `confirmed.test.tsx`, `whatsapp.test.tsx` |
| FR09 | Invite up to 3; accept/decline | BR-31, BR-44, D8 | `/bookings/{id}/invitees`, `/invitations/*`, `/users/search`, `/me/recent-players` | 1f, 1i, Invite claim | API: `services/invitations.py`; UI: `features/booking/InvitePicker.tsx` | `test_booking_flows.py` (invitations), `book.test.tsx` (max 4) |
| FR10 | Equal shares; paid (card or at club) | BR-40–43, BR-45, D1a | `/bookings/{id}/payments`, `/players/{i}/cash` | 1f, 1h | API: `services/splits.py`, `booking_money.py`; UI: split + pay modes in `BookPage.tsx`, `lib/split.ts` | `test_splits.py`, `test_booking_flows.py`, `lib.test.ts`, `book.test.tsx`, E2E AC5 |
| FR11 | Cancel own / club's / any | BR-50, BR-54 | `/bookings/{id}/cancel`, `/manager/…/cancel`, `/admin/…/cancel` | Cancel sheet, Manager status sheet | API: `services/cancellation.py`, manager blocks/schedule cancel; UI: `features/booking/CancelSheet.tsx`, 1h | `test_booking_flows.py`, `test_manager_settings.py`, E2E `ac07-08-cancel-waitlist.spec.ts` (AC7) |
| FR12 | Cancellation deadline, late record, refunds | BR-51–53, D1b | same | Cancel sheet | API: `cancellation.is_late`, `refund_all`; UI: cancel sheet late / on-time copy | `test_booking_flows.py`, `bookings.test.tsx`, E2E AC7 |
| FR13 | Join/leave waitlist | BR-60, BR-63 | `/waitlist` | Waitlist sheet, 1h | API: `services/waitlist.py`; UI: `features/booking/WaitlistSheet.tsx` (from 1d/1e and the race sheet) | `test_booking_flows.py` (waitlist), `play.test.tsx`, `club.test.tsx` |
| FR14 | Notify whole waitlist on cancellation | BR-61, BR-62, D2 | (T2) | 1i, toast | API: `cancellation.notify_waitlist`, `manager_settings.remove_block`; UI: `pages/alerts/AlertsPage.tsx`, `app/shell/UnreadToasts.tsx`; `notifications.freed_link` | `test_booking_flows.py`, `test_manager_settings.py`, `alerts.test.tsx`, E2E AC8 |
| FR15 | In-app + email notifications; email opt-out | BR-70–72 | `/notifications/*`, `/me/preferences` | 1i, Me | API: `services/notifications.py`, `email.py`; UI: 1i Alerts, Me email switch; `services/templates.event` (per-event emails); jobs `payment_reminders` | `test_notifications.py`, `test_templates.py`, `test_jobs.py`, `me.test.tsx` |
| FR16 | WhatsApp share | 05 message format | `/bookings/{id}/share` | WhatsApp sheet | API: `bookings.share_text` | `test_bookings.py` |
| FR17 | Review after completed booking, once per player | BR-80–83, D7 | `/bookings/{id}/review`, `/reviews/*` | 1j, 1h, club reviews | API: `services/reviews.py`, `api/v1/reviews.py`; jobs `review_prompts`; UI: `pages/review/ReviewPage.tsx`, `features/clubs/ReportReviewSheet.tsx` | `test_reviews.py`, `review.test.tsx`, E2E `ac09-reviews.spec.ts` |
| FR18 | Courts, weekly hours, pricing, deadline | BR-02, BR-03, BR-10, BR-51, BR-92, D4, D5 | `/manager/club*`, `/manager/courts*` | Club settings | API: `services/manager_settings.py`, `api/v1/manager.py`; UI: `pages/manager/club/*` (Profile, Courts, Hours & slots, Pricing, Policies), `features/manager/slots.ts` | `test_manager_settings.py`, `settings.test.tsx`, E2E `ac10-manager-hours.spec.ts` (AC10) |
| FR19 | Special schedules, maintenance blocks | BR-04, BR-07, BR-08 | `/manager/club/special-schedules`, `/manager/courts/{id}/blocks` | Club settings | API: `manager_settings.upsert_special`, `add_block`; UI: `SpecialSection.tsx`, `MaintenanceSection.tsx` | `test_manager_settings.py`, `settings.test.tsx` (conflict sheet) |
| FR20 | Daily schedule: check in, completed, no-show, walk-ins | BR-93, BR-94, BR-36, BR-37 | `/manager/today`, `/manager/bookings*` | 1p, sheets | API: `services/manager_ops.py` (today, set_status, add_walk_in), `api/v1/manager.py`; UI: `pages/manager/TodayPage.tsx`, `StatusSheet.tsx`, `WalkInSheet.tsx` | `test_manager_ops.py`, `manager.test.tsx` |
| FR21 | Reports + CSV | BR-95, BR-96 | `/manager/reports`, `.csv`, `/manager/flags` | 1q, 1p banner | API: `manager_ops.reports`, `report_csv`, `flags`; UI: `pages/manager/ReportsPage.tsx` | `test_manager_ops.py::test_reports_week_kpis_deltas_and_csv`, `test_csv_neutralises_formulas`, `manager.test.tsx` |
| FR22 | Approve/reject/suspend clubs; roles; account status | BR-90, BR-100, BR-101 | `/admin/clubs*`, `/admin/users*` | 1s/1t, Reject + Role sheets | API: `services/admin.py` (club_action, patch_user), `api/v1/admin.py`; UI: `pages/admin/ClubsTab.tsx`, `UsersTab.tsx` | `test_admin.py`, `admin.test.tsx`, E2E `ac11-admin-approval.spec.ts` (AC11) |
| FR23 | Audit log, admin-only | BR-102 | `/admin/audit` | 1t Audit | API: `services/audit.py` (written inside transactions), `admin.list_audit`; UI: `pages/admin/AuditTab.tsx` | `test_admin.py::test_audit_filters_and_redaction`, `admin.test.tsx` |
| FR24 | Profile, notification prefs, history | BR-112, BR-113 | `/me*` | Me, 1h | API: `services/profile.py`, `services/account.py`, `api/v1/me.py`; UI: `pages/me/MePage.tsx`, `DeleteAccount.tsx`, 1h | `test_me.py`, `test_account.py`, `me.test.tsx` |

## Non-functional requirements

| NFR | Target | How it's met | Verified with | Result |
|---|---|---|---|---|
| NFR01 | Lighthouse ≥ 90 mobile, LCP ≤ 2.5 s | Poster-first 3D, code splitting, self-hosted fonts, budgets | Lighthouse CI | Lighthouse 12.6 mobile 8 Nov: Accessibility 100 on all; Performance `/play` 87, `/login` 87 (repeats 87–92), 3D pages `/` 52 and club 49. **Target not met** on the 3D pages (`docs/evidence/lighthouse.md`, P-21, Q12): SwiftShader WebGL TBT and client-rendered LCP |
| NFR02 | p95 ≤ 500 ms @ 50 users | Indexes ([04](04-data-model.md#indexes)), matrix in one query | k6 | k6 `load.js` 8 Nov (local): p95 112 ms, 0 % errors at 50 VUs |
| NFR03 | 50 → exactly 1 | Unique partial index + T1 | Pytest + k6 | Pytest 50 concurrent → 1×201, 49×409; k6 `race.js` 8 Nov: 1 created, 49 SLOT_TAKEN |
| NFR04 | 0 high findings | [09](09-security.md) | ZAP, audits, Dependabot | 0 high: ZAP baseline 0 warn / API scan 0 warn; pip-audit clean; pnpm audit 3 moderate (1 mitigated by `safeNext`, 2 not applicable) (`docs/evidence/security.md`) |
| NFR05 | WCAG 2.1 AA, A11y ≥ 95 | [06](06-frontend.md#accessibility-checklist-nfr05), 3D DOM equivalents | axe, WAVE, keyboard, SR | axe 0 critical/serious on every route × 4 browsers (AC12 sweep); Lighthouse A11y 100; keyboard-only AC12 passes; WAVE not runnable locally, axe used (`docs/evidence/accessibility.md`) |
| NFR06 | ≤ 2 min, SUS ≥ 70 | Flow design | Usability test | **Not run yet**: protocol + SUS form ready (`docs/evidence/usability/`); sessions with 3+ participants still to hold (Q11) |
| NFR07 | Browsers, 360–1920 px | Responsive at 900 px, Playwright 3 engines | Playwright + devices | Playwright 9 Nov, release code: 19/19 on Chromium desktop 1280, Chromium mobile 390, Firefox desktop 1280, WebKit (Safari engine) mobile 390, 76/76 (`docs/evidence/e2e.md`); hands-on Chrome walkthrough (`docs/evidence/manual-walkthrough.md`). Edge is Chromium; real-device checks not recorded yet |
| NFR08 | Up weeks 12–14 | Self-hosted Docker (T17): health checks, `restart: unless-stopped` | UptimeRobot on `/api/v1/health` | Live at https://padelhub.devziyad.top behind a Cloudflare Tunnel, auto-deployed with health check and rollback (P-31); no UptimeRobot evidence yet. Before going live, the production stack verified locally over HTTPS: E2E 19/19 on Chromium against `deploy/compose.yaml` (`docs/evidence/e2e.md`) |
| NFR09 | Coverage 60/40, lint, OpenAPI | CI gates | CI | Backend 218 tests, 88.94 %; frontend 124 tests, 70.16 % statements (15 Nov) (`docs/evidence/coverage.md`); Ruff, mypy, ESLint, `tsc` clean; OpenAPI at `/api/docs`; thresholds enforced in CI |
| NFR10 | W3C 0 errors | Semantic HTML | Validators | W3C Nu: 0 errors, 0 warnings on 9 rendered pages; CSS: 0 real errors (56 validator-profile gaps: `@property`, `cqw`) (`docs/evidence/accessibility.md`) |
| NFR11 | PDPL | D15, BR-112/113 | RBAC tests, checklist; `/privacy` + `/terms` (`pages/legal/Legal.tsx`); delete account (`services/account.py`) | `test_account.py`, `test_rbac_policy.py`, `test_manager_ops.py` ::test_phones_only_reach_the_booking_club_and_admins (D15) |

## Use cases → phases

| UC | Phase |
|---|---|
| UC1 Register/log in | P1 + P4 |
| UC2 Search/availability | P1 + P4 |
| UC3 Book | P1 + P4 |
| UC4 Invite/split | P1 + P4/P5 |
| UC5 Cancel | P1 + P5 |
| UC6 Waitlist | P1 + P4/P5 |
| UC7 Notifications/WhatsApp | P1 + P5 |
| UC8 Reviews | P5 |
| UC9 Club settings | P1 (API) + P6 |
| UC10 Schedule/reports | P6 |
| UC11 Admin | P7 |
