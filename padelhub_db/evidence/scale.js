// Scale test: one year at PR1's projection (50 clubs x 4 courts x 10 slots x 365 days = 730,000 bookings),
// built from the 157 seeded booking documents (same shape, players, prices), then collStats.
const d = db.getSiblingDB('padelhub');
const base = d.bookings.find().toArray();
d.bookings.deleteMany({});
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ23456789';
const code = i => 'PH-' + A[Math.floor(i/39304)%34] + A[Math.floor(i/1156)%34] + A[Math.floor(i/34)%34] + A[i%34];
const courts = [...Array(200).keys()].map(() => new ObjectId());
const clubs = [...Array(50).keys()].map(() => new ObjectId());
const start = new Date('2026-01-01T05:00:00Z').getTime();
const N = 730000, B = 10000; const t0 = Date.now();
for (let s = 0; s < N; s += B) {
  const docs = [];
  for (let i = s; i < Math.min(N, s + B); i++) {
    const b = Object.assign({}, base[i % base.length]);
    const c = i % 200, k = Math.floor(i / 200);           // k-th slot of court c
    const day = Math.floor(k / 10), slot = k % 10;
    const st = new Date(start + day * 86400000 + slot * 5400000);
    b._id = new ObjectId(); b.code = code(i); b.courtId = courts[c]; b.clubId = clubs[Math.floor(c / 4)];
    b.slotStart = st; b.slotEnd = new Date(st.getTime() + 5400000);
    b.businessDate = new Date(st.getTime() + 3 * 3600000).toISOString().slice(0, 10);
    // the last 10 % of the year (from day 329) are future bookings: confirmed, so the double-booking guard is measured too
    b.status = day >= 329 ? 'confirmed' : ['completed','completed','completed','completed','completed','completed','completed','completed','cancelled','no_show'][i % 10];
    docs.push(b);
  }
  d.bookings.insertMany(docs, {ordered: false});
}
print('inserted ' + d.bookings.countDocuments() + ' in ' + ((Date.now()-t0)/1000).toFixed(1) + ' s');
db.adminCommand({fsync: 1});
const s = d.runCommand({collStats: 'bookings', scale: 1});
print(JSON.stringify({count: s.count, avgObjSize: s.avgObjSize, size: s.size, storageSize: s.storageSize, totalIndexSize: s.totalIndexSize, indexSizes: s.indexSizes}, null, 1));
const ss = db.serverStatus().wiredTiger.cache['maximum bytes configured'];
print('wiredTiger cache max bytes: ' + ss);
print('confirmed: ' + d.bookings.countDocuments({status: 'confirmed'}));
const g = d.bookings.findOne({status: 'confirmed'});
print('guard lookup: ' + JSON.stringify(d.bookings.find({courtId: g.courtId, slotStart: g.slotStart, status: 'confirmed'}).explain('executionStats').executionStats, ['nReturned','totalKeysExamined','totalDocsExamined','executionTimeMillis']) + ' index ' + JSON.stringify(d.bookings.find({courtId: g.courtId, slotStart: g.slotStart, status: 'confirmed'}).explain().queryPlanner.winningPlan.inputStage.indexName));
print('availability: ' + JSON.stringify(d.bookings.find({clubId: clubs[7], businessDate: '2026-06-15', status: {$in:['confirmed','completed','no_show']}}).explain('executionStats').executionStats, ['nReturned','totalKeysExamined','totalDocsExamined','executionTimeMillis']));
