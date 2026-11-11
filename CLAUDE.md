# PadelHub: context for Claude

PadelHub is a multi-club padel court booking web app for Bahrain. It's **one codebase submitted to two AUBH courses**: COSC 412 (Databases: MongoDB design, transactions, security, backup) and COSC 485 (Web Engineering: full app, UI/UX, testing, deployment).

**Building the app? Start with `spec/README.md`.** `spec/` is the build source of truth (decisions, architecture, business rules, data model, API, screens, 3D, security, testing, phased plan). `spec/00-decisions.md` overrides everything else; if something is unclear or sources disagree, ask and record the answer there. The design reference is `design_handoff_padelhub/`, plus `design_update_play_tab/` for the Play tab update (never import from or edit either).

Read before working:
- `docs/README.md`: index of everything
- `docs/01-deadlines.md`: what's due next
- `docs/02-cross-course-alignment.md`: places where the two courses' submitted docs disagree (wallet vs pay-at-venue, waitlist behaviour, geo vs governorate, missing collections). Check the decision log before implementing those areas.
- `docs/03-requirements.md`: UC1–UC11, FR01–FR24, NFR01–NFR11 (the source of truth for features)
- `docs/04-database-design.md`: MongoDB schema, indexes, transactions, RBAC

Stack: React 18 + Vite + Tailwind + React Router + TanStack Query + RHF/Zod · FastAPI (Python 3.12) + Pydantic + PyMongo async · MongoDB 8 · self-hosted Docker (`Dockerfile`, `deploy/`; spec T17) · GitHub Actions.

Invariants:
- Bookings are fixed **90-minute** slots. Store times in UTC; display in Asia/Bahrain (UTC+3). Money is BHD with 3 decimals, stored as Decimal128.
- The unique partial index `{courtId, slotStart}` where `status: "confirmed"` is the double-booking guard. The API must also refuse slots that have already started.
- RBAC is deny-by-default and enforced on the API. Frontend guards are only for UX.
- Pydantic `extra="forbid"`. Reject keys starting with `$` or containing `.`.

Git (see `spec/14-team-workflow.md`):
- All commits are made as Abdulla (repo-local git config). Never use teammates' names as author or committer.
- Commit messages carry no owner lines or trailers. Ownership lives only in `docs/commit-ownership.md`: one row per commit (date, hash, subject, owner, kind, area). Each commit adds the rows for the commits made before it, with their hashes.
- One owner per commit; commit after each completed build-plan item or coherent step.
- No Claude co-author or "Generated with Claude Code" lines in commits or PRs. Push only when Abdulla asks.

Don't edit the files in `docs/course-briefs/` or `docs/*/submitted/`. They are the instructors' briefs and what the team submitted.
