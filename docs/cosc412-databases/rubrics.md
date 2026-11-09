# COSC 412: Rubrics

Source: `../course-briefs/COSC412_Fall-2026_Final_Project.pdf`, Section 4. Every deliverable has **three criteria, each worth 33.3%**, scored 1–5. The descriptions below are the **5-point** level, followed by what drops the score.

## A. Project Proposal ✅

| Criterion | CLO | 5 points |
|---|---|---|
| Problem Definition and Proposed Database Design | B1 | Clearly defines a relevant real-world problem, objectives, scope, users, and a well-planned DB design including collections, relationships and key data requirements |
| Planned Database Implementation, Security and Reliability | A2 | Clear, feasible plan for CRUD, indexing, DB/API integration, RBAC/security, concurrency or transactions, and backup/recovery |
| Teamwork Plan and Milestones | C1 | Responsibilities clearly divided, realistic milestones, collaboration and progress tracking well planned |

## B. Progress Report 1: Schema & Data Modeling ✅

| Criterion | CLO | 5 points |
|---|---|---|
| Application of Advanced Database Concepts | A2 | Schema shows a strong grasp of advanced concepts: NoSQL modeling, indexing, distributed data design, concurrency and recovery |
| Analytical Evaluation of Real-World Data Problems | B1 | Problem analysis clearly connects data requirements with the schema, reflecting real-world challenges such as scalability or transaction consistency |
| Team Collaboration & Documentation | C1 | Team clearly divides modeling tasks; report is organized, professional and properly referenced |

## C. Progress Report 2: Integration & Security Plan ⏳ 19 Nov

| Criterion | CLO | 5 points | 4 | 3 | 2 | 1 |
|---|---|---|---|---|---|---|
| Database Integration and Advanced Implementation | A2 | **Functional CRUD integration, transaction handling**, and advanced techniques (**security, concurrency, backup/recovery**) | Mostly functional, minor gaps | Partially functional; some advanced aspects missing | Minimal/incomplete | Missing/non-functional |
| Critical Analysis of System Reliability and Security | B1 | **Critically evaluates** transaction management, concurrency and data protection; **justifies design decisions** | Sound, minor omissions | Adequate, limited depth | Superficial | None |
| Team Collaboration and Reporting Quality | C1 | Team coordination evident in **code integration, security testing and report presentation** | Good | Uneven participation | Minimal | None |

## D. Final Report ⏳ 6 Dec

| Criterion | CLO | 5 points | Lower levels |
|---|---|---|---|
| Application of Advanced Database Management | A2 | Thoroughly explains schema, transactions, indexing, security, concurrency and recovery. **Complete README and functional code.** | 4: minor gaps in README or code · 3: basic, README not fully aligned with the code · 2: code incomplete · 1: largely non-functional |
| Critical Evaluation and Problem Analysis | B1 | Challenges in **scalability, concurrency and security** deeply analyzed and well justified with solutions | 4: minor depth issues · 3: lacks depth · 2: superficial · 1: none |
| Team Contribution and Documentation Quality | C1 | Clear team contribution, polished structure, consistent formatting | 4: minor gaps · 3: moderate · 2: uneven · 1: none |

## E. Poster/Presentation + Demo ⏳ 1 Dec

| Criterion | CLO | 5 points | Lower levels |
|---|---|---|---|
| Demonstration of Advanced Database Knowledge | A2 | Effectively demos **CRUD, transactions/concurrency, security, backup/recovery** and overall DB functionality with strong technical confidence | 4: few gaps · 3: basic · 2: weak · 1: no demo |
| Analytical Depth and Reflection on DB Challenges | B1 | Clearly analyzes challenges (concurrency, scaling, security) and presents insights and solutions | 4: lacks some detail · 3: superficial · 2: unclear · 1: none |
| Team Collaboration and Presentation Delivery | C1 | Coordinated effort, **balanced speaking roles**, professional delivery | 4: minor lapses · 3: uneven · 2: minimal · 1: none |

## The pattern

Each deliverable is marked on the same three things, so cover all three every time:
1. **Show it works** (A2): transactions, concurrency, security and recovery, demonstrated and not just described
2. **Justify and critique** (B1): why each choice, its trade-offs, real-world limits
3. **Show the team** (C1): who did what, visible in commits, PRs and the report
