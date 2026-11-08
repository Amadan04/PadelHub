# Challenges Log

Running log of problems hit while building PadelHub and how they were solved. Graded in COSC 485 (B1, challenge analysis) and useful for the COSC 412 reports.

| Date | Area | Challenge | Analysis | Solution |
|---|---|---|---|---|
| 2026-11-08 | Tooling | TypeScript 7 (native port) is the latest release, but typescript-eslint only supports TS < 6.1 | Linting is part of CI and NFR09; a TS version the linter can't parse would break the pipeline | Pinned TypeScript 5.9 until the lint tooling catches up |
| 2026-11-08 | 3D | React Three Fiber v9 and drei v10 require React 19; the submitted stack is React 18 | Upgrading React mid-project would touch every library | Pinned R3F 8.18 + drei 9.122 + three 0.173, the last versions built for React 18 |
| 2026-11-08 | Database | MongoDB transactions need a replica set; a plain local `mongod` can't run them | The booking transaction (T1) is the core of the double-booking story | Docker Compose runs a single-node replica set that initialises itself in its healthcheck; CI does the same |
| 2026-11-08 | Database | MongoDB rejects `$jsonSchema` objects with an empty `required` array | Generated validators for optional sub-documents produced `required: []` | Only emit `required` when non-empty |
| 2026-11-08 | Tooling | Git on Windows converts line endings to CRLF, which breaks shell scripts inside Linux containers | Dockerfile CMD and backup scripts run in Linux | `.gitattributes` forces LF for all text files (design handoff kept byte-for-byte) |
| 2026-11-08 | Security | The rate limiter keyed on the first `X-Forwarded-For` entry, which the client controls: a fake header bypassed the login limit (found in the P1 self-review) | Behind Vercel and Render the header is needed, but only the entries our proxies append can be trusted | `client_ip` reads the entry `TRUSTED_PROXY_HOPS` from the right (2 in production, 0 locally); unit tests cover spoofing (P-03) |
| 2026-11-08 | Testing | k6 race and load runs come from a single IP, so the per-IP booking limit (10/min) answered 429 before the DB guard was exercised | The race test must prove the unique index, not the rate limiter | `RATE_LIMIT_ENABLED=false` for k6 runs only, and a `load-fixture` command that mints 50 users with tokens directly (no 50 logins) |
| 2026-11-08 | Backups | Dumping and restoring on Windows without MongoDB tools or `age` installed | The drill must be repeatable by every teammate | `backup.sh` / `restore.sh` fall back to the tools inside the compose `mongo` container and accept an `AGE` command (age in a tiny Alpine image) |
| 2026-11-08 | Data | The design shows 212 reviews for Saar; seeding that many fake reviews would need ~50 fake games per club, and a rating without reviews breaks the "rating = visible reviews" invariant | Integrity checks run in the restore drill | Seed real reviews (3–10 per club) with averages close to the design (P-04) |
