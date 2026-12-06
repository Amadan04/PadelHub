# Database demo (COSC 412)

Scripts used in the live database demo. Run them against the **local** Docker stack only (README section 4), after `setup-db` and `seed --reset`. Each script's header has the exact command.

| Script | What it shows |
|---|---|
| `mongosh-demo.js` | mongosh helpers that print and run real queries: read the booking the API just created, an insert the strict `$jsonSchema` validator refuses, `explain()` of the availability query and of club search, and the stored double-booking index |
| `crud_delete_review.py` | Delete through the API: a player deletes their own review, and the review and the club's rating counters change in one transaction (database state printed before and after) |
| `race_retries.py` | Transaction counters (started, committed, aborted) for 50 players booking one slot, and for 8 players booking 8 different slots at once |
| `ui_version_conflict.mjs` | Two manager windows edit the same club settings; the second save gets the version-conflict message (needs `pnpm dev`) |
| `backup_restore_drill.sh` | Encrypted backup, drop the `reviews` collection, restore it alone, then counts, indexes, validator and integrity checked |
| `compose.demo.yml` | Compose override used for the demo (see its header) |
