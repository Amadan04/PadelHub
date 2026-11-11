# Design update: Play tab (“Find a court”), 3b Ball Lime

This is an **incremental update** to the PadelHub design you already implemented from `design_handoff_padelhub/`. Only the **Play / Find a court** screen changes. All other screens, tokens, the 3D court and the booking logic stay exactly as they are.

Reference: open `PadelHub-3B-standalone.html` in Chrome. The **main “3b · Ball Lime” section at the bottom** shows the final result on phone and desktop (it opens on the splash: log in as Player to reach Play). Section **6a “The net”** at the top shows the same final design, opening straight on Play. Other turns (4, 5, 6b–6d) are rejected explorations, so ignore them.
Source of truth: `design/PadelHub Padel Pro.dc.html`, search for `<!-- PLAY / FIND A COURT -->`. The final configuration is `playBg = "Court lines"`, `playExtras = "Everything"`, `seam = "Net"`.

These are HTML design references. Recreate them in the repo's own components and styles; don't copy the prototype code.

---

## New Play screen structure (top → bottom)

### 1. Blue court band (full-bleed, grows with its content)
- Full viewport width (breaks out of the 1160px content column), background `#1F5FB8`. **Height is content-driven**; no fixed height.
- Overlay 1: vertical stripes `repeating-linear-gradient(90deg, rgba(255,255,255,.035) 0 22px, transparent 22px 44px)`.
- Overlay 2: top-down padel court line drawing, `aspect-ratio: 2/1`, positioned `top:26px; right:-70px; bottom:-60px` (cropped by the band). Lines `rgba(255,255,255,.42)`: outer 2px border, net line 4px at 50% `rgba(255,255,255,.6)`, service lines 2px at 15.25% and 84.75%, centre service line 2px horizontal at 50% between them. Lime ball 16px at `top:24%; left:31%`.
- Inner content: max-width 1160, padding `16px clamp(16px,3vw,40px) 24px`, column gap 18px. Contents:
  1. **Header on blue**: greeting `#DCE8F8` Manrope 500 14px; H1 “FIND A COURT” white. The Next-game panel becomes **white background, ink text** (lime dot stays).
  2. **“Free at {time} · right now”**: label IBM Plex Mono 600 11px uppercase, tracking .08em, white. Below it a **horizontal scroll carousel** (bleeds to the screen edges; on mobile it scrolls under the edge padding):
     - Card 208px wide, white, radius 6, `box-shadow: 0 14px 30px -14px rgba(13,27,46,.35)`.
     - Photo area 96px (club photo; striped placeholder `#EBEFF4/#E6EBF1`), with a lime badge bottom-left “{n} free” (Manrope 800 12px, ink text, radius 3, padding 4×8).
     - Body padding `10px 12px 12px`: name Manrope 800 15px (ellipsis), meta “{area} · from BHD x.xxx” 500 12px `#5B6778`.
     - Data: clubs with ≥1 free court at the selected date+time, **sorted by free count desc**. Tap → club page with that time preselected. Staggered pop-in like the other lists.
  3. **“Your usual” card**: background `#0D1B2E`, radius 6, padding 16, flex-wrap row, gap 14.
     - Decorative lime ball 72px at `left:-30px; top:-30px` (clipped by the card), seams as two white 6px-bordered circles offset ±64%. The text column has `padding-left:52px` so it clears the ball.
     - Eyebrow “YOUR USUAL” mono 11px **lime**. Title Archivo 800 22px uppercase white, e.g. “JUFFAIR SMASH ARENA · TUE 19:00”.
     - Crew avatars 28px overlapping (`margin-right:-8px`, bg `#1B437D`, 2px `#0D1B2E` border, initials 700 10px) + sub text `#C9D4E3` 13px “with Ali, Maryam & Yousif · 6 games together”.
     - Button: lime bg, ink text, Manrope 800 14px, radius 4, **`box-shadow: 0 0 0 3px #0D1B2E`**, label “Book {next date}”. Tap → booking screen (“Who's playing?”) prefilled with club, date, slot, a free court (fall back to the first free court) and the crew as invited friends.
     - **Data (new)**: the most frequent (club, weekday, slot, crew) among the player's completed bookings, at least 3 occurrences. **Hide the card if none.** Needs a small endpoint or query over booking history.
  4. A 30px spacer at the bottom of the band (room above the net).

### 2. The net (the seam between the blue band and the page)
Absolutely positioned on the band's bottom edge: `bottom:-38px; height:76px; left:0; right:0; z-index:2; pointer-events:none`.
- **Tape**: `top:0; height:17px`, white, `border-top:2px solid #0D1B2E`, `border-bottom:1px solid #C9D3DE`, `box-shadow:0 3px 8px rgba(13,27,46,.22)`. Content: a repeating row (overflow hidden, gap 14px, padding-left 16px) of “PADELHUB” (Archivo 800 9px, font-stretch 78%, letter-spacing .24em, `#0D1B2E`), each followed by a 6px lime dot with `box-shadow:0 0 0 1.5px #0D1B2E`.
- **Mesh**: `top:16px; height:40px; perspective:240px; overflow:hidden`. Inner layer `transform-origin:top; transform:rotateX(38deg)`, background two repeating gradients (90deg and 180deg) of `rgba(13,27,46,.62)` 1.5px lines every 11px, `border-bottom:3px solid #0D1B2E` (bottom cord).
- **Shadow cast onto the page**: `top:56px; height:34px`, `linear-gradient(180deg, rgba(13,27,46,.14), transparent)`.
- **Posts**: at the far left and right edges, `top:-30px; width:12px; height:110px; border-radius:6px 6px 2px 2px; background:linear-gradient(90deg,#0D1B2E 0 55%,#2A3B52 55% 75%,#0D1B2E 75%)`.
- **No ball and no animation on the net** (removed on purpose).
- After the band: a **44px spacer** before the filter card, so the net never overlaps it.

### 3. Filter card: unchanged.

### 4. “Tonight at a glance” heatmap (new, between filters and results)
- White card, border `#DFE5EC`, radius 6, padding 16, gap 12.
- Header: title Archivo 800 20px uppercase + legend (10px swatches): Full `#ECEFF3`, 1–2 `#BFD3EE`, 3+ `#1F5FB8`.
- Grid: `grid-template-columns: minmax(96px,1.4fr) repeat(6, minmax(40px,1fr))`, gap 4, min-width 340 (horizontal scroll on narrow screens).
  - Header row: the 6 slot times (16:00 … 23:30) in 600 11px muted; the **selected time** shows as a lime chip (800 11px ink, radius 3).
  - One row per club (short name: strip suffixes like “Padel Club”, “Smash Arena”); tap the name → club page.
  - Cells 34px, radius 3, number = free courts at that club/time on the selected date:
    - 0 → `#ECEFF3`, text “Full” 600 10px `#5B6778`
    - 1–2 → `#BFD3EE`, ink 800 13px, hover lime
    - 3+ → `#1F5FB8`, white 800 13px, hover lime with ink text
  - Tap a cell → set the time filter to that slot and open that club at that time.
- Footnote 500 12px muted: “Free courts per club and time. Tap a cell to jump straight into that club.”
- Uses the same availability matrix as the club page. It must update when date or time filters change.

### 5. Results header + club cards: unchanged.

### 6. Page background behind everything below the band
Apply to the Play screen's scroll container (it must scroll with the content, so use `background-attachment: local` or put it on a full-height wrapper):
```
background-color: #F4F6F9;
background-image:
  radial-gradient(70% 22% at 88% 34%, rgba(215,242,60,.20), rgba(215,242,60,0) 100%),
  radial-gradient(75% 26% at 6% 62%,  rgba(31,95,184,.11), rgba(31,95,184,0) 100%),
  radial-gradient(70% 20% at 92% 90%, rgba(31,95,184,.08), rgba(31,95,184,0) 100%),
  linear-gradient(180deg, rgba(31,95,184,.05), rgba(31,95,184,0) 45%, rgba(215,242,60,.06));
```
Cards stay pure white on top of it.

---

## Responsive notes
- Mobile (390): the carousel bleeds edge to edge. The “Your usual” button wraps under the text. Net posts sit at the screen edges.
- Desktop: the band and net are full-bleed across the window. Content stays in the 1160 column. The court drawing sits top-right.

## Acceptance checklist
- [ ] Blue band height follows its content (no fixed height); the net sits exactly on its bottom edge on all widths.
- [ ] Net: branded tape, mesh in perspective, bottom cord, posts, page shadow, no ball.
- [ ] 44px between the net and the filter card; nothing overlaps.
- [ ] Carousel, Your usual and heatmap all derive from live availability / booking history and react to the date/time filters.
- [ ] “Your usual” is hidden when there's no repeat pattern.
- [ ] Lime is never used as text on light backgrounds.
- [ ] Background gradient scrolls with the content; cards stay white.
- [ ] Matches section 6a of `PadelHub-3B-standalone.html` on mobile and desktop.
