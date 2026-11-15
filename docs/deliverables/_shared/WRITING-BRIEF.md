# Brief for every deliverable writer

You are writing a graded university submission for PadelHub, a padel court booking web app built by a team of three:
- Abdulla Madan, S2400025
- Ziyad Alhajri, F2300078
- Hussain Humood, F2300100

The term is Fall 2026, Section 1, at the American University of Bahrain (College of Engineering and Computing). The live app is at https://padelhub.devziyad.top. The repo is github.com/Amadan04/PadelHub, and it is private, so graders get access or the zip.

The goal is **full marks**. Every rubric criterion should be met at its 5-point level, with the evidence visible on the page.

## Read first
1. The brief (the instructor's own words, the authority):
   - `docs/course-briefs/COSC412_Fall-2026_Final_Project.pdf`. Read it with pypdf and `PYTHONIOENCODING=utf-8`.
   - `docs/course-briefs/COSC485_001_Fall2026_FinalProject_V2.docx`
2. Our summaries of each brief: `docs/cosc412-databases/requirements.md` + `rubrics.md`, and `docs/cosc485-web-engineering/requirements.md` + `rubrics.md`.
3. `docs/deliverables/_shared/FACTS.md`. This is the verified facts sheet: versions, collections, indexes, endpoints, RBAC, transactions, security, backup, testing, traceability, changes since the proposals, challenges, team contributions, and gaps.
4. `docs/deliverables/_shared/EVIDENCE.md`. This is the manifest of real evidence from 15 Nov 2026: screenshots in `_shared/screenshots/`, rendered terminal outputs and raw data in `_shared/evidence/`, and the key numbers.
5. Diagrams: `docs/deliverables/_shared/diagrams/*.svg` and `*.png`.
6. Earlier submissions, to stay consistent with them and to build on them:
   - `docs/cosc412-databases/submitted/*.pdf`
   - `docs/cosc485-web-engineering/submitted/*.pdf`
7. Project docs as needed: `docs/03-requirements.md` (with traceability), `docs/04-database-design.md`, `docs/challenges.md`, `spec/00-decisions.md`, `spec/*`, `README.md`, `docs/commit-ownership.md`.

## Truthfulness (non-negotiable)
- Every number, file name, endpoint and claim must come from FACTS.md, EVIDENCE.md or the code. Never invent results, participants, quotes, dates or meetings.
- Some things are not done yet. Two examples:
  - usability sessions with real participants
  - a restore drill on the production server

  For each one, do not pretend. Either leave it out, or mark it clearly as `[[TODO-TEAM: …]]`, so the team can fill it in or remove it before submitting. List every TODO-TEAM in your final reply.
- Where we changed something from what the proposals promised, say what changed and why, using the decision log. The rubric rewards this kind of honest critical analysis (B1).
- Some numbers may improve after the app fixes now in progress, such as Lighthouse performance and the axe/W3C issues listed in EVIDENCE.md "Problems found". Put those numbers in one clearly marked place, such as a single results table, and wrap each one in `<span class="tbd-metric">…</span>`. Use the current values for now; they will be updated later.

## Team contribution
The C1 criterion is graded in every deliverable. Use FACTS.md "Team contributions" and `docs/commit-ownership.md`:
- Present each member's own features, areas and commit counts.
- All commits are authored by Abdulla under the repo rule. Ownership is recorded in `docs/commit-ownership.md`, so say that briefly where it matters.
- Where Abdulla did "backup" work in someone else's area, describe it factually and without blame.

## Format and build
- Write each report as one HTML file, `docs/deliverables/<your-folder>/index.html`. Link `../_shared/report.css`, and add a small `<style>` for your own extras.
- Reference images by relative path (`../_shared/screenshots/…`, `../_shared/evidence/…png`, `../_shared/diagrams/…png`). Crop or arrange them so they are readable at print size.
- Build the PDF from the repo root:
  ```
  node docs/deliverables/_shared/build-pdf.mjs docs/deliverables/<folder>/index.html docs/deliverables/<folder>/<File-Name>.pdf "COSC 4xx · <Deliverable> · PadelHub"
  ```
  This gives A4 pages with a running footer and "Page X of Y".
- The first section is a cover with the class `cover`. It holds:
  - the university and college
  - the course code and name
  - the deliverable name
  - the project title "PadelHub" and subtitle
  - the team members with IDs
  - "Fall 2026 · Section 1"
  - the submission date
- Next comes a table of contents. The 412 brief requires one for the final report, and it is good practice everywhere. The TOC must show page numbers: render the PDF once, read the page of each heading with pypdf, write the numbers into the TOC, and build again.
- Check every page by rendering it to PNG (for example `pdftoppm`, if it isn't available, or Playwright screenshots of the HTML at A4 width) and LOOK at it:
  - no overflow, cut-off tables or orphan headings
  - no images too small to read
  - no blank pages
- Page limits are hard requirements wherever the brief gives one; count the body pages, excluding the cover and TOC.
- Writing style:
  - plain, precise and professional, in British or American English consistently
  - short paragraphs and tables, with figures that carry the evidence
  - caption and number every figure, and refer to each one in the text
  - include a short references list where we cite standards or docs (MongoDB manual, OWASP, WCAG, etc.)
- Don't mention Claude or AI agents in the deliverables.

## Repo rules
- Write only inside your own folder `docs/deliverables/<your-folder>/`. Never edit `_shared/` files, app code, `docs/course-briefs/` or `docs/*/submitted/`.
- Don't commit or push; the parent session does that.
- Need a screenshot that doesn't exist yet? You may take it yourself against the local app, but only:
  - Start the local stack per `docs/getting-started.md`, use the seeded demo accounts, and stop what you started afterwards.
  - Never log in on the deployed site.
  - Never kill processes you didn't start.
  - Put new screenshots in your own folder.

## Your final reply
- the output paths
- the page count
- a rubric self-check: each criterion → where it's met, with section and page
- every TODO-TEAM
- every tbd-metric
