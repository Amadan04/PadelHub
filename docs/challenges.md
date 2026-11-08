# Challenges Log

Running log of problems hit while building PadelHub and how they were solved. Graded in COSC 485 (B1, challenge analysis) and useful for the COSC 412 reports.

| Date | Area | Challenge | Analysis | Solution |
|---|---|---|---|---|
| 2026-11-08 | Tooling | TypeScript 7 (native port) is the latest release, but typescript-eslint only supports TS < 6.1 | Linting is part of CI and NFR09; a TS version the linter can't parse would break the pipeline | Pinned TypeScript 5.9 until the lint tooling catches up |
| 2026-11-08 | 3D | React Three Fiber v9 and drei v10 require React 19; the submitted stack is React 18 | Upgrading React mid-project would touch every library | Pinned R3F 8.18 + drei 9.122 + three 0.173, the last versions built for React 18 |
| 2026-11-08 | Database | MongoDB transactions need a replica set; a plain local `mongod` can't run them | The booking transaction (T1) is the core of the double-booking story | Docker Compose runs a single-node replica set that initialises itself in its healthcheck; CI does the same |
| 2026-11-08 | Database | MongoDB rejects `$jsonSchema` objects with an empty `required` array | Generated validators for optional sub-documents produced `required: []` | Only emit `required` when non-empty |
| 2026-11-08 | Tooling | Git on Windows converts line endings to CRLF, which breaks shell scripts inside Linux containers | Dockerfile CMD and backup scripts run in Linux | `.gitattributes` forces LF for all text files (design handoff kept byte-for-byte) |
