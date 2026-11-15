#!/usr/bin/env bash
# COSC 412 live drill (LOCAL dev stack): the same encrypted path as slide 11 and the production backups.
#   1 counts before -> 2 padelhub_db/backup.sh with BACKUP_PASSPHRASE (mongodump --gzip | openssl AES-256-CBC,
#   PBKDF2, + .sha256) -> 3 drop reviews -> 4 COLLECTION=reviews padelhub_db/restore.sh (checksum, decrypt,
#   restore only reviews, integrity check) -> 5 counts after, indexes and validator back.
#
#   export COMPOSE_PROJECT_NAME=padelhub
#   bash docs/deliverables/412-presentation/demo/backup_restore_drill.sh        (repo root, Git Bash)
#
# The passphrase is a local demo value (DRILL_PASSPHRASE, never printed). Archives go to ./backups (gitignored).
# Prints one "### step" header per step.
set -euo pipefail
export MSYS_NO_PATHCONV=1
export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-padelhub}"
M="docker compose exec -T mongo"
URI="mongodb://localhost:27017/?directConnection=true"
OUT="backups/drill"
export BACKUP_PASSPHRASE="${DRILL_PASSPHRASE:-padelhub-local-demo-only}"
ms() { python -c 'import time; print(int(time.time()*1000))'; }
counts() {
  $M mongosh --quiet "$URI" --eval '
    const d = db.getSiblingDB("padelhub");
    d.getCollectionNames().sort().forEach(c => print(c.padEnd(24) + String(d[c].countDocuments({})).padStart(6)))' | tr -d '\r'
}
reviews_api() {
  curl -s "http://localhost:8000/api/v1/clubs/saar-padel-club/reviews" | python -c 'import json,sys; d=json.load(sys.stdin); print("items:", len(d.get("items", [])))'
}
before="$(mktemp)"; trap 'rm -f "$before"' EXIT

echo "### 1-before"
echo "> document counts in 'padelhub' before the backup ($(date '+%Y-%m-%d %H:%M:%S'))"
counts | tee "$before"

echo
echo "### 2-backup"
echo "> BACKUP_PASSPHRASE=*** padelhub_db/backup.sh $OUT   (mongodump --gzip | openssl enc -aes-256-cbc -pbkdf2, as in production)"
t0=$(ms)
log="$(bash padelhub_db/backup.sh "$OUT")"
t1=$(ms)
echo "$log"
file="$(printf '%s\n' "$log" | sed -n 's/^backup written: \(.*\) ([0-9]* bytes)$/\1/p')"
echo "> first bytes: $(head -c 8 "$file")   (OpenSSL salted format, not gzip)"
echo "> $(cat "$file.sha256")"
echo "backup took $((t1 - t0)) ms"

echo
echo "### 3-disaster"
echo "> db.reviews.drop()   // simulated loss: an operator drops the reviews collection by mistake"
$M mongosh --quiet "$URI" --eval 'const d = db.getSiblingDB("padelhub"); print("drop -> " + d.reviews.drop()); print("reviews count now: " + d.reviews.countDocuments({}))' | tr -d '\r'
echo "> GET /api/v1/clubs/saar-padel-club/reviews"
reviews_api

echo
echo "### 4-restore"
echo "> COLLECTION=reviews ALLOW_LIVE_RESTORE=yes BACKUP_PASSPHRASE=*** padelhub_db/restore.sh $file padelhub"
t2=$(ms)
COLLECTION=reviews ALLOW_LIVE_RESTORE=yes bash padelhub_db/restore.sh "$file" padelhub 2>&1 | tr -d '\r'
t3=$(ms)
echo "restore.sh took $((t3 - t2)) ms (checksum, decrypt, restore, integrity check)"

echo
echo "### 5-after"
echo "> document counts after the restore, compared with before"
counts | while read -r name n; do
  b=$(grep -E "^$name " "$before" | awk '{print $2}')
  mark=$([ "$b" = "$n" ] && echo "match" || echo "DIFF")
  printf '%-24s before %6s   after %6s   %s\n' "$name" "$b" "$n" "$mark"
done
echo "> reviews indexes + validator restored with the collection"
$M mongosh --quiet "$URI" --eval '
  const d = db.getSiblingDB("padelhub");
  print("indexes: " + d.reviews.getIndexes().map(i => i.name).join(", "));
  const o = d.getCollectionInfos({name: "reviews"})[0].options;
  print("validator: " + (o.validator && o.validator.$jsonSchema ? "$jsonSchema present, validationLevel=" + o.validationLevel : "MISSING"))' | tr -d '\r'
echo "> GET /api/v1/clubs/saar-padel-club/reviews"
reviews_api
echo "summary: encrypted backup $((t1 - t0)) ms, restore.sh $((t3 - t2)) ms"
