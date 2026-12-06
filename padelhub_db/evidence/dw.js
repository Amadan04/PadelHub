const d = db.getSiblingDB('padelhub');
const day = '2026-06-15';
const pipeline = [
  {$match: {businessDate: day, status: {$in: ['confirmed','completed','no_show']}}},
  {$group: {_id: {clubId: '$clubId', courtId: '$courtId', date: '$businessDate'},
            bookings: {$sum: 1},
            revenue: {$sum: {$cond: [{$in: ['$status', ['completed','confirmed']]}, '$price', 0]}},
            noShows: {$sum: {$cond: [{$eq: ['$status','no_show']}, 1, 0]}}}},
  {$merge: {into: 'club_daily_stats', on: '_id', whenMatched: 'replace', whenNotMatched: 'insert'}}
];
let t = Date.now(); d.bookings.aggregate(pipeline); print('one day merge ms: ' + (Date.now()-t));
print('stats rows: ' + d.club_daily_stats.countDocuments());
const ex = d.bookings.explain('executionStats').aggregate(pipeline.slice(0,2));
const st = ex.stages ? ex.stages[0].$cursor.executionStats : ex.executionStats;
print('plan: ' + JSON.stringify(st, ['nReturned','totalKeysExamined','totalDocsExamined','executionTimeMillis']));
print(JSON.stringify(ex.stages ? ex.stages[0].$cursor.queryPlanner.winningPlan : ex.queryPlanner.winningPlan).slice(0,400));
// full year backfill
t = Date.now();
d.bookings.aggregate([pipeline[0].$match ? {$match: {status: {$in: ['confirmed','completed','no_show']}}} : {}, pipeline[1], pipeline[2]], {allowDiskUse: true});
print('full-year backfill ms: ' + (Date.now()-t) + ', rows ' + d.club_daily_stats.countDocuments());
// report: one club, one week, from bookings vs from stats
const c = d.bookings.findOne().clubId;
t = Date.now(); const a = d.bookings.find({clubId: c, businessDate: {$gte: '2026-06-08', $lte: '2026-06-14'}}).toArray().length; const ta = Date.now()-t;
const e1 = d.bookings.find({clubId: c, businessDate: {$gte: '2026-06-08', $lte: '2026-06-14'}}).explain('executionStats').executionStats;
const e2 = d.club_daily_stats.find({'_id.clubId': c, '_id.date': {$gte: '2026-06-08', $lte: '2026-06-14'}}).explain('executionStats').executionStats;
print('week from bookings: docs ' + e1.totalDocsExamined + ' keys ' + e1.totalKeysExamined + ' returned ' + e1.nReturned);
print('week from stats (no index): docs ' + e2.totalDocsExamined + ' returned ' + e2.nReturned);
d.club_daily_stats.createIndex({'_id.clubId': 1, '_id.date': 1});
const e3 = d.club_daily_stats.find({'_id.clubId': c, '_id.date': {$gte: '2026-06-08', $lte: '2026-06-14'}}).explain('executionStats').executionStats;
print('week from stats (indexed): docs ' + e3.totalDocsExamined + ' keys ' + e3.totalKeysExamined + ' returned ' + e3.nReturned);
