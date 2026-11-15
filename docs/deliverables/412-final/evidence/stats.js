const d = db.getSiblingDB('padelhub');
print(['coll','count','avgObjSize','size','storageSize','nindexes','totalIndexSize'].join('\t'));
for (const c of d.getCollectionNames().sort()) {
  const s = d.runCommand({collStats: c});
  print([c, s.count, s.avgObjSize||0, s.size, s.storageSize, s.nindexes, s.totalIndexSize].join('\t'));
}
const ix = d.runCommand({collStats:'bookings'}).indexSizes; printjson(ix);
print('bookings bsonsize avg/max: ' + JSON.stringify(d.bookings.aggregate([{$group:{_id:null,avg:{$avg:{$bsonSize:'$$ROOT'}},max:{$max:{$bsonSize:'$$ROOT'}},min:{$min:{$bsonSize:'$$ROOT'}}}}]).toArray()));
print('payments bsonsize avg: ' + JSON.stringify(d.payments.aggregate([{$group:{_id:null,avg:{$avg:{$bsonSize:'$$ROOT'}}}}]).toArray()));
print('payments per booking: ' + (d.payments.countDocuments()/d.bookings.countDocuments()));
print('audit avg: ' + JSON.stringify(d.audit_logs.aggregate([{$group:{_id:null,avg:{$avg:{$bsonSize:'$$ROOT'}}}}]).toArray()));
print('notif avg: ' + JSON.stringify(d.notifications.aggregate([{$group:{_id:null,avg:{$avg:{$bsonSize:'$$ROOT'}}}}]).toArray()));
print('version ' + db.version());
