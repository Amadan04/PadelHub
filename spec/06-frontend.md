# 06 · Frontend System

Source of visual truth: `design_handoff_padelhub/` (README tokens + `design/PadelHub Padel Pro.dc.html`). This file turns it into code-level rules. **High fidelity: colours, type, spacing, radii, copy and motion are final.**

## Tokens (`src/styles/tokens.css`, Tailwind v4 `@theme`)

```css
@theme {
  /* colour */
  --color-bg: #F4F6F9;          --color-surface: #FFFFFF;
  --color-ink: #0D1B2E;         --color-muted: #5B6778;
  --color-border: #DFE5EC;      --color-fill: #EBEFF4;      --color-stripe: #E6EBF1;
  --color-border-strong: #86919F; /* form-field borders only, see contrast note */
  --color-lime: #D7F23C;        --color-lime-tint: #F4FAD6;
  --color-court: #1F5FB8;       --color-court-tint: #E4EEFA; --color-court-deep: #1B437D;
  --color-neutral-tint: #ECEFF3; --color-danger: #C8322B;
  --color-scrim: rgb(13 27 46 / .5);

  /* type */
  --font-display: "Archivo Variable", "Archivo", system-ui, sans-serif;
  --font-body: "Manrope Variable", "Manrope", system-ui, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, monospace;

  /* radius: replaces the default scale */
  --radius-*: initial;
  --radius-cell: 3px; --radius-control: 4px; --radius-card: 6px; --radius-full: 9999px;

  /* shadow */
  --shadow-card: 0 12px 32px -12px rgb(13 27 46 / .08);
  --shadow-sheet: 0 30px 60px -20px rgb(0 0 0 / .4);
  --shadow-toast: 0 20px 40px -16px rgb(0 0 0 / .45);

  /* breakpoints: one switch, as designed */
  --breakpoint-desk: 900px;
}
:root {
  --fs-hero: clamp(44px, 6.6cqw, 92px);     --lh-hero: .94;
  --fs-confirm: clamp(36px, 4.4cqw, 60px);  --lh-confirm: .95;
  --fs-h1: clamp(32px, 3.6cqw, 48px);       --lh-h1: 1;
  --fs-club-h1: clamp(30px, 3.4cqw, 44px);
  --page-pad: 16px clamp(16px, 3cqw, 40px) 40px;
}
```

The app root has `container-type: inline-size` so `cqw` works like the prototype. (The prototype used `container-type: size` with `cqh` for the picker height; we use `clamp(300px, 52svh, 440px)` instead.)

Text styles (utility classes in `base.css`):

| Class | Spec |
|---|---|
| `.display` | Archivo 800, `font-stretch: 78%`, `text-transform: uppercase`, `letter-spacing: -0.005em` (strings stay normal case in the DOM for screen readers) |
| `.t-hero` / `.t-confirm` / `.t-h1` / `.t-club-h1` | `.display` + sizes above |
| `.t-section` 20px · `.t-admin-card` 22px · `.t-sheet` 26px · `.t-profile` 28px | `.display` |
| `.lead` | Manrope 17/1.45 |
| body | Manrope 15/1.5 |
| `.eyebrow` | IBM Plex Mono 600 11px, uppercase, `letter-spacing: .08em` |
| `.code` | Plex Mono 700 26px (booking code) |
| `.money` | Plex Mono 700 15px, `font-variant-numeric: tabular-nums` |

Max widths: `play 1160 · club 1160 · manager 1160 · booking 1080 · admin 1080 · bookings 960 · alerts 760 · me 620 · review 560 · auth 440 · sheet 500`.

Rules enforced in review (and a Stylelint/ESLint check where possible):
- **Lime is never text on light backgrounds.** Text on lime is always `ink`.
- No full pills except dots and avatars. Only the three radii.
- Colours only via tokens (no raw hex in components).
- Contrast (computed): `muted` on `bg` 5.31:1 ✓ · `muted` on white 5.74 ✓ · `court` on `court-tint` 5.29 ✓ · white on `court` 6.2 ✓ · white on `court-deep` 9.79 ✓ · `ink` on `lime` 13.73 ✓ · `danger` on white 5.32 ✓.
- **One deliberate deviation:** the design's `border` (#DFE5EC) is only 1.27:1 on white, which fails WCAG 1.4.11 for form-field boundaries. Add `--color-border-strong: #86919F` (3.2:1 on white) and use it **only for input, select, textarea, checkbox and card-number borders**. Card and divider borders keep `border`. Lime (1.16:1 on `bg`) is fine for buttons because their text identifies them, but never as the only indicator of state: selected lime chips also change weight/add a check.

Fonts: self-hosted with Fontsource (`@fontsource-variable/archivo` **with the `wdth` axis** file, `@fontsource-variable/manrope`, `@fontsource/ibm-plex-mono` 500/600/700), `font-display: swap`, preload the Archivo woff2.

## App shell

- **≥ 900px (desktop):** 68px top nav: logo (26px lime ball with inset shadow + "PADELHUB" display 21px), tabs (active = `court-deep` bg, white text; inactive transparent, hover `fill`), Alerts button (`fill` bg, lime count badge), name + role label + 38px `court` avatar → `/me`.
- **< 900px (mobile):** 50px top spacer (status bar area) and a bottom tab bar (`padding: 8px 14px 26px`, 4 tabs, active tab shows a 40×26 lime pill behind the icon/dot, unread badge on Alerts).
- Tabs by role:

| Role | Mobile tabs | Desktop tabs (+ Alerts button + avatar) |
|---|---|---|
| Guest | Play · Log in | Play · Log in / Register |
| Player | Play · Bookings · Alerts · Me | Play · Bookings |
| Manager | Today · Reports · Club · Me (Alerts in header bell on mobile) | Today · Reports · Club |
| Admin | Clubs · Users · Reviews · Audit (Me via avatar) | Clubs · Users · Reviews · Audit |

(The prototype's manager/admin tabs had no settings tab; "Club" is added for UC9.)
- Splash, onboarding and auth have no chrome.
- Skip link "Skip to content" as the first focusable element. `<main id="content">`. Page `<title>` per route ("Find a court · PadelHub").

## Components (`components/ui`)

| Component | Variants / props | Notes |
|---|---|---|
| `Button` | `primary` (lime bg, ink text), `secondary` (court bg, white), `dark` (ink bg, white), `ghost` (surface bg, border), `danger` (danger text or bg), `link`; sizes md (15px, 44px min height) / lg (16px, 52px); `loading`, `disabled` | Radius 4. Min touch target 44×44 |
| `Chip` | `neutral`, `selected-ink`, `selected-lime`, `status-court`, `status-neutral`, `danger` | 13px, radius 4 |
| `Segmented` | Radix ToggleGroup; track `fill`, selected `surface` + shadow | Log in/Register, Upcoming/Past, manager/admin tabs |
| `Sheet` | Radix Dialog; bottom sheet ≤ 500px, radius 6, scrim, `sheet` motion; close on scrim/Escape; focus trap; returns focus | All sheets |
| `Toast` | court-deep bg (P-06), lime dot, white text, optional action button; top center; 3.2 s / 8 s; `role="status"`, `aria-live="polite"`; pauses on hover/focus | Single toast at a time, newest wins |
| `Avatar` | initials, 10–13px 700, circle, `fill` or `court` bg | |
| `Eyebrow`, `Display`, `Money`, `Code` | | |
| `Card` | surface, 1px border, radius 6, `shadow-card` | |
| `Field` | label, input (radius 4, 1px border, 44px), hint, error (danger, `aria-describedby`) | RHF + Zod |
| `PhoneInput` | fixed `+973` prefix + 8 digits | |
| `CardInput` | number (formatted 4-4-4-4, Luhn), MM/YY, CVC, name; brand dot | Payment sheet |
| `Stars` | display (★/☆ in `court`) and input (56px tiles, radio group semantics) | |
| `KpiTile`, `Bar` (vertical/horizontal, grows in) | | Manager reports |
| `StripedPlaceholder` | `stripe`/`fill` 45° stripes + label | Club photos until real ones |
| `Dot` | status dots 8px | |
| `EmptyState` | | "All caught up…" |
| `Skeleton` | shimmer-free (respects reduced motion) | Loading |

Domain components are listed per screen in [07](07-screens.md).

## Motion (`lib/motion.ts`, Framer Motion)

| Name | Initial → animate | Duration / easing |
|---|---|---|
| `fwd` | `perspective(1600px) translate3d(28%,0,-280px) rotateY(-34deg)`, opacity 0, blur 5px → none | 640ms `cubic-bezier(.2,.85,.2,1)` |
| `back` | `translate3d(-28%,0,-280px) rotateY(34deg)` | 640ms same |
| `tab` | `translateZ(-220px) rotateX(8deg)` | 640ms |
| `zoom` (log in) | `translateZ(380px)` | 640ms |
| `rise` (review, freed slot) | `translate3d(0,22%,-220px) rotateX(30deg)` | 640ms |
| `flip` (booking confirmed) | `rotateY(-96deg) scale(.86)` | 950ms `cubic-bezier(.17,1.3,.35,1)` |
| `listItem` | `perspective(900px) translateY(24px) rotateX(-18deg)`, stagger 70ms | 520ms `cubic-bezier(.2,.9,.25,1)` |
| `sheet` | `translateY(60%) rotateX(24deg) scale(.94)` | 480ms `cubic-bezier(.2,1.1,.3,1)` |
| `toast` | `perspective(700px) translateY(-30px) rotateX(50deg)` | 460ms `cubic-bezier(.2,1.2,.3,1)` |
| `bars` | scaleY / scaleX 0 → 1 | 700 / 800ms `cubic-bezier(.2,.9,.25,1)` |
| `tilt` (club card hover) | `rotateY(x·10deg) rotateX(-y·10deg) translateZ(8px)` from pointer | pointer-fine only |

- Route transitions: the router passes a `transition` kind in navigation state (`navigate(to, { state: { t: "fwd" } })`); `<AnimatePresence mode="wait">` keyed on the screen key. Browser back = `back`. Tab bar = `tab`. Defaults: deeper route = `fwd`, shallower = `back`.
- **Reduced motion** (`useReducedMotion()` or a user setting in Me): every transition becomes a 260 ms opacity fade; no tilt, no list stagger, bars appear without growth; 3D: no auto-orbit, no confetti, no rally speed-up (see [08](08-3d.md)).
- Only `transform`/`opacity`/`filter` animate. Blur is skipped on low-power devices.

## Data fetching

| Hook | Key | Refresh |
|---|---|---|
| `useClubsSearch(filters)` | `["clubs", filters]` | 30 s, keep previous data |
| `useAvailability(slug, date)` | `["availability", slug, date]` | **15 s** + on focus; invalidated by booking/cancel/409 |
| `useBookings(scope)` | `["bookings", scope]` | on focus |
| `useUnread()` | `["notifications","unread"]` | **30 s**; new `latest.id` → toast |
| `useManagerToday(date)` | `["manager","today",date]` | 30 s |

Errors: a global handler turns `401` into one silent refresh then logout; `ACCOUNT_DEACTIVATED` logs out with a message; network errors show an inline retry. Every mutation shows a toast on success as specified per screen.

## Formatting (`lib/`)

- `money.ts`: `formatBhd(fils) → "BHD 12.000"`; parse API strings to fils; never use floats for sums.
- `split.ts`: BR-40/BR-43 (shared with tests; mirrors backend).
- `time.ts`: `Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bahrain" })`; `"Today, 2 Nov"`, `"Thu 12 Nov"`, `"19:00–20:30"`, relative times "12 min", "2 h", "3 d".
- `whatsapp.ts`, `ics.ts` (client uses the API endpoints; helpers only for preview text).

## Accessibility checklist (NFR05)

- Semantic landmarks; one `h1` per page; headings in order.
- Every interactive element reachable and operable by keyboard; visible focus ring (2px `court` outline + 2px offset) on all controls, including chips and grid cells.
- **Availability grid** = ARIA `grid` with row/column headers (court, time); arrow keys move, Enter selects; each cell's label: "Court 2, 22:00, free, BHD 14.000".
- Slot tiles and court chips are radio groups (`role="radiogroup"`).
- 3D canvases are `aria-hidden="true"`; every action they offer exists in the DOM (court chips, grid). A text summary sits next to the canvas ("3 of 4 courts free at 22:00").
- Sheets: Radix Dialog semantics, title, description, focus trap, Escape.
- Toasts: `role="status"`; actionable toast also reachable via Alerts.
- Forms: labels, `autocomplete` attributes (`email`, `username`, `current-password`, `new-password`, `tel-national`, `cc-number`, `cc-exp`, `cc-csc`, `cc-name`), errors linked, no placeholder-only labels.
- Colour is never the only signal (status dots have text; taken cells have "Taken" text + stripes).
- Respect `prefers-reduced-motion` and `prefers-contrast` (thicker borders).
- `lang="en"`, logical CSS properties for future RTL.

## Performance (NFR01)

- Route-level code splitting; 3D chunk (`three`, R3F, drei) only on splash/onboarding, club, confirmation, manager Today.
- LCP element on splash = poster image (`src/assets/court-poster.avif`, hashed and preloaded, 26 KB) + H1 text. The canvas mounts once the page has settled (first interaction, or 2.5 s after the load event when idle) and cross-fades in (P-36).
- Images: AVIF/WebP, `width`/`height` set, lazy below the fold.
- Budgets: initial JS ≤ 170 KB gz (without 3D); 3D chunk ≤ 300 KB gz; CLS < 0.1.
