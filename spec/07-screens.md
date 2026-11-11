# 07 · Screens

Ids match `design_handoff_padelhub/PadelHub-Wireframes.html` (1a–1v). **Designed** screens: rebuild pixel-accurately from `design/PadelHub Padel Pro.dc.html` (copy below is the final copy; `{…}` = data). **Adapted** = designed but changed by a decision in [00](00-decisions.md). **New** = not in the design; specified here using the same tokens, components and patterns (D14).

Every screen has: loading state (skeletons in the real layout), error state (inline message + Retry), empty state where lists exist, and works from 360 px to 1920 px. Desktop/mobile differences are listed only where layout changes.

---

## Public and auth

### 1a · Splash — `/` · Designed
- Full-bleed 3D court (`mode=hero`), gradient fade to `bg` at the bottom. Static poster until the Canvas is ready ([08](08-3d.md)).
- Top: logo left; chip right "Bahrain · {n} clubs live" (approved clubs count).
- Eyebrow with `court` dot: "{n} courts free tonight" (free slots today from 18:00, all clubs; hidden if the API fails).
- H1 (`t-hero`): "Book the court. Bring the four." Lead: "Live courts across Bahrain. Book in seconds, split to the fils, send it to the group."
- Buttons: **Start playing** (primary) → onboarding (first visit) or `/play`; **I have an account** (ghost) → `/login` (`zoom`).
- Hint (mono, small): "Drag the court to look around · tap it to speed up the rally".
- Logged-in users are redirected to their role home.

### 1b · Onboarding — `/welcome?step=1..3` · Designed
- Same Canvas; camera glides to views 1 → 3. White card bottom-left (max 420): "Step {n} of 3", title, body, dots, **Skip** (link) and **Next** / **Let's go** (primary).
- Steps: *Every club, one screen* — "Live free courts at clubs in all four governorates. No more “any court tonight?” messages at midnight." · *Bring your four* — "Invite up to three friends. Everyone sees their exact share, down to the last fils." · *Never miss a freed slot* — "Join the waitlist on a full court. The moment someone cancels, you get the ping."
- Let's go → `/register` (`zoom`). Skip → `/play`. Completion stored in `localStorage` (`ph_onboarded`).

### 1c · Auth — `/login`, `/register` · Designed (+ details)
- Auth card max 440, "← Back" link. Segmented **Log in / Register** (switches route).
- Log in: H1 "Ahlan! Welcome back." · sub "Log in to book, invite and track your games." · fields Email or username, Password · "Forgot password?" link → `/forgot-password` · **Log in**.
- Register: H1 "Join PadelHub" · sub "Free for players. Clubs join after a quick check." · role cards **Player** "Book and play" / **Club manager** "List your club" (selected = `court-tint` + `court` border) · Full name, Username, Email, Mobile (`+973` prefix), Password (8+, strength hint) · manager adds Club name, Governorate (select), Area, CR number, Club phone · lime-tint note "New clubs go live after a quick check by the PadelHub team, usually within a day." · checkbox "I agree to the Terms and Privacy notice" · **Create account**.
- Errors inline (`DUPLICATE` → "That email is already registered. Log in instead?"; lockout → "Too many attempts. Try again at 21:14."). After register: toast "Verification email sent. Check your inbox." → role home.
- Demo buttons ("or jump in as a demo: Player · Club manager · Admin") render **only when `VITE_DEMO_MODE=true`** (course demo), logging in as seeded accounts.
- `?next=` is honoured after login (UC2: keeps the chosen slot).

### Forgot password — `/forgot-password` · New
Auth card. H1 "Reset your password". Lead "Enter your email and we'll send a link. It works once and expires in 30 minutes." Email field, **Send link**. Always shows the same success panel (lime-tint): "If that email has an account, a link is on its way." Link "← Back to log in".

### Reset password — `/reset-password?token=` · New
H1 "Choose a new password". New password + Confirm. **Save password** → toast "Password changed. Log in with your new password." → `/login`. Expired/used → `court-deep` panel "This link has expired" + **Send a new link**.

### Verify email — `/verify-email?token=` · New
Auto-submits. Success: H1 "You're verified." + **Find a court**. Expired: "This link has expired" + **Resend email** (if logged in). Unverified players see a dismissible lime-tint banner on Play/Club: "Verify your email to book. **Resend link**" and Continue on the club page opens a sheet with the same message (BR-30).

### Invite claim — `/invite/{token}` · New
For people invited by email without an account. Card with `court-deep` summary (club, court, date, time, "Invited by {booker}", "Your share BHD x"). Buttons **Create account to accept** (→ `/register?invite=token`, email prefilled) and **I have an account** (→ `/login?next=/invite/token`). After auth the invitation is attached and the user lands on the invitation accept sheet. Expired: "This game has already started or the invite was withdrawn."

### Shared booking — `/b/{code}` · New
Opened from WhatsApp. Guest/other users: ticket-style card with club, court, date, time and **Find your own court** (→ `/play`). Players on the booking: redirect to the booking in My bookings (expanded).

### 404 / error — New
`court-deep` panel, eyebrow "404", H1 "Out of bounds.", **Back to Play**. Generic error: "Something went wrong on our side." + Retry.

---

## Player

### 1d · Find a court — `/play` · Adapted

> **Design update (P-29, `design_update_play_tab/CHANGES.md`):** the header sits on a full-bleed court-blue band (stripes + top-down court drawing, height set by its content) that ends in a **net** (branded tape, perspective mesh, posts, cast shadow); the band holds the greeting, H1, a white Next-game panel, a **"Free at {time} · right now"** carousel (clubs with ≥ 1 free court at the chosen date+time, most free first → club page at that slot) and the **"Your usual"** card (most frequent completed game with the same crew, 3+ times → "Who's playing?" for the next free date with the crew invited; hidden otherwise). Between the filters and the results: **"Tonight at a glance"** heatmap (free courts per club for six slots around the chosen time; a tap picks that time and opens the club). Every page with the app chrome has the soft gradient background. APIs: `GET /clubs/glance`, `GET /me/usual`. The list below still describes the filters and results.
- Greeting (mono eyebrow) "Masa' al-khair, {firstName}" (Sabah al-khair before 12:00; guests: none) · H1 "Find a court".
- **Next game** panel (`court-deep`, players only, if any upcoming): "Next game {Today 19:00} · {club}" → booking.
- Filter card: search input ("Search clubs or areas"), **7-day date strip** (58px tiles, day + date, today first), **Time** chips every 30 min from 06:00 to 23:30 in a horizontally scrollable row (D4a), default = next half hour ≥ now + 30 min, scrolled into view; **Where** chips All / Capital / Muharraq / Northern / Southern; **Any / Indoor / Outdoor** chips. All filters in the URL.
- Results header: "{N} clubs · {M} courts free at {HH:MM}" + meta "90-minute slots · Bahrain time · pay by card or at the club".
- Club card grid `repeat(auto-fill, minmax(300px,1fr))` gap 16, list-item stagger, tilt on hover (pointer-fine):
  - photo 132px (striped placeholder until real photos) with type badge and "★ 4.8" badge
  - name (`t-section`), "{area} · {gov} · from BHD 12.000"
  - free line: `court` dot "{n} courts free at {matched time}" (matched time may differ from the chip by ≤ 45 min) **or** neutral-tint notice "Full at {time}" + "Nearest: 23:30 here · or 22:00 at Riffa Rally House"
  - quick time chips (up to 3 nearby free starts) → club page with that slot; **Join waitlist** (ghost, only when full) → Waitlist sheet (any court)
- Empty: "No clubs match that. Try “All” governorates or clear the search."
- API: `GET /clubs`.

### 1e · Club page — `/clubs/{slug}?date=&slot=&court=` · Adapted
- "← All clubs". Two-column on desktop (`repeat(auto-fit, minmax(min(100%,380px),1fr))` gap 20), stacked on mobile (3D first).
- **3D picker** (`mode=picker`, height `clamp(300px, 52svh, 440px)`): courts reflect the selected slot (booked overlay), selected court outlined; hint pill "Pick a time to see which courts are free" / "{22:00} · {3} of {4} courts free"; legend Free / Booked. Clicking a court = same as its chip.
- Right column: eyebrow "{area} · {gov} · {type}", H1 (`t-club-h1`) name, "★ 4.8 (212 reviews) · Open 7:00 – 01:00", amenity chips.
- "1 · Pick a time · {Today, 2 Nov}" (+ date strip compact if date not chosen): slot tiles in a 3-col grid, **all bookable slots of that day** (past hidden): free tile "{time}" + "{n} free · BHD x"; selected = ink; full = dashed border, strikethrough time, "Full · waitlist" (tap → Waitlist sheet any court); **Hot** lime badge (D6).
- "2 · Tap a court in 3D, or here": court chips (selected = lime; taken = neutral-tint "Court 2 · taken" → Waitlist sheet for that court).
- **All courts · {date}** grid: header row of slot times (+ "Peak from 20:30 · BHD 14.000"), one row per court; cells: free = `court-tint` with price, taken = striped "Taken", yours = lime "Yours", past hidden; horizontally scrollable with sticky first column. ARIA grid.
- Reviews: up to 3 (stars, text, "{name} · played here") + "See all {n} reviews" (sheet with pagination) + "Report" on each (sheet: reason radio, **Report review**).
- **Sticky bottom bar** (ink): title "Court 2 · 22:00–23:30" / "Pick a time, then a court" / "Now tap a free court"; sub "{date} · BHD 14.000 for the court" / "Free courts glow when you pick a time"; **Continue** (primary, disabled until valid). Guest → `/login?next=…`; unverified → verify sheet.
- Polls availability every 15 s; if the selected cell becomes taken: toast "Court 2 at 22:00 was just booked. Pick another court." and clears the court.
- API: `GET /clubs/{slug}`, `/availability`, `/reviews`.

### 1f · Who's playing + Pay — `/clubs/{slug}/book?date=&slot=&court=` · Adapted
- "← {club}". H1 "Who's playing?".
- **Your court** panel (`court-deep`): Club, Court "{Court 2 · Indoor}", Date, Time, Court price.
- Hot warning (only if hot): lime-tint "{22:00} is moving fast. Only one court left." or "…{n} people are on the waitlist."
- **Invite your friends** "{n} of 4": Recent players chips (avatar + first name; selected "✓"), "+ Invite by username or email" field with typeahead (`/users/search`); a valid email with no account shows "Invite {email} by email". Max 3; extra chips disabled with hint "Max 4 players".
- **Cost split**: rows avatar · name ("You (booker)") · share (mono) + note "N leftover fils go to you, so the shares add up to exactly BHD x." / "Split evenly. Shares add up to exactly BHD x."
- **How do you want to pay?** (new, radio cards):
  - **Pay my share now** (default when invitees exist) — "BHD 3.500 by card. Friends pay their share in the app or at the club."
  - **Pay the full court now** (default when alone) — "BHD 14.000 by card. Friends settle with you."
  - **Pay at the club** — "Nothing now. Pay cash or card at the desk."
  - Note under it: "Free cancellation until 6 hours before. After that, card payments aren't refunded."
- CTA: **Confirm & pay BHD 3.500** / **Confirm & pay BHD 14.000** / **Confirm booking · BHD 14.000**. Card modes open the **Payment sheet** first; on success the booking is created.
- Errors: 409 `SLOT_TAKEN` → **Slot just taken** sheet; `DAILY_LIMIT` → inline danger "You already have 2 bookings that day."; `CARD_DECLINED` → stays in payment sheet "Your card was declined. Try another card."
- Leaving this page keeps nothing reserved (no holds).

### Payment sheet · New
Sheet title "Pay BHD 3.500" · eyebrow "Card · secure test payment" · `CardInput` (Card number, Expiry MM/YY, CVC, Name on card) · small muted note "This is a simulated payment for the course demo. Use 4242 4242 4242 4242, any future date, any CVC." (visible only when `VITE_DEMO_MODE=true`; otherwise "Test mode: no real money is charged.") · **Pay BHD 3.500** (primary, loading "Paying…") · **Cancel**. Client validates Luhn/expiry/CVC; tokenizes via `/payments/tokens`; the card details never touch app state beyond the form.

### 1g · Confirmation — `/bookings/{id}/confirmed` · Adapted
- Split: 3D celebration (`mode=celebrate`, "Tap for more confetti") | content. Arrives with `flip`.
- Eyebrow "Booking confirmed" · H1 (`t-confirm`) "Locked in, {firstName}." · ticket card: Booking code (`code`), Your share, "{club} · Court 2", "{Thu 12 Nov · 22:00–23:30}", payment line by mode: "Paid BHD 3.500 by card · friends owe BHD 10.500" / "Paid BHD 14.000 by card" / "Pay BHD 14.000 at the club"; invitee chips "{name} · invite sent".
- **Share to WhatsApp** (secondary) → WhatsApp sheet · **Add to calendar** (ghost, downloads `.ics`, toast "PadelHub-PH-3XR8.ics downloaded") · **View in My bookings →** (link).

### 1h · My bookings — `/bookings?tab=upcoming|past` · Adapted
- H1 "My bookings", Segmented Upcoming / Past.
- Upcoming card: club (`t-section`), "Court 2 · Today, 2 Nov · 19:00–20:30", code, status chip (Confirmed / "Invited by Ali" / Cancelled / Late cancel), **Players & shares** grid: avatar, name, share, chip **Paid** (court-tint; tooltip "card" or "at club") / **Owes** (neutral) / "Covered by you". Booker: tap an unpaid row → small sheet "Mark {name} paid at the club?" (**Mark paid**) or tap a cash-paid row → "Undo". Owed total row + **Pay remaining BHD x** (if booker) / **Pay my share BHD x** (if invitee unpaid in `share_card`).
- Actions: Share to WhatsApp · Add to calendar · **Cancel booking** (booker; danger link) → Cancel sheet · **Leave game** (unpaid invitee) · manage invitees (booker: "Invite someone" when < 4).
- Waitlists section (if any): "You're on the waitlist" rows with time, club, court/any, **Leave**.
- Past: "{club} · Court 1 · Thu 29 Oct · 17:30–19:00 · Completed" (or No-show/Cancelled) + **Rate your game** (primary) or stars.
- Empty: "No games yet. **Find a court**".

### 1i · Alerts — `/alerts` · Designed
- H1 "Alerts", **Mark all read**. List (stagger): unread dot, title, relative time, body.
- Invite → **Accept** (secondary) / **Decline** (ghost); in `share_card` mode Accept opens a sheet: "Your share BHD 2.375" with **Pay now by card** / **I'll pay at the club**. Resolved line: "Accepted · added to My bookings" / "Declined · {booker} can invite someone else".
- Court freed → **Book it now** (→ checkout with that slot, `rise`). Review prompt → **Rate it**. Payment reminder → **Pay now**.
- Empty: "You're all caught up."

### 1j · Review — `/bookings/{id}/review` · Designed
- "← My bookings", eyebrow "{Thu 29 Oct · Court 1}", H1 "How was {club}?", five 56px star tiles (radio group), word label (Not great / It was okay / Good game / Really good / Loved it), textarea with "{n} / 500", **Post review** (disabled → hint "Pick a star rating"), note "Only players with a completed booking can review, so ratings stay honest."
- Success: `court-deep` card with stars, "Review posted.", "{club} is now rated 4.81." + **Find your next game**. Editing an existing review prefills it and adds **Delete review** (danger link, confirm sheet).

### Me — `/me` · Adapted
- Avatar, name, "{email} · +973 3312 4471", username.
- Sections (cards): **Profile** (name, username, phone; **Save**) · **Password** (current, new; **Change password**) · **Email notifications** switch "Confirmations, invites, waitlist alerts" · **Reduce motion** switch "Use simple fades instead of 3D transitions" (defaults to the OS setting) · **Delete account** (danger; sheet: explains BR-112, password field, **Delete my account**; if upcoming bookings: "Cancel your 2 upcoming bookings first" + link) · **Log out**.
- Demo role switch is **removed** (demo login buttons replace it, demo mode only).

---

## Sheets (shared)

| Sheet | Content |
|---|---|
| **Waitlist** (court taken / full slot) | Eyebrow "Court taken" · title "Court {n} is taken at {22:00}" (or "Every court is full at 22:00") · "Join the waitlist and we'll alert you the second it's cancelled. {n} players are waiting. First to book gets it." · **Join waitlist** · **Pick another court**. Success toast "You're on the waitlist. We'll ping you the moment it frees up." |
| **Slot just taken** | Eyebrow "Ah, so close" · "This slot was just taken." · "Someone confirmed Court {n} at {22:00} a moment before you. Nothing was charged. Here's the closest thing:" · **Take {23:30 · BHD 11.500} instead** (same club nearest; keeps invitees and pay mode; returns to checkout) · **Join the {22:00} waitlist** · secondary line "or {22:00} at {Riffa Rally House}" link |
| **Cancel** | "Cancel {Juffair Smash Arena, today 19:00}?" · late (danger tint): "It's less than 6 hours to start. You can still cancel, but it'll be recorded as a late cancellation at this club and card payments won't be refunded." · on time (lime tint): "Free cancellation until 6 hours before. You're well within it. Card payments are refunded in full." · "Everyone on the booking and the slot's waitlist will be told." · **Yes, cancel it** (danger) · **Keep my booking**. Toasts: "Cancelled. Slot released, waitlist notified." / "Cancelled (late). Slot released, {n} waitlisted players notified." |
| **WhatsApp share** | "Send it to the group" · message bubble preview (05 format) · **Open WhatsApp** (secondary; opens `wa.me` in new tab) · **Copy link** (toast "Link copied") |
| **Manager status** | "Court 2 · 19:00–20:30" · "{Ahmed K. +3}" · players with phones (tap to call) · segmented **Check in / Completed / No-show** · **Cancel booking (court issue, never counted as late)** (danger) → confirm with reason |
| **Walk-in** | "Court 3 · 22:00–23:30" · "Add a walk-in or phone booking" · Name, Phone (optional), Source (Walk-in / Phone) · **Add to schedule**. Toast "Walk-in for {name} added" |
| **Reject club** | "Reject {Sitra Padel Yard}?" · "The manager gets the reason and can fix and resubmit." · reasons: Missing CR document / Address or location unclear / Duplicate of an existing club / Other (note required) · **Reject with reason** (danger) |
| **Role change** (new) | "{name}" · role radio Player / Club manager (+ club select) / Administrator · **Save role** |
| **Version conflict** (new) | "Someone else changed these settings." · "Here's the latest version. Reapply your change." · **Load latest** |

Toast: top center, court-deep (P-06), lime dot, optional action; 3.2 s (8 s for court freed).

---

## Club manager

### 1p · Today — `/manager?date=` · Designed
- Eyebrow "{Saar Padel Club} · {Mon 2 Nov}" (date picker on tap), H1 "Today", segmented **Today / Reports** (desktop shows it in page; nav tab too).
- Club status banner if not approved: pending (lime-tint) "Your club is waiting for approval. You can set up courts, hours and prices meanwhile." · rejected (danger tint) "Changes needed: {reason}. **Fix and resubmit**" · suspended.
- 3D floor (`picker`, courts = club's courts, booked = courts with a checked-in booking now, `bookedtext="In play"`, 280px) + "Live now · {n} of {N} courts in play".
- 4 KPI tiles: Bookings today · Checked in · Completed · No-shows.
- No-show flag banner (neutral-tint, danger dot): "{Khalid A.} has 3 no-shows in the last 60 days." **View history** (sheet with dates).
- **Today's schedule** "Tap a booking to check in · tap an empty slot for a walk-in": courts × that day's slots; cell = name "+n", status dot + label; empty = dashed "+" (future only); past empty = blank. Scroll horizontally with sticky court column.

### 1q · Reports — `/manager/reports?from=&to=` · Designed
- Week selector (‹ Week 45 · 1–7 Nov ›). 4 KPIs with week-over-week delta: Occupancy · Bookings · No-show rate · Est. revenue ("From completed bookings").
- **Peak hours · this week** vertical bars per slot start (grow in) with %. **Occupancy by court** horizontal bars. **Export CSV** (secondary) → download, toast "{slug}-report-week-45.csv downloaded".

### Club settings — `/manager/club/*` · New
Layout: H1 "Club", secondary nav (chips on mobile, left list on desktop): **Profile · Courts · Hours & slots · Pricing · Special days · Maintenance · Policies**. Each section is a card with **Save** (disabled until dirty; sends `version`); conflict → Version conflict sheet. Success toast "Saved."

| Section | Content |
|---|---|
| Profile | Name, governorate, area, address, contact phone/email, amenities (chip multi-select + custom), photos (up to 8 URLs with alt text in v1; file upload is a stretch goal), CR number (read-only after approval). Rejected clubs: **Resubmit for review** |
| Courts | List rows "Court 1 · Indoor · Panoramic glass · Active" with edit sheet (name, indoor/outdoor, surface, active switch, "Use club prices" or own price bands). **Add court** |
| Hours & slots | 7 rows (Sun → Sat): Closed switch, Opens, Closes (allow "next day" if earlier), First slot (select limited to ≥ opens). Live preview line per day: "6 slots: 16:00, 17:30, 19:00, 20:30, 22:00, 23:30". Save conflicts (BR-07) → sheet listing bookings that would fall off the grid with **Cancel these and save** / **Keep current hours** |
| Pricing | Price bands table: Days (multi-chip Sun–Sat), From (time), Price (BHD, 3 dp). Preview: a week × slot mini-grid coloured by price. Validation "Every slot needs a price" |
| Special days | List (Ramadan, Eid, National Day…) with dates, closed or custom hours/first slot, optional prices. Add/edit sheet |
| Maintenance | Blocks list (court or all, from–to, reason). Add sheet; if bookings overlap: "This affects 3 bookings. Players will be refunded in full and notified." **Block and cancel bookings** / **Back** |
| Policies | Cancellation deadline (hours, default 6), booking horizon (days, default 14) |

---

## Admin

### 1s/1t · Admin console — `/admin/{clubs|users|reviews|audit}` · Adapted
- Eyebrow "PadelHub operator · {14} clubs live", H1 "Admin console", segmented tabs Pending clubs / Users / Reviews / Audit log (also nav tabs).
- **Pending clubs**: card "Pending approval · {Today 10:12}", name, "{gov} · {3} courts · manager {name}", checks "CR document ✓ · Phone verified ✓" (CR number present / phone format), **Approve** (secondary; toast "{club} is live. {manager} has been notified.") · **Reject** → sheet. Filter chips Pending / Approved / Suspended / Rejected; approved clubs have **Suspend**; suspended **Reinstate**. Empty: "All caught up. No clubs waiting for approval."
- **Users**: search field, filter chips (All / Players / Managers / Admins / Deactivated); rows avatar, name, email, role chip (tap → Role change sheet), **Active / Deactivated** toggle (confirm sheet for deactivate).
- **Reviews**: reported review cards "Reported · {offensive language}" "{club} · {2} reports", stars, comment (hidden behind "Show comment" if reported as offensive), **Remove review** (danger) / **Keep**. Empty "No reported reviews."
- **Audit log**: filters (actor, action, collection, date range); rows on `court-deep` in mono: time · actor · "club.approve · Riffa Rally House"; tap → sheet with before/after JSON (redacted). Infinite scroll.

---

## Acceptance criteria (per flow, used by E2E tests)

1. A guest opens `/`, sees the poster within 2.5 s on a mid phone, then the 3D court; can reach `/play` in one tap.
2. Filters change the URL; reloading keeps them; results update in < 1 s on warm API.
3. On the club page, picking a time updates tiles, chips, grid and 3D picker consistently; Continue is disabled until a free court + slot is chosen.
4. Two browsers booking the same court/slot: one sees the confirmation, the other the "Slot just taken" sheet with a working alternative; nothing charged for the loser.
5. Split of BHD 14.000 among 3 → 4.668 / 4.666 / 4.666 with the leftover note; sums always exact.
6. Card 4242… succeeds; 4000 0000 0000 0002 is declined with the message; invalid Luhn is caught before submit.
7. Cancel ≥ 6 h before refunds card payments; < 6 h shows the late warning and doesn't refund; manager cancel always refunds.
8. Waitlist: after a cancellation, every waitlisted player gets an alert (+ toast if online); the first to book wins; others see "Slot just taken".
9. Review only appears for completed bookings, once per player; club rating updates immediately.
10. Manager can set hours/first slot and see the slot preview; club page shows the new grid on the next day without breaking existing bookings.
11. Admin approval makes a pending club searchable; rejection notifies with the reason; resubmission returns it to pending.
12. Keyboard-only: complete search → book → pay → cancel without a mouse; axe shows 0 critical/serious issues on every route.
