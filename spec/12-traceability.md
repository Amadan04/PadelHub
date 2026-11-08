# 12 · Traceability

FR/NFR → rules → API → screens → tests. COSC 485 grades this (B2: "trace each requirement to the feature that implements it"). Fill **Implemented in** (path or PR) and **Tested by** (test file/name) as you build; mirror into `docs/03-requirements.md` before the final report.

## Functional requirements

| FR | Requirement | Rules | API | Screens | Implemented in | Tested by |
|---|---|---|---|---|---|---|
| FR01 | Register as Player or Club Manager | BR-110, BR-91, D9 | `POST /auth/register`, `/auth/verify-email` | 1c, Verify email | | |
| FR02 | JWT auth, refresh cookie, logout, password reset | BR-111, D12, 09 | `/auth/*` | 1c, Forgot/Reset | | |
| FR03 | Role restriction, deny by default | 09 RBAC | all (dependencies) | guards, shell | | |
| FR04 | Search by date, time, governorate, type, keyword | BR-21, D3, D4a | `GET /clubs` | 1d | | |
| FR05 | Live per-court 90-min availability with prices | BR-01–08, BR-10–13, BR-20, BR-23 | `GET /clubs/{slug}/availability` | 1e | | |
| FR06 | Book a free slot instantly; pay (card/share/at club) | BR-30–36, BR-41, D1 | `POST /bookings`, `/payments/tokens` | 1f, Payment sheet, 1g | | |
| FR07 | Reject a second booking for the same slot + alternative | BR-33, BR-22 | 409 `SLOT_TAKEN`, `/availability/alternatives` | Slot just taken sheet | | |
| FR08 | Booking code + `.ics` | BR-34 | `/bookings/{id}/calendar.ics` | 1g, 1h | | |
| FR09 | Invite up to 3; accept/decline | BR-31, BR-44, D8 | `/bookings/{id}/invitees`, `/invitations/*`, `/users/search`, `/me/recent-players` | 1f, 1i, Invite claim | | |
| FR10 | Equal shares; paid (card or at club) | BR-40–43, BR-45, D1a | `/bookings/{id}/payments`, `/players/{i}/cash` | 1f, 1h | | |
| FR11 | Cancel own / club's / any | BR-50, BR-54 | `/bookings/{id}/cancel`, `/manager/…/cancel`, `/admin/…/cancel` | Cancel sheet, Manager status sheet | | |
| FR12 | Cancellation deadline, late record, refunds | BR-51–53, D1b | same | Cancel sheet | | |
| FR13 | Join/leave waitlist | BR-60, BR-63 | `/waitlist` | Waitlist sheet, 1h | | |
| FR14 | Notify whole waitlist on cancellation | BR-61, BR-62, D2 | (T2) | 1i, toast | | |
| FR15 | In-app + email notifications; email opt-out | BR-70–72 | `/notifications/*`, `/me/preferences` | 1i, Me | | |
| FR16 | WhatsApp share | 05 message format | `/bookings/{id}/share` | WhatsApp sheet | | |
| FR17 | Review after completed booking, once per player | BR-80–83, D7 | `/bookings/{id}/review`, `/reviews/*` | 1j, 1h, club reviews | | |
| FR18 | Courts, weekly hours, pricing, deadline | BR-02, BR-03, BR-10, BR-51, BR-92, D4, D5 | `/manager/club*`, `/manager/courts*` | Club settings | | |
| FR19 | Special schedules, maintenance blocks | BR-04, BR-07, BR-08 | `/manager/club/special-schedules`, `/manager/courts/{id}/blocks` | Club settings | | |
| FR20 | Daily schedule: check in, completed, no-show, walk-ins | BR-93, BR-94, BR-36, BR-37 | `/manager/today`, `/manager/bookings*` | 1p, sheets | | |
| FR21 | Reports + CSV | BR-95, BR-96 | `/manager/reports`, `.csv`, `/manager/flags` | 1q, 1p banner | | |
| FR22 | Approve/reject/suspend clubs; roles; account status | BR-90, BR-100, BR-101 | `/admin/clubs*`, `/admin/users*` | 1s/1t, Reject + Role sheets | | |
| FR23 | Audit log, admin-only | BR-102 | `/admin/audit` | 1t Audit | | |
| FR24 | Profile, notification prefs, history | BR-112, BR-113 | `/me*` | Me, 1h | | |

## Non-functional requirements

| NFR | Target | How it's met | Verified with | Result |
|---|---|---|---|---|
| NFR01 | Lighthouse ≥ 90 mobile, LCP ≤ 2.5 s | Poster-first 3D, code splitting, self-hosted fonts, budgets | Lighthouse CI | |
| NFR02 | p95 ≤ 500 ms @ 50 users | Indexes ([04](04-data-model.md#indexes)), matrix in one query | k6 | |
| NFR03 | 50 → exactly 1 | Unique partial index + T1 | Pytest + k6 | |
| NFR04 | 0 high findings | [09](09-security.md) | ZAP, audits, Dependabot | |
| NFR05 | WCAG 2.1 AA, A11y ≥ 95 | [06](06-frontend.md#accessibility-checklist-nfr05), 3D DOM equivalents | axe, WAVE, keyboard, SR | |
| NFR06 | ≤ 2 min, SUS ≥ 70 | Flow design | Usability test | |
| NFR07 | Browsers, 360–1920 px | Responsive at 900 px, Playwright 3 engines | Playwright + devices | |
| NFR08 | Up weeks 12–14 | Render + UptimeRobot | UptimeRobot | |
| NFR09 | Coverage 60/40, lint, OpenAPI | CI gates | CI | |
| NFR10 | W3C 0 errors | Semantic HTML | Validators | |
| NFR11 | PDPL | D15, BR-112/113 | RBAC tests, checklist | |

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
