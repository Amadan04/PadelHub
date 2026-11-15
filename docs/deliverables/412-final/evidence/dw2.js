const d = db.getSiblingDB('padelhub');
d.bookings.createIndex({businessDate: 1, status: 1}, {name: 'day_status'});
const m = {$match: {businessDate: '2026-06-15', status: {$in: ['confirmed','completed','no_show']}}};
const g = {$group: {_id: {clubId: '$clubId', courtId: '$courtId', date: '$businessDate'}, bookings: {$sum: 1}}};
const ex = d.bookings.explain('executionStats').aggregate([m, g]);
const st = ex.stages ? ex.stages[0].$cursor.executionStats : ex.executionStats;
print(JSON.stringify(st, ['nReturned','totalKeysExamined','totalDocsExamined','executionTimeMillis']));
let t = Date.now(); d.bookings.aggregate([m, g, {$merge: {into: 'club_daily_stats', on: '_id', whenMatched: 'replace'}}]); print('one day merge ms: ' + (Date.now()-t));
print('day_status size: ' + d.runCommand({collStats:'bookings'}).indexSizes.day_status);
