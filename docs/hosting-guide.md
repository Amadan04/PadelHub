# Hosting guide: put PadelHub online

**For:** Ziyad (hosting owner) · **Goal:** a public HTTPS address for the COSC 485 demo and grading · **Time:** about 1 hour the first time

PadelHub is self-hosted with Docker (decision T17 in `spec/00-decisions.md`). One server runs everything; you don't need accounts on Vercel, Render or Atlas.

## How it fits together

```
Internet ──HTTPS──▶ caddy ──▶ app ──▶ mongo ◀── backup
         (80, 443)          (website  (database,   (hourly dump to
                             + API)    internal)    deploy/backups/)
```

| Container | What it does |
|---|---|
| `caddy` | The only thing reachable from the internet. Gets a free HTTPS certificate from Let's Encrypt and renews it by itself |
| `app` | One image with the website and the API (built from the `Dockerfile` in the repo root) |
| `mongo` | MongoDB with passwords switched on. Not reachable from outside the server |
| `setup` | Runs once at each start: creates the collections and indexes, then exits. Exiting is normal |
| `backup` | Saves the database every hour, keeps the last 7 days |

Everything is defined in `deploy/compose.yaml`. You'll only edit one file: `deploy/.env`.

## What you need before you start

1. **A Linux server** with a public IP address:
   - Ubuntu 22.04 or 24.04 is easiest (any Linux with Docker works)
   - 2 GB RAM and 20 GB disk
   - Options: a cheap VPS (Hetzner, DigitalOcean, Contabo, AWS Lightsail…), or a university server
   - SSH access as a user with `sudo`
2. **A domain or subdomain**, for example `padelhub.example.com`. A free subdomain from a service like DuckDNS also works.
3. **Ports 80 and 443 open** to the internet (in the provider's firewall or security group, if it has one).
4. **The email (Brevo) details from Abdulla**: the SMTP login and the SMTP key. Ask him in a private message. Never put them in the repo, in a chat channel, or in an issue.
5. **GitHub access** to `Amadan04/PadelHub` (you're a collaborator already).

## Step 1: Point the domain at the server

In your domain's DNS settings, add an **A record**:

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

If the server uses the `ufw` firewall, open the web ports and keep SSH:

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
git clone https://github.com/Amadan04/PadelHub.git
# Username: your GitHub username
# Password: paste the token (not your GitHub password)
cd PadelHub/deploy
```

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

Behind a **Cloudflare Tunnel** (no public ports; cloudflared sends the traffic to `http://127.0.0.1:8088`):

```bash
docker compose up -d --build
```

With **public ports 80/443 and Caddy** fetching the certificate instead:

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

1. Open `https://padelhub.example.com`. The padlock should show, with no certificate warning. If you get a warning in the first minute, Caddy is still fetching the certificate; wait and reload.
2. Log in as `noor@padelhub.bh` / `PadelHub2026` and book a court with the test card `4242 4242 4242 4242`.
3. Register a new account with your own email address and check that the verification email arrives. Look in spam too; the sender shows as PadelHub.
4. From the server: `curl -s https://padelhub.example.com/api/v1/health` should print `{"status":"ok"}`.

Then send the public address to the team. It goes in `APP_BASE_URL`, the README and the final report.

## Keeping it running

| Task | Command (in `PadelHub/deploy`) |
|---|---|
| See what's running | `docker compose ps` |
| Follow the app's logs | `docker compose logs -f app` (Ctrl+C to stop following) |
| Caddy / certificate problems | `docker compose logs caddy` |
| Restart everything | `docker compose restart` |
| Stop everything (data is kept) | `docker compose down` |
| Start again | `docker compose up -d` |

The containers restart by themselves after a crash or a server reboot.

### Updating to the latest code

```bash
cd ~/PadelHub
git pull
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

- Every hour the `backup` container writes `deploy/backups/padelhub-<date>.archive.gz` and a `.sha256` checksum. The last 168 (7 days) are kept.
- The backups live on the same server. Once a day, or before anything risky, copy the newest one somewhere else. On the server, find its name:

  ```bash
  ls -1t ~/PadelHub/deploy/backups/*.gz | head -1
  ```

  Then on your laptop, copy that file (and its `.sha256`):

  ```bash
  scp user@server:~/PadelHub/deploy/backups/padelhub-<date>.archive.gz* .
  ```

  For a copy that goes to cloud storage, encrypt it first with `age` (see the README, "Self-hosting" → Backups).

### Restoring a backup

Test a backup without touching the live data, by restoring it into a scratch database:

```bash
cd ~/PadelHub/deploy
ROOT=$(grep ^MONGO_ROOT_PASSWORD .env | cut -d= -f2)
FILE=backups/<the file>.archive.gz
docker compose exec -T mongo mongorestore \
  --uri "mongodb://root:$ROOT@localhost:27017/?directConnection=true&authSource=admin" \
  --gzip --archive --drop --nsInclude 'padelhub.*' --nsFrom 'padelhub.*' --nsTo 'padelhub_restore.*' < $FILE
```

A real recovery restores into `padelhub` itself: the same command without `--nsFrom` and `--nsTo`. Do that only when the live data is lost, and tell the team first. The full drill and the integrity check are in [`docs/evidence/restore-drill.md`](evidence/restore-drill.md).

## Troubleshooting

| What you see | What to do |
|---|---|
| The browser can't reach the site | Check DNS (`ping` the domain), that ports 80/443 are open in the provider's firewall, and `docker compose ps` |
| Certificate warning that doesn't go away | `docker compose logs caddy`. Usually DNS doesn't point at this server yet, or port 80 is blocked (Let's Encrypt needs it) |
| `mongo` keeps restarting, log says "Linux kernel versions 6.19 and newer…" | Set `MONGO_IMAGE=mongo:7.0` in `.env`, then `docker compose up -d` |
| `setup` exited with an error | `docker compose logs setup`. Usually `mongo` wasn't healthy yet; run `docker compose up -d` again |
| `docker compose up` says a variable is not set | A required line in `.env` is empty; the message names it |
| No emails arrive | `docker compose logs app \| grep -i smtp`; check `SMTP_USER` and `SMTP_PASSWORD`, and Brevo's **Transactional → Logs** page |
| Out of disk space | `df -h`; old images: `docker image prune -f` |
| You changed `.env` | `docker compose up -d` applies it (the app restarts) |

## Security checklist

- [ ] `.env` is `chmod 600` and is not committed. Git ignores it already; don't force-add it.
- [ ] Only ports 22, 80 and 443 are open on the server.
- [ ] SSH uses a key, not a password, if the provider allows it.
- [ ] The Brevo key was shared privately, and a new key is generated once the site is live (the first one was pasted in a chat).
- [ ] Before a real launch, set `DEMO_MODE=false` and `VITE_DEMO_MODE=false`, then `docker compose up -d --build`. This hides the demo logins and the test-card hint.

## Need help?

Send Abdulla the output of `docker compose ps` and `docker compose logs --tail 100`. **Remove any passwords or keys from it first.**
