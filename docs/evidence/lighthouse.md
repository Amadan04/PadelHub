# Lighthouse (NFR01)

## 16 Nov 2026: /play layout shift in the empty and signed-in states

The live audit of 15 Nov (`docs/deliverables/_shared/evidence/after-fixes-2026-11-15/lighthouse/`) ran late at night, when no club had a free court: /play scored CLS 0.466 mobile / 0.402 desktop (Performance 70 / 81), all of it on `div.page`. Reproduced locally (same Lighthouse 12.6.0 presets, production build served by the API, seed v2) with `/play?date=…&time=06:00` on a day where nothing is open yet ("0 clubs"), and with `?time=19:00` the next day for seeded results; signed in as `ali@` (has a "Your usual" card and a next game) and `noor@`.

Causes, from the layout-shift sources:

1. **Empty result**: the free-now carousel held four placeholder cards while loading, then rendered nothing, so the court band shrank by about 200 px and everything below moved up (0.465 mobile, 0.23 desktop).
2. **Signed in**: the page drew before the session refresh answered, then added the greeting line; the next-game button (it wraps under the title on phones) and the "Your usual" card arrived later still, each pushing the page down (0.2–0.8 per load in a throttled trace).
3. Font swap (Archivo, Manrope): 0.001–0.005, up to 0.023 when the "Your usual" heading re-wraps on a phone.

Fixes: with no free court the carousel keeps its height with one card-sized "No court free · Try a later time or day" card (and "Couldn't load" on an error); the page draws once the session and, for a player, the next game and "Your usual" are known (at most 2.5 s, then it draws anyway), so the band appears at its final height. The `-mt-[50px] pt-[50px]` band offset and the mobile 50 px spacer are CSS/first-render decisions and did not shift. Preloading the Archivo font removed the last 0.02 but cost about 0.3 s of mobile LCP (Performance −3), so it was left out.

| /play state | Before mobile | **After mobile** | Before desktop | **After desktop** |
|---|---|---|---|---|
| Empty ("0 clubs"), guest | 70 · CLS 0.466 | **92** · CLS 0.002 | 87 · CLS 0.233 | **99** · CLS 0.001 |
| Results, guest | 89 · CLS 0.000 | **92** · CLS 0.004 | 98 · CLS 0.001 | **99** · CLS 0.001 |
| Empty, player with Your usual (`ali@`) | trace CLS 0.256 | **86** · CLS 0.023 | trace CLS 0.399 | **99** · CLS 0.001 |
| Results, player with Your usual (`ali@`) | trace CLS 0.819 | **89** · CLS 0.023 | trace CLS 0.202 | **99** · CLS 0.001 |
| Empty / results, player (`noor@`) | trace CLS 0.655 / 0.288 | **90 / 89** · CLS 0.002 | trace CLS 0.259 / 0.064 | **99 / 99** · CLS 0.001 |

"Trace" = summed `layout-shift` entries in a throttled Playwright load of the old build (Lighthouse was not run signed in before the fix). Other pages are unchanged by this fix (only the lazy /play chunk changed).

## 15 Nov 2026: after the performance pass (decision P-36)

Lighthouse 12.6.0 in headless Chrome on the development laptop, default mobile preset (Moto G Power, simulated slow 4G, 4× CPU slowdown) and `--preset=desktop`. Both builds were served the way production serves them: by the API process (`STATIC_DIR`, `backend/app/core/spa.py`) with its headers and caching, against a local MongoDB with seed v2, logged out. "Before" is the `deliverables` build (`fbad274`), compressed with Brotli as Cloudflare does for the live site; its scores match the live-site audit of the same day (home 53/68, play 66/86, club 57/70, login 90/100).

| Page | Before mobile | **After mobile** | Before desktop | **After desktop** |
|---|---|---|---|---|
| `/` (splash, 3D hero) | 56 · LCP 4.1 s · TBT 2,590 ms | **93** · LCP 3.0 s · TBT 0 ms | 70 · TBT 1,520 ms | **100** |
| `/login` | 92 · LCP 3.0 s | **92** · LCP 3.0 s | 100 | **100** |
| `/play` | 68 · LCP 3.3 s · CLS 0.634 | **93** · LCP 3.0 s · CLS 0.002 | 84 · CLS 0.31 | **100** · CLS 0.001 |
| `/clubs/saar-padel-club` (3D picker) | 61 · LCP 3.3 s · TBT 2,450 ms | **92** · LCP 3.0 s · TBT 20 ms | 70 · TBT 1,110 ms | **99** |

After: Accessibility 100, Best practices 96–100 and SEO 100 on every page (SEO was 91 for the missing `robots.txt`; Best practices was 93 because of the 401 from the logged-out session check).

What changed (P-36):

1. **3D after the page settles.** The court's WebGL canvas mounts on the first interaction, or 2.5 s after the load event when the browser is idle; the poster shows until then and the canvas cross-fades in as before. three.js (220 KB gz) and its shader compilation no longer run before first paint or LCP: TBT on the 3D pages went from 2.4–2.6 s to 0–40 ms on mobile.
2. **Smaller first bundle.** framer-motion through `LazyMotion` + `m` with `domAnimation`: initial JS 144.5 → 130.6 KB gz (`scripts/check-bundle.mjs`).
3. **Pre-compressed files.** The build writes `.br` and `.gz` copies of text files and the API sends the smallest the browser accepts, so the server is fast without a CDN in front too.
4. **Long caching.** The poster is now a hashed asset (`/assets/court-poster-<hash>.avif`) cached for a year as immutable, like scripts, styles and fonts; `index.html` is revalidated on every visit.
5. **No layout shift on /play.** The free-now cards and the heatmap hold their space while loading.
6. **Legible text.** `text-xs` is 12 px (it was 11.25 px because the root size is 15 px).

The remaining mobile LCP (about 3.0 s, target 2.5 s) is render delay: the heading is drawn by the client-rendered app, so it waits for the JavaScript on the emulated slow phone. Prerendering the public pages' shell would remove that; it is not done.

## Accessibility and HTML validation, same builds

axe-core 4.14 (tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice) on `/`, `/login`, `/register`, `/clubs/saar-padel-club`, `/play`, `/privacy`, `/terms` at 1440 × 900 and 390 × 844:

- Before: `label-content-name-mismatch` (serious) × 14 on the club page date strip and × 11 on the /play free-now cards; `empty-table-header` (minor) on the club grid corner cell.
- After: **0 violations on every page and viewport**, and no console errors.

W3C Nu HTML Checker on the rendered DOM of the same pages: before, 32 errors on `/play` (the heatmap's `aria-label` on role-less `<span>`s and a one-column `<colgroup>`), 0 elsewhere. After: **0 errors and 0 warnings on every page**; the built `index.html` has 0 errors.

## 8 Nov 2026 (P8, first measurement)

Lighthouse 12.6.0, mobile preset, against `pnpm build && vite preview` with the local API. Reports: [`lighthouse/`](lighthouse/).

| Page | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/` (splash, 3D hero) | 52 | 100 | 96 | 91 | 2.2 s | 4.4 s | 4516 ms | 0.024 |
| `/play` | 87 | 100 | 96 | 91 | 2.3 s | 3.5 s | 129 ms | 0.000 |
| `/clubs/saar-padel-club` (3D picker) | 49 | 100 | 93 | 91 | 2.3 s | 4.9 s | 4187 ms | 0.015 |
| `/login` | 87 | 100 | 96 | 91 | 2.8 s | 3.3 s | 48 ms | 0.000 |

At the time, phones were moved to the light 3D tier (DPR 1, no shadow maps), which halved TBT on the 3D pages; the rest was fixed on 15 Nov (above).
