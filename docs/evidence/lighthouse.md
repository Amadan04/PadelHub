# Lighthouse (P8)

Lighthouse 12.6.0, mobile preset (Moto G Power emulation, simulated slow 4G, 4× CPU slowdown), headless Chromium 1254, against the production build (`pnpm build && vite preview`) with the local API. Run on 8 Nov 2026 on the development laptop. Reports: [`lighthouse/`](lighthouse/) (open the `.report.html` files).

| Page | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/` (splash, 3D hero) | 52 | 100 | 96 | 91 | 2.2 s | 4.4 s | 4516 ms | 0.024 |
| `/play` | 87 | 100 | 96 | 91 | 2.3 s | 3.5 s | 129 ms | 0.000 |
| `/clubs/saar-padel-club` (3D picker) | 49 | 100 | 93 | 91 | 2.3 s | 4.9 s | 4187 ms | 0.015 |
| `/login` | 87 | 100 | 96 | 91 | 2.8 s | 3.3 s | 48 ms | 0.000 |

Repeat runs of `/play` and `/login` scored 87–92 (an earlier run gave `/login` 92 and `/play` 88).

**Accessibility ≥ 95: met on every page (100).**

**Performance ≥ 90: not met. The gap and its reasons:**

1. **3D pages (`/`, club page): Total Blocking Time.** A CPU profile of the splash shows almost all main-thread time is native WebGL work. Headless Chrome has no GPU, so it runs on SwiftShader, which rasterises in software; shader compilation and the PMREM environment are therefore far slower than on a phone's GPU. Generating the procedural canvas textures adds about 0.8 s unthrottled (about 3 s at Lighthouse's 4× slowdown).
   - **Fix made:** phones (coarse pointer) now start the scene on the light tier (DPR 1, no shadow maps, simple glass). This halved TBT on the splash (9.0 s → 4.5 s) and on the club page (7.9 s → 4.2 s).
   - **Still open:** pre-bake the seeded textures to small image files at build time, and defer the PMREM environment until after the first frame.
2. **LCP on every page is the `<h1>` text.** LCP is 3.3–4.9 s, almost all of it render delay while the 141 KB (gzip) client-rendered app downloads and runs on the emulated slow CPU.
   - **Still open:** prerender the static shell of the public pages so the heading paints from HTML, and preload the display font so the font swap doesn't create a later LCP candidate.

The bundle budgets in `scripts/check-bundle.mjs` hold: initial JS 141 KB / 170 KB, 3D chunk 220 KB / 300 KB (gzip). The poster image (26 KB AVIF) is preloaded and paints in about 120 ms after the HTML arrives (AC1 E2E).
