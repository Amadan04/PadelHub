#!/usr/bin/env bash
# Production-style MongoDB checks (COSC 412), run INSIDE the mongo container of a throwaway stack started from
# deploy/compose.yaml (access control, keyfile, --noscripting, padelhubApp role). Passwords come from the container
# environment (random, generated for the run) and are never printed.
#   docker exec -i <project>-mongo-1 bash -s < db_prod_evidence.sh
# Prints one "### <name>" header per section so each can be rendered as its own screenshot.
set -u
root() { mongosh --quiet -u root -p "$MONGO_ROOT_PASSWORD" --authenticationDatabase admin "$@"; }
app() { mongosh --quiet -u padelhub_app -p "$MONGO_APP_PASSWORD" --authenticationDatabase admin "$@"; }

echo "### users-roles"
echo '> db.getSiblingDB("admin").getUsers()   (as root; no credentials shown)'
root --eval '
db.getSiblingDB("admin").getUsers().users.forEach(u => print(u.user.padEnd(16) + " roles=" + JSON.stringify(u.roles) + "  mechanisms=" + JSON.stringify(u.mechanisms)))'
echo
echo '> db.getSiblingDB("admin").getRole("padelhubApp", {showPrivileges: true})'
root --eval '
const r = db.getSiblingDB("admin").getRole("padelhubApp", {showPrivileges: true})
print("role: " + r.role + "@" + r.db + "   inherited roles: " + JSON.stringify(r.roles))
r.privileges.forEach(p => print("  resource " + JSON.stringify(p.resource) + "\n  actions  " + JSON.stringify(p.actions)))
const bad = ["dropCollection", "dropDatabase", "dropIndex", "createIndex", "collMod", "createCollection", "renameCollectionSameDB"]
print("  destructive/schema actions granted: " + JSON.stringify(bad.filter(a => r.privileges.some(p => p.actions.includes(a)))))'
echo
echo '> connectionStatus as padelhub_app'
app padelhub --eval 'const s = db.runCommand({connectionStatus: 1, showPrivileges: true}).authInfo; print("authenticatedUsers: " + JSON.stringify(s.authenticatedUsers) + "\nauthenticatedUserRoles: " + JSON.stringify(s.authenticatedUserRoles))'

echo
echo "### app-user-denied"
echo '> as padelhub_app: everyday API work vs destructive or schema commands'
app padelhub --eval '
const t = (label, f) => { try { const r = f(); print("ALLOWED  " + label.padEnd(52) + " -> " + JSON.stringify(r)) } catch (e) { print("DENIED   " + label.padEnd(52) + " -> " + e.codeName + " (" + e.code + ")") } }
t("find in padelhub.clubs", () => db.clubs.countDocuments())
t("update padelhub.clubs (touch updatedAt)", () => db.clubs.updateOne({slug: "saar-padel-club"}, {$set: {updatedAt: new Date()}}).modifiedCount)
t("insert + remove in padelhub.idempotency_keys", () => { const id = db.idempotency_keys.insertOne({_id: "evidence-probe", requestHash: "probe", status: NumberInt(0), body: null, createdAt: new Date()}).insertedId; return db.idempotency_keys.deleteOne({_id: id}).deletedCount })
t("db.reviews.drop()  (dropCollection)", () => db.reviews.drop())
t("db.bookings.dropIndex(\"uniq_confirmed_slot\")", () => db.bookings.dropIndex("uniq_confirmed_slot"))
t("db.bookings.createIndex({notes: 1})", () => db.bookings.createIndex({notes: 1}))
t("db.runCommand({collMod: \"bookings\", validator: {}})", () => { const r = db.runCommand({collMod: "bookings", validator: {}}); if (!r.ok) throw r; return r.ok })
t("db.dropDatabase()", () => { const r = db.dropDatabase(); if (!r.ok) throw r; return r })
t("read admin.system.users", () => db.getSiblingDB("admin").system.users.countDocuments())
t("insert into otherdb.t", () => db.getSiblingDB("otherdb").t.insertOne({a: 1}).acknowledged)'
echo '> after the attempts (as root)'
root padelhub --eval 'print("reviews still there: " + db.getCollectionNames().includes("reviews") + " (" + db.reviews.countDocuments() + " docs);  uniq_confirmed_slot still there: " + db.bookings.getIndexes().some(i => i.name === "uniq_confirmed_slot") + ";  bookings validator: " + (db.getCollectionInfos({name: "bookings"})[0].options.validator ? "present" : "MISSING"))'

echo
echo "### noscripting"
echo '> mongod command line (as root)'
root --eval 'const o = db.adminCommand({getCmdLineOpts: 1}); print("argv: " + o.argv.map(a => a.startsWith("/data/db/.rs") ? "<keyfile>" : a).join(" ")); print("parsed security.javascriptEnabled: " + JSON.stringify(o.parsed.security && o.parsed.security.javascriptEnabled))'
echo '> db.users.find({$where: "sleep(5000) || true"})   (as root, so only --noscripting can stop it)'
root padelhub --eval 'try { const n = db.users.find({$where: "sleep(5000) || true"}).itcount(); print("ran (UNEXPECTED): " + n) } catch (e) { print(e.codeName + " (" + e.code + "): " + e.message.split("\n")[0]) }'
echo '> db.users.aggregate([{$match: {$expr: {$function: {body: "function(){return true}", args: [], lang: "js"}}}}])'
root padelhub --eval 'try { db.users.aggregate([{$match: {$expr: {$function: {body: "function(){return true}", args: [], lang: "js"}}}}]).toArray(); print("ran (UNEXPECTED)") } catch (e) { print(e.codeName + " (" + e.code + "): " + e.message.split("\n")[0]) }'

echo
echo "### indexes"
echo '> index count per collection in padelhub (as root)'
root padelhub --eval '
let all = 0, nonId = 0
db.getCollectionNames().sort().forEach(n => {
  const ixs = db[n].getIndexes(); all += ixs.length; nonId += ixs.length - 1
  print(n.padEnd(24) + String(ixs.length - 1).padStart(2) + "  " + ixs.filter(i => i.name !== "_id_").map(i => i.name).join(", "))
})
print("\nsecondary indexes: " + nonId + "   (+ " + (all - nonId) + " _id indexes = " + all + " in total)")
const retired = {users: ["user_text"], clubs: ["geo_location", "club_text"], payments: ["club_ledger"]}
for (const [c, names] of Object.entries(retired)) names.forEach(x => print("retired " + (c + "." + x).padEnd(22) + " present: " + db[c].getIndexes().some(i => i.name === x)))'
