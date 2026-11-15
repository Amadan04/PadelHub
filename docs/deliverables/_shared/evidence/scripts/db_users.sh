#!/usr/bin/env bash
# DB users and least-privilege check on a throwaway MongoDB started with the production entrypoint
# (deploy/mongo/entrypoint.sh + init.js, access control + keyfile). Passwords are random, live only in the
# container environment and are never printed.
#   docker run -d --name ph-evidence-mongo-auth --hostname mongo -e MONGO_ROOT_PASSWORD=<rand> \
#     -e MONGO_APP_PASSWORD=<rand> -e MONGO_BACKUP_PASSWORD=<rand> -v "$PWD/deploy/mongo:/padelhub:ro" \
#     --entrypoint bash mongo:8.0 /padelhub/entrypoint.sh
#   docker exec -i ph-evidence-mongo-auth bash -s < db_users.sh
set -u
q() { mongosh --quiet "$@"; }
echo '> mongosh (no credentials) --eval "db.getSiblingDB(\"padelhub\").bookings.countDocuments()"'
q --eval 'try { db.getSiblingDB("padelhub").bookings.countDocuments() } catch (e) { print(e.codeName + ": " + e.message) }'
echo
echo '> mongosh -u root --authenticationDatabase admin --eval "db.getSiblingDB(\"admin\").getUsers()"   (no credentials shown)'
q -u root -p "$MONGO_ROOT_PASSWORD" --authenticationDatabase admin --eval '
db.getSiblingDB("admin").getUsers().users.forEach(u => print(u.user.padEnd(16) + " db=" + u.db + "  roles=" + JSON.stringify(u.roles) + "  mechanisms=" + JSON.stringify(u.mechanisms)))'
echo
echo '> as padelhub_app (readWrite on padelhub only)'
q -u padelhub_app -p "$MONGO_APP_PASSWORD" --authenticationDatabase admin --eval '
const t = (label, f) => { try { const r = f(); print("ALLOWED  " + label + "  -> " + JSON.stringify(r)) } catch (e) { print("DENIED   " + label + "  -> " + e.codeName) } }
t("insert into padelhub.evidence_probe", () => db.getSiblingDB("padelhub").evidence_probe.insertOne({ok: 1}).acknowledged)
t("read padelhub.evidence_probe", () => db.getSiblingDB("padelhub").evidence_probe.countDocuments())
t("drop padelhub.evidence_probe", () => db.getSiblingDB("padelhub").evidence_probe.drop())
t("read admin.system.users", () => db.getSiblingDB("admin").system.users.countDocuments())
t("createUser in admin", () => db.getSiblingDB("admin").createUser({user: "x", pwd: "x-probe-123", roles: ["root"]}))
t("insert into otherdb.t", () => db.getSiblingDB("otherdb").t.insertOne({a: 1}).acknowledged)
t("shutdown server", () => db.getSiblingDB("admin").shutdownServer())'
echo
echo '> as padelhub_backup (built-in backup role)'
q -u padelhub_backup -p "$MONGO_BACKUP_PASSWORD" --authenticationDatabase admin --eval '
const t = (label, f) => { try { const r = f(); print("ALLOWED  " + label + "  -> " + JSON.stringify(r)) } catch (e) { print("DENIED   " + label + "  -> " + e.codeName) } }
t("read padelhub (listCollections)", () => db.getSiblingDB("padelhub").getCollectionNames().length)
t("insert into padelhub.bookings", () => db.getSiblingDB("padelhub").bookings.insertOne({a: 1}).acknowledged)
t("drop padelhub.users", () => db.getSiblingDB("padelhub").users.drop())
t("createUser in admin", () => db.getSiblingDB("admin").createUser({user: "y", pwd: "y-probe-123", roles: ["root"]}))'
echo
echo '> mongodump as padelhub_backup (what backup-loop.sh runs)'
mongodump --uri "mongodb://padelhub_backup:${MONGO_BACKUP_PASSWORD}@localhost:27017/?directConnection=true&authSource=admin" --db padelhub --gzip --archive=/tmp/probe.archive.gz 2>&1 | sed -E 's#//[^@]*@#//<redacted>@#' | tail -3
echo "exit=$?  archive=$(wc -c < /tmp/probe.archive.gz) bytes"
