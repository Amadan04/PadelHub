from svgkit import *

N = {"fill": MUTED, "size": 12.5}
GREEN = "#116149"


def build() -> SVG:
    W = 1100
    s = SVG(W, 1200, "Backup and recovery",
            "Hourly mongodump by the backup container with 168 archives kept, manual off-site copy, and the verified "
            "restore path through restore.sh and check_integrity.py.")
    s.header("Backup and recovery", "deploy/mongo/backup-loop.sh, deploy/compose.yaml, padelhub_db/restore.sh, "
             "padelhub_db/check_integrity.py, docs/evidence/restore-drill.md")
    y = 96
    s.text(24, y, "Backup path (automatic, every hour)", size=17, weight=700, fill=BLUE)
    y += 18
    bw, gap = 238, 33
    xs = [24 + i * (bw + gap) for i in range(4)]
    b = []
    b.append(s.box(xs[0], y, bw, None, "mongo (padelhub DB)", [
        "single-node replica set, volume mongo-data", ("14 collections incl. avatars (binary)", N)], head=GREEN, size=13,
        title_size=15))
    b.append(s.box(xs[1], y, bw, None, "backup container", [
        "loop: every BACKUP_INTERVAL_SECONDS (3600)", ("mongodump --db padelhub --gzip --archive", {"mono": True, "size": 12}),
        ("user padelhub_backup (built-in backup role only)", N)], head=GREEN, size=13, title_size=15))
    b.append(s.box(xs[2], y, bw, None, "deploy/backups/ on the host", [
        "padelhub-<UTC stamp>.archive.gz", "+ .sha256 checksum file",
        ("failed dump: logged, partial file removed", N)], fill=SOFT, stroke=MUTED, head=MUTED, size=13, title_size=15))
    b.append(s.box(xs[3], y, bw, None, "Retention", [
        "keep the newest BACKUP_KEEP = 168", "= 7 days of hourly archives", ("older ones deleted with their .sha256", N)],
        head=MUTED, size=13, title_size=15))
    for i in range(3):
        s.line([(xs[i] + bw, y + 60), (xs[i + 1] - 2, y + 60)], stroke=INK)
    y = max(b) + 30
    off = s.box(xs[2], y, bw * 2 + gap, None, "Off-site copy (manual)", [
        "scp the newest archive + .sha256 to another machine (hosting guide)",
        "for cloud storage: encrypt first with age (age -r <public key>)",
        ("not automated: a disk loss on the server loses up to the last manual copy", {"fill": RED, "size": 12.5})],
        stroke=G400, dash="6 5", head=G400, size=13, title_size=15)
    s.line([(xs[2] + bw / 2, max(b)), (xs[2] + bw / 2, y)], stroke=G400, dash="6 5")
    ins = s.box(24, y, bw * 2 + gap, None, "Inside the database (TTL indexes)", [
        "audit_logs 1 year · notifications 180 days", "sessions, tokens, booking_day_counters at expiresAt",
        "idempotency_keys 24 h", ("payments are append-only: the ledger can rebuild paid totals", N)],
        fill=SOFT, stroke=RULE, size=13, title_size=15)
    y = max(off, ins) + 44

    s.text(24, y, "Restore path (padelhub_db/restore.sh <archive> [target_db])", size=17, weight=700, fill=BLUE)
    y += 18
    steps = [
        ("1 Verify checksum", "sha256sum -c: one changed byte stops the restore (exit 1)"),
        ("2 Decrypt (if .age)", "age -d -i $AGE_IDENTITY"),
        ("3 mongorestore --drop", "into padelhub_restore (namespaces renamed); over the live DB only with "
                                 "ALLOW_LIVE_RESTORE=yes"),
        ("4 Compare counts", "documents per collection vs the source database"),
        ("5 check_integrity.py", "shares = price; paidFils = ledger; refunds ≤ charges; ≤ 1 confirmed per "
                                 "court+slot; ratings = visible reviews"),
    ]
    sw = (W - 48 - 4 * 14) / 5
    bots = []
    for i, (t, d) in enumerate(steps):
        x = 24 + i * (sw + 14)
        bots.append(s.box(x, y, sw, None, t, [(d, {"size": 12.5})], stroke=BLUE, size=12.5, title_size=13.5))
        if i:
            s.line([(x - 14, y + 40), (x - 2, y + 40)], stroke=BLUE, sw=2)
    y = max(bots) + 24
    s.para(24, y, "Real recovery (docs/hosting-guide.md): the same mongorestore into padelhub itself, run from the "
                  "mongo container with the root user; validators and indexes come back with the dump, and setup-db "
                  "re-applies them idempotently on the next start.", W - 48, size=13)
    y += 58

    # drill results
    mark = len(s.parts)
    s.text(40, y + 30, "Restore drill result (docs/evidence/restore-drill.md, 8 Nov 2026, local Docker, MongoDB 8.0)",
           size=15, weight=700)
    facts = [
        ("Archive", "26,048 bytes, age-encrypted; checksum ok; decrypted"),
        ("Restored", "bookings 150, payments 143, users 72, reviews 26, courts 19, clubs 7, … : counts match the source"),
        ("Integrity", "150 bookings and 120 card ledger rows checked: \"ledger rebuild matches every booking\""),
        ("Time", "7 s restore + verify (demo dataset); tamper test: 1 appended byte → checksum mismatch, nothing written"),
        ("Targets", "RPO ≤ 1 h (hourly dumps); proposal target RTO < 30 min. Drill predates the avatars collection "
                    "(11 Nov) and was not repeated on the production server"),
    ]
    ty = y + 58
    for k, v in facts:
        s.text(40, ty, k, size=13, weight=700)
        used = s.para(150, ty, v, W - 48 - 140, size=13)
        ty += used + 4
    s.parts.insert(mark, f'<rect x="24" y="{y}" width="{W - 48}" height="{ty - y - 4:.0f}" rx="12" fill="{LIME_T}" stroke="{LIME}" stroke-width="2"/>')
    s.h = int(ty + 20)
    return s


if __name__ == "__main__":
    import sys
    open(sys.argv[1], "w", encoding="utf-8").write(build().render())
