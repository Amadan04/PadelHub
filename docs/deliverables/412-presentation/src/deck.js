// COSC 412 Poster/Presentation + Demo deck for PadelHub (pptxgenjs). Build with src/build.sh.
// v2 (15 Nov 2026): addresses docs/deliverables/412-presentation/REVIEW.md.
const pptxgen = require("pptxgenjs");
const path = require("path");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");

const OUT = process.argv[2];
const SH = path.resolve(__dirname, "../../_shared");
const IMG = path.join(__dirname, "img");
const AF = path.join(SH, "evidence/after-fixes-2026-11-15");
const GROUP = process.env.GROUP || ""; // e.g. GROUP="Group 4" adds the group number to the title slide

const INK = "0D1B2E", BLUE = "1F5FB8", LIME = "D7F23C", WHITE = "FFFFFF";
const TINT = "EEF3FA", TINT2 = "F6F8FB", GREY = "4A5567", MUTED = "5B6577", LINE = "D5DDE8";
const OK = "1E7F52", WARN = "B8661A", TERM = "111827", TERMTXT = "E6EDF3", TGREEN = "7EE2A8", TORANGE = "F5B25C", TBLUE = "8AB4F8";
const HEAD = "Arial", BODY = "Calibri", MONO = "Courier New";
const W = 13.333, M = 0.6;
const BODY_PT = 18; // audience-facing text; captions/footers are 14

const THEME = {
  name: "PadelHub", headFontFace: HEAD, bodyFontFace: BODY,
  colors: { dk1: INK, lt1: WHITE, dk2: BLUE, lt2: TINT, accent1: BLUE, accent2: LIME, accent3: INK,
    accent4: OK, accent5: WARN, accent6: GREY, hlink: BLUE, folHlink: "5A3FB8" },
};

const P = {
  A: { name: "Abdulla", fill: LIME, color: INK },
  Z: { name: "Ziyad", fill: BLUE, color: WHITE },
  H: { name: "Hussain", fill: INK, color: LIME },
  ALL: { name: "All three", fill: WHITE, color: INK, line: INK },
};

async function icon(Comp, color, size = 256) {
  const svg = RDS.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: String(size) }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.author = "Abdulla Madan, Ziyad Alhajri, Hussain Humood";
  pres.company = "American University of Bahrain";
  pres.title = "PadelHub: COSC 412 Poster/Presentation and Project Demo";
  pres.subject = "COSC 412 Implementation of Database Systems, Fall 2026";
  pres.theme = { headFontFace: HEAD, bodyFontFace: BODY };

  const I = {
    check: await icon(fa.FaCheck, WHITE), cross: await icon(fa.FaExclamation, WHITE),
    user: await icon(fa.FaUser, INK), mgr: await icon(fa.FaStore, WHITE), admin: await icon(fa.FaUserShield, LIME),
    db: await icon(fa.FaDatabase, WHITE), lock: await icon(fa.FaLock, WHITE), code: await icon(fa.FaCode, INK),
    play: await icon(fa.FaPlay, INK),
  };

  // ---------- layouts ----------
  pres.defineSlideMaster({ title: "PH_DARK", background: { color: INK }, objects: [] });
  pres.defineSlideMaster({
    title: "PH_CONTENT", background: { color: WHITE },
    margin: [0.5, 0.6, 0.6, 0.6],
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: M, y: 0.38, w: 9.6, h: 0.72, fontFace: HEAD, fontSize: 30, bold: true, color: INK, align: "left", valign: "middle", margin: 0 }, text: "" } },
      { text: { text: "PadelHub · COSC 412 · Fall 2026", options: { x: 1.05, y: 7.0, w: 5, h: 0.32, fontFace: BODY, fontSize: 14, color: MUTED, margin: 0 } } },
    ],
    slideNumber: { x: M, y: 7.0, w: 0.4, h: 0.32, fontFace: BODY, fontSize: 14, color: MUTED, align: "left" },
  });

  pres.defineSlideMaster({
    title: "PH_APPX", background: { color: WHITE },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: M, y: 0.5, w: 3.4, h: 2.1, fontFace: HEAD, fontSize: 26, bold: true, color: INK, align: "left", valign: "top", margin: 0 }, text: "" } },
      { text: { text: "PadelHub · COSC 412 · Fall 2026", options: { x: 1.05, y: 7.0, w: 3.2, h: 0.32, fontFace: BODY, fontSize: 14, color: MUTED, margin: 0 } } },
    ],
    slideNumber: { x: M, y: 7.0, w: 0.4, h: 0.32, fontFace: BODY, fontSize: 14, color: MUTED, align: "left" },
  });

  // ---------- helpers ----------
  const text = (s, t, o) => s.addText(t, { isTextBox: true, fontFace: BODY, color: INK, margin: 0, valign: "top", fontSize: BODY_PT, ...o });
  const box = (s, x, y, w, h, fill, extra = {}) =>
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: extra.line || fill, width: extra.lineW || 0.75 }, rectRadius: extra.r ?? 0.1 });
  function pill(s, who, label) {
    const p = P[who];
    const t = label || p.name.toUpperCase();
    const pw = Math.max(2.4, 0.5 + t.length * 0.15);
    s.addText(t, { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.25, x: W - M - pw, y: 0.47, w: pw, h: 0.52,
      fill: { color: p.fill }, line: { color: p.line || p.fill, width: 1.25 }, fontFace: BODY, fontSize: 18, bold: true, color: p.color, align: "center", valign: "middle", margin: 0, objectName: "Presenter label" });
  }
  function live(s, label) {
    s.addText([{ text: "LIVE  ", options: { bold: true, color: INK } }, { text: label, options: { color: INK } }], {
      isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.2, x: 6.2, y: 6.6, w: W - M - 6.2, h: 0.42,
      fill: { color: LIME }, line: { color: LIME }, fontFace: BODY, fontSize: 18, align: "right", valign: "middle", margin: [0, 10, 0, 10], objectName: "Live demo cue" });
  }
  function content(title, takeaway, who, pillLabel) {
    const s = pres.addSlide({ masterName: "PH_CONTENT" });
    s.addText(title, { placeholder: "title", align: "left" });
    if (takeaway) text(s, takeaway, { x: M, y: 1.1, w: W - 2 * M, h: 0.5, fontSize: 20, color: BLUE, italic: true, valign: "middle" });
    pill(s, who, pillLabel);
    return s;
  }
  function circleNum(s, x, y, d, n, fill = BLUE, color = WHITE, fs = 18) {
    s.addText(String(n), { isTextBox: true, shape: pres.shapes.OVAL, x, y, w: d, h: d, fill: { color: fill }, line: { color: fill }, fontFace: HEAD, bold: true, fontSize: fs, color, align: "center", valign: "middle", margin: 0 });
  }
  function iconCircle(s, x, y, d, fill, data) {
    s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill } });
    const p = d * 0.27;
    s.addImage({ data, x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, altText: "" });
  }
  function term(s, x, y, w, h, caption, lines, fs = 18) {
    box(s, x, y, w, h, TERM, { r: 0.08 });
    [0, 1, 2].forEach((i) => s.addShape(pres.shapes.OVAL, { x: x + 0.18 + i * 0.22, y: y + 0.16, w: 0.13, h: 0.13, fill: { color: ["F05F57", "F6BE4F", "3FC651"][i] }, line: { type: "none" } }));
    text(s, caption, { x: x + 0.9, y: y + 0.06, w: w - 1.0, h: 0.34, fontSize: 14, color: "AEB8C6", valign: "middle" });
    const runs = [];
    lines.forEach((ln, i) => {
      const segs = typeof ln === "string" ? [[ln, TERMTXT]] : ln;
      segs.forEach((sg, j) => runs.push({ text: sg[0], options: { color: sg[1] || TERMTXT, bold: !!sg[2], breakLine: j === segs.length - 1 && i < lines.length - 1 } }));
    });
    s.addText(runs, { isTextBox: true, x: x + 0.25, y: y + 0.5, w: w - 0.45, h: h - 0.6, fontFace: MONO, fontSize: fs, color: TERMTXT, valign: "top", margin: 0, paraSpaceAfter: 3 });
  }
  const arrow = (s, x1, y1, x2, y2, color = INK) =>
    s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001, flipH: x2 < x1, flipV: y2 < y1, line: { color, width: 2, endArrowType: "triangle" } });
  const notes = (s, t) => s.addNotes(t.trim().replace(/^ +/gm, ""));
  const hd = (t, al = "left") => ({ text: t, options: { bold: true, color: WHITE, fill: { color: INK }, align: al } });

  // ======================= 1. TITLE =======================
  {
    const s = pres.addSlide({ masterName: "PH_DARK" });
    s.addImage({ altText: "PadelHub 3D padel court on the live home page", path: path.join(IMG, "hero.png"), x: 7.2, y: 0, w: 6.133, h: 7.5 });
    s.addShape(pres.shapes.OVAL, { x: M, y: 0.6, w: 0.42, h: 0.42, fill: { color: LIME }, line: { type: "none" } });
    text(s, "American University of Bahrain · College of Engineering and Computing", { x: 1.15, y: 0.6, w: 6.0, h: 0.42, fontSize: 14, color: "C3CDDB", valign: "middle" });
    text(s, "PadelHub", { x: M, y: 1.4, w: 6.5, h: 1.2, fontFace: HEAD, fontSize: 60, bold: true, color: WHITE });
    text(s, "Multi-club padel court booking on MongoDB 8: transactions, RBAC, concurrency and recovery", { x: M, y: 2.6, w: 6.3, h: 1.0, fontSize: 22, color: LIME });
    text(s, `COSC 412: Implementation of Database Systems\nPoster/Presentation and Project Demo · 1 Dec 2026\nFall 2026 · Section 1${GROUP ? " · " + GROUP : ""}`, { x: M, y: 3.75, w: 6.4, h: 1.2, fontSize: 18, color: "D6DEEA", paraSpaceAfter: 2 });
    const team = [["Abdulla Madan", "S2400025", "A"], ["Ziyad Alhajri", "F2300078", "Z"], ["Hussain Humood", "F2300100", "H"]];
    team.forEach(([n, id, k], i) => {
      const x = M + i * 2.1;
      box(s, x, 5.2, 2.0, 1.25, "15263D", { r: 0.08 });
      s.addShape(pres.shapes.OVAL, { x: x + 0.15, y: 5.35, w: 0.22, h: 0.22, fill: { color: P[k].fill }, line: { color: k === "H" ? LIME : P[k].fill, width: 1.5 } });
      text(s, n, { x: x + 0.15, y: 5.62, w: 1.85, h: 0.38, fontSize: 18, bold: true, color: WHITE });
      text(s, id, { x: x + 0.15, y: 6.0, w: 1.8, h: 0.34, fontSize: 16, color: "C3CDDB" });
    });
    text(s, "Live: padelhub.devziyad.top", { x: M, y: 6.7, w: 6.2, h: 0.42, fontSize: 18, color: LIME, bold: true });
    pill(s, "ALL", "ALL · ABDULLA OPENS");
    notes(s, `
      PRESENTER: Abdulla (opens for the team). Time: 0:15 (15-min plan) / 0:45 (full plan).
      Good morning. We are Abdulla Madan, Ziyad Alhajri and Hussain Humood, and this is PadelHub, a multi-club padel court booking system for Bahrain, built on MongoDB 8.
      Each of us presents the parts we built and runs the matching live demo against MongoDB: I cover the architecture, the data model and the booking transaction; Ziyad covers queries and indexes, CRUD and optimistic concurrency; Hussain covers RBAC, injection defence, security and the backup and restore drill. Instead of one long demo at the end, we demo each topic right after its slide.
      Hand over: "Ziyad will start with the problem."`);
  }

  // ======================= 2. PROBLEM AND USERS =======================
  {
    const s = content("The problem and who uses PadelHub", "A court slot is scarce, and many players want it at the same moment", "Z");
    text(s, [
      { text: "Clubs take bookings by WhatsApp, phone or paper", options: { bullet: true, breakLine: true } },
      { text: "Double bookings, no record of who paid, no way to compare clubs", options: { bullet: true } },
    ], { x: M, y: 1.8, w: 6.4, h: 1.4, fontSize: 20, paraSpaceAfter: 8 });
    box(s, M, 3.25, 6.4, 0.95, TINT, { r: 0.08 });
    text(s, [{ text: "Core DB challenge: ", options: { bold: true, color: BLUE } }, { text: "a slot is never sold twice, even when 50 players press Book together." }],
      { x: M + 0.2, y: 3.3, w: 6.0, h: 0.85, fontSize: 20, valign: "middle" });
    const roles = [
      [I.user, LIME, "Player", "search, book, split, cancel, review"],
      [I.mgr, BLUE, "Club manager", "own club only: courts, hours, prices"],
      [I.admin, INK, "Administrator", "clubs, roles, moderation, audit log"],
    ];
    roles.forEach(([ic, fill, r, d], i) => {
      const y = 4.4 + i * 0.82;
      iconCircle(s, M, y, 0.64, fill, ic);
      text(s, [{ text: r + ": ", options: { bold: true } }, { text: d, options: { color: GREY } }], { x: M + 0.85, y, w: 5.6, h: 0.64, fontSize: 20, valign: "middle" });
    });
    const stats = [["5", "clubs live (+2 pending)"], ["14", "courts at live clubs"], ["90 min", "fixed slot grid"], ["BHD", "3 decimals, Decimal128"]];
    stats.forEach(([n, l], i) => {
      const x = 7.4 + (i % 2) * 2.7, y = 1.8 + Math.floor(i / 2) * 2.55;
      box(s, x, y, 2.55, 2.35, TINT2, { line: LINE });
      text(s, n, { x: x + 0.2, y: y + 0.3, w: 2.2, h: 1.0, fontFace: HEAD, fontSize: 44, bold: true, color: BLUE, valign: "middle" });
      text(s, l, { x: x + 0.2, y: y + 1.35, w: 2.2, h: 0.85, fontSize: 18, color: GREY });
    });
    notes(s, `
      PRESENTER: Ziyad. Time: 0:40 (15-min) / 1:00 (full).
      Padel has grown fast in Bahrain, but most clubs still take bookings through WhatsApp, phone calls or paper sheets. That leads to double-booked courts, no record of who paid, and no way to compare clubs. That is the problem statement from our proposal.
      Three roles: players search, book, split the cost, cancel, join a waitlist and review; club managers run only their own club; administrators approve clubs, manage users and roles, moderate reviews and read the audit log.
      The core database problem: a slot is scarce and many people may request it at the same moment, so it must never be sold twice.
      Seed data: 7 clubs (5 approved and live, 2 pending), 19 courts in total, 14 of them at the live clubs (4+3+2+3+2). Fixed 90-minute slots. Money in BHD with three decimals, stored as Decimal128; shares as integer fils.
      Hand over: "Abdulla will show the architecture."`);
  }

  // ======================= 3. ARCHITECTURE =======================
  {
    const s = content("Database architecture", "One origin, one replica set, no database port open to the internet", "A");
    const row = [
      ["Browser", "React SPA", INK],
      ["Cloudflare", "TLS +\ntunnel", "C46A1F"],
      ["app", "FastAPI\n+ SPA", BLUE],
      ["mongo:8.0", "replica set\nrs0, keyFile", "166A4E"],
      ["backup", "hourly\nmongodump", "166A4E"],
    ];
    const bw = 2.06, gap = 0.45, y = 1.8, bh = 1.55;
    row.forEach(([t, d, fill], i) => {
      const x = M + i * (bw + gap);
      box(s, x, y, bw, bh, fill, { r: 0.08 });
      text(s, t, { x: x + 0.14, y: y + 0.1, w: bw - 0.28, h: 0.42, fontSize: 20, bold: true, color: WHITE });
      text(s, d, { x: x + 0.14, y: y + 0.55, w: bw - 0.28, h: 0.95, fontSize: 18, color: WHITE });
      if (i < row.length - 1) arrow(s, x + bw + 0.04, y + bh / 2, x + bw + gap - 0.04, y + bh / 2);
    });
    const mx = M + 3 * (bw + gap);
    box(s, mx + bw / 2 - 2.6, 3.65, 5.2, 0.6, TINT, { line: LINE });
    text(s, [{ text: "setup (one-off, as root): ", options: { bold: true } }, { text: "validators + 34 indexes" }], { x: mx + bw / 2 - 2.5, y: 3.67, w: 5.0, h: 0.56, valign: "middle", align: "center" });
    arrow(s, mx + bw / 2, 3.65, mx + bw / 2, y + bh + 0.02, GREY);
    const cards = [
      [I.db, BLUE, "Why a 1-node replica set?", "Transactions need one. With one node, majority = 1, so no failover yet; a 3-node set later needs no code change."],
      [I.lock, INK, "Least-privilege DB users", "App: custom CRUD-only role, no drop or index changes. Backup: backup role. Root: setup only."],
      [I.code, LIME, "FastAPI in the Express role", "The brief suggests Node/Express; both proposals chose FastAPI + PyMongo (T7)."],
    ];
    cards.forEach(([ic, fill, t, d], i) => {
      const x = M + i * 4.1, cy = 4.45;
      box(s, x, cy, 3.93, 2.35, TINT2, { line: LINE });
      iconCircle(s, x + 0.15, cy + 0.15, 0.52, fill, ic);
      text(s, t, { x: x + 0.8, y: cy + 0.15, w: 3.05, h: 0.52, bold: true, valign: "middle" });
      text(s, d, { x: x + 0.15, y: cy + 0.8, w: 3.65, h: 1.5, color: GREY });
    });
    notes(s, `
      PRESENTER: Abdulla. Time: 0:40 (15-min) / 1:15 (full). (I built the Docker stack, the self-hosting image and compose file, and CI/CD.)
      The browser talks to Cloudflare, which ends TLS and forwards through an outbound-only tunnel, so the server opens no inbound ports. One app container runs FastAPI and serves the built React app on the same origin. MongoDB 8 runs as a single-node replica set rs0 with keyFile authentication on the internal Docker network only; it has no published port.
      Why a replica set with one node? Multi-document transactions require a replica set (or a sharded cluster). Our transactions use majority read and write concern, but be clear: with one member, "majority" is one node, so it gives the same durability as a journaled write and no failover. The benefit is that the code is already written for majority; adding two secondaries gives real replication and automatic failover with no code change.
      A one-off setup container applies the 14 strict validators and 34 secondary indexes as root, then exits. The app connects as padelhub_app, which has only our custom role padelhubApp: find, insert, update, remove and a few read-only listing actions on padelhub. In the 15 Nov re-run, drop, dropIndex, createIndex, collMod and dropDatabase as padelhub_app all returned Unauthorized (code 13). Backups run as padelhub_backup (built-in backup role). Root is used by the setup container and for restores (restore.sh takes an authenticated RESTORE_URI), because mongorestore needs the restore role. mongod runs with --noscripting, so no server-side JavaScript ($where, $function) can run.
      The brief suggests a Node/Express API; both our proposals chose FastAPI with the PyMongo async driver (decision T7), which fills the same role.
      Local demo note: the laptop runs the dev stack, which has no access control. The demo override (demo/compose.demo.yml) binds MongoDB, the API and Mailpit to 127.0.0.1 only, so nothing is reachable from the room's network. Production uses deploy/compose.yaml with keyFile auth, three users, --noscripting and no published MongoDB port.
      Hand over to slide 4 (still me).`);
  }

  // ======================= 4. SCHEMA + ER =======================
  {
    const s = content("Schema: 14 collections, embed vs reference", null, "A");
    const erH = 5.3, erW = erH * (1320 / 1024);
    s.addImage({ altText: "ER diagram of the core collections: clubs, courts and bookings, with the version and fence fields and the double-booking guard index", path: path.join(IMG, "er-core-v2.png"), x: M, y: 1.18, w: erW, h: erH });

    const ex = M + erW + 0.25, ew = W - M - ex;
    const er = [
      ["EMBED", LIME, INK, "bookings.players[]\u00A01–4, clubs.priceBands[]\u00A0≤\u00A030, courts.blocks[]\u00A0≤\u00A050"],
      ["REFERENCE", BLUE, WHITE, "payments, reviews, waitlist, audit_logs: they grow or must stay immutable"],
    ];
    text(s, "Embed what is bounded and read with its parent; reference what grows or must stay immutable.", { x: ex, y: 1.18, w: ew, h: 1.1, fontSize: 20, color: BLUE, italic: true });
    er.forEach(([tag, fill, col, body], i) => {
      const y = 2.4 + i * 1.5;
      box(s, ex, y, ew, 1.38, TINT2, { line: LINE });
      s.addText(tag, { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.15, x: ex + 0.15, y: y + 0.13, w: 1.7, h: 0.4, fill: { color: fill }, line: { color: fill }, fontFace: HEAD, fontSize: 16, bold: true, color: col, align: "center", valign: "middle", margin: 0 });
      text(s, body, { x: ex + 0.15, y: y + 0.58, w: ew - 0.3, h: 0.78 });
    });
    box(s, ex, 5.45, ew, 1.35, INK, { r: 0.08 });
    text(s, [{ text: "Strict $jsonSchema on all 14", options: { bold: true, color: LIME, breakLine: true } }, { text: "A bad direct insert fails with code 121 (live after slide 8)", options: { color: WHITE } }],
      { x: ex + 0.15, y: 5.5, w: ew - 0.3, h: 1.25, valign: "middle" });
    notes(s, `
      PRESENTER: Abdulla. Time: 0:45 (15-min) / 1:15 (full). (I wrote the schema validators and indexes, schema.py.)
      The diagram shows the core of the 14 collections (clubs, courts, bookings); the referenced collections are listed on the right, and the full diagram with the 7 supporting collections (sessions, tokens, notifications, audit_logs, avatars, booking_day_counters, idempotency_keys) is in the appendix.
      Our rule: embed what is bounded and always read with its parent. A booking embeds its 1 to 4 players with each share in integer fils; a club embeds its schedule and price bands; a court embeds its maintenance blocks. Every embedded array has a cap in the validator, so a document can never grow without limit.
      Reference what grows without limit, is shared, or must stay immutable: the payments ledger is append-only, and reviews, the waitlist and the audit log are their own collections. The waitlist moved out of the court document for exactly this reason (decision D2).
      Every collection has a strict $jsonSchema validator with validationAction error and additionalProperties false; I will show a direct insert being rejected with code 121 right after slide 8.
      The yellow box under bookings is the double-booking guard, the unique partial index; it is the subject of slide 8. Clubs and courts carry a version field for optimistic concurrency (slide 9), and courts also carry the fence that every booking transaction writes first (slide 8).
      Hand over: "Ziyad will show how the indexes serve the queries."`);
  }

  // ======================= 5. INDEXING =======================
  {
    const s = content("Indexing: the hot lookups are index scans", "explain('executionStats') on availability, the double-booking guard and My bookings", "Z");
    const q = [
      ["Availability grid", "club_day", "5 keys → 4 docs"],
      ["Double-booking guard", "uniq_confirmed_slot", "1 key → 1 doc"],
      ["My bookings", "player_newest", "20 keys → 20 docs"],
    ];
    q.forEach(([name, idx, cost], i) => {
      const y = 1.8 + i * 1.2;
      box(s, M, y, 6.0, 1.08, TINT2, { line: LINE });
      text(s, name, { x: M + 0.2, y: y + 0.1, w: 3.2, h: 0.42, bold: true });
      s.addText("IXSCAN " + idx, { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.15, x: M + 0.2, y: y + 0.56, w: 3.5, h: 0.4, fill: { color: LIME }, line: { color: LIME }, fontFace: MONO, fontSize: 14, bold: true, color: INK, align: "center", valign: "middle", margin: 0 });
      text(s, cost, { x: M + 3.8, y: y + 0.1, w: 2.1, h: 0.9, color: GREY, valign: "middle", align: "right" });
    });
    text(s, [
      { text: "34", options: { fontFace: HEAD, fontSize: 40, bold: true, color: BLUE } },
      { text: "  secondary indexes, ", options: { color: GREY } },
      { text: "6", options: { fontFace: HEAD, fontSize: 40, bold: true, color: BLUE } },
      { text: "  of them TTL", options: { color: GREY } },
    ], { x: M, y: 5.45, w: 6.0, h: 0.8, valign: "middle" });
    const rx = 7.0, rw = W - M - rx;
    box(s, rx, 1.8, rw, 5.0, "FFF4E5", { r: 0.08 });
    text(s, "Not index-served (honest)", { x: rx + 0.2, y: 1.92, w: rw - 0.4, h: 0.42, bold: true, color: WARN, fontSize: 20 });
    text(s, [
      { text: "Club search: ", options: { bold: true, fontSize: 20 } },
      { text: "IXSCAN on status only, then the escaped regex filters every approved club (5 of 5 examined). Fine at 5 clubs, a scan at scale.", options: { breakLine: true } },
      { text: " ", options: { breakLine: true, fontSize: 8 } },
      { text: "4 unused indexes dropped: ", options: { bold: true } },
      { text: "2 text, the 2dsphere, payments.club_ledger had no query, and every index costs writes (P-33)." },
    ], { x: rx + 0.2, y: 2.45, w: rw - 0.4, h: 4.25, fontSize: 20 });
    notes(s, `
      PRESENTER: Ziyad. Time: 0:40 (15-min) / 1:15 (full). (I built the search and availability API and the slot grid these queries serve.)
      We checked the real queries with explain('executionStats'). The availability grid, which every club page loads, filters bookings by club, business date and status and uses the compound index club_day: 5 keys examined, 4 documents returned, 1 millisecond. The guard lookup uses uniq_confirmed_slot: 1 key, 1 document. "My bookings" uses player_newest on the embedded players.userId, newest first. I run the availability explain live after slide 9.
      To be precise about what is NOT index-served: club search on the Play tab runs a case-insensitive regex on name and area. The planner uses status_gov for status = approved, then fetches every approved club and filters by the regex in memory: 5 of 5 documents examined (checked on the local stack, 15 Nov). That is fine for 5 clubs; at scale we would add a text index back for search, or use Atlas Search.
      Index audit (decision P-33): four indexes had no query: the text indexes on users and clubs, the 2dsphere on clubs.location (we dropped "near me", decision D3), and payments.club_ledger (reports aggregate bookings, not payments). Each index slows every write, so we dropped them; the setup script removes them on existing databases too. The 15 Nov re-run shows them gone.
      34 secondary indexes in total (48 with _id); 6 are TTL indexes that expire sessions, tokens, idempotency keys, day counters, notifications (180 days) and audit logs (1 year).
      Hand over to slide 6 (still me).`);
  }

  // ======================= 6. CRUD =======================
  {
    const s = content("CRUD through the API, shown live", "Every multi-document write: input guard → RBAC → Pydantic → service → run_txn", "Z");
    const rows = [
      ["C", LIME, "bookings.insert_one() in run_txn", "Abdulla · race + findOne", "A"],
      ["R", "CFE0FA", "bookings.find({clubId, date, status})", "Ziyad · explain()", "Z"],
      ["U", LIME, "clubs.update_one({_id, version}, …)", "Ziyad · two windows", "Z"],
      ["D", "CFE0FA", "reviews.delete_one() + $inc rating", "Hussain · delete review", "H"],
    ];
    rows.forEach(([op, fill, mongo, who, k], i) => {
      const y = 1.8 + i * 1.08;
      box(s, M, y, W - 2 * M, 0.95, TINT2, { line: LINE });
      s.addText(op, { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: M + 0.12, y: y + 0.12, w: 0.72, h: 0.72, fill: { color: fill }, line: { color: fill }, fontFace: HEAD, fontSize: 26, bold: true, color: INK, align: "center", valign: "middle", margin: 0 });
      text(s, mongo, { x: M + 1.05, y: y + 0.1, w: 7.3, h: 0.75, fontFace: MONO, valign: "middle" });
      s.addText(who, { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.2, x: 9.05, y: y + 0.18, w: 3.55, h: 0.6, fill: { color: P[k].fill }, line: { color: P[k].fill }, fontFace: BODY, fontSize: 18, bold: true, color: P[k].color, align: "center", valign: "middle", margin: 0 });
    });
    text(s, "37 operations run in a transaction. Booking, payment, manager and admin changes write their audit row inside that same transaction.",
      { x: M, y: 6.15, w: W - 2 * M, h: 0.7, color: GREY });
    notes(s, `
      PRESENTER: Ziyad. Time: 0:20 (15-min: point at the four letters only; they are all shown live) / 1:00 (full). (I wrote the FastAPI scaffold and the manager settings API.)
      94 API operations in 11 routers. Every request passes the same pipeline: a middleware input guard, the RBAC policy dependency, a Pydantic model with extra fields forbidden, the service, and run_txn for writes.
      Each CRUD letter is demonstrated live by the person who owns that code:
      C, Create: POST /api/v1/bookings inserts the booking inside the booking transaction. Abdulla shows the race winner's document in mongosh after slide 8.
      R, Read: GET /api/v1/clubs/{slug}/availability runs bookings.find on clubId, businessDate and status, plus a $group on the waitlist. I show its explain() after slide 9.
      U, Update: PUT/PATCH /api/v1/manager/club does update_one with the version in the filter and $inc version. I show the conflict in two browser windows after slide 9.
      D, Delete: DELETE /api/v1/reviews/{id} deletes the review and decrements the club's rating counters in one transaction. Hussain runs it after slide 10.
      Precise audit claim: 37 call sites run a transaction (grep "await run_txn(" in backend/app); booking, payment, cancellation, manager and admin changes write their audit row inside the same transaction. Some writes have no audit row (avatar changes, the review-prompt and payment-reminder jobs) and a few writes are single-document updates outside a transaction (the lockout counter, review reports, idempotency rows).
      Hand over: "Hussain will show who is allowed to call these."`);
  }

  // ======================= 7. RBAC =======================
  {
    const s = content("RBAC: deny by default, tested per role", "Live status codes from the local API, 5 identities (excerpt of the 16-endpoint matrix)", "H");
    const C2 = (c) => {
      const n = parseInt(c, 10);
      const fill = n < 300 ? "DCF5E6" : n === 404 ? "DCE8FA" : n === 401 ? "EEF0F3" : "FDE8D4";
      const color = n < 300 ? OK : n === 404 ? BLUE : n === 401 ? GREY : "8A4A0E";
      return { text: c, options: { align: "center", bold: true, fill: { color: fill }, color, italic: n === 404 } };
    };
    const ep = (t) => ({ text: t, options: { fontFace: MONO, fontSize: 18 } });
    const data = [
      ["GET /me", "401", "200", "200", "200", "200"],
      ["GET /bookings/{other's}", "401", "404", "200", "404", "200"],
      ["POST /bookings", "401", "201", "403", "403", "403"],
      ["GET /manager/today", "401", "403", "200", "200", "403"],
      ["GET /manager/bookings/{A}", "401", "403", "200", "404", "403"],
      ["GET /admin/audit", "401", "403", "403", "403", "200"],
    ];
    const rows = [[hd("Endpoint"), hd("Guest", "center"), hd("Player", "center"), hd("Mgr A", "center"), hd("Mgr B", "center"), hd("Admin", "center")]]
      .concat(data.map((r) => [ep(r[0])].concat(r.slice(1).map(C2))));
    s.addTable(rows, { x: M, y: 1.8, w: 8.65, colW: [3.95, 0.94, 0.94, 0.94, 0.94, 0.94], fontFace: BODY, fontSize: 18, color: INK, border: { type: "solid", color: WHITE, pt: 2 }, valign: "middle", rowH: 0.58, margin: [3, 5, 3, 5] });
    text(s, [{ text: "401 not logged in · 403 wrong role", options: { breakLine: true } }, { text: "404 hidden, no leak · Mgr B = other club" }], { x: M, y: 5.98, w: 8.65, h: 0.8, fontSize: 18, color: GREY });
    const cards = [
      ["94 routes, 0 without a policy", "A unit test fails the build if one is missing."],
      ["User re-read every request", "Deactivated → 403; role change → old token 401."],
      ["Club scope from the DB", "Mgr B gets 404 on club A's data."],
    ];
    cards.forEach(([t, d], i) => {
      const y = 1.8 + i * 1.68;
      box(s, 9.5, y, W - M - 9.5, 1.52, TINT2, { line: LINE });
      text(s, t, { x: 9.65, y: y + 0.1, w: 3.0, h: 0.7, bold: true, color: BLUE });
      text(s, d, { x: 9.65, y: y + 0.78, w: 3.0, h: 0.7 });
    });
    notes(s, `
      PRESENTER: Hussain. Time: 0:35 (15-min) / 1:15 (full). (I built the authentication API, the admin API and console, and the input guard. Abdulla wrote the route-policy unit test as backup work in my area.)
      RBAC is deny by default and enforced on the API; the frontend guards are only for user experience. Every one of the 94 routes declares exactly one policy (public, any logged-in user, or a role), and test_rbac_policy fails the build otherwise.
      The table is an excerpt of the matrix we ran against the local API with five identities. Guests get 401 on everything that is not public. Only players can create bookings. Manager B gets 404, not 403, on club A's resources, so we do not reveal that they exist. 404 cells are also in italics so the table reads without colour.
      Each request re-reads the user from MongoDB: a deactivated account gets 403, and a role change increments tokenVersion so an old token gets 401 immediately.
      At the database level the app's MongoDB user has a custom CRUD-only role: it cannot drop collections or indexes or change validators (slide 12).
      Hand over to slide 8: "Abdulla will show the booking transaction."`);
  }

  // ======================= 8. TRANSACTIONS + RACE =======================
  {
    const s = content("Transactions: 50 players, one court, one slot", "The court fence puts the bookings in order; the unique partial index guarantees one winner", "A");
    text(s, "POST /bookings, one run_txn:", { x: M, y: 1.8, w: 6.0, h: 0.42, bold: true, color: BLUE });
    const steps = ["bump court fence, re-check rules", "insert booking {status: confirmed}", "upsert day counter (max 2/day)", "charge card once (simulated)", "insert payment, notification, audit", "commit (w: majority)"];
    steps.forEach((a, i) => {
      const y = 2.3 + i * 0.53;
      circleNum(s, M, y + 0.02, 0.46, i + 1, i === 1 ? LIME : BLUE, i === 1 ? INK : WHITE);
      text(s, a, { x: M + 0.65, y, w: 5.4, h: 0.52, valign: "middle" });
    });
    box(s, M, 5.5, 6.0, 1.0, LIME, { r: 0.08 });
    text(s, [{ text: "Losers: fence conflict → retry → E11000 → 409", options: { bold: true, breakLine: true } }, { text: "263–372 retries per race (serverStatus, 16 Nov)" }],
      { x: M + 0.18, y: 5.53, w: 5.7, h: 0.94, valign: "middle" });
    const st = [["1", "201 created", OK], ["49", "409 taken", WARN], ["0", "5xx errors", BLUE]];
    st.forEach(([n, l, c], i) => {
      const x = 6.9 + i * 1.98;
      box(s, x, 1.8, 1.85, 1.45, TINT2, { line: LINE });
      text(s, n, { x, y: 1.85, w: 1.85, h: 0.85, fontFace: HEAD, fontSize: 44, bold: true, color: c, align: "center", valign: "middle" });
      text(s, l, { x, y: 2.72, w: 1.85, h: 0.42, align: "center", color: GREY });
    });
    term(s, 6.9, 3.4, W - M - 6.9, 1.85, "(evidence run, 15–16 Nov)", [
      "confirmed rows for slot = 1",
      "p50 866 ms · p95 1,134 ms",
      [["RESULT: ", TERMTXT], ["PASS", TGREEN, true]],
    ], 18);
    box(s, 6.9, 5.4, W - M - 6.9, 1.1, TINT, { r: 0.08 });
    text(s, [{ text: "Charged once: ", options: { bold: true, color: BLUE } }, { text: "a retry reuses the charge; a refund only after a confirmed rollback." }],
      { x: 7.05, y: 5.43, w: W - M - 7.2, h: 1.04, valign: "middle" });
    live(s, "Abdulla: race · findOne · code 121");
    notes(s, `
      PRESENTER: Abdulla. Time: 0:55 + live 1:15 (15-min) / 1:30 + live 2:00 (full). (I wrote the transaction helper run_txn and the booking transaction; Ziyad wrote the k6 race test that reproduces the result.)
      A booking is one transaction (backend/app/services/bookings.py, run_txn in backend/app/db/transactions.py: with_transaction, read concern majority, write concern majority, primary). Inside it: first $inc the court's fence field and re-read the club and court, then re-check the booking rules (blocks, opening hours, horizon, status); insert the booking as confirmed; upsert the player's day counter; charge the card; insert the payment, the notification and the audit row; commit. Any exception aborts all of it.
      Why a fence if the unique index already prevents double booking? The index stops two bookings for the same slot. The fence stops a different anomaly: write skew between a booking and a block, closed day or schedule change, where no unique key is shared. Under snapshot isolation both could commit, because neither writes what the other read. Every block, court edit and club settings change also writes the fence of the club's courts, so the two transactions always touch the same document; one gets a write conflict, is retried and sees the other (decision P-38; tests in test_write_skew.py, 3 cases). Scope, honestly: this covers online bookings. Manager walk-ins take the same fence since commit 0d1d72a, so this covers every booking path (test_write_skew.py, 6 cases: 3 for online bookings, 3 for walk-ins).
      The guard is the unique partial index uniq_confirmed_slot on {courtId, slotStart}, only for status "confirmed", so cancelled bookings do not block the slot. Because slots are a fixed 90-minute grid, "overlap" means exactly "same court and same start".
      Result in the evidence re-run after the fixes (15 Nov, main 94f39f2): 50 different verified players, same slot, one asyncio gate: exactly 1 created, 49 SLOT_TAKEN, 0 server errors, one confirmed row; p50 866 ms, p95 1,134 ms, 1.3 s wall time. The same assertion runs in CI on every pull request.
      Precise mechanics with the fence (what happens to the 49 losers):
      1. The first write of every booking transaction is $inc on the court's fence. The first transaction to do it holds an uncommitted write on the court document.
      2. The other 49 hit that document at step 1. Inside a transaction MongoDB does not wait: it aborts them at once with WriteConflict, labelled TransientTransactionError, and with_transaction re-runs their callbacks (for up to 120 s).
      3. A retry also conflicts with any other loser holding the fence at that moment, so the losers pass the court document roughly one at a time.
      4. A retry that starts after the winner commits passes the fence, re-checks the rules, and only then inserts: E11000 on uniq_confirmed_slot, which the API maps to 409 SLOT_TAKEN with alternatives.
      Measured on main 94f39f2 (16 Nov, local stack, 3 runs, demo/rehearsal-race-retries.txt): serverStatus().transactions rose by 313 to 422 started, 1 committed, 312 to 421 aborted, and metrics.operation.writeConflicts by 263 to 372. So 50 requests needed 263 to 372 extra attempts, 5 to 7 per loser; every loser's last attempt aborts on E11000. Correctness is unchanged: 1 created, 49 SLOT_TAKEN, 0 server errors in every run. Race latency on this laptop ranged from p95 0.9 s to 3.5 s across runs; the evidence run is p95 1,134 ms. All are above our 500 ms target, which stays open (P-12). The time is retries through one court document plus 49 alternative searches in one API process.
      Live laptop vs evidence: the p95 on the slide is the evidence run (15–16 Nov). The live laptop is slower: rehearsal p95 0.9–3.5 s, so if the live number is higher, say so and point at the evidence label.
      The cost of the fence: it is per court, so bookings for different slots on the same court now serialise too. Measured (3 runs): 8 players sent 8 requests for 8 different slots on one court at the same instant; 7 bookings were created and 1 got 409 SLOT_TAKEN (one slot was already taken). Those 8 requests needed 22 to 28 retries; p50 was 106 to 160 ms. Acceptable because a court has about 10 bookable 90-minute slots a day and the transactions are short. The next step is a finer fence: one document per (court, business date), so different days never conflict.
      Majority on one node: with a single member, w: majority is acknowledged by that one node (journaled). It is correct but it is not replication; a 3-node replica set is the next step.
      Charged once (decision P-37): the charge sits inside the callback, which the driver re-runs (as the race shows, often), so the charge is wrapped in ChargeOnce, which lives outside the callback. The first run charges; a re-run for the same amount reuses that charge; if the transaction finally fails, the charge is voided (refunded). Tests: test_charge_once.py (a transient retry charges once; a charge from a rolled-back booking is refunded). Ambiguous commits (commit 6c95328): if the transaction raises although the commit may have gone through (commit result unknown after the driver's retries, or a network error after the commit), the charge is refunded only after confirming the rollback: the charge's payments row, written in the same transaction, is read back. Found: the charge stays and the request answers as a success. Not found: refunded. Unreadable: kept and logged for reconciliation, never refunded blindly. With a real gateway we would still authorise inside the transaction and capture after commit through an outbox.
      LIVE (after this slide): run the race, show the winner's document in mongosh, then a direct insert rejected with code 121. Commands: DEMO-SCRIPT.md section 3.2.
      Hand over: "Ziyad shows the other way a write can lose safely."`);
  }

  // ======================= 9. VERSION CONFLICT + ROLLBACK =======================
  {
    const s = content("Optimistic versioning and rollback", "Two more ways a write loses safely: a stale version, and a failure mid-transaction", "Z");
    const cw = 5.95;
    box(s, M, 1.8, cw, 4.7, TINT2, { line: LINE });
    text(s, "Two sessions save the same club", { x: M + 0.2, y: 1.9, w: cw - 0.4, h: 0.45, bold: true, fontSize: 20 });
    const seq = [["both load", "version 1", BLUE], ["first save", "200 → version 2", OK], ["second save", "409 + latest", WARN]];
    seq.forEach(([a, b, c], i) => {
      const y = 2.45 + i * 0.62;
      text(s, a, { x: M + 0.2, y, w: 2.4, h: 0.52, valign: "middle" });
      s.addText(b, { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, x: M + 2.7, y: y + 0.02, w: 3.05, h: 0.5, fill: { color: c }, line: { color: c }, fontFace: BODY, fontSize: 18, bold: true, color: WHITE, align: "center", valign: "middle", margin: 0 });
    });
    term(s, M + 0.2, 4.4, cw - 0.4, 1.95, "manager_settings.py", [
      "update_one(",
      " {_id, version: 1},",
      " {$set, $inc: {version: 1}})",
      [["matched 0 → 409", TORANGE]],
    ], 18);
    const rx = M + cw + 0.23;
    box(s, rx, 1.8, cw, 4.7, TINT2, { line: LINE });
    text(s, "Card declined mid-transaction → 402", { x: rx + 0.2, y: 1.9, w: cw - 0.4, h: 0.45, bold: true, fontSize: 20 });
    const tr = [["bookings", "158", "158"], ["payments", "159", "159"], ["notifications", "7", "7"], ["audit_logs", "6", "6"], ["day counters", "1", "1"], ["idempotency_keys*", "50", "51"]];
    const rows = [[hd("collection"), hd("before", "center"), hd("after", "center")]].concat(tr.map((r, i) => [{ text: r[0], options: { fontFace: MONO, fontSize: 18 } }, { text: r[1], options: { align: "center" } }, { text: r[2], options: { align: "center", bold: true, color: i === 5 ? WARN : OK } }]));
    s.addTable(rows, { x: rx + 0.2, y: 2.45, w: cw - 0.4, colW: [3.15, 1.2, 1.2], fontFace: BODY, fontSize: 18, color: INK, border: { type: "solid", color: LINE, pt: 0.75 }, fill: { color: WHITE }, rowH: 0.42, valign: "middle", margin: [2, 8, 2, 8] });
    text(s, "* the key keeps the 402, so a retried request replays it", { x: rx + 0.2, y: 5.45, w: cw - 0.4, h: 0.5, fontSize: 15, color: GREY });
    text(s, [{ text: "Retry with 4242 … → " }, { text: "201", options: { bold: true, color: OK } }, { text: ": the slot was left free" }], { x: rx + 0.2, y: 5.85, w: cw - 0.4, h: 0.55 });
    live(s, "Ziyad: two windows → 409 · live explain()");
    notes(s, `
      PRESENTER: Ziyad. Time: 0:35 + live 1:15 (15-min) / 1:15 + live 2:00 (full). (I built the manager settings API with optimistic versioning and the club settings screens it serves; the rollback case uses Abdulla's booking transaction.)
      Left: club settings are edited by people, so locking would be wrong; we use optimistic concurrency. The club document has a version. The update filter includes the version the client loaded and increments it. In the test, two sessions of the same manager loaded version 1 and saved at the same moment: whichever save arrived first got 200 and version 2 (in the script output that can be session A or B), and the second matched nothing and got 409 VERSION_CONFLICT with the latest document. The database shows version 2 and exactly one write. Courts use the same pattern.
      Right: atomic rollback. We booked with the test card that is always declined. The decline happens inside the transaction after the booking, counter, notification and audit writes; result 402 CARD_DECLINED and no new row in any of them. The idempotency_keys row does change, 50 to 51: the key keeps the 402 response, so a retried request gets the same 402 back. Numbers from the re-run after the fixes, 15 Nov. Retrying with the good card gives 201, proving the slot was left free.
      Fixed since the first run: the Idempotency-Key is now reserved before the work runs, so a duplicate sent in parallel waits for the first request and gets the same response. Re-run, section 4 of the output: 201, then 201 replayed with the same booking code, one booking, no SLOT_TAKEN.
      LIVE (after this slide): two browser windows side by side, both logged in as the Saar manager; change the address in both, save A, then save B: B shows "Someone else changed these settings." Then the availability explain() in mongosh: IXSCAN club_day (the key and document numbers depend on the day; the plan is the point). Commands: DEMO-SCRIPT.md section 3.3.
      Hand over: "Hussain will show what happens to malicious input."`);
  }

  // ======================= 10. VALIDATION + INJECTION =======================
  {
    const s = content("Validation and injection defence", "Anything that is not plain data is refused before it can become a query", "H");
    const layers = [["1", "Input guard: $ or dotted keys → 422"], ["2", "Pydantic extra=forbid, types → 422"], ["3", "Search text escaped, 60-char cap"], ["4", "Strict $jsonSchema in MongoDB"], ["5", "--noscripting: $where refused"]];
    layers.forEach(([n, t], i) => {
      const y = 1.8 + i * 0.97;
      box(s, M, y, 5.4, 0.85, TINT2, { line: LINE });
      circleNum(s, M + 0.18, y + 0.15, 0.55, n, INK, LIME, 20);
      text(s, t, { x: M + 0.9, y: y + 0.04, w: 4.4, h: 0.77, valign: "middle" });
    });
    const res = (t, c) => ({ text: t, options: { bold: true, color: c } });
    const mono = (t) => ({ text: t, options: { fontFace: MONO, fontSize: 18 } });
    const rows = [
      [hd("Sent to the local API"), hd("Result")],
      [mono('{"$gt": ""} as email'), res("422 guard", WARN)],
      [mono('"$where": "sleep(5000)"'), res("422 guard", WARN)],
      [mono('login + "role": "admin"'), res("422 extra", WARN)],
      [mono('register role "admin"'), res("422, 1 admin", WARN)],
      [mono("/bookings/not-an-id"), res("404, not 500", BLUE)],
      [mono("?q=.*|(a+)+$"), res("200 escaped", OK)],
      [mono("<script> in a review"), res("stored as text", OK)],
    ];
    s.addTable(rows, { x: 6.25, y: 1.8, w: W - M - 6.25, colW: [4.0, 2.48], fontFace: BODY, fontSize: 18, color: INK, border: { type: "solid", color: LINE, pt: 0.75 }, fill: { color: WHITE }, rowH: 0.54, valign: "middle", margin: [2, 8, 2, 8] });
    text(s, "7 of 13 cases · no 5xx in any run", { x: 6.25, y: 6.17, w: 6.4, h: 0.38, fontSize: 16, color: GREY });
    live(s, "Hussain: RBAC matrix · injection · delete a review");
    notes(s, `
      PRESENTER: Hussain. Time: 0:25 + live 1:00 (15-min: do not read the table out; the live output shows it) / 1:00 + live 1:30 (full). (I wrote the input guard middleware and the reviews API.)
      MongoDB has no SQL, but it has its own injection: operator objects. If a login accepted {"$gt": ""} as the email, it could match any user. Four layers stop it: a middleware rejects any JSON key starting with $ or containing a dot, recursively, before any model runs; every request model forbids extra fields and checks types and lengths, which also blocks mass assignment like role admin; user text used in a regex is escaped and capped at 60 characters; the database validator rejects bad documents even if code has a bug; and mongod runs with --noscripting, so even if a $where reached MongoDB it would be refused ("no globalScriptEngine in $where parsing", code 6108304, in the 15 Nov re-run, even as root).
      The table is from our injection script, re-run after the fixes on 15 Nov with identical results: all refused or neutralised, no server errors, still exactly one admin.
      In the 15-minute plan slide 12 is skipped, so say the two database-side points here: layer 5 (--noscripting) and the app's own MongoDB user, which has a custom CRUD-only role: drop, dropIndex and collMod return Unauthorized (13). Slide 11 adds encrypted backups.
      LIVE (after this slide): run the RBAC matrix and the injection script, then the CRUD Delete: Noor deletes her review through the API; the script shows the review gone, the club's ratingCount down by one, and the audit row, all from one transaction. Commands: DEMO-SCRIPT.md section 3.4.
      Hand over to slide 11 (still me).`);
  }

  // ======================= 11. BACKUP / RESTORE =======================
  {
    const s = content("Backup and restore drill", "We dropped a collection on purpose and brought it back, verified (evidence run, 15–16 Nov)", "H");
    const steps = [["Backup", "encrypted .enc"], ["Drop reviews", "27 → 0"], ["Verify", "sha256 OK"], ["Restore", "reviews only, 2.3 s"], ["Counts", "14 / 14 match"], ["Integrity", "27 back, OK"]];
    steps.forEach(([t, d], i) => {
      const col = i % 3, r = Math.floor(i / 3);
      const x = M + col * 2.6, y = 1.8 + r * 1.35;
      box(s, x, y, 2.45, 1.22, TINT2, { line: LINE });
      circleNum(s, x + 0.12, y + 0.12, 0.45, i + 1, i === 1 ? WARN : i >= 4 ? OK : BLUE, WHITE, 16);
      text(s, t, { x: x + 0.65, y: y + 0.1, w: 1.75, h: 0.5, bold: true, valign: "middle" });
      text(s, d, { x: x + 0.12, y: y + 0.66, w: 2.25, h: 0.5, color: GREY });
    });
    box(s, M, 4.6, 7.65, 1.95, "FFF4E5", { r: 0.08 });
    text(s, [
      { text: "Limits", options: { bold: true, color: WARN, breakLine: true } },
      { text: "--oplog off on purpose (P-40): it would block one-collection restores", options: { bullet: true, breakLine: true } },
      { text: "So a dump is not point-in-time; the integrity check flags it", options: { bullet: true, breakLine: true } },
      { text: "Off-site copy: a host cron job, not shown in our evidence", options: { bullet: true } },
    ], { x: M + 0.2, y: 4.66, w: 7.3, h: 1.85, paraSpaceAfter: 3 });
    term(s, 8.5, 1.8, W - M - 8.5, 2.65, "restore.sh COLLECTION=reviews", [
      [["bookings  157 ", TERMTXT], ["match", TGREEN]],
      [["payments  159 ", TERMTXT], ["match", TGREEN]],
      [["reviews    27 ", TERMTXT], ["match", TGREEN]],
      [["integrity OK", TGREEN, true]],
    ], 18);
    box(s, 8.5, 4.6, W - M - 8.5, 1.95, INK, { r: 0.08 });
    text(s, [
      { text: "Production", options: { bold: true, color: LIME, breakLine: true } },
      { text: "Hourly dumps, AES-256 encrypted, 7 days kept. RPO ≤ 1 h. The app's DB user cannot drop: Unauthorized (13).", options: { color: WHITE } },
    ], { x: 8.65, y: 4.66, w: W - M - 8.8, h: 1.85 });
    live(s, "Hussain: encrypted backup · drop · restore.sh");
    notes(s, `
      PRESENTER: Hussain. Time: 0:30 + live 1:15 (15-min) / 1:15 + live 2:00 (full). (I wrote backup.sh, restore.sh and the first drill; this drill uses the same mongodump command as the production backup container.)
      Steps, from the re-run after the fixes on 15 Nov, on a production-style stack (access control, keyFile, --noscripting) with the real backup container: record the counts of all 14 collections; the backup container writes an encrypted archive (mongodump --gzip piped through OpenSSL AES-256-CBC with PBKDF2, 23 KB) plus a SHA-256 checksum of the encrypted file; a wrong passphrase gives "bad decrypt". Drop reviews: as padelhub_app the drop is refused (Unauthorized), so the "disaster" is done as root; reviews 27 → 0. Restore with padelhub_db/restore.sh COLLECTION=reviews: it checks the checksum first, decrypts, and restores only that collection, 2.3 s in total; reviews 27 again, with its indexes and validator; all 14 counts match; check_integrity.py: 157 bookings, 123 card ledger rows, 7 clubs, integrity OK.
      Live laptop vs evidence: the 2.3 s on the slide is the evidence run (15–16 Nov). The live laptop is slower: in the rehearsal restore.sh took 4.1 s including the integrity check (race p95 0.9–3.5 s).
      Honest limits (be ready for these):
      1. Point in time: the hourly dump of padelhub runs without --oplog, by decision (P-40). --oplog only works on a whole-instance dump, which would put the admin users' password hashes in every archive, and --oplogReplay cannot be combined with a one-collection restore. So a dump is not point-in-time across collections: a transaction committing during the ~1 s dump can appear half (a booking without its payment), and check_integrity.py reports it after a restore. For a consistent copy before risky work, the hosting guide gives a full-instance mongodump --oplog restored into a throwaway mongod, or a volume snapshot after fsyncLock.
      2. Partial restore drift: restoring one collection from an older dump puts back old reviews while clubs.ratingSum/ratingCount keep their newer $inc values. Our drill passed because nothing was written between the dump and the drop. check_integrity.py checks "ratings = visible reviews", so it would flag the drift; the fix is to recompute the counters from the reviews with one aggregation after a partial restore, or restore related collections together.
      3. RPO: hourly dumps, 168 kept (7 days). RPO is at most one hour while the server and its disk survive. The off-site copy is a nightly rclone cron on the host that copies only the encrypted .enc files and keeps 30 days (hosting guide), or the BACKUP_OFFSITE_CMD hook; our evidence does not show it running on production, so we do not claim it.
      The evidence drill ran on a local production-style stack, not on production. The live demo after this slide runs the same scripts on the dev stack: padelhub_db/backup.sh with BACKUP_PASSPHRASE (encrypted .enc + .sha256), then COLLECTION=reviews padelhub_db/restore.sh (checksum, decrypt, restore reviews only, integrity check). Rehearsed on 16 Nov: 27 → 0 → 27, 14 of 14 counts match, integrity OK; about 4 s for restore.sh including the integrity check.
      LIVE (after this slide): demo/backup_restore_drill.sh, which calls backup.sh and restore.sh as above, with the demo API's background jobs disabled so counts cannot change mid-drill. DEMO-SCRIPT.md section 3.5.
      Hand over to slide 12 (still me) or, in the 15-minute plan, to slide 13.`);
  }

  // ======================= 12. SECURITY CHECKLIST =======================
  {
    const s = content("Security checklist: done and still open", "(new) = fixed and re-tested on 15 Nov; the right side is what we do not claim", "H");
    const done = [
      ["bcrypt 12, lockout, rotating refresh", false],
      ["RBAC deny by default on all 94 routes", false],
      ["Input guard, extra=forbid, $jsonSchema", false],
      ["App DB role: drop, collMod → Unauthorized (new)", true],
      ["--noscripting: $where refused (new)", true],
      ["Backups AES-256 encrypted + sha256 (new)", true],
      ["Default 120/min: 429 + Retry-After (new)", true],
      ["Same Idempotency-Key → replayed 201 (new)", true],
      ["Bookings fenced vs blocks, hours (new)", true],
      ["No published Mongo port · HSTS, CSP live", false],
    ];
    text(s, "Done", { x: M, y: 1.72, w: 7, h: 0.4, bold: true, color: OK, fontSize: 20 });
    done.forEach(([d, isNew], i) => {
      const y = 2.15 + i * 0.465;
      iconCircle(s, M, y + 0.05, 0.34, isNew ? BLUE : OK, I.check);
      text(s, d, { x: M + 0.48, y, w: 7.35, h: 0.44, valign: "middle", color: isNew ? BLUE : INK, bold: isNew });
    });
    const gx = 8.45;
    box(s, gx, 1.72, W - M - gx, 5.08, "FFF4E5", { r: 0.08 });
    text(s, "Still open", { x: gx + 0.2, y: 1.8, w: 4, h: 0.42, bold: true, color: WARN, fontSize: 20 });
    const gaps = [
      "No TLS app ↔ MongoDB",
      "No encryption at rest (disk)",
      "Off-site copy not shown",
      "Race p95 1.1 s > 0.5 s",
    ];
    gaps.forEach((g, i) => {
      const y = 2.3 + i * 0.66;
      iconCircle(s, gx + 0.2, y + 0.05, 0.34, WARN, I.cross);
      const last = i === gaps.length - 1;
      text(s, last ? [{ text: g, options: { breakLine: true } }, { text: "(evidence run, 15–16 Nov)", options: { fontSize: 16, color: GREY } }] : g,
        { x: gx + 0.65, y, w: W - M - gx - 0.8, h: last ? 0.8 : 0.46, valign: last ? "top" : "middle" });
    });
    text(s, [{ text: "By decision: ", options: { bold: true, color: INK } }, { text: "--oplog stays off (P-40)", options: { color: GREY } }],
      { x: gx + 0.2, y: 5.75, w: W - M - gx - 0.4, h: 0.95, valign: "middle" });
    notes(s, `
      PRESENTER: Hussain. Time: skipped in the 15-min plan (keep for Q&A) / 1:00 (full). (The auth API with lockout and refresh rotation is mine; Abdulla did the auth-hardening backup work, the security headers and the container hardening.)
      Passwords: bcrypt cost 12; five wrong passwords lock the account for 15 minutes. Access tokens live 15 minutes; refresh tokens are stored only as hashes, rotated on every use, and reusing an old one revokes the family. Inputs are validated three times. Every booking, manager and admin change writes its audit row in the same transaction, with secrets removed. Security headers verified on the live site.
      The items in blue were fixed after the 15 Nov evidence run and re-tested the same day on main 94f39f2:
      DB privileges (P-35): padelhub_app now has only the custom role padelhubApp: find, insert, update, remove, listCollections, listIndexes, collStats, dbStats, killCursors on padelhub. As padelhub_app, reviews.drop(), dropIndex("uniq_confirmed_slot"), createIndex, collMod and dropDatabase all return Unauthorized (13), and the collection, the guard index and the validator are still there afterwards. Normal reads and writes still work.
      --noscripting (P-39): no server-side JavaScript; $where fails with code 6108304 and $function with 31264, even as root. Backups (P-34): AES-256-CBC with PBKDF2, the checksum covers the encrypted file. Rate limits (P-42): the default 120 per minute per IP now applies to every API route; request 121 got 429 with Retry-After: 59, and the auth limit (5 per minute) answers 429 with Retry-After: 58. Idempotency: a duplicate Idempotency-Key sent in parallel now gets the replayed 201 (not to be confused with a duplicate-key E11000). Card charged once (P-37) and the write-skew fence (P-38) are explained on slide 8; both have integration tests among the 247 backend tests. The fence covers every booking path, online bookings and manager walk-ins, against blocks, closed days and schedule changes (walk-ins since commit 0d1d72a).
      Still open: no TLS between the app and MongoDB (they share an internal Docker network, nothing leaves the host); no encryption at rest (the encrypted storage engine is Enterprise/Atlas only, so on Community this means disk encryption such as LUKS); the off-site copy is a documented host cron job (rclone, encrypted files only, 30 days) that our evidence does not show running; race p95 1,134 ms (evidence run, 15–16 Nov) is still above the 500 ms target (P-12). The live laptop is slower: rehearsal p95 0.9–3.5 s, restore 4.1 s.
      By decision, not a gap we forgot: --oplog stays off (P-40) so that one collection can be restored on its own; see slide 11.
      Hand over to slide 13: "Each of us shares one challenge."`);
  }

  // ======================= 13. CHALLENGES =======================
  {
    const s = content("Challenges and insights", "One challenge each: concurrency, scaling, security", "ALL", "ALL THREE");
    const cols = [
      ["A", "Concurrency", "Two players, one slot: check-then-insert races.", "Only the database can serialise it.", "Unique partial index + court fence, one transaction."],
      ["Z", "Scaling", "50 bookings, one slot: 263–372 retries, p95 1.1 s (evidence run).", "The fence serialises a court, even other slots.", "Fence per court-day; 3-node set; shard logs."],
      ["H", "Security", "Operator injection, mass assignment in JSON.", "Validate the shape before the meaning.", "Guard + extra=forbid + $jsonSchema + CRUD-only role."],
    ];
    cols.forEach(([k, t, prob, ins, sol], i) => {
      const x = M + i * 4.1, y = 1.8, w = 3.93;
      box(s, x, y, w, 5.0, TINT2, { line: LINE });
      s.addText(`${P[k].name} · ${t}`, { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: x + 0.15, y: y + 0.15, w: w - 0.3, h: 0.55, fill: { color: P[k].fill }, line: { color: P[k].fill }, fontFace: HEAD, fontSize: 18, bold: true, color: P[k].color, align: "center", valign: "middle", margin: 0 });
      const part = (lab, body, yy, c) => {
        text(s, lab, { x: x + 0.2, y: yy, w: w - 0.4, h: 0.32, fontSize: 15, bold: true, color: c, charSpacing: 1 });
        text(s, body, { x: x + 0.2, y: yy + 0.34, w: w - 0.4, h: 1.0 });
      };
      part("PROBLEM", prob, y + 0.9, WARN);
      part("INSIGHT", ins, y + 2.25, BLUE);
      part("SOLUTION", sol, y + 3.6, OK);
    });
    notes(s, `
      PRESENTERS: all three, left to right. Time: 0:50 (15-min: Abdulla 0:15, Ziyad 0:20, Hussain 0:15) / 2:00, 0:40 each (full).
      ABDULLA (concurrency): Checking that the slot is free and then inserting has a race window. Only the database can serialise this, so the unique partial index is the real guard and the app check is only for a friendly message. Since the fixes, the court fence also orders concurrent bookings of one court and stops write skew with blocks and schedule changes; the index is still the guarantee. Transactions need a replica set, so rs0 runs everywhere, including CI, where we had to use MongoDB 7.0 because MongoDB 8 does not start on the GitHub runner kernels.
      ZIYAD (scaling): My k6 load test with 50 users on the normal mix gave p95 112 ms, 0 % errors. The burst of 50 bookings on one slot gave p95 1.1 s in the evidence re-run (2.2 s before the fixes); still above our 500 ms target, so it stays open. On main with the fence, serverStatus shows 263 to 372 extra transaction attempts per race: the losers wait their turn on the court document, and each then computes alternatives. Insight: the per-court fence serialises a court, even bookings for different slots (8 requests for 8 different slots, 7 bookings because one slot was already taken: 22 to 28 retries). Next steps: a fence per (court, business date), cap or cache the alternatives, more API workers. Scaling out is the next slide (14), which I present in both plans.
      HUSSAIN (security): The NoSQL-specific risk is operator injection and mass assignment through JSON. Insight: validate the shape before the meaning. And the least-privilege lesson: the built-in readWrite role still allows dropping collections and indexes, so the app now has a custom CRUD-only role, and drop, dropIndex and collMod return Unauthorized.
      Hand over: Ziyad stays at the laptop for slide 14 (both plans).`);
  }

  // ======================= 14. SCALING OUT =======================
  {
    const s = content("Scaling out: replicas, then sharding", "A shard key must prefix every unique index, and the booking transaction then spans shards", "Z");
    const cards = [
      ["Option A · shard bookings on {clubId, slotStart}", BLUE, [
        "Guard → {clubId, slotStart, courtId} unique partial",
        "Plus a plain {clubId, slotStart} shard-key index",
        "uniq_code can't stay global → booking_codes (_id = code)",
      ]],
      ["Option B · keep bookings unsharded (our pick)", OK, [
        "Bookings are small and hot per club",
        "Shard only big append-only data: audit_logs, notifications",
        "First: 3-node replica set for real w: majority",
      ]],
    ];
    cards.forEach(([t, c, items], i) => {
      const x = M + i * 6.17, w = 5.96;
      box(s, x, 1.8, w, 3.3, TINT2, { line: LINE });
      text(s, t, { x: x + 0.2, y: 1.9, w: w - 0.4, h: 0.8, bold: true, color: c, fontSize: 20 });
      text(s, items.map((it, j) => ({ text: it, options: { bullet: true, breakLine: j < items.length - 1 } })), { x: x + 0.2, y: 2.72, w: w - 0.35, h: 2.3, paraSpaceAfter: 6 });
    });
    box(s, M, 5.3, W - 2 * M, 1.5, INK, { r: 0.08 });
    text(s, [
      { text: "Cost either way: ", options: { bold: true, color: LIME } },
      { text: "the booking transaction writes bookings, payments, notifications and audit. Across shards it becomes a two-phase commit: more round trips, more aborts. Keep it on one shard, or move notifications/audit to an outbox.", options: { color: WHITE } },
    ], { x: M + 0.2, y: 5.38, w: W - 2 * M - 0.4, h: 1.35, valign: "middle" });
    notes(s, `
      PRESENTER: Ziyad. Time: 0:40 (15-min: the two options, the cost box, and the reports line below) / 1:15 (full). (I wrote the k6 load and race tests.)
      15-min version, say: "First a 3-node replica set. If we sharded bookings, the shard key would have to prefix the unique guard and the booking code, so our pick is to keep bookings on one shard and shard only the big append-only logs. Either way, a booking transaction across shards becomes a two-phase commit. And for analytics, the manager reports are computed live from bookings on every request: that is our warehouse substitute until the data needs a nightly club_daily_stats table."
      (Precise, if asked: the reports endpoint reads the period's bookings with one find served by the club_day index and sums occupancy, no-shows, revenue and peak times in the API (services/manager_ops.py, _period); it is not a $group pipeline. The no-show flags on the Today screen are a $group aggregation over bookings.)
      Today: one single-node replica set. Step one is a 3-node replica set: w: majority then means 2 of 3 nodes, and we get automatic failover with no code change. Reads could go to secondaries for reports.
      Sharding rule: on a sharded collection the shard key must be a prefix of every unique index, and the shard-key index itself cannot be partial.
      Option A: shard bookings on {clubId, slotStart}. The guard must be rebuilt as {clubId, slotStart, courtId} unique with the same partial filter (confirmed only), and we need a plain, non-partial {clubId, slotStart} index for the shard key. bookings also has uniq_code {code: 1}; that cannot be enforced across shards. Fixes: a small unsharded booking_codes collection with _id = code, inserted in the same transaction (its duplicate-key error keeps the existing retry); and the code can carry a club prefix so /b/{code} lookups route to one shard.
      Option B, our pick at this size: keep bookings unsharded, because the data is small and the load is hot per club and per evening, and shard only the large append-only collections: audit_logs (hashed _id) and notifications (hashed userId).
      The cost in both options: the booking transaction writes bookings, payments, notifications and audit_logs. If those live on different shards, it becomes a distributed transaction with two-phase commit through a coordinator: extra round trips, longer lock times, more aborts. Mitigation: keep the transaction's collections on one shard (co-locate by clubId), or write notifications and audit rows to an outbox in the same shard and move them asynchronously.
      This corrects the conceptual plan in Progress Report 1, which keyed bookings on {clubId, courtId, slotStart} without dealing with uniq_code.
      Analytics/warehousing: reports are computed live from bookings today (an indexed find plus totals in the API); the next step is a nightly $merge into club_daily_stats, read from a secondary.
      Hand over: in the 15-min plan to slide 16 ("Who built what", all three); in the full plan "Abdulla: what changed since the proposal."`);
  }

  // ======================= 15. CHANGES SINCE PROPOSAL =======================
  {
    const s = content("What changed since the proposal, and why", "Every change has a reason in our decision log (spec/00-decisions.md)", "A");
    const g = (t) => ({ text: t, options: { color: GREY } });
    const rows = [
      [hd("Proposal (11 Oct)"), hd("Built"), hd("Why")],
      [g("MongoDB Atlas, snapshots"), "Self-hosted MongoDB 8, rs0, 3 users", "One platform we control (T17)"],
      [g("Wallet top-ups"), "Simulated card + pay at club; ledger", "Real split checkout (D1)"],
      [g("Waitlist inside courts"), "waitlist_entries collection", "Unbounded array avoided (D2)"],
      [g("30-day off-site backups"), "Hourly, encrypted, 7 days local", "Off-site: host cron (P-34)"],
      [g("Nightly club_daily_stats"), "Reports computed live", "Small data; future work"],
    ];
    s.addTable(rows, { x: M, y: 1.8, w: W - 2 * M, colW: [3.6, 4.6, 3.93], fontFace: BODY, fontSize: 18, color: INK, border: { type: "solid", color: LINE, pt: 0.75 }, fill: { color: WHITE }, rowH: 0.62, valign: "middle", margin: [3, 8, 3, 8] });
    box(s, M, 5.75, W - 2 * M, 1.05, TINT, { r: 0.08 });
    text(s, [{ text: "Roles moved too: ", options: { bold: true, color: BLUE } }, { text: "the build followed the COSC 485 use-case split, so the booking transaction (UC3) went to Abdulla; Ziyad kept versioning and the k6 tests." }],
      { x: M + 0.2, y: 5.8, w: W - 2 * M - 0.4, h: 0.95, valign: "middle" });
    notes(s, `
      PRESENTER: Abdulla. Time: skipped in the 15-min plan (Q&A backup) / 1:00 (full). (I recorded these decisions in spec/00-decisions.md.)
      We planned MongoDB Atlas; on 9 November we moved to a self-hosted MongoDB 8 replica set in Docker, so the stack runs on one platform the team controls (T17). Schema, indexes and transactions are unchanged.
      We replaced the wallet with a simulated card gateway and pay-at-club (D1), which gave a real append-only ledger and multi-document transactions. The waitlist moved into its own collection because it can grow without limit, and the first player to book a freed slot wins through the same unique index (D2).
      The model grew from 7 collections and 11 indexes to 14 and 34 (after dropping 4 unused) because of refresh sessions, single-use tokens, notifications, avatars, day counters and idempotency keys.
      Honest gaps: 7-day local retention; the 30-day off-site copy is a documented host cron job (P-34) that we have not shown running; the nightly club_daily_stats job was not built because the reports are computed live from bookings and the data volume does not need a warehouse table yet.
      Roles: one codebase is submitted to COSC 412 and COSC 485. The build plan (spec/14) assigned work by the COSC 485 SRS use cases, where booking and checkout (UC3), invitations, cancellation and the waitlist belonged to Abdulla. So the booking transaction moved from Ziyad (412 proposal) to Abdulla; Ziyad's concurrency work became optimistic versioning in club settings (UC9) and the k6 race and load tests. Hussain kept RBAC, validation and backup/restore.
      Hand over to slide 16.`);
  }

  // ======================= 16. CONTRIBUTIONS =======================
  {
    const s = content("Who built what", "Counted from the ownership log: 185 commits (tag v1.1, 16 Nov)", "ALL", "ALL THREE");
    const ppl = [
      ["A", "Abdulla Madan", "59 owned · 25 backup · 42 shared", ["Schema, validators, indexes", "Booking transaction, payments", "Cancellation, waitlist", "Docker, CI/CD, headers"]],
      ["Z", "Ziyad Alhajri", "21 owned · hosts production", ["FastAPI scaffold, slot grid", "Search + availability API", "Club settings, versioning", "Today, reports, k6 tests"]],
      ["H", "Hussain Humood", "38 owned", ["Auth API, input guard", "Backup/restore scripts, drill", "Reviews, notifications, admin", "E2E + accessibility tests"]],
    ];
    ppl.forEach(([k, n, c, items], i) => {
      const x = M + i * 4.1, y = 1.8, w = 3.93;
      box(s, x, y, w, 3.75, TINT2, { line: LINE });
      box(s, x, y, w, 1.12, P[k].fill, { r: 0.1, line: P[k].fill });
      text(s, n, { x: x + 0.2, y: y + 0.1, w: w - 0.4, h: 0.48, fontSize: 22, bold: true, fontFace: HEAD, color: P[k].color });
      text(s, c, { x: x + 0.2, y: y + 0.6, w: w - 0.4, h: 0.42, color: P[k].color });
      text(s, items.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < items.length - 1 } })), { x: x + 0.15, y: y + 1.25, w: w - 0.3, h: 2.45, paraSpaceAfter: 5 });
    });
    box(s, M, 5.7, W - 2 * M, 1.1, INK, { r: 0.08 });
    text(s, [{ text: "One commit identity: ", options: { bold: true, color: LIME } }, { text: "by team rule every commit is made as Abdulla; docs/commit-ownership.md records the real owner of each one.", options: { color: WHITE } }],
      { x: M + 0.2, y: 5.75, w: W - 2 * M - 0.4, h: 1.0, valign: "middle" });
    notes(s, `
      PRESENTERS: all three; each reads only their own card. Time: 0:45, 0:15 each (15-min) / 2:00, 0:40 each (full).
      Numbers (tag v1.1, 16 Nov): from the "Totals by owner" table in docs/commit-ownership.md at tag v1.1 (release 1.1), 185 rows: Abdulla 59 owned, 25 backup (his work inside a teammate's area), 42 shared groundwork (spec, docs, CI, merges), 126 in total; Ziyad 21 owned; Hussain 38 owned. Pull requests at v1.1: 8 merged (#1, #8 to #14), none with a recorded review.
      ABDULLA: My database work is the schema validators and indexes, the transaction helper and the booking transaction, the payment ledger with splits and refunds, cancellation and the waitlist; plus Docker self-hosting, CI/CD and the security headers.
      ZIYAD: I wrote the FastAPI scaffold, the 90-minute slot grid and time-band pricing, the search and availability API and its pages, the club settings API with optimistic versioning, the Today screen and reports, and the k6 race and load tests. I also host the production server and the deploy runner, which does not show in commits.
      HUSSAIN: I wrote the authentication API with lockout, the input guard against operator injection, the backup and restore scripts and the first drill, the reviews, notifications and admin APIs, and the end-to-end and accessibility tests.
      If asked about the single author: the repository rule (spec/14) is that every commit is made under Abdulla's identity; the owner of each commit is recorded per commit hash in docs/commit-ownership.md. Each of us can open one of our own commits and explain it. The repository history starts on 8 Nov; the PR1 Atlas fixtures and scripts were submitted with Progress Report 1 and are not in this repository (decision D13).
      Hand over: "Questions."`);
  }

  // ======================= 17. Q&A =======================
  {
    const s = pres.addSlide({ masterName: "PH_DARK" });
    s.addShape(pres.shapes.OVAL, { x: M, y: 0.6, w: 0.42, h: 0.42, fill: { color: LIME }, line: { type: "none" } });
    text(s, "Questions", { x: M, y: 1.4, w: 8, h: 1.2, fontFace: HEAD, fontSize: 54, bold: true, color: WHITE });
    text(s, "Each of us answers on our own part.", { x: M, y: 2.6, w: 8, h: 0.6, fontSize: 22, color: LIME });
    const facts = [["1 / 49 / 0", "201 / 409 / 5xx in the race"], ["0 / 94", "routes without a policy"], ["14 / 14", "collections match after restore"], ["247", "backend tests; E2E 19/19 on 5 browsers"]];
    facts.forEach(([n, l], i) => {
      const x = M + i * 3.05;
      box(s, x, 3.9, 2.85, 1.85, "15263D", { r: 0.08 });
      text(s, n, { x: x + 0.2, y: 4.05, w: 2.5, h: 0.75, fontFace: HEAD, fontSize: 30, bold: true, color: LIME, valign: "middle" });
      text(s, l, { x: x + 0.2, y: 4.85, w: 2.5, h: 0.8, color: "D6DEEA" });
    });
    text(s, "padelhub.devziyad.top · github.com/Amadan04/PadelHub (private; access or zip)", { x: M, y: 6.35, w: 12, h: 0.45, color: "C3CDDB" });
    pill(s, "ALL", "ALL THREE");
    notes(s, `
      PRESENTERS: all three. The owner of the area answers; the others add only if needed.
      Routing: data model, transactions, double booking, hosting, proposal changes → Abdulla. Queries, indexes, CRUD, optimistic versioning, load tests, sharding and scaling → Ziyad. RBAC, authentication, injection, backup and recovery → Hussain.
      Keep mongosh open (DEMO-SCRIPT.md section 2) for "show me the data". Hidden appendix slides after this one hold the full ER diagram, the architecture diagram and the evidence screenshots.
      Fact boxes: from the re-run after the fixes on 15 Nov (main 94f39f2): the race, 94 routes with a policy, the restore counts, the backend tests (247 passed at 89.02 % coverage on 1.1, main 2846050, including a 42-test security subset; frontend 129 passed at 70.49 % statements), and the 19 end-to-end tests passing on 5 browsers including Microsoft Edge (95 of 95).
      Prepared answers: DEMO-SCRIPT.md section 5.`);
  }

  // ======================= APPENDIX (hidden; Q&A and fallback) =======================
  // A, B and D use the whole slide height (title on the left) and are cropped to the relevant part.
  const appendix = [
    ["Appendix A · Full ER diagram (14 collections)", path.join(IMG, "er-full.png"), 2800, 2716, "ER diagram of all 14 collections",
      { crop: { left: 0, top: 140, width: 2800, height: 2576 }, cap: "From backend/app/db/schema.py at 94f39f2: strict $jsonSchema on every collection; 34 secondary indexes. Blue = embedded, capped by the validator." }],
    ["Appendix A2 · ER diagram, core collections (zoom of A)", path.join(IMG, "er-full.png"), 2800, 2716, "ER diagram zoomed on users, clubs, courts, bookings, payments, waitlist_entries and reviews",
      { crop: { left: 744, top: 160, width: 2056, height: 1940 }, cap: "The seven core collections from appendix A at a readable size, with the double-booking guard under bookings. The supporting collections (sessions, avatars, tokens, notifications, audit_logs, booking_day_counters, idempotency_keys) are on appendix A." }],
    ["Appendix B · Production architecture", path.join(IMG, "architecture.png"), 2200, 2428, "Production architecture diagram",
      { crop: { left: 0, top: 140, width: 2200, height: 2288 }, cap: "Checked against deploy/compose.yaml, the Dockerfile and .github/workflows (commit 94f39f2)." }],
    ["Appendix C · Concurrency, re-run after fixes", path.join(AF, "concurrency.png"), 1650, 1481, "Terminal output of the concurrency script"],
    ["Appendix D · RBAC matrix evidence", path.join(AF, "rbac-matrix.png"), 1650, 1085, "Terminal output of the RBAC matrix",
      { crop: { left: 40, top: 100, width: 1200, height: 940 }, cap: "rbac_matrix.py against the local API, 5 identities, re-run after the fixes (16 Nov, 00:18). Manager B is the Juffair club's manager; club A is Saar." }],
    ["Appendix E · Injection evidence", path.join(AF, "injection.png"), 1800, 1961, "Terminal output of the injection script"],
    ["Appendix F · Restore: counts after restore.sh", path.join(AF, "backup/5-after.png"), 1650, 689, "Terminal output of the restore counts"],
    ["Appendix G · explain() of the hot queries", path.join(AF, "db/explain-availability.png"), 1650, 660, "explain output for three queries"],
    ["Appendix H · App DB user denied", path.join(AF, "db/app-user-denied.png"), 1800, 548, "drop, dropIndex, createIndex, collMod as the app user: Unauthorized"],
    ["Appendix I · Default rate limit", path.join(AF, "rate-limit-default.png"), 1650, 999, "429 RATE_LIMITED with Retry-After"],
    ["Appendix J · E2E on 5 browsers", path.join(AF, "tests/e2e-summary.png"), 1800, 689, "Playwright summary, 95 of 95 on 5 projects"],
  ];
  for (const [t, file, pw, ph, alt, opt] of appendix) {
    if (opt && opt.crop) {
      const s = pres.addSlide({ masterName: "PH_APPX" });
      s.hidden = true;
      s.addText(t, { placeholder: "title", align: "left" });
      const c = opt.crop;
      const buf = await sharp(file).extract(c).png().toBuffer();
      const h = 6.75, w = Math.min((h * c.width) / c.height, W - 0.4 - 4.1);
      const hh = (w * c.height) / c.width;
      const x = W - 0.4 - w;
      s.addImage({ altText: alt, data: "image/png;base64," + buf.toString("base64"), x, y: 0.25 + (h - hh) / 2, w, h: hh });
      text(s, opt.cap, { x: M, y: 2.75, w: x - M - 0.3, h: 3.6, fontSize: 18, color: GREY });
    } else {
      const s = pres.addSlide({ masterName: "PH_CONTENT" });
      s.hidden = true;
      s.addText(t, { placeholder: "title", align: "left" });
      const maxW = W - 2 * M, maxH = 5.65;
      let w = maxW, h = (w * ph) / pw;
      if (h > maxH) { h = maxH; w = (h * pw) / ph; }
      s.addImage({ altText: alt, path: file, x: (W - w) / 2, y: 1.2, w, h });
    }
    notes(pres.slides[pres.slides.length - 1], "Hidden backup slide for Q&A or as a demo fallback. Zoom in (Ctrl + scroll in slide show) to read details.");
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
