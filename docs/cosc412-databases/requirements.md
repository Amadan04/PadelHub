# COSC 412: Implementation of Database Systems: Project Requirements

Source: `../course-briefs/COSC412_Fall-2026_Final_Project.pdf` (instructor's guideline) and the Canvas assignment pages. Project = **15% of the course**.

## Objective

A team project focused on **back-end database implementation**, with emphasis on **NoSQL** (MongoDB recommended; any NoSQL or a SQL+NoSQL hybrid is allowed). A complete working application with database integration is expected, but **assessment focuses on database design, implementation, security, reliability and integration**. Covers NoSQL design, data modeling, CRUD, role-based access control (RBAC) and data security.

## Course learning outcomes assessed

- **A2:** Apply advanced database management knowledge to real-world scenarios: concurrency control, distributed databases, data warehousing, database security, recovery.
- **B1:** Critically analyze and evaluate real-world problems related to DBMSs.
- **C1:** Work effectively as a member/leader of a team on an advanced database project.

## Deliverables and marks

| Deliverable | Canvas assignment | Due (Bahrain) | Marks | Project weight | Course |
|---|---|---|---|---|---|
| Project Proposal | 01/02/03-Project Proposal | 11 Oct ✅ | 15 | 20% | 3% |
| Progress Report 1: Schema & Data Modeling | 04-Progress_Report-1 | 27 Oct ✅ | 15 | 20% | 3% |
| **Progress Report 2: Integration & Security Plan** | 07-Progress_Report-2 | **19 Nov, 23:59** | 15 | 20% | 3% |
| Poster/Presentation + Demo | 13-ProjectPoster | 1 Dec, 23:59 | 15 | 20% | 3% |
| Final Report (+ code, README) | 10-FinalReport | 6 Dec, 23:59 | 15 | 20% | 3% |

All submissions are file uploads on Canvas.

## 1. Project Proposal ✅ submitted

Team names/IDs and title · problem, users, scope, objectives · main collections, fields, relationships, embedded vs referenced · planned CRUD, DB/API integration, indexing, key DB functions · RBAC, authentication, input validation, concurrency/transactions, backup/recovery · task division and milestones.

## 2. Progress Report 1: Schema & Data Modeling ✅ submitted

Complete MongoDB data model · ER-style/schema diagram + justification of the NoSQL design · indexing + sharding plan (conceptual) · mock data (**10–15 records per collection**) via queries or Compass, with CRUD query structure shown · report of 4–5 pages: modeling rationale, indexing, concurrency assumptions, recovery at schema level. Outputs: report + Compass/Atlas screenshots, JSON or `.js` insertion scripts, schema diagram.

## 3. Progress Report 2: Database Integration & Security Plan ⏳ due 19 Nov

**Objective:** connect the DB to the app/API layer and enforce security and reliability.

Required (the brief says Node.js/Express; we use FastAPI, see the alignment doc):
- [ ] MongoDB connection + **CRUD operations through the project API** (CRUD endpoints integrated with the API)
- [ ] **Authentication middleware + RBAC** (admin/user privileges), defined **and tested**
- [ ] **Transaction safety / concurrency handling** demonstrated: **simulate simultaneous updates** and describe conflict handling
- [ ] **Backup & recovery strategy**, planned and documented (mongodump/mongorestore, snapshots or Atlas backup), with a **backup/restore script or Atlas snapshot demo**
- [ ] **Data validation and input sanitization** to prevent injection attacks
- [ ] **Security checklist** (input validation, encryption, access control)
- [ ] Follow industry best practices

Report: **5–6 pages** with:
- [ ] Architecture diagram
- [ ] API endpoints that access MongoDB
- [ ] Security plan
- [ ] Concurrency and recovery considerations
- [ ] Testing screenshots

Expected output: a working API connected to MongoDB, the report, and screenshots of tested operations.

Promised in our own submitted docs for PR2: the full endpoint list (clubs, courts, wallet, waitlist, reviews, admin), k6 results for 50 concurrent bookings, and a restore drill (restoring a dropped collection).

## 4. Final Report ⏳ due 6 Dec

A comprehensive report **including the previous progress reports**, covering: problem and requirements, database design, implementation, indexing, security/RBAC, transactions/concurrency, backup/recovery, testing and results, challenges/analysis, team contributions, conclusion.

- [ ] Professional formatting: headings, spacing, headers/footers, page numbers, references, **table of contents**
- [ ] **README:** step-by-step installation and run guide for the whole project (DB, API/backend, any interface used), with download links and **the version of every major tool**
- [ ] **Code files:** all source code, DB scripts/files, API/backend code, interface code
- [ ] Code submitted as a **zip named with the group number**

## 5. Poster/Presentation + Demo ⏳ due 1 Dec

- [ ] Poster presented at the **College Project Event** (date and extra requirements to be announced). If no event is held: **PowerPoint slides presented in class**.
- [ ] Demonstrate the DB architecture, app/DB integration, security, concurrency and recovery testing
- [ ] **Every member presents and explains their own contribution**

## Example RBAC from the brief (guidance only)

Library system: Librarian (full access) · Assistant (limited collections, can update only certain fields) · Member (read-only books, can add reviews, own data only). Each team defines roles that fit its own project.

## Evaluation notes

Clarity, professionalism and logical flow in the document and presentation. Cover every component while staying concise and relevant. Align the work with the criteria. Rubrics: [rubrics.md](rubrics.md).
