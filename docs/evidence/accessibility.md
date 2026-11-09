# Accessibility and markup checks (P8)

Run on 8 Nov 2026 against the production build on `vite preview` (the production security headers) with the API in Docker and the seed data loaded.

## axe-core (automated, every route)

`frontend/e2e/ac12-keyboard-a11y.spec.ts` runs `@axe-core/playwright` 4.14 with the `wcag2a`, `wcag2aa` and `wcag21aa` rule sets on every route, signed in as each role. Each route opens in a fresh tab, waits for its `<h1>` and for the network to go idle, then fails the test on any **critical** or **serious** violation.

| Role | Routes |
|---|---|
| Guest | `/`, `/welcome`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/terms`, `/privacy`, `/play`, `/clubs/:slug`, `/invite/:token`, `/b/:code`, 404 |
| Player | `/play`, `/clubs/:slug`, `/clubs/:slug/book`, `/bookings` (upcoming and past), `/bookings/:id/confirmed`, `/bookings/:id/review`, `/alerts`, `/me` |
| Manager | `/manager`, `/manager/reports`, `/manager/club/{profile, courts, hours, pricing, special, maintenance, policies}` |
| Admin | `/admin/clubs` (pending and approved), `/admin/users`, `/admin/reviews`, `/admin/audit` |

The sweep also runs stateful screens inside the acceptance tests: the AC3–AC6 checkout states and the AC12 keyboard flow.

**Result: 0 critical and 0 serious issues on all four Playwright projects** (Chromium desktop, Chromium mobile, Firefox desktop, WebKit mobile).

What the sweep found and how it was fixed:
- Missing `<h1>` on the invite, shared-booking and review error states. Each state now has its own `<h1>`.
- Scrollable regions that keyboard users couldn't reach (the reports tables and the pricing week preview). They are now `role="region"` with a label and `tabIndex=0`.
- Low contrast on the audit-log JSON. It now uses `text-white/80` on the dark panel.

There is one documented exception. On **Firefox only**, the axe scan of the *declined card* checkout state (AC6) is skipped, because Firefox's content process crashes there while the 3D scene is mounted. That state is still scanned on the other three projects, and the AC6 behaviour itself is still tested on Firefox. See `docs/challenges.md`.

### Manual checks
- **Keyboard:** AC12 books, pays and cancels using only the keyboard. Focus stays visible throughout, and the time and court pickers follow the ARIA radio-group pattern (one tab stop, arrow keys move the selection).
- **Reduced motion:** see [`reduced-motion-audit.md`](reduced-motion-audit.md).
- **Lighthouse accessibility:** 100 on every audited page ([`lighthouse.md`](lighthouse.md)).

### WAVE
WAVE is a browser extension and an online service that needs a public URL, so it can't run against the local stack in this build. axe-core covers the same WCAG checks automatically on every route and every browser. For the course evidence, a teammate can run the WAVE extension by hand on the deployed site.

## W3C HTML validation (Nu Html Checker)

Run `ghcr.io/validator/validator:latest` (`vnu --format text`) on the rendered DOM of each page. The DOM is saved after the app has rendered, because the static `index.html` is only an empty shell.

| Page | First run | After fixes |
|---|---|---|
| `/` (splash), `/play`, `/login`, `/terms`, `/bookings` | clean | clean |
| `/clubs/saar-padel-club` | 1 warning: "Article lacks heading" on each review card | clean |
| `/register`, `/me` | 1 error: `autocomplete="tel-national"` "not allowed in this context" | clean |
| `/alerts` | errors: `<time datetime>` with 6-digit fractions (`…20:42:01.382000Z`) | clean |

Fixes:
- **Review cards** now have a visually hidden `<h3>Review by …</h3>`.
- **Phone fields** use `autocomplete="tel"`. The validator refused `tel-national` and `tel-local` on these inputs. A browser autofilling `tel` may enter "+973 3333 4444", so `PhoneInput` reduces whatever is typed or filled to the 8 local digits (`lib/phone.ts`, unit-tested).
- **Alert timestamps:** the `datetime` attribute is now written as `Date.toISOString()` (millisecond precision). It no longer passes through the API's microsecond string.

Final run: `Document checking completed. No errors found.` for all 9 pages.

## W3C CSS validation

`vnu --css` (the CSS profile of the W3C checker) on the built stylesheet `dist/assets/index-*.css` reports 56 errors. **All of them are features the validator's CSS profile doesn't know yet. None is a syntax error:**

| Count | Message | What it is |
|---|---|---|
| 43 | Unrecognized at-rule `@property` | Tailwind v4 registers its internal variables with `@property` (CSS Properties and Values API, Baseline 2024) |
| 9 | Parse error on `padding-inline`, `padding-left`, `--fs-*`, `--page-pad` | Each one contains a `clamp(…, Ncqw, …)`. `cqw` is the container-query width unit (CSS Containment 3, Baseline 2023), used for the design's fluid desktop type and gutters |
| 1 | `container-type` doesn't exist | Same spec: the page container that the `cqw` sizes are relative to |
| 1 | `margin-trim` doesn't exist | Inside Tailwind's `@supports` feature test, which is how browsers without `@property` are detected |
| 1 | `--tw-gradient-from` is not a `transition-property` value | Custom properties are valid `transition-property` values (CSS Transitions) |

So the source CSS has 0 real errors. The W3C CSS Validator (Jigsaw) has the same gaps for these specifications. The supported browsers (NFR07) all render the styles, as the Playwright runs on Chromium, Firefox and WebKit show.
