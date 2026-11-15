#!/usr/bin/env bash
# Logical backup: mongodump -> gzip archive -> (optional) age encryption.
#
#   padelhub_db/backup.sh [out_dir]                       # default out_dir: ./backups
#
# Environment:
#   BACKUP_URI or MONGODB_URI   source (default mongodb://localhost:27017/?directConnection=true)
#   MONGODB_DB                  database to dump when the URI names none (default padelhub)
#   BACKUP_PASSPHRASE           when set the archive is encrypted with openssl like the production backups (.enc)
#   BACKUP_ENCRYPTION_KEY       age public key (age1...); when set the archive is encrypted (.age) instead
#   MONGO_TOOLS                 prefix for mongodump; defaults to the local binary, else the compose mongo container
#   AGE                         age command (default: age)
# Production backups run hourly in the `backup` container (deploy/compose.yaml); this script is for local runs and drills.
set -euo pipefail

out_dir="${1:-backups}"
uri="${BACKUP_URI:-${MONGODB_URI:-mongodb://localhost:27017/?directConnection=true}}"
db="${MONGODB_DB:-padelhub}"
age_cmd="${AGE:-age}"
if [ -z "${MONGO_TOOLS+x}" ]; then
  if command -v mongodump >/dev/null 2>&1; then MONGO_TOOLS=""; else MONGO_TOOLS="docker compose exec -T mongo"; fi
fi

db_args=(--db "$db")
if [[ "$uri" =~ ://[^/]+/([^?]+) ]]; then db_args=(); db="${BASH_REMATCH[1]}"; fi

mkdir -p "$out_dir"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
file="$out_dir/${db}-${stamp}.archive.gz"

echo "dumping '$db' ..."
# shellcheck disable=SC2086
$MONGO_TOOLS mongodump --uri "$uri" "${db_args[@]}" --gzip --archive --quiet > "$file"

if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
  export BACKUP_PASSPHRASE
  "${OPENSSL:-openssl}" enc -aes-256-cbc -salt -pbkdf2 -md sha256 -iter 600000 -pass env:BACKUP_PASSPHRASE     -in "$file" -out "$file.enc"
  rm -f "$file"
  file="$file.enc"
elif [ -n "${BACKUP_ENCRYPTION_KEY:-}" ]; then
  $age_cmd -r "$BACKUP_ENCRYPTION_KEY" < "$file" > "$file.age"
  rm -f "$file"
  file="$file.age"
fi

size=$(wc -c < "$file" | tr -d ' ')
if [ "$size" -lt 1024 ]; then echo "backup suspiciously small ($size bytes): $file" >&2; exit 1; fi
(cd "$(dirname "$file")" && sha256sum "$(basename "$file")" > "$(basename "$file").sha256")
echo "backup written: $file ($size bytes)"
