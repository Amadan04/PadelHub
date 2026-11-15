# Project Overview

## The idea

Most padel clubs in Bahrain take bookings by WhatsApp, phone or a paper sheet. This leads to double bookings, slow replies, chasing friends for their share of the court price, empty peak slots after last-minute cancellations, and no way to compare clubs.

**PadelHub** is a responsive website where:
- players see free courts across many clubs, book in a few taps, invite up to 3 friends, see each person's share, and share the booking to WhatsApp
- players can join a waitlist for a full slot and get notified when it frees up
- club managers get a dashboard (courts, pricing, hours, daily schedule, reports) that replaces their paper sheet or chat group
- administrators approve clubs, manage users and read the audit log

It's built for Bahrain: English UI, BHD with 3 decimals, Bahrain time (UTC+3), governorate filters, and Ramadan and holiday schedules.

## Roles

| Role | Can do |
|---|---|
| Guest | Search clubs, view availability, prices and reviews, register |
| Player | Book, invite players, cancel, join waitlists, review clubs, edit own profile |
| Club Manager (one club) | Manage own club's courts, hours, pricing, cancellation deadline; run daily schedule; cancel club bookings; view own club's reports |
| Administrator | Approve or suspend clubs, manage users and roles, moderate reviews, read audit log |
| Email service (secondary actor) | SMTP: verification, password reset, notifications (Brevo relay in production; the SRS planned Gmail) |

## Technology stack (as submitted to both courses)

| Layer | Choice |
|---|---|
| Frontend | React 18 + Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form + Zod |
| Backend | Python 3.12 + FastAPI (REST, `/api/v1`), Pydantic, PyJWT + bcrypt, slowapi rate limiting |
| Database | MongoDB 8.0 replica set (Atlas during development; self-hosted in production), PyMongo async driver, least-privilege user `padelhub_app` |
| Email | smtplib over SMTP with STARTTLS: Brevo relay in production, Mailpit locally |
| WhatsApp | `wa.me` share links (no business API) |
| Hosting | Self-hosted Docker (`deploy/compose.yaml`): one image serving the app and API, MongoDB, hourly backups; reached through a Cloudflare Tunnel at https://padelhub.devziyad.top (Caddy is the alternative), auto-deployed by a self-hosted GitHub runner. Planned as Vercel · Render · Atlas; changed 9 Nov (spec T17, P-31) |
| CI/CD | GitHub Actions: ESLint, Prettier, Ruff, tests with coverage, build, E2E on 3 browsers, production image smoke test; image published to GHCR on version tags |
| Testing | Pytest + HTTPX, Vitest + RTL, Playwright, k6, Lighthouse, axe/WAVE, W3C validators, OWASP ZAP |

> **COSC 412 note:** the database brief assumes a Node.js/Express backend. We use FastAPI instead and said so in Progress Report 1 ("it fills the role the brief gives to an Express API").

## Architecture

Three tiers: the React SPA (served by the API container, behind a Cloudflare Tunnel on the live site) calls the FastAPI REST API over HTTPS/JSON, and the API talks to MongoDB on the internal Docker network. The browser never touches the database. The API checks the JWT and role, validates input with Pydantic, and then reads or writes MongoDB. Multi-document changes run in transactions. The API container serves the built frontend too, so the frontend and API share one origin and cookies work without a proxy.

Environments:

| Env | Frontend | Backend | DB | Updated from |
|---|---|---|---|---|
| Local | Vite dev server | FastAPI in Docker Compose | Local MongoDB single-node replica set | Dev machine |
| Production | API container (same image) | Self-hosted Docker | MongoDB container | `main` / `v*` tags |

## Team ownership

The two courses' submitted documents assign roles differently. Both are recorded here exactly as submitted.

**COSC 485 (Web), per SRS §4.1 / §7:**

| Member | Role | Use cases owned | Backup for |
|---|---|---|---|
| Ziyad Alhajri | Team lead, backend and database lead | UC2 Search, UC9 Courts/pricing, UC10 Schedule/reports | Abdulla |
| Abdulla Madan | Security and DevOps lead | UC3 Book, UC4 Invite/split, UC5 Cancel, UC6 Waitlist | Hussain |
| Hussain Humood | Frontend and QA lead | UC1 Auth, UC7 Notifications/WhatsApp, UC8 Reviews, UC11 Admin | Ziyad |

**COSC 412 (DB), per Proposal §6.1:**

| Area | Owner | Supporting |
|---|---|---|
| Data modeling, schema diagram, indexing | Abdulla | Ziyad |
| Mock data and seeding | Abdulla | Hussain |
| FastAPI REST API and PyMongo integration | Ziyad | Abdulla |
| Transactions and concurrency testing (k6) | Ziyad | Hussain |
| Authentication, RBAC, input validation | Hussain | Ziyad |
| Backup, recovery, audit logging | Hussain | Abdulla |
| React frontend | All three | |
| Reports, README, poster | All (Abdulla compiles) | |

## Working agreements (from the SRS)

- Agile Scrum, one-week sprints from Week 6 to Week 14
- Feature branches, PR review within 24h, at least 1 approval, CI must pass before merging
- GitHub Projects board, with each task tagged by use case ID
- **Definition of done:** reviewed by another member, CI passes, works in the preview deployment, passes the accessibility check
- Conventional commits, semantic version tags (v0.1 at prototype, v1.0 at final), CHANGELOG
- Commits: all made under Abdulla's account; each commit's owner (whose assigned work it is, including Abdulla's backup work for Ziyad and Hussain) is recorded by commit hash in [commit-ownership.md](commit-ownership.md) (see [spec/14-team-workflow.md](../spec/14-team-workflow.md))
- Communication: WhatsApp (reply within 12h on working days), Microsoft Teams meetings with minutes, Figma team file, shared OneDrive
