# Hosting guide: put PadelHub online

**For:** Ziyad (hosting owner) · **Goal:** a public HTTPS address for the COSC 485 demo and grading · **Time:** about 1 hour the first time

PadelHub is self-hosted with Docker (decision T17 in `spec/00-decisions.md`). One server runs everything; you don't need accounts on Vercel, Render or Atlas.

## How it fits together

The stack can be reached from the internet in two ways. **The live site (https://padelhub.devziyad.top) uses setup A.** Setup B is the alternative for a server with public ports and no Cloudflare.

**A. Cloudflare Tunnel (live)**: no inbound ports on the server

```
Browser ──HTTPS──▶ Cloudflare edge ◀──tunnel (outbound only)── cloudflared ──▶ app ──▶ mongo ◀── backup
                   (TLS ends here)                             (on the host)   127.0.0.1:8088
```

**B. Caddy**: ports 80 and 443 open

```
Browser ──HTTPS──▶ caddy ──▶ app ──▶ mongo ◀── backup
          (80, 443, Let's Encrypt)
```

| Part | What it does |
|---|---|
| `cloudflared` (A) | Installed on the server itself, not a container. Connects **out** to Cloudflare and forwards the site's traffic to `http://127.0.0.1:8088`. Cloudflare holds the HTTPS certificate |
| `caddy` (B, `--profile caddy`) | Publishes ports 80/443, gets a free HTTPS certificate from Let's Encrypt and renews it by itself |
| `app` | One image with the website and the API (built from the `Dockerfile` in the repo root). Published on `127.0.0.1:8088` only, so it is never reachable from outside the machine directly |
| `mongo` | MongoDB with passwords switched on. Not reachable from outside the server |
| `setup` | Runs once at each start: creates the collections and indexes, then exits. Exiting is normal |
| `backup` | Saves the database every hour (encrypted when `BACKUP_PASSPHRASE` is set), keeps the last 7 days |

Everything except `cloudflared` is defined in `deploy/compose.yaml`. You'll only edit one file: `deploy/.env`.

**Where the files are.** This guide calls the folder you cloned the repo into *the clone*, and runs commands in its `deploy` folder. On the live server the clone is **`/home/ziyad/padelhub-deploy`** (the path the automatic deployment uses, see [Automatic deployment](#automatic-deployment)), so the commands run in `/home/ziyad/padelhub-deploy/deploy`. The examples below use that path; on a different server use your own clone, e.g. `~/PadelHub`.

## What you need before you start

1. **A Linux server** with a public IP address:
   - Ubuntu 22.04 or 24.04 is easiest (any Linux with Docker works)
   - 2 GB RAM and 20 GB disk
   - Options: a cheap VPS (Hetzner, DigitalOcean, Contabo, AWS Lightsail…), or a university server
   - SSH access as a user with `sudo`
2. **A domain or subdomain**, for example `padelhub.example.com`. A free subdomain from a service like DuckDNS also works.
3. **Either** a Cloudflare account with the domain on Cloudflare (setup A, no open ports needed; the server only needs outbound internet), **or** ports 80 and 443 open to the internet (setup B, in the provider's firewall or security group, if it has one).
4. **The email (Brevo) details from Abdulla**: the SMTP login and the SMTP key. Ask him in a private message. Never put them in the repo, in a chat channel, or in an issue.
5. **GitHub access** to `Amadan04/PadelHub` (you're a collaborator already).

## Step 1: Point the domain at the server

**Setup A (Cloudflare Tunnel):** nothing to do here; Cloudflare creates the DNS record when you add the tunnel's public hostname in Step 5.

**Setup B (Caddy):** in your domain's DNS settings, add an **A record**:

| Type | Name | Value |
|---|---|---|
| A | `padelhub` (or `@` for the bare domain) | the server's public IPv4 address |

Wait until it works. On your laptop, `ping padelhub.example.com` should show the server's IP. This can take a few minutes, sometimes up to an hour.

## Step 2: Prepare the server

SSH in, then:

```bash
# Updates and Git
sudo apt update && sudo apt -y upgrade
sudo apt -y install git

# Docker (official install script) and permission to use it without sudo
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
exit        # log out and SSH back in so the group change applies
```

After logging back in, check:

```bash
docker --version          # Docker 27 or newer
docker compose version    # v2.x
uname -r                  # the kernel version, see step 4
```

If the server uses the `ufw` firewall: for setup A keep only SSH open (`sudo ufw allow OpenSSH && sudo ufw enable`). For setup B open the web ports and keep SSH:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443
sudo ufw enable
```

## Step 3: Get the code

The repository is private, so the server needs your GitHub login. The simplest way is a personal access token:

1. GitHub → your picture → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**
2. Repository access: **Only select repositories → Amadan04/PadelHub**; Permissions: **Contents: Read-only**; expiry: after the semester
3. On the server:

```bash
git clone https://github.com/Amadan04/PadelHub.git /home/ziyad/padelhub-deploy
# Username: your GitHub username
# Password: paste the token (not your GitHub password)
cd /home/ziyad/padelhub-deploy/deploy
```

Use this exact folder if you will set up [automatic deployment](#automatic-deployment): `deploy.yml` deploys into `/home/ziyad/padelhub-deploy`. On another server, pick any folder and change `DEPLOY_DIR` and `working-directory` in `.github/workflows/deploy.yml` to match.

## Step 4: Fill in the settings

```bash
cp .env.example .env
nano .env
```

Generate each password and secret with this command, and paste a new value each time:

```bash
openssl rand -hex 32
```

Fill in the file like this:

| Setting | Value |
|---|---|
| `DOMAIN` | your domain, e.g. `padelhub.example.com` (no `https://`) |
| `APP_BASE_URL` | `https://` + the same domain, e.g. `https://padelhub.example.com` |
| `MONGO_ROOT_PASSWORD`, `MONGO_APP_PASSWORD`, `MONGO_BACKUP_PASSWORD` | three different `openssl rand -hex 32` values |
| `JWT_SECRET`, `CARD_TOKEN_SECRET` | two more different values |
| `SMTP_HOST` | `smtp-relay.brevo.com` |
| `SMTP_PORT` | `587` |
| `SMTP_STARTTLS` | `true` |
| `SMTP_USER` | the Brevo SMTP login (from Abdulla) |
| `SMTP_PASSWORD` | the Brevo SMTP key (from Abdulla) |
| `MAIL_FROM` | `PadelHub <abdullajurdabii@gmail.com>` (the sender verified in Brevo) |
| `DEMO_MODE`, `VITE_DEMO_MODE` | `true` for the course demo (demo login buttons and test-card hint) |
| `MONGO_IMAGE` | `mongo:8.0`, **unless** `uname -r` showed a kernel from **6.19 up to 7.0.13**: then `mongo:7.0` (MongoDB 8 refuses to start on those kernels, bug SERVER-121912) |
| `PADELHUB_IMAGE` | leave `padelhub:local` (the image is built on the server) |
| `BACKUP_PASSPHRASE` | another `openssl rand -hex 32` value to encrypt the backups (keep a copy in the team's password manager too); empty = plain backups |
| `BACKUP_OFFSITE_CMD` | leave empty (see Backups for the off-site copy) |
| `CLIENT_IP_HEADER` | empty, **unless** the site runs behind Cloudflare (orange cloud or Cloudflare Tunnel): then `CF-Connecting-IP`, so the login limits count each visitor separately. Only when the server accepts web traffic from Cloudflare alone (a Tunnel, or a firewall that allows only [Cloudflare's IP ranges](https://www.cloudflare.com/ips/) on 80/443); otherwise anyone could fake it |

Save (Ctrl+O, Enter, Ctrl+X), then lock the file down:

```bash
chmod 600 .env
```

Rules for `.env`:
- Use letters and digits only for the Mongo passwords; the `openssl rand -hex` values already are.
- Don't change the Mongo passwords after the first start. They're stored in the database then, and changing them needs `mongosh`.
- Keep a copy of the file in a password manager. Without it, nobody can log in to the database.

## Step 5: Start it

**Setup A, Cloudflare Tunnel** (no public ports; cloudflared sends the traffic to `http://127.0.0.1:8088`):

```bash
docker compose up -d --build
```

Then create the tunnel (once):

1. Cloudflare dashboard → **Zero Trust → Networks → Tunnels → Create a tunnel** (type *Cloudflared*), name it e.g. `padelhub`.
2. Choose the server's OS and run the install command Cloudflare shows (`sudo cloudflared service install <token>`). It installs `cloudflared` as a service that starts after a reboot. Download page: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
3. Add a **public hostname**: your subdomain and domain (live: `padelhub.devziyad.top`), service type **HTTP**, URL **`127.0.0.1:8088`**.
4. In `.env` set `CLIENT_IP_HEADER=CF-Connecting-IP` (see Step 4) and run `docker compose up -d`.

**Setup B, Caddy** (public ports 80/443; Caddy fetches the certificate):

```bash
docker compose --profile caddy up -d --build
```

The first run builds the image (5–10 minutes on a small server). Then check:

```bash
docker compose ps
```

You should see `mongo` and `app` as **healthy**, `backup` (and `caddy`, with the profile) as **running**, and `setup` as **exited (0)**. The app answers on the server itself at `http://127.0.0.1:8088` (change it with `APP_PORT` in `.env`); that port is never reachable from outside the machine.

## Step 6: Load the demo data

For the course demo, load the demo clubs and accounts (all with password `PadelHub2026`):

```bash
docker compose run --rm setup python -m app.cli seed --reset --password PadelHub2026
```

This uses the `setup` container on purpose: the app's own database user isn't allowed to change the schema.

**Warning:** `seed --reset` deletes everything in the database first. Only run it when you want to start the demo data from scratch, never after real users have signed up.

## Step 7: Check that it works

1. Open `https://padelhub.example.com` (live: https://padelhub.devziyad.top). The padlock should show, with no certificate warning. With Caddy, a warning in the first minute means it is still fetching the certificate; wait and reload.
2. Log in as `noor@padelhub.bh` / `PadelHub2026` and book a court with the test card `4242 4242 4242 4242`.
3. Register a new account with your own email address and check that the verification email arrives. Look in spam too; the sender shows as PadelHub.
4. From the server: `curl -s https://padelhub.example.com/api/v1/health` should print `{"status":"ok"}`.

Then send the public address to the team. It goes in `APP_BASE_URL`, the README and the final report.

## Keeping it running

| Task | Command (in the clone's `deploy` folder; live: `/home/ziyad/padelhub-deploy/deploy`) |
|---|---|
| See what's running | `docker compose ps` |
| Follow the app's logs | `docker compose logs -f app` (Ctrl+C to stop following) |
| Tunnel problems (setup A) | `sudo systemctl status cloudflared`, `sudo journalctl -u cloudflared -f`, and the tunnel's status in the Cloudflare dashboard |
| Caddy / certificate problems (setup B) | `docker compose logs caddy` |
| Restart everything | `docker compose restart` |
| Stop everything (data is kept) | `docker compose down` |
| Start again | `docker compose up -d` |

The containers restart by themselves after a crash or a server reboot.

### Updating to the latest code

```bash
cd /home/ziyad/padelhub-deploy
git fetch origin && git checkout --detach origin/main     # the deploy clone is kept on a detached commit
cd deploy
docker compose up -d --build
```

This keeps the database. Only the app image is rebuilt and swapped. With automatic deployment set up (below), this happens by itself after every merge to `main`.

## Automatic deployment

After CI passes on `main`, GitHub Actions deploys the new version to the server by itself ([`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml)). The server needs no open ports: a **self-hosted GitHub runner** on the server connects out to GitHub and waits for jobs. Secrets stay in `deploy/.env` on the server; nothing secret is stored in GitHub.

What each deploy does, in `/home/ziyad/padelhub-deploy/deploy`:

1. Moves the clone to exactly the commit CI tested (`git checkout --detach <commit>`), after checking that the commit is on `main`. Only tracked files change: `deploy/.env` and `deploy/backups/` are never touched.
2. Keeps the running image as `padelhub:previous`.
3. Checks the compose file, then runs `docker compose up -d --build` (the `setup` service applies schema changes and indexes first).
4. Waits up to 2 minutes for `app` to be healthy and checks `http://127.0.0.1:8088/api/v1/health`.
5. If anything fails: prints the last 100 log lines of `app` and `setup`, puts the previous image and commit back, restarts, and marks the run as failed.
6. Removes unused images.

Deploys run one at a time and never for pull requests. To redeploy by hand: GitHub → **Actions → Deploy → Run workflow** (branch `main`).

### One-time setup on the server (Ziyad)

1. **The deploy clone**, separate from any other copy of the repo:

   ```bash
   git clone https://github.com/Amadan04/PadelHub.git /home/ziyad/padelhub-deploy
   cd /home/ziyad/padelhub-deploy/deploy
   cp .env.example .env && nano .env && chmod 600 .env     # as in Step 4, or move your existing .env here
   docker compose up -d --build                             # first start by hand, as in Step 5
   ```

   Moving from an older clone? Stop it first (`docker compose down` in the old `deploy` folder; the database volume is kept because the project name `padelhub-prod` stays the same), copy its `deploy/.env` and `deploy/backups/` into the new clone, then start the new one.

2. **The runner.** Abdulla sends you a registration token privately (it expires after about an hour). On the server, as the user `ziyad`:

   ```bash
   mkdir -p ~/actions-runner && cd ~/actions-runner
   # download and unpack the Linux x64 runner: copy the commands under "Download" on the
   # Settings → Actions → Runners → New self-hosted runner page (they include the current version)
   ./config.sh --url https://github.com/Amadan04/PadelHub --token <TOKEN> \
     --name padelhub-prod --labels padelhub-deploy --unattended
   sudo ./svc.sh install ziyad     # run as a service, so it starts again after a reboot
   sudo ./svc.sh start
   ```

   The user `ziyad` must be able to run `docker` without `sudo` (Step 2 adds it to the `docker` group). The runners page on GitHub should now show **padelhub-prod** as **Idle**.

3. **Check it:** GitHub → Actions → Deploy → Run workflow on `main`, and watch the run go green.

Don't share this runner with any other repository: only this repo's deploy job should ever run on the production machine.

**If a deploy fails,** the site keeps running the previous version. Open the failed run in Actions to see the `app` and `setup` logs it printed (it never prints secrets), fix the cause, merge the fix, and the next CI run deploys it.

### Backups

- Every hour the `backup` container writes `deploy/backups/padelhub-<date>.archive.gz` and a `.sha256` checksum. The last 168 (7 days) are kept (`BACKUP_KEEP`). A failed dump is logged and leaves no file.
- **Encryption at rest (recommended).** Set `BACKUP_PASSPHRASE` in `deploy/.env` (`openssl rand -hex 32`) and run `docker compose up -d backup`. From the next hour the archives are encrypted with OpenSSL (AES-256-CBC, key from the passphrase with PBKDF2-SHA256, 600 000 iterations, random salt) and named `padelhub-<date>.archive.gz.enc`. `docker compose logs backup` says "backups are encrypted" at start. **Store the passphrase outside the server too** (the team's password manager): without it the `.enc` files can't be restored. Older plain archives stay until the retention removes them. Leaving the variable empty keeps plain archives, as before.
- **Off-site copy.** The backups live on the same server, so copy them somewhere else. Two ways:
  1. **Cron on the host (recommended).** With [rclone](https://rclone.org/install/) configured for a remote (`rclone config`, e.g. a Google Drive or S3 bucket named `offsite`), add to `crontab -e` as the user that owns the clone:

     ```cron
     15 3 * * * rclone copy /home/ziyad/padelhub-deploy/deploy/backups offsite:padelhub-backups --include 'padelhub-*.enc*' --max-age 26h && rclone delete offsite:padelhub-backups --min-age 30d
     ```

     This copies the last day's encrypted archives (and checksums) every night at 03:15 and keeps 30 days off-site. Copy only `.enc` files, so nothing readable leaves the server. `rsync -a --include='*.enc*' --exclude='*' deploy/backups/ backup-host:padelhub/` works the same way for a second machine.
  2. **Hook in the backup container.** `BACKUP_OFFSITE_CMD` runs after each successful backup with the archive's path as `$1` (and in `BACKUP_FILE`), for up to 15 minutes. It doesn't get the database password or the passphrase, and a failure is logged without touching the local archive. The `mongo` image only has bash and openssl, so it suits a script you mount yourself (e.g. `deploy/mongo/offsite.sh`, which the container sees as `/padelhub/offsite.sh`).
- By hand, before anything risky: on the server `ls -1t /home/ziyad/padelhub-deploy/deploy/backups/padelhub-* | grep -v sha256 | head -1`, then on your laptop `scp ziyad@<server>:/home/ziyad/padelhub-deploy/deploy/backups/<that file>* .`.

### Restoring a backup

Test a backup without touching the live data, by restoring it into a scratch database (`padelhub_restore`). `padelhub_db/restore.sh` checks the checksum, decrypts `.enc` archives, restores, compares counts and runs the integrity check. On the server it needs `uv` for the integrity check; otherwise use the commands below.

```bash
cd /home/ziyad/padelhub-deploy/deploy
ROOT=$(grep ^MONGO_ROOT_PASSWORD .env | cut -d= -f2)
FILE=backups/<the file>
sha256sum -c "$FILE.sha256"
# encrypted archives (.enc) only: decrypt to a temporary file first (asks for the passphrase)
read -rs -p "Passphrase: " BACKUP_PASSPHRASE; export BACKUP_PASSPHRASE; echo
openssl enc -d -aes-256-cbc -pbkdf2 -md sha256 -iter 600000 -pass env:BACKUP_PASSPHRASE -in "$FILE" -out /tmp/restore.archive.gz
FILE=/tmp/restore.archive.gz
docker compose exec -T mongo mongorestore \
  --uri "mongodb://root:$ROOT@localhost:27017/?directConnection=true&authSource=admin" \
  --gzip --archive --drop --nsInclude 'padelhub.*' --nsFrom 'padelhub.*' --nsTo 'padelhub_restore.*' < $FILE
rm -f /tmp/restore.archive.gz; unset BACKUP_PASSPHRASE
```

A real recovery restores into `padelhub` itself: the same command without `--nsFrom` and `--nsTo`. Do that only when the live data is lost, and tell the team first. The full drill and the integrity check are in [`docs/evidence/restore-drill.md`](evidence/restore-drill.md).

**One collection only** (for example `reviews` after a bad bulk edit), leaving every other collection as it is now: `--drop` only drops the collection being restored.

```bash
docker compose exec -T mongo mongorestore \
  --uri "mongodb://root:$ROOT@localhost:27017/?directConnection=true&authSource=admin" \
  --gzip --archive --drop --nsInclude 'padelhub.reviews' < $FILE
```

From a clone with `uv` installed, `padelhub_db/restore.sh` does the same with `COLLECTION=reviews` (it checks the checksum, decrypts, restores, counts, and runs the integrity check when the collection goes back into `padelhub`):

```bash
RESTORE_URI="mongodb://root:$ROOT@localhost:27017/?directConnection=true&authSource=admin" \
  COLLECTION=reviews ALLOW_LIVE_RESTORE=yes padelhub_db/restore.sh deploy/backups/<file> padelhub
```

Restoring one collection to an older state can disagree with the others (a payment without its booking). Run the integrity check afterwards and prefer the scratch database to copy single documents back.

**Why the hourly dump has no `--oplog`** (decision P-40). `mongodump --oplog` only works on a dump of the whole instance, and `mongorestore --oplogReplay` refuses `--nsInclude`/`--nsFrom`. A whole-instance dump would carry the `admin` users' password hashes in every archive and could only be restored over the whole instance, which rules out the scratch-database test and the one-collection restore above. So the hourly dump of `padelhub` reads the collections one after another (about 1 s): a booking committed at that moment can be in the archive without its payment, and `check_integrity.py` reports it after a restore. When you need a copy that is consistent to one instant (before a risky change), take a whole-instance dump with the oplog and check it in a throwaway MongoDB:

```bash
docker compose exec -T mongo mongodump --uri "mongodb://root:$ROOT@localhost:27017/?directConnection=true&authSource=admin" \
  --oplog --gzip --archive > backups/full-oplog-$(date -u +%Y%m%dT%H%M%SZ).archive.gz
docker run -d --name restore-check mongo:8.0
docker exec -i restore-check mongorestore --gzip --archive --oplogReplay < backups/full-oplog-<time>.archive.gz
docker exec restore-check mongosh --quiet padelhub --eval 'db.getCollectionNames().forEach(c => print(c, db[c].countDocuments({})))'
docker rm -f restore-check
```

To recover from it, dump `padelhub` from the throwaway container (`mongodump --db padelhub --gzip --archive`) and restore that as above. The other way to get one instant is a disk snapshot of the `mongo-data` volume (LVM, ZFS or the cloud provider's disk snapshot) taken between `db.fsyncLock()` and `db.fsyncUnlock()`.

### Scaling MongoDB to three members

The stack runs a one-member replica set, and every connection string has `directConnection=true`: the driver talks to that one host. That is right for one member, but with more members the driver must find the primary itself and follow it after a failover (decision P-41). Nothing to change today. When adding members:

1. Run two more `mongod` services (other machines, ideally) with the same `--replSet rs0`, the same key file and `--noscripting`, each reachable by a stable host name.
2. On the primary, as root: `rs.add("mongo2:27017")` and `rs.add("mongo3:27017")`, then wait until `rs.status()` shows them `SECONDARY`.
3. Change the URIs in `deploy/compose.yaml` to list all members and name the set, without `directConnection`: `mongodb://padelhub_app:…@mongo1:27017,mongo2:27017,mongo3:27017/padelhub?replicaSet=rs0&authSource=admin` (the same for `setup` and `backup`; the backup can add `&readPreference=secondary` to keep load off the primary).
4. `docker compose up -d`. Writes keep `w: "majority"`, which now means two of three members.

## Troubleshooting

| What you see | What to do |
|---|---|
| The browser can't reach the site | `docker compose ps` and `curl -s http://127.0.0.1:8088/api/v1/health` on the server. Setup A: is the tunnel **Healthy** in the Cloudflare dashboard and `cloudflared` running? Setup B: DNS (`ping` the domain) and ports 80/443 open in the provider's firewall |
| Certificate warning that doesn't go away | `docker compose logs caddy`. Usually DNS doesn't point at this server yet, or port 80 is blocked (Let's Encrypt needs it) |
| `mongo` keeps restarting, log says "Linux kernel versions 6.19 and newer…" | Set `MONGO_IMAGE=mongo:7.0` in `.env`, then `docker compose up -d` |
| `setup` exited with an error | `docker compose logs setup`. Usually `mongo` wasn't healthy yet; run `docker compose up -d` again |
| `docker compose up` says a variable is not set | A required line in `.env` is empty; the message names it |
| No emails arrive | `docker compose logs app \| grep -i smtp`; check `SMTP_USER` and `SMTP_PASSWORD`, and Brevo's **Transactional → Logs** page |
| Out of disk space | `df -h`; old images: `docker image prune -f` |
| You changed `.env` | `docker compose up -d` applies it (the app restarts) |

## Security checklist

- [ ] `.env` is `chmod 600` and is not committed. Git ignores it already; don't force-add it.
- [ ] Only the ports you need are open: 22 for setup A (the tunnel needs none), 22, 80 and 443 for setup B.
- [ ] SSH uses a key, not a password, if the provider allows it.
- [ ] `BACKUP_PASSPHRASE` is set (backups encrypted at rest), the passphrase is also kept outside the server, and an off-site copy runs (see Backups).
- [ ] The Brevo key was shared privately, and a new key is generated once the site is live (the first one was pasted in a chat).
- [ ] Before a real launch, set `DEMO_MODE=false` and `VITE_DEMO_MODE=false`, then `docker compose up -d --build`. This hides the demo logins and the test-card hint.

## Need help?

Send Abdulla the output of `docker compose ps` and `docker compose logs --tail 100`. **Remove any passwords or keys from it first.**
