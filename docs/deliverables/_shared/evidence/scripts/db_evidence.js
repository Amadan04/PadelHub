// Database evidence for COSC 412 (local dev MongoDB after `seed --reset`). Read-only.
//   docker cp db_evidence.js padelhub-mongo-1:/tmp/ && docker compose -p padelhub exec -T mongo mongosh --quiet padelhub --file /tmp/db_evidence.js
// Each section is printed with a "### <name>" header so it can be split into separate screenshots.
const d = db.getSiblingDB('padelhub')
const hdr = (t) => print(`\n### ${t}`)
const planStages = (plan) => {
  const out = []
  let n = plan && plan.queryPlan ? plan.queryPlan : plan
  let guard = 0
  while (n && guard++ < 20) {
    out.push(n.stage + (n.indexName ? ` (${n.indexName})` : ''))
    n = n.inputStage || (n.inputStages && n.inputStages[0]) || null
  }
  return out.join(' <- ')
}

hdr('collections')
print(`> db.getCollectionNames()`)
printjson(d.getCollectionNames().sort())

hdr('counts')
print(`> document count per collection`)
d.getCollectionNames().sort().forEach((n) => print(`${n.padEnd(24)} ${String(d[n].countDocuments()).padStart(6)}`))

hdr('validator')
print(`> db.getCollectionInfos({name: 'bookings'})[0].options  (validator excerpt)`)
const info = d.getCollectionInfos({ name: 'bookings' })[0].options
const v = info.validator.$jsonSchema
print(`validationLevel: ${info.validationLevel}   validationAction: ${info.validationAction}`)
print(`$jsonSchema.bsonType: ${v.bsonType}   additionalProperties: ${v.additionalProperties}`)
print(`$jsonSchema.required: ${JSON.stringify(v.required)}`)
const p = v.properties
const pick = {}
for (const k of ['status', 'payMode', 'price', 'slotStart', 'businessDate', 'code', 'players', 'source']) pick[k] = p[k]
if (pick.players) pick.players = { bsonType: p.players.bsonType, minItems: p.players.minItems, maxItems: p.players.maxItems, items: '{ ... player sub-schema ... }' }
printjson(pick)

hdr('validator-reject')
print(`> db.bookings.insertOne({ status: 'maybe', price: 'free' })   // bypassing the API`)
try {
  d.bookings.insertOne({ status: 'maybe', price: 'free' })
  print('inserted (UNEXPECTED)')
} catch (e) {
  print(`${e.name}: ${e.message.split('\n')[0]}`)
  print(`code: ${e.code} (DocumentValidationFailure)`)
}

hdr('indexes')
print(`> db.bookings.getIndexes()`)
d.bookings.getIndexes().forEach((ix) => {
  const extra = []
  if (ix.unique) extra.push('unique')
  if (ix.partialFilterExpression) extra.push('partialFilterExpression: ' + JSON.stringify(ix.partialFilterExpression))
  print(`${ix.name.padEnd(20)} ${JSON.stringify(ix.key).padEnd(48)} ${extra.join('  ')}`)
})
print(`\n> index count per collection`)
d.getCollectionNames().sort().forEach((n) => {
  const ixs = d[n].getIndexes()
  print(`${n.padEnd(24)} ${String(ixs.length).padStart(2)}  ${ixs.map((i) => i.name).join(', ')}`)
})

hdr('explain-availability')
const club = d.clubs.findOne({ slug: 'saar-padel-club' })
const someDay = d.bookings.find({ clubId: club._id, status: 'confirmed' }).sort({ slotStart: -1 }).limit(1).next().businessDate
print(`> db.bookings.find({ clubId: {$in: [<saar>]}, businessDate: '${someDay}', status: {$in: ['confirmed','completed','no_show']} }).explain('executionStats')`)
const ex = d.bookings
  .find({ clubId: { $in: [club._id] }, businessDate: someDay, status: { $in: ['confirmed', 'completed', 'no_show'] } }, { courtId: 1, slotStart: 1, status: 1 })
  .explain('executionStats')
print(`winningPlan:        ${planStages(ex.queryPlanner.winningPlan)}`)
const es = ex.executionStats
print(`nReturned:          ${es.nReturned}`)
print(`totalKeysExamined:  ${es.totalKeysExamined}`)
print(`totalDocsExamined:  ${es.totalDocsExamined}`)
print(`executionTimeMillis:${es.executionTimeMillis}`)
print(`rejectedPlans:      ${ex.queryPlanner.rejectedPlans.length}`)

print(`\n> double-booking guard lookup: db.bookings.find({courtId, slotStart, status:'confirmed'}).explain()`)
const one = d.bookings.findOne({ status: 'confirmed' })
const ex2 = d.bookings.find({ courtId: one.courtId, slotStart: one.slotStart, status: 'confirmed' }).explain('executionStats')
print(`winningPlan:        ${planStages(ex2.queryPlanner.winningPlan)}`)
print(`nReturned: ${ex2.executionStats.nReturned}  keysExamined: ${ex2.executionStats.totalKeysExamined}  docsExamined: ${ex2.executionStats.totalDocsExamined}`)

print(`\n> player's bookings list: db.bookings.find({'players.userId': <noor>}).sort({slotStart:-1}).explain()`)
const noor = d.users.findOne({ email: 'noor@padelhub.bh' })
const ex3 = d.bookings.find({ 'players.userId': noor._id }).sort({ slotStart: -1 }).limit(20).explain('executionStats')
print(`winningPlan:        ${planStages(ex3.queryPlanner.winningPlan)}`)
print(`nReturned: ${ex3.executionStats.nReturned}  keysExamined: ${ex3.executionStats.totalKeysExamined}  docsExamined: ${ex3.executionStats.totalDocsExamined}`)

hdr('sample-booking')
print(`> db.bookings.findOne({ status: 'confirmed', 'players.1': {$exists: true} })`)
printjson(d.bookings.findOne({ status: 'confirmed', 'players.1': { $exists: true } }))

hdr('password-hash')
print(`> db.users.find({}, {email:1, role:1, passwordHash:1}).limit(4)   // hash truncated for the report`)
d.users.find({}, { email: 1, role: 1, passwordHash: 1 }).sort({ role: 1 }).limit(4).forEach((u) =>
  print(`${u.email.padEnd(26)} ${u.role.padEnd(13)} passwordHash: ${u.passwordHash.slice(0, 7)}… (${u.passwordHash.length} chars)`),
)

hdr('replica-set')
print(`> rs.status() (summary)`)
const rs0 = rs.status()
print(`set: ${rs0.set}   members: ${rs0.members.length}   primary: ${rs0.members.filter((m) => m.stateStr === 'PRIMARY').map((m) => m.name).join(',')}`)
print(`featureCompatibilityVersion: ${JSON.stringify(db.adminCommand({ getParameter: 1, featureCompatibilityVersion: 1 }).featureCompatibilityVersion)}`)
print(`mongod version: ${db.version()}`)
