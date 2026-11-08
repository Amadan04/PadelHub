# COSC 485: Rubrics

Source: `brief/COSC485_001_Fall2026_FinalProject_V2.docx`, "Rubric for Assessment". Every deliverable has **four criteria, each worth 25%**, scored 1–5.

## A. Project Proposal (Progress Report 1) ✅

| Criterion | CLO | 5 | 4 | 3 | 2 | 1 |
|---|---|---|---|---|---|---|
| Problem Statement & Objectives Clarity | B1 | Novel, well-explained problem with a clear statement and objectives | Clear, minor gaps | Statement or objectives missing | Unclear, missing, or **a copy of an existing product** | Repeated many times / not a real problem |
| Web Engineering / SRS | B2 | Detailed proposal with a web engineering solution for technical and non-technical audiences | Most techniques, minor gaps | Missing some elements | Lacks web engineering requirements | Key practices missing |
| Documentation and Communication Quality | B3 | Comprehensive, well-structured, professional for both audiences | Most elements | Missing some detail | Incomplete/inconsistent | Disorganized |
| Team Planning and Collaboration | C1 | Roles clearly defined, effective collaboration, well-documented plan | Minor lapses | Lacks structure | Minimal | None |

## B. Project Prototype (Progress Report 2) ⚠️ Week 8

| Criterion | CLO | 5 | 4 | 3 | 2 | 1 |
|---|---|---|---|---|---|---|
| Requirements Coverage | B2 | **All FRs and NFRs** effectively translated into the prototype | Most, minor omissions | About half | Few | Not reflected |
| Design Principles & Industry Standards | A2 | Fully follows modern web/UI design standards and **uses Figma tools effectively** | Minor inconsistencies | Basic standards | Few standards | Non-compliant / poor use of tools |
| Interactivity and User Flow | B1 | Highly interactive, user-friendly, visually consistent, strong UX | Minor UX flaws | Basic interactivity | Limited / inconsistent | Non-interactive |
| Team Collaboration & Contribution | C1 | Strong teamwork, clear roles, balanced contribution | Minor gaps | Partial / unclear roles | Minimal | None |

## C. Final Report and Code Submission ⏳

| Criterion | CLO | 5 | 4 | 3 | 2 | 1 |
|---|---|---|---|---|---|---|
| Documentation Quality | B3 | Comprehensive, professional, detailed | Minor gaps | Missing some elements | Incomplete | Key elements missing |
| Challenge Analysis | B1 | Challenges thoroughly identified, analysed, explained, with insightful solutions | Minor gaps | Lacks depth | Superficial | Not identified |
| User Requirement Analysis | B2 | Requirements analysed thoroughly and translated into detailed, relevant technical specs | Minor gaps | Noticeable gaps | Superficial | Not addressed |
| Technical Design & Testing Documentation | A2 | Architecture, tech choices and design decisions clearly justified; testing strategy, tools and **results** thoroughly documented | Minor gaps in justification or evidence | Lacks justification or evidence | Superficial | Not documented |

## D. Demo and Poster Presentation ⏳

| Criterion | CLO | 5 | 4 | 3 | 2 | 1 |
|---|---|---|---|---|---|---|
| Implementation, Testing and Deployment | A2 | **Fully working, deployed** app; industry-standard tech; **comprehensive testing evidence** (automated tests, performance, validation, accessibility); well-maintained version control | Minor gaps in coverage, deployment or VCS | Mostly works; basic evidence | Partially works; minimal testing | Not working; no testing |
| Poster Design and Content Delivery | B3 | Engaging and concise; visually appealing, well-structured poster summarizing findings, method, outcomes; clear to both audiences | Minor lapses | Lacks impact; poster lacks appeal | Unclear; cluttered | Disorganized; no poster |
| Challenge Explanation | B1 | Challenges and resolutions clear, thorough, insightful | Minor gaps | Lacks depth | Superficial | Not presented |
| Team/Individual Contribution | C1 | Strong team/individual contributions and collaboration | Minor lapses | Inconsistent | Minimal | None |

## The pattern

- **B1, challenges**, is graded in three of the four deliverables. Keep a running challenges log as you build (`srs-requirements-traceability.md` lists C1–C8 as a starting point).
- **A2** rewards *evidence*: save Lighthouse, axe/WAVE, W3C, Playwright and k6 outputs as you go, e.g. in `docs/evidence/`.
- **B2** rewards traceability: fill in the "Implemented in / Tested by" columns in `srs-requirements-traceability.md`.
