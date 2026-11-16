# COSC 485: Web Engineering: Project Requirements

Source: `../course-briefs/COSC485_001_Fall2026_FinalProject_V2.docx` (instructor's guideline) and the Canvas assignment page. Project = **30% of the course**. Each of the four deliverables = **25% of the project mark**.

> The Canvas course also holds older `COSC484_Fall-2025_Final Project*.pdf` files. These are **not** the current brief. The V2 `.docx` above is.

## Objective

A complete web application solution plus a project document, poster and live demo. The practical work covers frontend + backend, authentication and authorization, and database integration. The documentation and presentation focus on:
- justifying design decisions and technology choices
- clear analysis of functional and non-functional requirements
- target audience, user stories, development challenges
- design prototypes and architecture decisions
- reflection on the development process, testing strategy and outcomes

## Course learning outcomes assessed

- **A2:** Use industry-standard technologies to test and engineer websites and web apps.
- **B1:** Solve common challenges in web application development.
- **B2:** Critically analyze real-world user requirements and translate them into technical specifications.
- **B3:** Communicate web engineering concepts to technical and non-technical audiences.
- **C1:** Collaborate effectively in teams.

## Timeline

| Week | Deliverable | Marks |
|---|---|---|
| 6 | Project Proposal & SRS (Progress Report 1) | 25% ✅ submitted 24 Oct |
| 8 | **UI/UX Design & Interactive Prototype (Progress Report 2)** | 25% ✅ submitted on Canvas (no copy kept in the repo) |
| 13–14 | Final Report & Code Submission | 25% |
| 13–14 | Demo & Poster Presentation | 25% |

Late policy (from the Canvas page): −10% if late, −10% for each further day, max 30% after 7 days.

## 1. Project Proposal & SRS ✅ submitted

One PDF per team, with all names and IDs on the cover. It needed: a novel real-world problem, objectives, scope, deliverables · users, roles, use cases or stories, FRs and NFRs · anticipated challenges · collaboration plan (channels, meetings, tools, timeline) · tech stack, architecture diagram, deployment plan · testing, security (authn, authz, input validation) and maintenance plan · individual task allocation + a shared Git repo.

## 2. Project Prototype (Progress Report 2): submitted, Week 8

- [ ] **Interactive prototype in Figma** that covers the user requirements and follows UI/UX principles and industry standards
  - Must show the major pages: **home, login/registration, core feature pages, profile**, plus wireframes and the navigation flow
- [ ] **Coded front-end skeleton** of the main pages in the chosen framework (React), **committed to the shared repo**
- [ ] **Test the prototype with at least 3 users + an accessibility checker**; record the findings and the changes made
- [ ] **Short walkthrough** explaining design decisions and chosen technologies

The SRS also promises: SUS questionnaire (target ≥ 70), a task-based test (find and book in ≤ 2 min), and tag `v0.1` at the prototype.

> We have a ready design from Claude Design. The brief explicitly says **Figma**, and the rubric grades "uses Figma tools effectively". Make sure the submission includes Figma, or confirm with the instructor that another tool is acceptable.

## 3. Final Report & Code Submission ⏳ Weeks 13–14

Submit:
- [ ] Final comprehensive report **including the previous progress reports**
- [ ] Code as a **zip named with the group number** + the **Git repository link**
- [ ] **Deployed app with a public URL**
- [ ] **Automated tests**, implemented security measures, **README** (setup + maintenance)

The report must cover:
1. **Documentation quality:** objectives, scope, deliverables; key findings, challenges, solutions
2. **User requirement analysis and traceability:** requirements → detailed technical specs; **trace each requirement to the feature that implements it** (see [../03-requirements.md](../03-requirements.md))
3. **Challenge analysis:** challenges faced, analysis, how they were solved
4. **Technical design and testing documentation:** architecture, stack, key decisions with justification; testing strategy, tools and results (unit/E2E)
5. **Quality audit and standards compliance:** **W3C validators, Lighthouse, WAVE/axe, cross-browser** checks; results + improvements made

## 4. Demo & Poster Presentation ⏳ Weeks 13–14

- [ ] **One-page poster** + **live demo** of the deployed app at the college/university poster session
- [ ] **Poster design and content:** visually appealing and logically structured; problem → methodology → solution → outcomes
- [ ] **Communication:** explain the problem, users and value to technical and non-technical visitors, and answer questions
- [ ] **Implementation, testing, deployment:** working deployed app, industry-standard tech, Git. Show evidence: unit/E2E tests (Jest, Cypress, Playwright), Lighthouse reports, W3C validation, accessibility checks (WAVE/axe)
- [ ] **Challenges:** present them and how they were resolved
- [ ] **Technologies, design decisions, process:** why these choices; how the app was developed, version-controlled, deployed and will be maintained
- [ ] **Team and individual ownership:** balanced participation; **each member demos their own feature and answers technical questions about it**

## Evaluation notes

Clarity, professionalism and logical flow in the document, poster and demo. Comprehensive but concise. Align with the criteria. Rubrics: [rubrics.md](rubrics.md).
