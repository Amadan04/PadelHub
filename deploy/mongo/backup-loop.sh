#!/usr/bin/env bash
# Hourly logical backups of the padelhub database into /backups (deploy/backups on the host), keeping the newest
# BACKUP_KEEP archives (default 168 = 7 days). Restore with padelhub_db/restore.sh (README "Maintenance" -> Restore).
#
# Optional settings (deploy/.env):
#   BACKUP_PASSPHRASE   when set, each archive is encrypted at rest with OpenSSL (AES-256-CBC, PBKDF2-SHA256,
#                       600 000 iterations, random salt) and written as padelhub-<time>.archive.gz.enc. Unset: plain
#                       .archive.gz files, as before.
#   BACKUP_OFFSITE_CMD  shell command run after each successful backup, with the new archive's path as $1 and in
#                       BACKUP_FILE (for example a mounted rclone or upload script). Its failure is logged and never
#                       removes the local archive. Limited to BACKUP_OFFSITE_TIMEOUT seconds (default 900).
set -euo pipefail
: "${BACKUP_URI:?}"
keep="${BACKUP_KEEP:-168}"
every="${BACKUP_INTERVAL_SECONDS:-3600}"
offsite_timeout="${BACKUP_OFFSITE_TIMEOUT:-900}"
pbkdf2_iter=600000

if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
  echo "backups are encrypted (openssl aes-256-cbc, pbkdf2)"
else
  echo "backups are NOT encrypted (set BACKUP_PASSPHRASE in deploy/.env to encrypt them)"
fi

rm -f /backups/*.partial  # left over if the container was stopped in the middle of a dump

dump() {  # $1 = final file name; writes to a temporary name first so a half-written archive is never kept
  local out="$1" tmp="$1.partial"
  if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
    mongodump --uri "$BACKUP_URI" --db padelhub --gzip --archive --quiet |
      openssl enc -aes-256-cbc -salt -pbkdf2 -md sha256 -iter "$pbkdf2_iter" -pass env:BACKUP_PASSPHRASE -out "$tmp" || return 1
  else
    mongodump --uri "$BACKUP_URI" --db padelhub --gzip --archive="$tmp" --quiet || return 1
  fi
  mv "$tmp" "$out"
}

while true; do
  stamp="$(date -u +%Y%m%dT%H%M%SZ)"
  file="/backups/padelhub-${stamp}.archive.gz"
  [ -n "${BACKUP_PASSPHRASE:-}" ] && file="$file.enc"
  if dump "$file"; then
    (cd /backups && sha256sum "$(basename "$file")" > "$(basename "$file").sha256")
    echo "backup written: $file ($(wc -c < "$file") bytes)"
    if [ -n "${BACKUP_OFFSITE_CMD:-}" ]; then
      # the hook never sees the database credentials or the passphrase
      if env -u BACKUP_URI -u BACKUP_PASSPHRASE BACKUP_FILE="$file" timeout "$offsite_timeout" bash -c "$BACKUP_OFFSITE_CMD" offsite "$file"; then
        echo "off-site copy done: $(basename "$file")"
      else
        echo "off-site copy FAILED for $(basename "$file") (the local archive is kept)" >&2
      fi
    fi
  else
    echo "backup FAILED at $stamp" >&2
    rm -f "$file" "$file.partial"
  fi
  { ls -1t /backups/padelhub-*.archive.gz /backups/padelhub-*.archive.gz.enc 2>/dev/null || true; } | tail -n +"$((keep + 1))" |
    while read -r old; do
      rm -f "$old" "$old.sha256"
    done
  sleep "$every"
done
