# Commit Ownership Log

Every commit is made under Abdulla's account. This log records **who each commit belongs to** (the member whose assigned work it is), following the ownership table in [spec/14-team-workflow.md](../spec/14-team-workflow.md). Each commit also carries an `Owner:` trailer.

Kinds: **owned** = the owner's assigned work · **backup** = Abdulla's backup work in a teammate's area · **shared** = groundwork (spec, scaffold, CI, deploy, release).

A row is added in the same commit it describes, so the hash column is filled in by the following commit. To list all commits with their owners at any time:

```
git log --reverse --format="%h  %ad  %(trailers:key=Owner,valueonly,separator=)  %s" --date=short
```

| Date | Commit | Subject | Owner | Kind | Area / UC |
|---|---|---|---|---|---|
| 2026-11-08 | `d76f1e4` | docs: add project docs, course requirements and rubrics | Abdulla | shared | Docs |
| 2026-11-08 | `22a1508` | Add PadelHub design handoff (reference only) | Abdulla | shared | Design |
| 2026-11-08 | `aa39fa7` | docs(spec): add build spec and team workflow | Abdulla | shared | Spec |
| 2026-11-08 | _next_ | docs: switch to single-identity commits with an ownership log | Abdulla | shared | Spec |

## Totals by owner

Update when reports are written (or generate from the trailers).

| Owner | Owned | Backup | Shared |
|---|---|---|---|
| Abdulla | — | — | 4 |
| Ziyad | — | — | — |
| Hussain | — | — | — |
