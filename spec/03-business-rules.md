# 03 · Business Rules

Each rule has an ID (`BR-xx`). Code comments and tests reference these IDs. All of them are enforced **on the server**; the frontend mirrors them for UX only.

## Time and slots

- **BR-01 Slot length** is always 90 min.
- **BR-02 Weekly schedule.** For each weekday (0 = Sunday … 6 = Saturday, Bahrain) a club has either `closed` or `{open, close, firstSlot}` in `HH:MM` Bahrain time. `close` may be ≤ `open`, meaning after midnight (e.g. open 07:00, close 01:00). `firstSlot` ≥ `open`.
- **BR-03 Slot grid.** Slot starts are `firstSlot + k × 90 min` for k ≥ 0 while `start + 90 ≤ close`. Example: firstSlot 16:00, close 01:00 → 16:00, 17:30, 19:00, 20:30, 22:00, 23:30.
- **BR-04 Special schedules** (Ramadan, holidays): `{label, fromDate, toDate, closed? , open, close, firstSlot, priceBands?}` override the weekly schedule (and optionally prices) for those business dates. Most specific wins; overlapping special schedules are rejected on save.
- **BR-05 Business date.** A slot belongs to the business date on which the club opened (D4b). `slotStart` is stored in UTC; `businessDate` is stored as `YYYY-MM-DD`.
- **BR-06 Bookable slot.** A slot can be booked only if: on the grid for that business date; the court is active; the club is `approved`; not inside a maintenance block; `slotStart` > now (never a slot that has started); `slotStart` ≤ now + 14 days (booking horizon, configurable per club, default 14).
- **BR-07 Schedule changes.** Changing hours/grid/special schedules never moves existing bookings. If a confirmed booking falls off the new grid, the save is rejected with the list of conflicting bookings; the manager must cancel them first (club cancellation, BR-41).
- **BR-08 Maintenance blocks** `{courtId | all, from, to, reason}`. Creating one that overlaps confirmed bookings returns them; the manager can confirm "cancel and notify", which runs club cancellations (full refunds) in the same transaction.

## Pricing

- **BR-10 Price per slot** in BHD (3 dp). A club has `priceBands[]`: `{days: [0..6], from: "HH:MM", price}`; the slot price is the band with the latest `from` ≤ slot start for that weekday; there must be a band at or before every slot (validated on save). Courts may override with their own bands.
- **BR-11 Peak label** = the earliest band that is priced higher than the first band of that day; shown as "Peak from 20:30 · BHD 14.000".
- **BR-12 Price lock.** The price is copied to the booking at creation. Later price changes don't touch existing bookings.
- **BR-13 "From" price** on the club card = lowest slot price in the next 7 days.

## Availability and search

- **BR-20 Availability matrix** for (club, business date): courts × slots, each cell `free | booked | blocked | past`, with price and `hot`. Computed live from schedule, special schedules, blocks and confirmed bookings (FR05). Only the API builds it.
- **BR-21 Search** (FR04) returns approved clubs matching governorate, indoor/outdoor (any court of that type), keyword (name, area; case-insensitive substring match, P-33), with availability for the chosen date and time. A club "matches the time" if it has a slot starting within ±45 min of the chosen time (D4a); the closest such slot is the result's slot, its free-court count is shown.
- **BR-22 Nearest times.** When a club has no free court at the matched slot: suggest the nearest free slot **at the same club** that date (closest start, ties → later), and **the same matched time at another club** (by rating). Shown on the card ("Full at 22:00 · Nearest: 23:30 here · or 22:00 at Riffa Rally House") and in the race sheet.
- **BR-23 Hot** (D6): free courts = 1 and the club has ≥ 2 courts, or ≥ 2 waitlist entries at that club, date and slot time.

## Booking

- **BR-30 Who can book:** a logged-in player with verified email (D9) and active account. Managers/admins can't book as players with the same account (they use walk-ins).
- **BR-31 Players:** booker + up to 3 invitees (max 4). Invitees are existing users (by username/email) or an email address of someone without an account. No duplicates; the booker can't invite themselves.
- **BR-32 Daily limit** (D10): max 2 confirmed bookings as booker per business date. Enforced atomically with a per-user-per-day counter in the booking transaction.
- **BR-33 Double-booking guard:** unique partial index on `{courtId, slotStart}` where `status: "confirmed"`. A duplicate → 409 `SLOT_TAKEN` + BR-22 alternatives. Nothing is charged.
- **BR-34 Booking code:** `PH-` + 4 chars from `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (no 0/O/1/I/L), unique; retry on collision.
- **BR-35 Idempotency:** `POST /bookings` requires an `Idempotency-Key` header (UUID). Same key + same user within 24 h → same response; prevents double charges on retries. The key is reserved before the work starts, so a duplicate sent while the first is still running waits for it and gets the same response (or 409 `IDEMPOTENCY_IN_PROGRESS` after 10 s); a server error releases the key so a retry runs again.
- **BR-36 Booking statuses:** `confirmed → cancelled | completed | no_show`. `checkedInAt` is a timestamp on a confirmed booking, not a status. Only confirmed bookings hold the slot.
- **BR-37 Auto-complete** (D11): confirmed and `now ≥ slotEnd + 30 min` → `completed`. Managers can still change completed ↔ no_show until 7 days after the slot (audit logged).

## Payments and splits

- **BR-40 Shares.** Price `P` in fils, `n` players. `share = floor(P / n)`, booker gets `share + (P − share × n)`. Shares always sum to `P`. UI note: "N leftover fils go to you, so the shares add up to exactly BHD x".
- **BR-41 Pay modes** (D1), chosen by the booker at checkout:
  - `full_card`: the booker pays `P` by card now. Every share is marked "covered by booker". Invitees see "Paid by {booker}".
  - `share_card`: the booker pays their own share by card now. Each invitee pays their share by card when accepting, or the booker marks it paid at club.
  - `at_club`: nothing paid now. The booker can mark any share paid at club.
- **BR-42 Paid state** per player = `paidFils` (sum of their card charges minus refunds + cash marks) vs `shareFils`: `paid` if ≥, else `owes (share − paid)`. Marking "paid at club" records a `cash` ledger entry; unmarking records its reversal. Only the booker (and the club's manager) can mark/unmark cash; card payments can't be unmarked.
- **BR-43 Roster changes.** Shares are recalculated only for **unpaid** amounts: `R = P − Σ paid by remaining players`; split `R` equally among players who still owe, leftover fils to the booker; if nobody else owes, the booker's share absorbs `R` (D1a: booker covers). A player who has paid by card can't decline/leave (they can ask the booker to cancel). Pending invitees count as players until they decline.
- **BR-44 Invitations:** pending until accepted/declined or until the slot starts (then auto-expired, share moves to the booker per BR-43). Accept in `share_card` mode opens the payment sheet (card or "I'll pay at the club").
- **BR-45 Reminder** (D1a): at `slotStart − 6 h`, if any share is unpaid, notify the booker: "BHD x still owed on your 22:00 game. Pay now or mark it paid at the club."
- **BR-46 Simulated gateway:** approved only for card number `4242424242424242`, any future expiry (MM/YY), any 3-digit CVC, any name. Other numbers that pass Luhn → `card_declined`. Fails Luhn / expired / bad CVC → validation error (422) before any charge. Amount must be > 0.
- **BR-47 Ledger:** `payments` is append-only (`charge`, `refund`, `cash`, `cash_reversal`). Corrections are new entries, never updates.

## Cancellation and refunds

- **BR-50 Who cancels** (FR11): the booker (whole booking), the club's manager, an admin. An invitee can only leave (BR-43), not cancel the booking.
- **BR-51 Deadline:** club setting `cancellationDeadlineHours` (default 6). A **player** cancelling when `now > slotStart − deadline` is a late cancellation (`lateCancellation: true`). Club/admin cancellations are never late (`cancelledByRole`).
- **BR-52 Refunds** (D1b): on time → refund every card charge in full; late by player → no refunds; by club/admin → full refunds. Refunds are `refund` ledger entries linked to the original charge.
- **BR-53 Effects:** slot released; day counter decremented; notifications to every player on the booking and **every** waitlist entry for that slot if it hasn't started (BR-61); audit entry.
- **BR-54** A started or finished booking can't be cancelled (managers use no-show instead).

## Waitlist

- **BR-60** One entry per player per (court, slotStart). "Any court" entries are allowed: `courtId: null` means any court at that club and slot time. A player can leave any time. Max 10 active entries per player.
- **BR-61** When a matching slot frees (cancellation or block removed), notify **everyone** on it at once (in-app + email per prefs): "A court just freed up! … First to book gets it." The entries stay until the slot starts or the player books that slot (then their entry is removed).
- **BR-62** Entries for a started slot are closed (deleted by the jobs loop); no notifications after start.
- **BR-63** Joining requires the slot to be currently full (for a court entry: that court booked; for any-court: all courts booked).

## Notifications

- **BR-70 Events** (FR15): `booking_confirmed` (booker), `invite_received`, `invite_accepted` / `invite_declined` (booker), `booking_cancelled` (all players), `slot_freed` (waitlist), `payment_reminder` (booker), `share_paid` (booker), `review_prompt` (each player, at completion), `club_approved` / `club_rejected` / `club_suspended` (manager), `account_status` (user).
- **BR-71** An in-app notification is always stored. Email is sent unless the user turned emails off (security emails — verification, reset — always send). Email failures are logged and never fail the request; sending happens after commit.
- **BR-72** Toast in the app when new unread notifications arrive during polling; `slot_freed` toast has a "Book now" action and stays 8 s; others 3.2 s.

## Reviews

- **BR-80** Allowed for a player on a `completed` booking (booker or accepted invitee), once per player per booking (D7), within 30 days of the slot.
- **BR-81** 1–5 stars required; comment optional, ≤ 500 chars, trimmed, plain text (no HTML rendered).
- **BR-82** Author can edit (rating and text) or delete their review. Club `ratingSum` / `ratingCount` adjusted atomically in the same transaction.
- **BR-83** Any logged-in user can report a review once with a reason (`offensive`, `spam`, `not_about_club`, `other`). A review with ≥ 1 report appears in the admin queue. Admin **Remove** (soft delete, rating recalculated, author notified) or **Keep** (reports cleared).

## Club manager

- **BR-90 Club lifecycle:** `pending → approved | rejected`; `approved ↔ suspended`; `rejected → pending` (resubmit after edits). Only `approved` clubs are public/bookable. Suspending a club keeps existing bookings (admin may cancel them).
- **BR-91** A manager registers with their club (name, governorate, area, address, contact phone, CR number). The club starts `pending`; the manager can set up courts/hours/prices while pending.
- **BR-92 Optimistic concurrency** on clubs and courts: every update sends `version`; a stale version → 409 `VERSION_CONFLICT` with the latest document; the UI shows "Someone else changed these settings. Here's the latest; reapply your change."
- **BR-93 Today:** courts × today's slots with booking, players' names, status dots (booked = lime, checked in = court, completed = ink, no-show = danger). Check-in allowed from 30 min before start to end.
- **BR-94 Walk-ins:** manager adds a booking with `walkIn {name, phone?}`, pay mode `at_club`, no account. Same guard and grid rules; ignores the daily limit.
- **BR-95 No-show flag:** a player with ≥ 3 `no_show` bookings at this club within the last 60 days is flagged to that club's managers (banner + chip on their bookings).
- **BR-96 Reports** for a date range (default this week, Sun–Sat): occupancy % per court (booked or completed slots / bookable slots), booking count, no-show rate (no_show / (completed + no_show)), peak hours (bookings per slot start), estimated revenue (sum of prices of completed bookings), week-over-week deltas, CSV export (one row per booking).

## Admin

- **BR-100** Approve / reject (reason from a list + optional note; manager notified) / suspend / reinstate clubs.
- **BR-101** Users: search by name/email/username/phone; change role (player ↔ manager ↔ admin; making someone a manager requires choosing their club); deactivate (revokes refresh tokens immediately; future bookings as booker are cancelled by the club rule, full refunds) / reactivate. An admin can't deactivate or demote themselves.
- **BR-102 Audit log** (FR23): every create/update/delete on users, clubs, courts, bookings, payments, reviews (moderation), with actor, action, target, before/after (sensitive fields redacted), IP, time. Filter by actor, action, collection and date range. Admin-only. Kept 1 year (TTL).

## Accounts and privacy

- **BR-110 Registration:** name (2–60), username (3–20, `[a-z0-9_.]`, unique, case-insensitive), email (unique, case-insensitive), Bahraini mobile `+973` + 8 digits starting 3/6/1 (unique), password 8–128 chars with at least one letter and one number, not in a small common-passwords list, and not containing the username or the email name (P-26; also on reset and change). The UI shows the rules as a checklist with a strength bar.
- **BR-111** Login by email or username. Lockout per D12. Verification link valid 24 h; reset link single-use, 30 min.
- **BR-112 Delete account** (NFR11): blocked while the user has upcoming bookings as booker (UI offers to cancel them, normal rules apply). Otherwise anonymise: name → "Deleted user", email/username/phone → tombstone values, password hash and tokens removed, reviews kept with "Former player". Payments and audit entries keep the user id only.
- **BR-113 Phone visibility** (D15): only to managers of clubs the person has a booking at, and admins.
