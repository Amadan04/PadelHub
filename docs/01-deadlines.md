# Deadlines: Both Courses

All times are Bahrain time (UTC+3). Canvas deadlines are 23:59 unless noted. Status is as of 16 Nov 2026.

## Course deliverables

What each open deliverable still needs from the team: `docs/deliverables/README.md`.

| Date | Course | Deliverable | Course weight | Status |
|---|---|---|---|---|
| 11 Oct | 412 | 01–03 Project Proposal | 3% | ✅ Submitted |
| 24 Oct | 485 | Project Proposal & SRS (Progress Report 1) | 25% of project | ✅ Submitted |
| 27 Oct | 412 | 04 Progress Report 1: Schema & Data Modeling | 3% | ✅ Submitted |
| Week 8 (2–8 Nov) | 485 | UI/UX Design & Interactive Prototype (Progress Report 2) | 25% of project | ✅ Submitted on Canvas (no copy kept in the repo) |
| **19 Nov (Thu)** | 412 | **07 Progress Report 2: Integration & Security Plan** | 3% | ⏳ Next: PDF ready in `docs/deliverables/412-pr2/`; team fills Table 9 owners |
| **Thu 10 Dec** (PDF) · **Sun 13 Dec 12:00–14:00** (CEC Poster Session) | 412 | 13 Project Poster (+ demo): **trifold**, visuals over text, all report sections; print ≥ 3 days before | 3% | One shared poster: `docs/deliverables/combined-poster/` (trifold 48×36 in) |
| 6 Dec (Sun) | 412 | 10 Final Report + code zip + README | 3% | Drafted: `docs/deliverables/412-final/`; TODO-TEAM gaps |
| Weeks 13–14 (7–20 Dec) | 485 | Final Report & Code Submission | 25% of project | Drafted: `docs/deliverables/485-final/`; code from tag `v1.1`; TODO-TEAM gaps |
| **Thu 10 Dec 23:59** (PDF) · **Sun 13 Dec 12:00–14:00** (CEC Poster Session) | 485 | Demo & Poster Presentation: **36×48 in**, names + IDs + group number; live demo on a laptop **without internet**; all members attend | 25% of project | Same shared poster; demo plan `docs/deliverables/combined-poster/DEMO-SCRIPT.md` |

COSC 485 late policy: −10% if late, −10% for each further day, and a maximum of 30% after 7 days.

## Internal sprint plan (from the COSC 485 SRS §4.5)

| Week | Dates | Sprint | Goals | Milestone |
|---|---|---|---|---|
| 6 | 19–25 Oct | 0 | Proposal & SRS, repo, board, CI skeleton, backlog | Proposal submitted |
| 7 | 26 Oct–1 Nov | 1 | Figma wireframes + design system, React and FastAPI skeletons, first deploy, email sending | Skeletons deployed |
| 8 | 2–8 Nov | 2 | Interactive prototype, coded frontend skeleton of main pages, 3-user test + accessibility check | UI/UX prototype submitted |
| 9 | 9–15 Nov | 3 | Auth and authorization, availability search | Login and search work online |
| 10 | 16–22 Nov | 4 | Booking, invitations and cost shares, courts and pricing | Booking and invitations online |
| 11 | 23–29 Nov | 5 | Cancellation, waitlist, notifications + WhatsApp, schedule and reports, admin console, reviews | Feature complete |
| 12 | 30 Nov–6 Dec | 6 | Feature freeze, full test and audit pass, fixes, second usability round | Test and audit results ready |
| 13 | 7–13 Dec | 7 | Final report, README, code zip, release v1.0 | Final report and code submitted |
| 14 | 14–20 Dec | 8 | Poster and demo rehearsal, live demo | Demo and poster |

## COSC 412 milestones (from the DB Proposal §6.3)

| # | Milestone | Dates | Owner |
|---|---|---|---|
| M5 | FastAPI with all CRUD endpoints on MongoDB; JWT auth; availability and report aggregations | 28 Oct–7 Nov | Ziyad, Hussain, Abdulla (aggregations) |
| M6 | Booking transaction, optimistic versioning, concurrency load test; RBAC guards tested per role | 8–13 Nov | Ziyad, Hussain |
| M7 | Backup job, restore drill, audit logging, security checklist; architecture diagram | 14–16 Nov | Hussain, Abdulla |
| M8 | **Progress Report 2** | 17–19 Nov | All |
| M9 | Frontend integration complete; E2E testing; bug fixing | 20–28 Nov | All |
| M10 | Poster/slides prepared and rehearsed | 29 Nov–1 Dec | All |
| M11 | Final report, README, zipped code and DB scripts | 2–6 Dec | All (Abdulla compiles) |

## Per-member deadlines (COSC 485 SRS §7)

**Ziyad:** FastAPI skeleton + `/health` (1 Nov) · OpenAPI contract (8 Nov) · availability API (15 Nov) · search and club pages (15 Nov) · courts/pricing/special schedules (22 Nov) · daily schedule and reports with CSV (29 Nov) · integration tests + k6 1-of-50 (6 Dec) · report sections and demo script (13 Dec)

**Abdulla:** repo, branch protection, board, CI (25 Oct) · Docker + Vercel/Render/Atlas, first public URL (1 Nov) · Gmail SMTP (1 Nov) · booking + double-booking guard + checkout page (22 Nov) · invitations and cost shares (22 Nov) · cancellation + waitlist (29 Nov) · security audit: ZAP, npm audit, Dependabot (6 Dec) · v1.0 release + README (13 Dec) · compile final report and poster (13 Dec)

**Hussain:** Figma design system + wireframes (1 Nov) · React skeleton, routing, Tailwind (1 Nov) · interactive prototype + coded skeleton (8 Nov) · 3-user test + accessibility check (8 Nov) · auth flows + guards (15 Nov) · reviews (22 Nov) · notifications + WhatsApp share (29 Nov) · admin console + audit log (29 Nov) · Playwright, Lighthouse, axe, WAVE, W3C (6 Dec) · Vitest + Lighthouse ≥ 90 on own pages (6 Dec)
