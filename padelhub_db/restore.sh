#!/usr/bin/env bash
# Restore drill: restore an archive into a scratch database, then prove it is usable.
#
#   padelhub_db/restore.sh <archive(.enc|.age)> [target_db]       # default target: padelhub_restore
#
# Steps: verify checksum -> decrypt (.enc: openssl with BACKUP_PASSPHRASE; .age: age) -> mongorestore --drop into the target (namespaces renamed
# from the source db) -> compare document counts with the source -> run check_integrity.py (ledger rebuild).
# Restoring over the live database needs ALLOW_LIVE_RESTORE=yes.
#
# Environment:
#   RESTORE_URI or MONGODB_URI  target server (default mongodb://localhost:27017/?directConnection=true)
#   SOURCE_DB                   database name inside the archive (default: from the file name, else padelhub)
#   BACKUP_PASSPHRASE           passphrase for .enc archives (the backup container's BACKUP_PASSPHRASE); asked for
#                               on the terminal when unset
#   AGE_IDENTITY                age private key file, for .age archives
#   OPENSSL                     openssl command (default: openssl, else the compose mongo container's)
#   MONGO_TOOLS / AGE           as in backup.sh
set -euo pipefail

archive="${1:?usage: restore.sh <archive> [target_db]}"
target="${2:-padelhub_restore}"
uri="${RESTORE_URI:-${MONGODB_URI:-mongodb://localhost:27017/?directConnection=true}}"
age_cmd="${AGE:-age}"
here="$(cd "$(dirname "$0")" && pwd)"
base="$(basename "$archive")"
source_db="${SOURCE_DB:-${base%%-2*}}"
[[ "$source_db" == "$base" || -z "$source_db" ]] && source_db="padelhub"
if [ -z "${MONGO_TOOLS+x}" ]; then
  if command -v mongorestore >/dev/null 2>&1; then MONGO_TOOLS=""; else MONGO_TOOLS="docker compose exec -T mongo"; fi
fi
if [ "$target" = "$source_db" ] && [ "${ALLOW_LIVE_RESTORE:-}" != "yes" ]; then
  echo "refusing to restore over '$target' (set ALLOW_LIVE_RESTORE=yes for a real recovery)" >&2; exit 2
fi

t0=$(date +%s)
if [ -f "$archive.sha256" ]; then
  if ! (cd "$(dirname "$archive")" && sha256sum -c --quiet "$(basename "$archive").sha256"); then
    echo "checksum mismatch: $archive" >&2; exit 1
  fi
  echo "checksum ok"
fi

plain="$archive"
if [[ "$archive" == *.enc ]]; then
  if [ -z "${BACKUP_PASSPHRASE:-}" ]; then
    read -r -s -p "Backup passphrase: " BACKUP_PASSPHRASE; echo
  fi
  export BACKUP_PASSPHRASE
  if [ -z "${OPENSSL+x}" ]; then
    if command -v openssl >/dev/null 2>&1; then OPENSSL="openssl"; else OPENSSL="docker compose exec -T -e BACKUP_PASSPHRASE mongo openssl"; fi
  fi
  plain="$(mktemp)"
  trap 'rm -f "$plain"' EXIT
  # same parameters as deploy/mongo/backup-loop.sh; a wrong passphrase fails here ("bad decrypt")
  # shellcheck disable=SC2086
  if ! $OPENSSL enc -d -aes-256-cbc -pbkdf2 -md sha256 -iter 600000 -pass env:BACKUP_PASSPHRASE < "$archive" > "$plain"; then
    echo "decryption failed: wrong BACKUP_PASSPHRASE or damaged archive" >&2; exit 1
  fi
  echo "decrypted"
elif [[ "$archive" == *.age ]]; then
  : "${AGE_IDENTITY:?AGE_IDENTITY (private key file) is required for .age archives}"
  plain="$(mktemp)"
  trap 'rm -f "$plain"' EXIT
  $age_cmd -d -i "$AGE_IDENTITY" < "$archive" > "$plain"
  echo "decrypted"
fi

echo "restoring '$source_db' -> '$target' ..."
# shellcheck disable=SC2086
$MONGO_TOOLS mongorestore --uri "$uri" --gzip --archive --drop --quiet \
  --nsInclude "$source_db.*" --nsFrom "$source_db.*" --nsTo "$target.*" < "$plain"

count_js='const d=db.getSiblingDB(DB); d.getCollectionNames().sort().forEach(c=>print(c+" "+d[c].countDocuments({})))'
counts() {
  # shellcheck disable=SC2086
  $MONGO_TOOLS mongosh "$uri" --quiet --eval "const DB='$1'; $count_js" | tr -d '\r'
}
echo "collection counts (restored):"
counts "$target" | sed 's/^/  /'
if [ "$target" != "$source_db" ] && [ "${COMPARE_SOURCE:-yes}" = "yes" ]; then
  if diff <(counts "$source_db") <(counts "$target") >/dev/null; then
    echo "counts match '$source_db'"
  else
    echo "counts differ from '$source_db' (expected if it changed since the backup)"
  fi
fi

echo "integrity check:"
(cd "$here/../backend" && MONGODB_URI="${CHECK_URI:-$uri}" uv run python ../padelhub_db/check_integrity.py --db "$target")
echo "restore drill finished in $(( $(date +%s) - t0 ))s"
