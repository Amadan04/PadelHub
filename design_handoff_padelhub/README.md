# Handoff: PadelHub — Direction 3b “Ball Lime”

## Overview
PadelHub is a multi-club padel court booking platform for Bahrain (see `reference/ProjectProposal-SRS.pdf` for the full SRS). Three roles:
- **Player / Guest**: find a court, book, invite friends, split cost, waitlist, share to WhatsApp, cancel, review.
- **Club Manager**: live “Today” floor + schedule, check-ins, walk-ins, no-show tracking, weekly reports.
- **Administrator**: approve or reject new clubs, manage users, moderate reported reviews, audit log.

The signature of the product is **3D**: a real-time padel court on the splash/onboarding, a 3D court *picker* on each club page, a live 3D floor for managers, a 3D celebration after booking, and 3D page transitions.

## About the design files
Everything in this bundle is a **design reference built in HTML**: prototypes that show the intended look and behaviour. It is **not production code to copy**. Recreate it in the target codebase with that codebase's own framework and patterns. If there is no codebase yet, the recommended stack is:

- **Web**: Next.js (App Router) + TypeScript + Tailwind (tokens below) + React Three Fiber / drei for 3D + Framer Motion for page transitions.
- **Backend**: per the SRS (any REST/Postgres stack). Booking creation must be transactional (see the “slot just taken” race).

The one exception is `design/padel-court.js`. It is a working, framework-free Three.js web component, and its scene logic (geometry, dimensions, materials, animation) can be ported almost 1:1 into React Three Fiber components.

## Fidelity
**High-fidelity.** Colours, type, spacing, radii, copy, motion and interactions are final. Recreate them pixel-accurately. Mobile (390×844) and desktop (1280×760 viewport) are both specified.

## How to view
- `PadelHub-3B-standalone.html`: open in Chrome. Phone and desktop side by side, fully clickable, with shared state.
- `PadelHub-Wireframes.html`: low-fi map of every screen (ids 1a–1v) plus the flow map. Use it as the screen inventory.
- `design/`: source. `PadelHub Padel Pro.dc.html` holds the entire app (template + logic class). `padel-court.js` is the 3D engine.

---

## Design tokens

### Colour
| Token | Hex | Use |
|---|---|---|
| `bg` | `#F4F6F9` | App background |
| `surface` | `#FFFFFF` | Cards, inputs, sheets, nav |
| `ink` | `#0D1B2E` | Primary text, selected chips, dark buttons |
| `muted` | `#5B6778` | Secondary text, labels |
| `border` | `#DFE5EC` | 1px borders, dividers |
| `fill` | `#EBEFF4` | Segmented-control track, avatar fill, neutral chips |
| `stripe` | `#E6EBF1` | Photo placeholder stripes (with `fill`) |
| `lime` (primary) | `#D7F23C` | **Primary CTA background**, active tab pill, “Hot” badge, logo ball. Text on lime is always `ink`. **Never use lime as text on light backgrounds.** |
| `lime-tint` | `#F4FAD6` | Info notes (pay-at-club, club approval notice) |
| `court` (secondary) | `#1F5FB8` | Secondary actions (WhatsApp share, Approve, Accept, free-slot text, links, stars). White text on it. |
| `court-tint` | `#E4EEFA` | Free-slot cells, selected-role card, “Paid”/“Active” chips (text `court`) |
| `court-deep` | `#1B437D` | Dark summary panels (“Your court”, Next game, audit log). White text. |
| `neutral-tint` | `#ECEFF3` | “Full” notices, cancelled/deactivated chip bg |
| `danger` | `#C8322B` | Cancel, reject, remove, late-cancel warning text |
| scrim | `rgba(13,27,46,.5)` | Sheet backdrop |

### Typography
- **Display / headings**: Archivo, weight 800, `font-stretch: 78%`, `text-transform: uppercase`, letter-spacing `-0.005em`.
  - Splash hero: `clamp(44px, 6.6cqw, 92px)`, line-height .94
  - Confirmation H1: `clamp(36px, 4.4cqw, 60px)`, line-height .95
  - Page H1: `clamp(32px, 3.6cqw, 48px)`, line-height 1
  - Club / booking H1: `clamp(30px, 3.4cqw, 44px)`
  - Section & card titles: 20px (club cards, sections), 22px (admin cards), 26px (sheet titles), 28px (profile)
- **Body / UI**: Manrope. Body 15px/1.5, lead 17px/1.45, buttons 600 15–16px, chips 13px, meta 12–13px, avatars 700 10–13px.
- **Labels / data**: IBM Plex Mono 600 11px, uppercase, letter-spacing `.08em` (eyebrows like “1 · PICK A TIME”). Booking code 700 26px. Money in splits 700 15px.
- Use `cq` units (container queries on the app root) or map them to `vw` breakpoints.

### Radius
`6px` cards / sheets / toasts / large panels · `4px` buttons, chips, inputs, slot tiles, small cards · `3px` grid cells. Everything is sharp; no full pills except dots and avatars (circles).

### Shadow
- Card: `0 12px 32px -12px rgba(13,27,46,.08)`
- Sheet: `0 30px 60px -20px rgba(0,0,0,.4)`
- Toast: `0 20px 40px -16px rgba(0,0,0,.45)`

### Spacing & layout
- Page padding: `16px clamp(16px, 3cqw, 40px) 40px`. Gaps 6/8/10/12/14/16/18/20px.
- Max widths: Play / Club / Manager 1160 · Booking / Admin 1080 · Bookings 960 · Alerts 760 · Me 620 · Review 560 · Auth 440 · Sheets 500.
- Desktop: 68px top nav (logo, tabs, Alerts button with count, avatar + name/role). Mobile: bottom tab bar (padding `8px 14px 26px`), 4 tabs; the active tab shows a 40×26 lime pill.
- Grids: club results `repeat(auto-fill, minmax(300px,1fr))` gap 16. Club page `repeat(auto-fit, minmax(min(100%,380px),1fr))` gap 20.

---

## Screens (ids match the wireframes)
For exact markup see `design/PadelHub Padel Pro.dc.html`. Each screen is a `<sc-if value="{{ is.<screen> }}">` block.

1. **Splash (1a)**: full-bleed 3D court (`mode=hero`), gradient fade to `bg` at the bottom. Logo top-left, “Bahrain · 5 clubs live” chip top-right. Eyebrow “12 COURTS FREE TONIGHT” (court-blue dot), H1 “BOOK THE COURT. BRING THE FOUR.”, lead, then **Start playing** (lime) and **I have an account** (white). Hint: “Drag the court to look around · tap it to speed up the rally”.
2. **Onboarding (1b)**: same 3D scene, a white card bottom-left (max 420). The camera glides to views 1→3 (top-down, net-level, corner). Steps: *Every club, one screen* / *Bring your four* / *Never miss a freed slot*. Dots, Skip, Next / Let's go.
3. **Auth (1c)**: segmented Log in / Register. Register adds a role choice (Player / Club manager), name, +973 mobile, and, for managers, Club name plus a lime-tint notice about approval. Password 8+. Demo buttons (prototype only).
4. **Find a court (1d)**: greeting, H1, Next-game panel (court-deep). Filter card: search, 7-day date strip (58px tiles), time chips (16:00 · 17:30 · 19:00 · 20:30 · 22:00 · 23:30), governorate chips (All/Capital/Muharraq/Northern/Southern) and Indoor/Outdoor. Results header “N clubs · M courts free at HH:MM”. Club card: photo (132px), type and rating badges, name, area · gov · from price, a “N courts free” line OR a “Full at HH:MM / Nearest: …” notice, quick time chips, Join waitlist. Cards tilt in 3D on hover (±5°).
5. **Club page (1e)**: 3D picker (`mode=picker`, height `clamp(300px,52cqh,440px)`) with a hint pill and legend. Right column: eyebrow, H1, rating/hours, amenity chips, slot tiles (3-col grid; selected = ink; free shows “N free · BHD x”; full = dashed + strikethrough + “Full · waitlist”; Hot badge on 22:00), court chips (selected = lime; taken = neutral-tint “· taken”). Below: courts × times grid (free cells court-tint with price; taken = striped; yours = lime), reviews. Sticky bottom bar (ink) with selection summary + Continue (disabled until valid).
6. **Who's playing (1f)**: court-deep summary (court, date, time, price) plus a Hot warning. Invite card: friend chips (max 3), live cost split rows (mono amounts), split note, **Confirm booking · BHD x**.
7. **Confirmation (1g)**: split layout: 3D celebration (`mode=celebrate`) on one side; on the other, eyebrow “BOOKING CONFIRMED”, H1 “LOCKED IN, HUSSAIN.”, ticket card (code, your share, club/court/time, invited chips), Share to WhatsApp (court), Add to calendar, View in My bookings.
8. **My bookings (1h)**: Upcoming / Past segmented. Booking card: club, court · when, code, status chip, players grid with Paid/Owes (the booker taps to toggle), actions (WhatsApp, Calendar, Cancel). Past: “Rate your game” (lime) or stars.
9. **Alerts (1i)**: unread dot, title, time, body. Invite → Accept/Decline. Court freed → Book it now. Review → Rate it. “Mark all read”.
10. **Review (1j)**: 5 star tiles (56px), word label (Not great … Loved it), textarea with 500-character counter, Post review (disabled until stars), verified-play note. Success: court-deep card + new rating.
11. **Me**: avatar, email toggle, role switcher (demo), Log out.
12. **Manager Today (1p)**: 3D floor (`mode=picker courts=4 bookedtext="In play"`, 280px), 4 KPI tiles, no-show flag banner, schedule grid (courts × 6 slots; status dots: booked = lime, checked in = court, completed = ink, no-show = danger; empty = dashed “+”).
13. **Manager Reports (1q)**: 4 KPIs with week-over-week deltas, peak-hours bar chart (bars grow in), occupancy by court, Export CSV.
14. **Admin (1s, 1t)**: tabs Pending clubs / Users / Reviews / Audit log. Pending card: Approve / Reject (reason sheet). Users: Active/Deactivated toggle. Reported review: Remove/Keep. Audit: mono rows on court-deep.

### Sheets & toasts
Bottom sheet (max 500, 6px radius, scrim). Variants: **Waitlist** (court taken), **Slot just taken** (race: “Take 23:30 instead” / join waitlist), **Cancel** (late < 6 h → danger notice; otherwise “free cancellation” notice), **WhatsApp share** (message preview bubble), **Manager status** (Check in / Completed / No-show + club cancel), **Walk-in**, **Reject club** (reasons). Toast at the top (ink bg, lime dot, optional action button), auto-hides after 3.2 s (8 s for “court freed”).

---

## Interactions & behaviour
- **Booking rules**: 90-minute slots; peak price from 20:30. Max 4 players (booker + 3). Pay at club.
- **Cost split in fils**: `share = floor(total_fils / n)`; the remainder goes to the booker so shares always add up exactly. Show the note “N leftover fils go to you…”.
- **Slot just taken**: confirm must be atomic server-side (unique constraint on club+court+date+slot). On conflict, show the race sheet with the nearest free alternative.
- **Waitlist**: per club/court/date/slot. On cancellation, notify everyone; first to book wins. In-app toast + Alerts entry (+ email per settings).
- **Cancellation**: free until 6 h before start; after that it is recorded as a late cancellation for that club. Cancels made by the club never count as late.
- **No-show flag**: 3 no-shows in 60 days shows a banner for managers.
- **Reviews**: only after a completed booking; 1–5 stars required; text ≤ 500.
- **Nearest times**: when the chosen slot is full, suggest the nearest free time at the same club and the same time at another club.
- **WhatsApp share**: `https://wa.me/?text=` + the prefilled message (club, court, date, time range, per-person share, booking link).
- **Calendar**: `.ics` download.
- **Phone + desktop are one app**: responsive at ~900px. Below it: bottom tabs and a 50px status spacer. Above it: top nav.

### Motion (Framer Motion equivalents)
| Name | From → to | Duration / easing |
|---|---|---|
| Forward nav | `perspective(1600px) translate3d(28%,0,-280px) rotateY(-34deg)`, opacity 0, blur 5px → none | 640ms `cubic-bezier(.2,.85,.2,1)` |
| Back nav | mirror: `translate3d(-28%,0,-280px) rotateY(34deg)` | 640ms same |
| Tab switch | `translateZ(-220px) rotateX(8deg)` | 640ms |
| Log in | `translateZ(380px)` (zoom toward the user) | 640ms |
| Rise (review, freed slot) | `translate3d(0,22%,-220px) rotateX(30deg)` | 640ms |
| Booking confirm | `rotateY(-96deg) scale(.86)` → none | 950ms `cubic-bezier(.17,1.3,.35,1)` |
| List items | `perspective(900px) translateY(24px) rotateX(-18deg)` → none, stagger 70ms | 520ms `cubic-bezier(.2,.9,.25,1)` |
| Sheet | `translateY(60%) rotateX(24deg) scale(.94)` | 480ms `cubic-bezier(.2,1.1,.3,1)` |
| Toast | `perspective(700px) translateY(-30px) rotateX(50deg)` | 460ms `cubic-bezier(.2,1.2,.3,1)` |
| Bars | scaleY / scaleX 0 → 1 | 700 / 800ms |

Honour `prefers-reduced-motion`: use a 260ms opacity fade instead (the prototype's “Flat” motion prop).

---

## The 3D: spec and how to make it truly realistic

### Component API (from `padel-court.js`)
`<padel-court theme="padelpro" mode="hero|picker|celebrate" courts="4" booked="0,2" selected="1" view="0-3" bookedtext="In play" group="club">`
- Emits `courtpick` `{ index, booked, group }` when a court is clicked (in picker mode).
- `hero`: one court, 4 players rally, auto-orbit after 2.5 s idle, drag to orbit, tap to speed up the rally. `view` 0–3 = onboarding camera presets `{theta,phi,r}`: `(.8,1.0,34) (0,.22,38) (π/2−.15,1.34,17) (2.5,.82,27)`.
- `picker`: N courts side by side 13 m apart. Booked courts get an ink overlay at 62%. Hover makes the turf glow; the selected court gets a pulsing lime outline, a bouncing ball and camera focus. A label sprite above each court reads “COURT n / FREE | SELECTED | BOOKED”.
- `celebrate`: ball bounces with lime shockwave rings and 340 confetti instances burst (tap for more).
- The camera eases with critical damping (`1 − 0.0015^dt`). Portrait aspect pushes the camera back (×1.1/aspect, max 1.55).

### Real dimensions (already modelled, in metres)
Court 10 × 20. Service lines 6.95 m from the net. Centre line between them. Net 0.88 m centre / 0.92 m at the posts, white tape. Back walls: 3 m glass + 1 m mesh = 4 m. Side walls: first 2 m section 3 m glass, next 2 m section 2 m glass, remainder 3 m welded mesh. Steel posts every 2.5 m (ends) / 2 m (sides). Ball Ø 6.5 cm (scaled up ×2.6 for readability; keep it that way, since a true-scale ball is invisible at app zoom).

### What the prototype already does for realism
- PBR materials with **image-based lighting** (a PMREM environment generated from a studio scene), ACES tone mapping, sRGB output.
- **Artificial turf** texture (fibres + sand infill) + bump map. Concrete ground texture.
- **Physical glass** (`MeshPhysicalMaterial`, transmission 1, IOR 1.52, slight green edge attenuation).
- Brushed-steel frame (metalness .85). Diamond wire mesh and net via alpha maps.
- **Felt ball** with a seam texture and sheen, spin, and squash on bounce.
- **Articulated players**: legs with knees, arms, rackets with a coloured rim; running gait, split-step bob, body lean, backswing → forward swing timed to ball arrival.
- 2048 soft shadow map from a key light. Real ball shadow (no fake blob).

### To go from “good” to photoreal in production (recommended)
1. **Port to React Three Fiber**: one `<Canvas>` per page, or drei `<View>` to share one WebGL context across multiple views (important: the browser caps WebGL contexts).
2. **HDRI lighting**: drei `<Environment files="/hdri/studio_small_09_1k.hdr" />` (Poly Haven, CC0) instead of the generated room, plus `<ContactShadows>` or `<AccumulativeShadows>` under the court.
3. **Real assets** from a 3D artist or a marketplace, exported as **glTF/GLB + Draco + KTX2 textures**:
   - Court kit (glass panels with clamp hardware, mesh, posts, net, lights) at the dimensions above.
   - 4 rigged players (e.g. Mixamo / Ready Player Me) with *idle, ready, run, forehand, backhand, smash* clips, blended with drei `useAnimations`. Drive which clip plays from the same rally logic (`R.t > .62` → swing).
   - Turf PBR set (albedo / normal / roughness, 2K) in court blue `#2459A8`.
4. **Post-processing** (`@react-three/postprocessing`): N8AO ambient occlusion, SMAA, very subtle bloom on the lime ball, and slight depth of field on the splash only.
5. **Ball physics**: optional `@react-three/rapier` for real glass rebounds on the splash. The scripted parabola is fine elsewhere.
6. **Performance budget**: DPR capped at 1.75; pause the render loop when off-screen (`IntersectionObserver`) or when the tab is hidden; `frameloop="demand"` for picker/manager views (re-render on interaction only); textures ≤ 2K; ≤ 150 draw calls per view (instance the posts and panels).
7. **Fallbacks**: if WebGL is unavailable or the device is low-power, show a pre-rendered still/video of the court; reduced motion → no auto-orbit and no confetti.

---

## State (from the prototype logic class)
`screen, onb, role, authTab, regMgr, date, time, gov, ctype, q, club, court, slot, friends[], raceShown, sheet, sd, toast, waitlist[], released[], taken[], emailOn, bookTab, lastId, bookings[], past[], notifs[], stars, rtext, reviewDone, mgrTab, tl{}, walk, admTab, reason, reported, pending[], users[], audit[]`.
In production these split into server data (clubs, availability, bookings, notifications, reviews, users, audit) and UI state (filters, selection, sheets, toasts). Availability for (club, date) should be one query that returns a court × slot matrix, refreshed by polling or a websocket so the picker, grid and “slot just taken” stay honest.

Sample data in the prototype: 5 clubs (Saar Padel Club, Juffair Smash Arena, Amwaj Beach Padel, Riffa Rally House, Seef Glass Courts) with courts, prices (BHD, 3 decimals), peak prices, amenities and hours.

## Assets
- Fonts: Google Fonts (Archivo, Manrope, IBM Plex Mono).
- Club photos: placeholders (striped). Supply real photos.
- 3D: all procedural in `padel-court.js` (no external models). Three.js r160 from jsDelivr.
- Icons: none (dots and text). Add an icon set from the target codebase if needed.

## Files
- `PadelHub-3B-standalone.html`: clickable reference (open offline).
- `PadelHub-Wireframes.html`: screen inventory and flow map.
- `design/PadelHub 3B.dc.html`: phone + desktop showcase wrapper.
- `design/PadelHub Padel Pro.dc.html`: the full app: template (all screens) + logic class (all rules).
- `design/padel-court.js`: 3D engine (themes, court builder, players, picker, celebration).
- `design/support.js`: runtime needed only to open the `.dc.html` files.
- `reference/ProjectProposal-SRS.pdf`: original requirements.
