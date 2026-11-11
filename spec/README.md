# PadelHub Build Spec

The single source of truth for **building** PadelHub: what to build, how it's structured, and in what order. It combines the course requirements (`docs/`), the submitted SRS and DB design, and the high-fidelity design handoff (`design_handoff_padelhub/`), and resolves every conflict between them in [00-decisions.md](00-decisions.md).

Status: **ready to build** (8 Nov 2026). Open items that don't block the start are in [13](13-open-questions.md).

## Read in this order

| # | File | What's in it |
|---|---|---|
| 00 | [Decisions](00-decisions.md) | Every product/technical decision and what it changes vs the submitted docs |
| 01 | [Product](01-product.md) | Vision, roles, scope, objectives, NFR targets, glossary |
| 02 | [Architecture](02-architecture.md) | System diagram, environments, repo layout, backend/frontend structure, key flows, backups |
| 03 | [Business rules](03-business-rules.md) | `BR-xx` rules: slots, pricing, booking, payments/splits, cancellation, waitlist, notifications, reviews, manager, admin, privacy |
| 04 | [Data model](04-data-model.md) | MongoDB collections, indexes, transactions, validators, seed v2 |
| 05 | [API](05-api.md) | `/api/v1` conventions, errors, every endpoint, message formats |
| 06 | [Frontend system](06-frontend.md) | Tokens, type, shell, components, motion, data fetching, a11y, performance |
| 07 | [Screens](07-screens.md) | Every screen (designed, adapted, new), sheets, copy, acceptance criteria |
| 08 | [3D court](08-3d.md) | R3F port of `padel-court.js`: API, scene, modes, performance, fallbacks |
| 09 | [Security](09-security.md) | Auth, RBAC matrix, validation, card data, headers, privacy, security tests |
| 10 | [Testing & quality](10-testing-quality.md) | Test layers, must-have cases, CI, definition of done, evidence |
| 11 | [Build plan](11-build-plan.md) | Phases P0–P8 with dates against course deadlines, checklists |
| 12 | [Traceability](12-traceability.md) | FR/NFR → rules → API → screens → tests |
| 13 | [Open questions & risks](13-open-questions.md) | Non-blocking questions, risks, mitigations |
| 14 | [Team workflow](14-team-workflow.md) | Ownership per area, commit rules, ownership log, Abdulla's backup work |

## Precedence

1. `spec/00-decisions.md`
2. the rest of `spec/`
3. `design_handoff_padelhub/` (visual truth: tokens, layout, copy, motion) — except where 00/07 say "Adapted"
   - `design_update_play_tab/` overrides it for the Play tab only (P-29; read its `CHANGES.md`)
4. `docs/` summaries, then the submitted originals in `docs/*/submitted/` (for what was promised to the courses)

When something is unclear or two sources disagree and this folder doesn't settle it: **stop and ask**, then record the answer in 00.

## Sources

- Requirements: `docs/03-requirements.md` (UC1–UC11, FR01–FR24, NFR01–NFR11), `docs/cosc412-databases/*`, `docs/cosc485-web-engineering/*`
- DB design as submitted: `docs/04-database-design.md`; conflicts: `docs/02-cross-course-alignment.md`
- Design: `design_handoff_padelhub/README.md`, `design/PadelHub Padel Pro.dc.html`, `design/padel-court.js`, `PadelHub-Wireframes.html`, `PadelHub-3B-standalone.html` (open in Chrome)
