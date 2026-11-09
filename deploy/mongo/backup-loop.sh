#!/usr/bin/env bash
# Hourly logical backups of the padelhub database into /backups (deploy/backups on the host), keeping the newest
# BACKUP_KEEP archives (default 168 = 7 days). Restore with padelhub_db/restore.sh. Copy them off the server
# encrypted (see README "Self-hosting" -> Backups).
set -euo pipefail
: "${BACKUP_URI:?}"
keep="${BACKUP_KEEP:-168}"
every="${BACKUP_INTERVAL_SECONDS:-3600}"

while true; do
  stamp="$(date -u +%Y%m%dT%H%M%SZ)"
  file="/backups/padelhub-${stamp}.archive.gz"
  if mongodump --uri "$BACKUP_URI" --db padelhub --gzip --archive="$file" --quiet; then
    (cd /backups && sha256sum "$(basename "$file")" > "$(basename "$file").sha256")
    echo "backup written: $file ($(wc -c < "$file") bytes)"
  else
    echo "backup FAILED at $stamp" >&2
    rm -f "$file"
  fi
  ls -1t /backups/padelhub-*.archive.gz 2>/dev/null | tail -n +"$((keep + 1))" | while read -r old; do
    rm -f "$old" "$old.sha256"
  done
  sleep "$every"
done
