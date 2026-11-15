#!/usr/bin/env bash
# MongoDB for self-hosted PadelHub: a single-node replica set (transactions need one) with access control.
#
# First start: makes the replica-set key file, initiates the set and creates three users through MongoDB's
# localhost exception (no user exists yet, so a local shell may create the first one):
#   root             MONGO_ROOT_PASSWORD     admin, used only by the one-off `setup` service (setup-db)
#   padelhub_app     MONGO_APP_PASSWORD      padelhubApp role: documents in padelhub, no drops (the API; P-35)
#   padelhub_backup  MONGO_BACKUP_PASSWORD   backup role (the backup service)
# Later starts skip all of that (marker file in the data volume). mongod runs as PID 1, as the mongodb user.
set -euo pipefail
: "${MONGO_ROOT_PASSWORD:?}" "${MONGO_APP_PASSWORD:?}" "${MONGO_BACKUP_PASSWORD:?}"

data=/data/db
key="$data/.rs-keyfile"
marker="$data/.padelhub-initialised"

if [ ! -f "$key" ]; then
  head -c 756 /dev/urandom | base64 -w 0 > "$key"
fi
chmod 400 "$key"
chown -R mongodb:mongodb "$data"

init() {
  until mongosh --quiet --eval 'db.hello().ok' >/dev/null 2>&1; do sleep 1; done
  [ -f "$marker" ] && return 0
  echo "padelhub: first start, initiating the replica set and creating users"
  mongosh --quiet --file /padelhub/init.js
  touch "$marker"
  echo "padelhub: MongoDB ready"
}
init &

# --noscripting: no server-side JavaScript ($where, $function, $accumulator, mapReduce); PadelHub uses none (P-39)
exec gosu mongodb mongod --replSet rs0 --bind_ip_all --keyFile "$key" --dbpath "$data" --noscripting
