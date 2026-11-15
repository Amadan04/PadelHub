# 13 · Open Questions and Risks

Everything needed to start building is decided ([00](00-decisions.md)). These items don't block P0–P2 but need an answer before the phase noted.

## Questions for you

| # | Question | Needed by | Default if no answer |
|---|---|---|---|
| Q1 | **Team buy-in.** Do Ziyad and Hussain agree to D1 (simulated card payments), D4 (manager-set slot grid) and D7 (review per player)? | Before 412 PR2 (19 Nov) | Proceed; explain in PR2 |
| Q2 | **Figma.** 485 PR2 brief and rubric explicitly ask for an interactive Figma prototype. This design is HTML from Claude Design. Has the instructor accepted it, or should key screens be rebuilt/imported into Figma? | 485 PR2 (not posted yet) | Ask the instructor; worst case import screenshots + flows into Figma |
| Q3 | **Instructor OK with simulated payments** given the SRS said "no online payments"? | 485 final | Present as a scope extension with a clear "simulated, no real money" label |
| Q4 | **Domain / URLs.** The share message in the design uses `padelhub.bh/b/CODE`. Real host = the self-hosted domain (Q9) | P5 | The domain in `APP_BASE_URL` |
| Q5 | **Email sender.** Which Gmail account sends emails (app password needed)? | P1 | Resolved: production sends through a Brevo SMTP relay (sender verified in Brevo; values only in `deploy/.env`) |
| Q6 | **Club photos.** Real photos of the 5 clubs (with permission) or placeholders? | P8 | Striped placeholders + generic padel photos (licence-free) |
| Q7 | **Atlas tier.** Free M0 has no snapshots/PITR; the backup story then relies on `mongodump`. OK? | P1 | Superseded by T17: production is self-hosted with hourly `mongodump` |
| Q8 | **Arabic.** Any need for an Arabic UI before the demo? | — | No (out of scope); RTL-safe CSS only |
| Q9 | **Server and domain for self-hosting (T17).** The stack is ready and tested locally over HTTPS (`Dockerfile`, `deploy/compose.yaml`, README "Self-hosting"). Needed: a Linux server with Docker and a public IP (2 GB RAM), a domain or subdomain pointed at it, ports 80/443 open, and the Gmail app password for `deploy/.env`. Also the first push so CI runs on GitHub | Before the 412 PR2 demo | Resolved 11 Nov: live at https://padelhub.devziyad.top on Ziyad's server behind a Cloudflare Tunnel (no open ports), Brevo SMTP, auto-deploy via a self-hosted runner (P-31) |
| Q10 | **Manager rules made during P6** (P-13 to P-17 in 00-decisions): no-show flags count every accepted player; Undo is allowed until auto-complete; CSV name per week vs range; occupancy counts no-shows as booked; a club cancel needs a reason. Does Ziyad agree? | Before the 485 demo | Keep as built |
| Q11 | **Usability sessions (NFR06).** The protocol, SUS form and results sheet are in `docs/evidence/usability/`. Running 3+ sessions with outside participants needs people and time. Who runs them, and when? | Before the 485 final report | Hussain runs 3 sessions in the P8 week; the P8 usability item stays open until `results.md` is filled in |
| Q12 | **Lighthouse mobile performance.** `/play` and `/login` score 87 and the 3D pages (`/`, club) about 50 under Lighthouse's simulated slow phone, because of WebGL on a software GPU and a client-rendered LCP (see `docs/evidence/lighthouse.md`). Accept the documented gap, or trade 3D for the poster on mobile Lighthouse runs (or add prerendering)? | Before the 485 final report | Accept and document. The 3D is a core part of the design |

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Deadline crunch: 412 PR2 in 11 days needs backend + evidence | High | Backend first (P1); P3 3D time-boxed; mock data for UI while backend lands |
| 3D vs Lighthouse ≥ 90 mobile | Medium | Poster LCP, lazy chunk, budgets in CI; fall back to poster on low-end devices |
| WebGL contexts / memory on phones | Medium | One Canvas per page, dispose, demand frameloop, visibility pause |
| Self-hosted server down during grading or the demo | Medium (demo) | Containers restart automatically; UptimeRobot alert; open the site before demos; the local trial stack is a fallback |
| Transactions need a replica set locally | Low | Docker single-node replica set; CI service container |
| Gmail SMTP limits / spam folder | Low | After-commit sending, failures logged; in-app always works |
| Scope size (13 screens + 8 new) for one builder | High | Strict phase order, MoSCoW: Should items (invite search by email for non-users, special days prices, report deltas, photoreal 3D) can slip to P8 |
| Owners must explain code they didn't write (demos, Q&A) | Medium | Owner reviews and approves every PR in their area; each owner rehearses their demo segment |
