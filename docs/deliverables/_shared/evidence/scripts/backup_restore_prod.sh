#!/usr/bin/env bash
# Encrypted backup + single-collection restore drill (COSC 412) on a THROWAWAY production-style stack started from
# deploy/compose.yaml (access control, padelhubApp role, --noscripting), never on the live server.
#   1 counts before -> 2 encrypted backup by the real backup service (deploy/mongo/backup-loop.sh, BACKUP_PASSPHRASE set)
#   -> 3 disaster: root drops `reviews` -> 4 padelhub_db/restore.sh with COLLECTION=reviews -> 5 counts after
#   -> 6 integrity (check_integrity.py, run by restore.sh).
#
#   DC="docker compose -p ph-evid-prod -f deploy/compose.yaml -f <scratch>/override.yaml --env-file <scratch>/.env"
#   ENV_FILE=<scratch>/.env BACKUP_DIR=<scratch>/backups CHECK_PORT=27118 DC="$DC" \
#     bash docs/deliverables/_shared/evidence/scripts/backup_restore_prod.sh        (from the repo root)
# The scratch .env holds random throwaway secrets; none of them is printed.
set -euo pipefail
export MSYS_NO_PATHCONV=1
: "${DC:?}" "${ENV_FILE:?}" "${BACKUP_DIR:?}"
envval() { grep -E "^$1=" "$ENV_FILE" | head -1 | cut -d= -f2-; }
ROOT_PW="$(envval MONGO_ROOT_PASSWORD)"
export BACKUP_PASSPHRASE="$(envval BACKUP_PASSPHRASE)"
mongo="$($DC ps -q mongo)"
rootsh() { docker exec -i -e PW="$ROOT_PW" "$mongo" bash -c 'mongosh --quiet -u root -p "$PW" --authenticationDatabase admin padelhub "$@"' _ "$@"; }
counts() { rootsh --eval 'db.getCollectionNames().sort().forEach(c => print(c.padEnd(24) + String(db[c].countDocuments({})).padStart(6)))' | tr -d '\r'; }
ms() { python -c 'import time; print(int(time.time()*1000))'; }
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT

echo "### 1-before"
echo "> document counts in 'padelhub' before the backup ($(date '+%Y-%m-%d %H:%M:%S %z'))"
counts | tee "$tmp/before.txt"

echo
echo "### 2-backup"
echo "> docker compose up -d backup   (deploy/mongo/backup-loop.sh as padelhub_backup, BACKUP_PASSPHRASE set)"
rm -f "$BACKUP_DIR"/padelhub-*
t0=$(ms)
$DC up -d --no-deps backup >/dev/null 2>&1
for _ in $(seq 1 120); do ls "$BACKUP_DIR"/padelhub-*.archive.gz.enc.sha256 >/dev/null 2>&1 && break; sleep 0.5; done
t1=$(ms)
$DC logs --no-log-prefix backup 2>&1 | tr -d '\r' | sed -E 's#/backups/#deploy/backups/#'
$DC rm -sf backup >/dev/null 2>&1   # stop and remove, so a re-run shows only its own log
file="$(ls "$BACKUP_DIR"/padelhub-*.archive.gz.enc)"
base="$(basename "$file")"
echo "> ls -l deploy/backups"
(cd "$BACKUP_DIR" && ls -l | tail -n +2 | awk '{print $5, $9}')
echo "> cat $base.sha256"
cat "$file.sha256"
echo "> head -c 16 $base | xxd   (OpenSSL salted ciphertext, not a gzip stream)"
head -c 16 "$file" | xxd
echo "> gzip -t $base"
gzip -t < "$file" 2>&1 | grep -m1 . || true
echo "> openssl enc -d with a WRONG passphrase"
BACKUP_PASSPHRASE=wrong-passphrase openssl enc -d -aes-256-cbc -pbkdf2 -md sha256 -iter 600000 -pass env:BACKUP_PASSPHRASE < "$file" > /dev/null 2> "$tmp/bad.txt" && echo "decrypted (UNEXPECTED)" || echo "refused: $(head -1 "$tmp/bad.txt" | tr -d '\r')"
echo "backup written in about $((t1 - t0)) ms (container start + dump + encrypt + checksum)"

echo
echo "### 3-disaster"
echo "> as padelhub_app (the API user): db.reviews.drop()"
docker exec -i "$mongo" bash -c 'mongosh --quiet -u padelhub_app -p "$MONGO_APP_PASSWORD" --authenticationDatabase admin padelhub --eval "try { print(db.reviews.drop()) } catch (e) { print(e.codeName + \" (\" + e.code + \"): the API user cannot drop collections\") }"' | tr -d '\r'
echo "> as root (an operator mistake): db.reviews.drop()"
rootsh --eval 'print("drop -> " + db.reviews.drop()); print("reviews count now: " + db.reviews.countDocuments({})); print("collection still listed: " + db.getCollectionNames().includes("reviews"))' | tr -d '\r'

echo
echo "### 4-restore"
echo "> COLLECTION=reviews ALLOW_LIVE_RESTORE=yes padelhub_db/restore.sh deploy/backups/$base padelhub"
t2=$(ms)
RESTORE_URI="mongodb://root:${ROOT_PW}@localhost:27017/?directConnection=true&authSource=admin" \
CHECK_URI="mongodb://root:${ROOT_PW}@127.0.0.1:${CHECK_PORT:-27118}/?directConnection=true&authSource=admin" \
MONGO_TOOLS="docker exec -i $mongo" OPENSSL=openssl COLLECTION=reviews ALLOW_LIVE_RESTORE=yes \
  bash padelhub_db/restore.sh "$file" padelhub 2>&1 | tr -d '\r' | sed -E 's#//[^@]*@#//<redacted>@#g' | tee "$tmp/restore.txt"
t3=$(ms)
echo "restore.sh took $((t3 - t2)) ms in total (checksum, decrypt, mongorestore, counts, integrity check)"

echo
echo "### 5-after"
echo "> document counts after the restore, compared with before"
counts > "$tmp/after.txt"
while read -r name n; do
  b=$(grep -E "^$name " "$tmp/before.txt" | awk '{print $2}')
  mark=$([ "$b" = "$n" ] && echo "match" || echo "DIFF")
  printf '%-24s before %6s   after %6s   %s\n' "$name" "$b" "$n" "$mark"
done < "$tmp/after.txt"
echo "> reviews indexes + validator restored with the collection"
rootsh --eval '
print("indexes: " + db.reviews.getIndexes().map(i => i.name).join(", "))
const o = db.getCollectionInfos({name: "reviews"})[0].options
print("validator: " + (o.validator && o.validator.$jsonSchema ? "$jsonSchema present, validationLevel=" + o.validationLevel : "MISSING"))' | tr -d '\r'

echo
echo "### 6-integrity"
echo "> integrity check from restore.sh (padelhub_db/check_integrity.py --db padelhub)"
sed -n '/^integrity check:/,$p' "$tmp/restore.txt"
