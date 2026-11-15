#!/usr/bin/env bash
# Backup & restore drill (COSC 412) against the LOCAL dev MongoDB (compose project `padelhub`).
# Uses the same mongodump command as deploy/mongo/backup-loop.sh (gzip archive + .sha256), then simulates a
# disaster (drops the `reviews` collection), restores only that collection from the archive, and proves the
# data, indexes and $jsonSchema validator are back and the cross-document invariants still hold.
#
#   bash docs/deliverables/_shared/evidence/scripts/backup_restore_drill.sh        (from the repo root)
#
# Prints one "### step" header per step so each can be rendered as its own screenshot.
set -euo pipefail
export MSYS_NO_PATHCONV=1
M="docker compose -p padelhub exec -T mongo"
SCR="${TEMP:-${TMPDIR:-.}}/ph-evidence"; mkdir -p "$SCR"
URI="mongodb://localhost:27017/?directConnection=true"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
file="/tmp/backups/padelhub-${stamp}.archive.gz"
ms() { python -c 'import time; print(int(time.time()*1000))'; }
counts() {
  $M mongosh --quiet "$URI" --eval '
    const d = db.getSiblingDB("padelhub");
    d.getCollectionNames().sort().forEach(c => print(c.padEnd(24) + String(d[c].countDocuments({})).padStart(6)))' | tr -d '\r'
}

echo "### 1-before"
echo "> document counts in 'padelhub' before the backup ($(date '+%Y-%m-%d %H:%M:%S'))"
counts | tee "$SCR/before.txt" 2>/dev/null || counts

echo
echo "### 2-backup"
echo "> mongodump --uri \"$URI\" --db padelhub --gzip --archive=$file   (same command as deploy/mongo/backup-loop.sh)"
t0=$(ms)
$M bash -c "mkdir -p /tmp/backups && mongodump --uri '$URI' --db padelhub --gzip --archive='$file' 2>&1 | tail -4 && cd /tmp/backups && sha256sum \$(basename '$file') > \$(basename '$file').sha256"
t1=$(ms)
$M bash -c "ls -l /tmp/backups/ | tail -2; cat '$file.sha256'"
echo "backup took $((t1 - t0)) ms"

echo
echo "### 3-disaster"
echo "> db.reviews.drop()   // simulated loss: an operator drops the reviews collection by mistake"
$M mongosh --quiet "$URI" --eval 'const d = db.getSiblingDB("padelhub"); print("drop -> " + d.reviews.drop()); print("reviews count now: " + d.reviews.countDocuments({})); print("collection still listed: " + d.getCollectionNames().includes("reviews"))' | tr -d '\r'
echo "> GET /api/v1/clubs/saar-padel-club/reviews"
curl -s "http://localhost:8000/api/v1/clubs/saar-padel-club/reviews" | python -c 'import json,sys; d=json.load(sys.stdin); print("items:", len(d.get("items", [])))'

echo
echo "### 4-restore"
echo "> sha256sum -c $(basename "$file").sha256"
$M bash -c "cd /tmp/backups && sha256sum -c $(basename "$file").sha256"
echo "> mongorestore --uri \"$URI\" --gzip --archive=$file --nsInclude=padelhub.reviews"
t2=$(ms)
$M bash -c "mongorestore --uri '$URI' --gzip --archive='$file' --nsInclude='padelhub.reviews' 2>&1 | tail -4"
t3=$(ms)
echo "restore took $((t3 - t2)) ms"

echo
echo "### 5-after"
echo "> document counts after the restore, compared with before"
counts > "$SCR/after.txt" 2>/dev/null || true
counts | while read -r name n; do
  b=$(grep -E "^$name " "$SCR/before.txt" | awk '{print $2}')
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
curl -s "http://localhost:8000/api/v1/clubs/saar-padel-club/reviews" | python -c 'import json,sys; d=json.load(sys.stdin); print("items:", len(d.get("items", [])))'

echo
echo "### 6-integrity"
echo "> cd backend && uv run python ../padelhub_db/check_integrity.py --db padelhub"
(cd backend && MONGODB_URI="$URI" uv run python ../padelhub_db/check_integrity.py --db padelhub 2>&1 | tail -12)
echo "summary: backup $((t1 - t0)) ms, restore $((t3 - t2)) ms"
