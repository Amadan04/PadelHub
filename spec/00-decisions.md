# 00 · Decisions

Every product and technical decision the build depends on, with the reason and what it changes in the course documents. **If code and this file disagree, this file wins until it is updated.**

Decided by Abdulla on 8 Nov 2026 unless noted. Items marked **(report)** must be explained in the next report of the named course, because they differ from what was submitted.

## Product decisions

| # | Decision | Why | Changes vs submitted docs |
|---|---|---|---|
| **D1** | **Simulated card payments + pay at club.** At checkout the booker picks: **Pay the full court by card**, **Pay my share by card** (split), or **Pay at the club**. Each share is paid by card in the app or marked "paid at club" by the booker. The card gateway is simulated: **only the test card `4242 4242 4242 4242` is approved**; every other valid-looking card is declined. No real money moves. | Gives a realistic checkout, a real append-only payments ledger, and multi-document transactions for COSC 412, while keeping the design's split and Paid/Owes flow | **(report 485)** SRS §1.5 put online payments out of scope; explain it's a simulation. **(report 412)** Replaces the wallet (no top-ups / balance); `payments` becomes a charge/refund ledger |
| D1a | **Unpaid shares: the booker covers them.** A booking is confirmed once the booker's own payment step succeeds (or immediately for pay at club). Unpaid shares show as "Owes". From 6 h before start the booker is reminded and can pay the rest by card or mark it paid at club | No auto-cancellations that surprise a group; the club still gets its money at the door | New rule |
| D1b | **Refunds:** cancelled ≥ 6 h before start → full refund of every card payment. Late cancellation by a player → no refund. Cancelled by the club (manager/admin) → full refund, never late | Simple and matches the existing late-cancel rule | New rule |
| **D2** | **Waitlist notifies everyone** on it at once; the first to complete a booking wins (the unique index decides) | SRS UC6/FR14 and the design; reuses the double-booking guard | **(report 412)** Proposal §4.5 said "promote the first entry". Waitlist moves from embedded `courts.waitlist[]` to its own collection |
| **D3** | **Search by governorate** (Capital, Muharraq, Northern, Southern) + indoor/outdoor + keyword. Keep `clubs.location` (GeoJSON) and the `2dsphere` index for data completeness, but there is no "near me" UI | SRS + design | **(report 412)** add `governorate`; geo query R1 is no longer user-facing |
| **D4** | **Slot grid per club, set by the manager:** for each weekday (and each special schedule) the manager sets opening time, closing time and the **first slot start**. Slots are **90 min, back-to-back** from the first start; the last slot must end at or before closing. Closing may be after midnight (e.g. 01:00) | Clubs differ; fixed 90-min slots keep the unique-index guard | Generalises PR1 ("slots from opening time") |
| D4a | **Search time filter** matches a club's slot that starts **within 45 min of the chosen time** (closest first). Time chips are every 30 min, horizontally scrollable | Clubs' grids differ, so exact-time matching would hide real options | Design shows 6 fixed chips; screens adapt (see 07) |
| D4b | **Business day:** a slot belongs to the day the club opened (23:30–01:00 on Thursday is a Thursday slot). Stored as UTC `slotStart` + `businessDate` (`YYYY-MM-DD`, Bahrain) | Cross-midnight slots in the design | New field |
| **D5** | **Pricing per 90-min slot with time bands**, set per club with optional per-court override. A band = weekdays + start time + price (e.g. "Sun–Wed from 20:30 → BHD 14.000"). Special schedules can override prices | Matches the design ("BHD 12 · peak from 20:30"); avoids ×1.5 rounding | **(report 412)** replaces `pricePerHour` |
| **D6** | **"Hot" slot** = only 1 court left free at that club and time (club has ≥ 2 courts), **or** ≥ 2 people on the waitlist for any court at that club and time. Hot shows a lime badge on the slot and a warning on the checkout screen with truthful copy ("Only one court left at 22:00") | The prototype hard-coded it; copy like "two people are looking" would be untrue without presence tracking | Design copy changed |
| **D7** | **Reviews: each player on a completed booking may review once** (booker or accepted invitee). Unique `{bookingId, userId}` | Fairer ratings | **(report 412/485)** "one per booking" becomes one per player per booking |
| **D8** | **Invites by username or email**, plus a "Recent players" list (people you've played with). No friend graph | SRS UC4; the design's friend chips become recent players + search | Design adapts |
| D9 | **Email verification required before the first booking** (browsing and login work without it) | Stops throwaway accounts double-holding slots | Clarifies SRS UC1 |
| D10 | **Max 2 active bookings per player per business day** (as booker) | SRS UC3 4b | — |
| D11 | **Auto-complete:** a confirmed booking not marked no-show becomes `completed` 30 min after it ends | Reviews and revenue reports need completed bookings even when managers forget to tap | New rule |
| D12 | **Lockout:** 5 failed logins in a row → locked 15 min | SRS value (PR1 mock data used 30) | **(report 412)** |
| D13 | **Seed data:** new deterministic seed built from the design's 5 clubs, people and prices (+ 2 pending clubs, admin, managers). PR1 fixtures stay in `padelhub_db/` as submitted | Demo matches the screens | — |
| D14 | **Missing screens are specified in-style** (club settings, verify email, reset password, invite sign-up, payment, delete account, admin roles, report review…) in [07-screens.md](07-screens.md) | No separate design pass needed | — |
| D15 | Phone number visible only to managers of a club the person booked at, and to admins (NFR11) | PDPL | — |

## Technical decisions

| # | Decision | Why |
|---|---|---|
| T1 | **Frontend: React 18 + Vite + TypeScript (strict)** | Submitted stack; TS for money/time/3D maths |
| T2 | **Tailwind CSS v4** with design tokens in a CSS `@theme` block; container queries built in | Tokens map 1:1; `cqw` units from the design |
| T3 | **React Router v6 (data router)**, **TanStack Query v5**, **React Hook Form + Zod** | Submitted stack |
| T4 | **3D: three + @react-three/fiber v8 + @react-three/drei v9** (R3F v9 needs React 19) | Port of `padel-court.js` |
| T5 | **Motion: Framer Motion** for page transitions, lists, sheets, toasts; `prefers-reduced-motion` → 260 ms fades | Handoff motion table |
| T6 | **Accessible primitives: Radix UI** (Dialog, Tabs, ToggleGroup, Switch) styled with tokens | WCAG 2.1 AA (NFR05) |
| T7 | **Backend: FastAPI (Python 3.12) + Pydantic v2 + PyMongo async (`AsyncMongoClient`)**, `/api/v1` | Submitted stack |
| T8 | **MongoDB 8**, replica set, transactions with `w:"majority"` (Atlas for the COSC 412 progress-report work; self-hosted in production, T17) | Submitted |
| T9 | **Money as integer fils in code, `Decimal128` (3 dp) in MongoDB, string `"12.000"` in JSON** | No float errors; splits exact |
| T10 | **Times: UTC in DB and API (ISO 8601 `Z`); Bahrain (UTC+3, no DST) only for display and for building the slot grid on the server** | SRS C6 |
| T11 | **Freshness by polling** (availability 15 s, unread count 30 s, refetch on focus); no WebSockets | Simple hosting, no socket infrastructure |
| T12 | **Background jobs in-process** (asyncio loop every 5 min: auto-complete, reminders, waitlist cleanup) + idempotent, also triggered lazily on reads; **backups via scheduled GitHub Actions** | No paid cron |
| T13 | **Repo layout: `frontend/`, `backend/`, `padelhub_db/`, `spec/`, `docs/`, `design_handoff_padelhub/`** (see [02](02-architecture.md)) | Handoff stays outside every tool's root |
| T14 | **One `<Canvas>` per page**, lazy-loaded; static poster first | NFR01 (LCP ≤ 2.5 s) |
| T15 | **Package managers:** `pnpm` (frontend), `uv` (backend) | Fast, lockfiles |
| T16 | **Single-identity commits with an ownership log** ([14](14-team-workflow.md)): every commit is made under Abdulla's name; `docs/commit-ownership.md` lists each commit hash and whose assigned work it is (owned / backup / shared); no owner lines in commit messages. Commit after each completed step. No Claude co-author lines | Clear record of who owns what without using teammates' identities |
| T17 | **Self-hosted production with Docker** (decided by Abdulla, 9 Nov 2026), replacing Vercel + Render + Atlas: one image with the built React app served by the FastAPI process (one origin), MongoDB 8 single-node replica set with access control, Caddy for HTTPS, an hourly `mongodump` container; all in `deploy/compose.yaml`. CI smoke-tests the stack; version tags publish the image to GHCR | One platform the team controls, no third-party accounts; same-origin cookies without a rewrite proxy. The COSC 412 progress-report evidence was produced on Atlas and stays valid (same schema, indexes and transactions) |

## Provisional decisions (made during build)

Marked provisional: made by the implementer when the spec didn't settle a detail. Confirm or change them.

| # | Decision | Why |
|---|---|---|
| P-01 | A newly registered club starts with every day open 08:00-23:30, first slot 08:00, and one price band of BHD 10.000 for all slots; the manager edits these before approval | A pending club needs a valid grid and prices for the settings previews; values are obviously placeholders |
| P-02 | Bcrypt hashing and checks run in a worker thread (asyncio.to_thread) | Keeps the event loop free so login bursts don't slow availability/booking (NFR02) |
| P-03 | The client IP (rate limits, audit, sessions) comes from `X-Forwarded-For` only when `TRUSTED_PROXY_HOPS` > 0, taking the entry that many places from the right; production uses 1 (Caddy, which replaces any client-sent header; T17) | The left side of the header is client-controlled; trusting it let anyone bypass the login rate limit with a fake header |
| P-04 | Seeded club ratings come from real seeded reviews (3–10 per club, averages 4.4–4.8) instead of the design's review counts (212, 148, …) | Keeps the invariant "club rating = sum of visible reviews" true; averages stay close to the design |
| P-05 | Every seeded account uses the demo password `PadelHub2026`; `seed` refuses to run in production without `--password` / `SEED_PASSWORD` | Demo logins are documented; shared environments never get a known password |
| P-06 | Toasts use `court-deep` (#1B437D) with the lime dot, as in the design file; the "ink" in 06/07 was a transcription slip and is corrected there | The design colours are final; the prototype markup is the source |
| P-07 | Picker court labels are canvas-drawn sprites (as in the prototype) instead of drei `<Text>` | troika SDF text cannot use Archivo's width axis, so labels would not be condensed like the rest of the type |
| P-08 | The poster ships as AVIF (26 KB) with a WebP fallback (39 KB), rendered by `scripts/render-poster.mjs` from the live hero scene | Browser canvases cannot encode AVIF; ffmpeg does both from one screenshot |
| P-09 | Where a styling note in 06/07 differs from the prototype markup (greeting style, chip height, stripe angle), the markup wins for visuals; the spec wins for behaviour and copy. Buttons keep a 44 px minimum; chips keep the design size (~36 px) | "Match the design pixel-accurately"; WCAG 2.1 AA has no target-size rule, and the spec only asks 44 px of buttons |
| P-10 | Acceptance 1's "reach `/play` in one tap" holds for returning visitors (**Start playing** → `/play`); a first visit goes through onboarding (1a), where **Skip** is one more tap | 1a sends first visits to onboarding; both paths are covered in E2E |
| P-11 | The review **Report** action on the club page (1e) ships with the review endpoints in P5, since `POST /reviews/{id}/report` belongs to UC8 | Avoids a button that has no endpoint behind it |
| P-12 | `GET /bookings` lists bookings you booked or accepted; pending invites are answered in Alerts (1i), which has Accept/Decline, rather than in My bookings | 1h has no accept action; listing an unanswered invite as "your booking" would mislead |
| P-13 | Report CSV name: `{slug}-report-week-{NN}.csv` when the range is one Sun–Sat week (the 1q toast), `{slug}-report-{from}_{to}.csv` otherwise (05-api). Week number = ISO week of that week's Monday, which matches the design's "Week 45 · 1–7 Nov" | Reconciles 05-api and 07-screens |
| P-14 | No-show flag (BR-95) counts every **accepted** player on a `no_show` booking, not only the booker; pending/declined invitees and walk-ins are not counted | Everyone who accepted was expected to turn up |
| P-15 | Status changes: check-in from 30 min before start until the end (BR-93); Completed/No-show from the start; swapping completed ↔ no-show for 7 days after the slot (BR-37); **Undo** reverts a check-in, or a Completed/No-show until the auto-complete point (end + 30 min). All audit logged | Gives the desk a way to fix a mis-tap without fighting the auto-complete job |
| P-16 | Occupancy (BR-96) counts confirmed, completed and no-show bookings as "booked" (the slot was held), over bookable court-slots (grid slots of active courts minus maintenance blocks). Peak-hour % = bookings at that start ÷ bookable court-slots at that start | A no-show still took the court |
| P-17 | A club manager cancelling from Today must give a reason (2–200 chars); it is sent to the players in the cancellation notice | Spec 07 "confirm with reason" |
| P-18 | A role change or (de)activation bumps the user's token version and ends all their sessions, so they log in again with the new rights at once | Deny-by-default RBAC must not wait for a 15-minute access token |
| P-19 | Reported reviews whose main report reason is offensive show the comment behind **Show comment** in the admin queue (spec 07); other reasons show it directly | Matches 1t; moderators opt in to read abuse |
| P-20 | Admin tabs show counts (pending clubs, reported reviews) from `/admin/overview`; a suspended club keeps its bookings, and the reason goes to the managers in the notification and to the audit log | Small additions for the operator's daily view |
| P-21 | 3D polish ships **ContactShadows** (baked once, high tier only), not an HDRI file or postprocessing. The fallback is the rendered poster still, not a video. Coarse-pointer (phone) devices start on the low tier | An HDRI (1–4 MB) and postprocessing would cost mobile Lighthouse performance (NFR01) and the 3D chunk budget for little visible gain at the design's lighting. A still poster is lighter than a video and is already the LCP image |
| P-22 | React Router stays on v6.30. The open-redirect advisory (GHSA-wrjc-x8rr-h8h6) is fixed in our code by `safeNext` on every post-login `?next=`. The upgrade to v7 is tracked by Dependabot | A major-version router migration this late risks every route and acceptance test; the one exploitable path is closed and tested |
| P-23 | Phone inputs use `autocomplete="tel"` and reduce an autofilled number to the 8 local digits | The W3C checker rejects `tel-national` here (NFR10 needs 0 errors); autofill still works |
| P-24 | When Find a court has no results and the filters are already at their widest (All, Any, no search), the empty state says "No club is open at {time} that day. Try a later time." Otherwise it uses the spec 07 copy | The spec copy suggests loosening filters that are already loose; at night the default 06:00 is before any club opens |
| P-25 | CI runs the tests on **MongoDB 7.0** while GitHub's runners have a Linux kernel (6.19–7.0.13) that MongoDB 8.0+ refuses to start on (MongoDB SERVER-121912). Production stays on 8.0; `MONGO_IMAGE` switches a server with an affected kernel to 7.0 | PadelHub uses no 8.0-only feature, and all 199 backend tests pass on 7.0.45; the alternative was no CI at all. Provisional, made during build |
