# COSC 412 Progress Report 2: items for the team before submission

These are not in the PDF. Clear them before 19 Nov.

1. [[TODO-TEAM: if a restore drill is run on the production server before 19 Nov, add its date and timings to Section 6 and the "Still open" line in 8.4 of `index.html`; otherwise leave the text as it is.]]
2. [[TODO-TEAM: confirm the pull-request review statement in Section 9. It says Report 1 claimed every PR was reviewed by a second member, that none of the 5 merged PRs has a recorded GitHub review, that CI gated merges, and that each PR will now need one approving review. If reviews did happen in person, say so instead. Then have a teammate leave a real approving review on the next PR, or turn on branch protection, so the "will now need" sentence is true.]]
3. Done: the re-run numbers from 94f39f2 (16 Nov) are in the report; no tbd-metric spans remain.
4. [[TODO-TEAM: fill in the section owners below, then replace the "§ …" placeholders in the "Sections" column of Table 9 in `index.html` (for example "§3, §5") and rebuild.]]
5. [[TODO-TEAM: confirm whether production sets `BACKUP_PASSPHRASE`. The compose default is empty, so archives are unencrypted unless it is set. Section 6 and Table 7 currently say the production setting is "still being confirmed". If it is set, change that to "set in production"; if not, set it on the server and then update the text.]]

| Section | Owner (wrote it / ran its evidence) |
|---|---|
| 1–2 Progress, architecture | [[TODO-TEAM]] |
| 3 Endpoints | [[TODO-TEAM]] |
| 4 Auth and RBAC (RBAC matrix run) | [[TODO-TEAM]] |
| 5 Transactions and concurrency (`concurrency.py` run) | [[TODO-TEAM]] |
| 6 Backup and recovery (15 Nov drill) | [[TODO-TEAM]] |
| 7 Validation and checklist (`injection.py` run) | [[TODO-TEAM]] |
| 8 Critical analysis | [[TODO-TEAM]] |
| 9 Team; compiling the report | [[TODO-TEAM]] |
