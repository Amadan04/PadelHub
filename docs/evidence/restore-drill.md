# Restore drill (COSC 412, recovery)

Proves that a backup can be turned back into a working database and that no money went missing on the way.
Run before 412 PR2 and again before the final submission. Screenshots of the terminal go in this folder.

## How to run it

```bash
docker compose up -d mongo
cd backend && uv run python -m app.cli seed --reset && cd ..     # or use the real data

# 1. Back up (encrypted with an age public key, as for off-site copies in production)
BACKUP_ENCRYPTION_KEY=age1... padelhub_db/backup.sh

# 2. Restore into a scratch database and verify
AGE_IDENTITY=path/to/key.txt padelhub_db/restore.sh backups/padelhub-<stamp>.archive.gz.age
```

Without `age` installed, run it from a container: build once with
`printf 'FROM alpine:3.20\nRUN apk add --no-cache age\n' | docker build -t padelhub-age -`, then set
`AGE="docker run --rm -i -v <key dir>:/k padelhub-age age"` and `AGE_IDENTITY=/k/<key file>`.
`mongodump` / `mongorestore` / `mongosh` come from the compose `mongo` container when they aren't installed.

## What `restore.sh` checks

1. The archive's SHA-256 matches the `.sha256` written at backup time (a changed byte stops the restore).
2. The archive decrypts with the private key (the public key alone can't read it).
3. `mongorestore --drop` into `padelhub_restore`, renaming namespaces, so the live database is never touched
   (restoring over it needs `ALLOW_LIVE_RESTORE=yes`). Validators and indexes come back with the dump.
4. Document counts per collection match the source.
5. `check_integrity.py` rebuilds every player's paid total from the append-only `payments` ledger and checks
   shares = price, no double bookings and club ratings = visible reviews.

## Run log: 8 Nov 2026 (local, Docker Desktop, MongoDB 8.0 replica set, seed v2 + one k6 race run)

```
dumping 'padelhub' ...
backup written: backups/padelhub-20261108T100656Z.archive.gz.age (26048 bytes)

checksum ok
decrypted
restoring 'padelhub' -> 'padelhub_restore' ...
collection counts (restored):
  audit_logs 5
  booking_day_counters 1
  bookings 150
  clubs 7
  courts 19
  idempotency_keys 50
  notifications 7
  payments 143
  reviews 26
  sessions 0
  tokens 0
  users 72
  waitlist_entries 4
counts match 'padelhub'
integrity check:
checked 150 bookings, 120 card ledger rows, 7 clubs
integrity OK: ledger rebuild matches every booking
restore drill finished in 7s
```

Tamper test: appending one byte to the archive made the restore stop with
`checksum mismatch` (exit 1) before anything was written.

| Measure | Result |
|---|---|
| Recovery time (restore + verify) | 7 s for the demo dataset |
| Data loss window (RPO) | up to 1 hour (hourly `backup` container, `deploy/compose.yaml`) |
| Integrity after restore | 0 problems |

## Run log: 15 Nov 2026 (local, encrypted archives from the production `backup` loop)

The production loop (`deploy/mongo/backup-loop.sh`) ran in a `mongo:8.0` container against a scratch MongoDB 8.0
replica set holding seed v2, with `BACKUP_PASSPHRASE` set, `BACKUP_KEEP=2`, a 3-second interval and a test
`BACKUP_OFFSITE_CMD` that copied each archive to a second folder and checked it could not see `BACKUP_URI` or
`BACKUP_PASSPHRASE`.

```
backups are encrypted (openssl aes-256-cbc, pbkdf2)
backup written: /backups/padelhub-20261115T185653Z.archive.gz.enc (23968 bytes)
hook-clean-env
off-site copy done: padelhub-20261115T185653Z.archive.gz.enc
...
$ BACKUP_PASSPHRASE=... padelhub_db/restore.sh backups/padelhub-20261115T185657Z.archive.gz.enc
checksum ok
decrypted
restoring 'padelhub' -> 'padelhub_restore' ...
collection counts (restored):
  audit_logs 4
  avatars 0
  bookings 157
  clubs 7
  courts 19
  notifications 6
  payments 177
  reviews 27
  users 22
  waitlist_entries 4
  (other collections 0)
counts match 'padelhub'
integrity check:
checked 157 bookings, 123 card ledger rows, 7 clubs
integrity OK: ledger rebuild matches every booking
restore drill finished in 4s
```

Also checked: the archive starts with OpenSSL's `Salted__` header (no readable BSON); a wrong passphrase stops with
`decryption failed` before anything is restored; only the newest `BACKUP_KEEP` archives stay; a failed dump is
logged and leaves no file; a failing off-site command is logged and keeps the local archive; with
`BACKUP_PASSPHRASE` empty the loop writes plain `.archive.gz` files exactly as before, and they restore with the
same counts and integrity result.
