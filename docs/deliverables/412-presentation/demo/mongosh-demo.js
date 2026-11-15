// mongosh helpers for the COSC 412 live demo (LOCAL dev stack only). Load once, then call the helpers.
//   docker compose cp docs/deliverables/412-presentation/demo/mongosh-demo.js mongo:/tmp/mongosh-demo.js
//   docker compose exec mongo mongosh padelhub --shell /tmp/mongosh-demo.js
// Each helper prints the exact query it runs, so the audience sees real MongoDB commands.

function showBooking(code) { // Create, verified in the DB: the document the API just inserted
  print(`> db.bookings.findOne({code: "${code}"}, {code, status, slotStart, price, payMode, "players.name", "players.shareFils"})`);
  printjson(db.bookings.findOne({ code }, { code: 1, status: 1, slotStart: 1, price: 1, payMode: 1, "players.name": 1, "players.shareFils": 1 }));
}

function badInsert() { // the strict $jsonSchema validator, bypassing the API
  print('> db.bookings.insertOne({status: "maybe", price: "free"})');
  try { db.bookings.insertOne({ status: "maybe", price: "free" }); print("inserted?!"); }
  catch (e) { print(`${e.name} code ${e.code}: ${e.errmsg}`); }
}

function explainAvailability(slug = "saar-padel-club", date) { // Read: the availability query (services/availability.py load_day)
  const club = db.clubs.findOne({ slug })._id;
  const day = date || new Date(Date.now() + 3 * 3600e3 + 86400e3).toISOString().slice(0, 10); // tomorrow in Bahrain
  print(`> db.bookings.find({clubId: <${slug}>, businessDate: "${day}", status: {$in: ["confirmed","completed","no_show"]}}).explain("executionStats")`);
  const ex = db.bookings.find({ clubId: club, businessDate: day, status: { $in: ["confirmed", "completed", "no_show"] } }).explain("executionStats");
  const st = ex.executionStats;
  print("winningPlan: " + JSON.stringify(ex.queryPlanner.winningPlan, ["stage", "inputStage", "indexName"]));
  print(`nReturned ${st.nReturned} · keysExamined ${st.totalKeysExamined} · docsExamined ${st.totalDocsExamined} · ${st.executionTimeMillis} ms`);
}

function explainSearch(q = "saar") { // the honest counter-example: club search is an escaped regex
  print(`> db.clubs.find({status: "approved", $or: [{name: /${q}/i}, {area: /${q}/i}]}).explain("executionStats")`);
  const ex = db.clubs.find({ status: "approved", $or: [{ name: { $regex: q, $options: "i" } }, { area: { $regex: q, $options: "i" } }] }).explain("executionStats");
  print("winningPlan: " + JSON.stringify(ex.queryPlanner.winningPlan, ["stage", "inputStage", "indexName"]));
  print(`keysExamined ${ex.executionStats.totalKeysExamined} · docsExamined ${ex.executionStats.totalDocsExamined} (every approved club)`);
}

function guard() { // the double-booking guard as stored
  print("> db.bookings.getIndexes() (uniq_confirmed_slot)");
  printjson(db.bookings.getIndexes().filter((i) => i.name === "uniq_confirmed_slot"));
}

print("PadelHub demo helpers: showBooking(code) · badInsert() · explainAvailability() · explainSearch() · guard()");
