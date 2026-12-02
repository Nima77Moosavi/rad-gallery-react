# Rad Gallery — Deployment Runbook

Operational reference for deploying the `rad-gallery-api` Django backend to the
existing production server, and for keeping the React storefront and React
admin reachable through the same Traefik instance.

> This is the runbook for **this repository**. The storefront and admin are
> separate React repositories; only the backend lives here. Their routing is
> covered in sections 5 and 8 because all three hostnames share one Traefik.

---

## At a glance

| Item | Value |
| --- | --- |
| Repository | `git@github.com:Nima77Moosavi/rad-gallery-api.git` |
| Server | `185.26.32.158` (the A record for all three Rad Gallery hostnames) |
| Storefront | `https://rad-gallery-isf.ir` (React, separate repo) |
| Storefront repository | `git@github.com:Nima77Moosavi/rad-gallery-react.git` |
| Storefront workflow | `.github/workflows/frontend-production.yml` |
| Storefront app directory | `/opt/apps/rad-gallery-frontend` |
| Storefront container port | `5173` (`serve -s dist`) |
| API | `https://api.rad-gallery-isf.ir` (this repo) |
| Admin | `https://admin.rad-gallery-isf.ir` (React, separate repo) |
| Deploy branch | `production` |
| Deploy workflow | `.github/workflows/backend-production.yml` |
| Compose file | `docker-compose.production.yml` |
| Compose project / container | `rad-gallery-backend` |
| App directory | `/opt/apps/rad-gallery-backend` |
| Environment file | `/opt/apps/rad-gallery-backend/.env.production` (server-managed, not a GitHub secret) |
| Deploy user | `deploy` (or the user already configured in GitHub secrets) |
| Traefik network | external `web` |
| TLS | existing Let's Encrypt wildcard `*.rad-gallery-isf.ir` |
| Python / app server | Django 4.2, Gunicorn, PostgreSQL 17 |
| Static files | WhiteNoise + `static_data` volume |
| Media files | S3-compatible storage, or `media_data` volume plus a web server |

### Current live state (checked 2026-12-02)

| Check | Result | Meaning |
| --- | --- | --- |
| `https://rad-gallery-isf.ir` | `200` | Storefront is served |
| `https://api.rad-gallery-isf.ir/api/store/products/` | `200` | Backend is routed and working |
| `https://api.rad-gallery-isf.ir/` | `404` | Normal: Django has no root URL |
| `https://api.rad-gallery-isf.ir/admin/` | `302` → `/admin/login/` | Django admin is working |
| `https://admin.rad-gallery-isf.ir` | `404` from Traefik | **No Traefik router for the admin host** |
| Certificate for all three hosts | `CN=*.rad-gallery-isf.ir`, Let's Encrypt, valid until 2027-01-10 | TLS is not the current failure |

The important distinction:

- A **Django** `404` is HTML, comes from Gunicorn, and usually has
  `Server: gunicorn`.
- A **Traefik** `404` is exactly `404 page not found` (19 bytes,
  `Content-Type: text/plain`, `X-Content-Type-Options: nosniff`). It means
  Traefik received the request but no router matched the host.

`admin.rad-gallery-isf.ir` is currently the second kind. Do not delete or
reissue the certificate until you have read section 4; the certificate is
already correct for `rad-gallery-isf.ir`, `api.rad-gallery-isf.ir`, and
`admin.rad-gallery-isf.ir`.

---

## Quick fix for the current failure

If you only want to fix today's `admin` 404, do these in order. The detailed
explanations follow in the referenced sections.

1. Log in to the server:

   ```bash
   ssh -i ~/.ssh/rad_gallery_local root@185.26.32.158
   ```

2. Confirm Traefik can see the shared network:

   ```bash
   docker inspect traefik --format \
     '{{range $n, $_ := .NetworkSettings.Networks}}{{$n}} {{end}}'
   ```

   `web` must be in the output. If it is missing:

   ```bash
   docker network connect web traefik 2>/dev/null || true
   ```

   An “already exists” error is safe to ignore here. Then add `web` to
   `/opt/traefik/docker-compose.yml` and run
   `cd /opt/traefik && docker compose up -d traefik` so the fix survives a
   Traefik restart.

3. Check whether an admin container exists:

   ```bash
   docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}' \
     | grep -i admin || true
   ```

   If nothing is listed, the React admin repo has not been deployed to this
   server yet; deploy it with the labels from section 5.3.

4. If the admin container exists, give it the labels from section 5.3 and
   recreate it. The important labels are `traefik.enable=true`, the
   ``Host(`admin.rad-gallery-isf.ir`)`` rule, `entrypoints=websecure`,
   `tls=true`, and `loadbalancer.server.port=80`.

5. Before the next backend deploy, check that
   `docker-compose.production.yml` on the `production` branch has the API
   labels from section 2.2. If it does not, add them. Without them, the next
   deploy replaces the working API container with an unroutable one.

6. Verify from outside:

   ```bash
   curl -sS -o /dev/null -w '%{http_code}\n' https://admin.rad-gallery-isf.ir/
   curl -sS -o /dev/null -w '%{http_code}\n' https://api.rad-gallery-isf.ir/api/store/products/
   ```

   A React admin page should return `200` (or a client-side redirect). The API
   should return `200`. If you still see `404 page not found` with 19 bytes,
   go back to section 4.7.

7. Do **not** reissue the certificate to fix a 404. Check it first with the
   `openssl` command in section 4.4.

---

## 1. Architecture

```text
Browser
  │ HTTPS 443
  ▼
Traefik  (shared, /opt/traefik/docker-compose.yml)
  │ networks: web
  │
  ├── Host: rad-gallery-isf.ir
  │      └── storefront container :5173   (React/Vite, `serve`, other repo)
  │
  ├── Host: admin.rad-gallery-isf.ir
  │      └── admin container :80          (React static/nginx, other repo)
  │
  └── Host: api.rad-gallery-isf.ir
         └── web :8000                  (Gunicorn / Django, this repo)
                │
                └── db :5432            (PostgreSQL, internal network only)
```

Rules:

- Traefik is the only process publishing ports `80` and `443`.
- The backend `web` service joins the shared `web` network and the private
  `internal` network so it can reach `db`. PostgreSQL stays only on `internal`.
- The storefront and admin containers each join `web` and expose their HTTP
  port to Traefik. They are separate Compose projects.
- No application port is published directly on the host.
- TLS terminates at Traefik. Django sees the original scheme through
  `SECURE_PROXY_SSL_HEADER`, which the `production` branch already sets.

---

## 2. Before touching the server: repository state

### 2.1 Deploy the `production` branch, not `main`

The deployable branch is `production`:

- `.github/workflows/backend-production.yml` only triggers on pushes to
  `production`.
- `production` contains the environment-driven `backend/settings.py`,
  Gunicorn/WhiteNoise/django-storages in `requirements.txt`, and the
  production Compose file.
- `main` is not deployment-ready: its `requirements.txt` is UTF-16LE with CRLF
  line endings and does not list `gunicorn` or `whitenoise`; `settings.py`
  ends with `DEBUG = True` and hard-codes the old secret. Do not push `main`
  over `production`.

Check what you have locally:

```bash
git fetch origin
git branch -a
git checkout production
git pull --ff-only
git log --oneline -5
```

If `production` does not exist locally:

```bash
git checkout -b production origin/production
```

### 2.2 The production Compose file must keep its Traefik labels

The production Compose file now includes the labels below. Without them, a
container can be on the right network and still receive Traefik's
`404 page not found`. Worse, the workflow runs `docker compose down` before
`up`, so a deploy from an older checkout would replace the currently working
container with one that Traefik cannot route.

Verify the labels are present before every deploy:

```bash
git show origin/production:docker-compose.production.yml \
  | sed -n '/labels:/,/volumes:/p'
```

If that prints nothing, add this block under `web:` in
`docker-compose.production.yml` on the `production` branch:

```yaml
    labels:
      - "traefik.enable=true"
      - "traefik.docker.network=web"
      - "traefik.http.routers.rad-gallery-api.rule=Host(`api.rad-gallery-isf.ir`)"
      - "traefik.http.routers.rad-gallery-api.entrypoints=websecure"
      - "traefik.http.routers.rad-gallery-api.tls=true"
      - "traefik.http.services.rad-gallery-api.loadbalancer.server.port=8000"
```

The `traefik.docker.network=web` label is not optional here: `web` is attached
to both `internal` and `web`, and without this label Traefik can choose the
wrong container IP, producing a `502` or a timeout.

The complete corrected file is in **Appendix A**. Commit the change on
`production`:

```bash
git checkout production
git pull --ff-only
# edit docker-compose.production.yml and add the labels block above
git add docker-compose.production.yml
git commit -m "fix: add Traefik labels for the API router"
git push origin production
```

Do not rely on a manual edit inside `/opt/apps/rad-gallery-backend`: the
workflow rsyncs the repository over that directory on every deploy and will
overwrite it. Note that the workflow's `rsync` does **not** use `--delete`, so
files removed from the repository remain on the server. They are normally
harmless, but if you delete or rename a Python module, remove the stale file
manually on the server.

### 2.3 The environment file lives on the server

`.env.production` is managed **only on the server**:

- It is git-ignored and excluded from the deploy `rsync`.
- The workflow checks that `$APP_DIR/.env.production` exists and is non-empty
  before building, and sets mode `600`.
- There is no `RAD_BACKEND_ENV_PRODUCTION` GitHub secret. If that secret still
  exists in the repository, delete it.
- Editing the file on the server is permanent; a deploy does not overwrite it.

The rest of this runbook assumes this server-managed policy.

---

## 3. Server baseline (one time, idempotent)

Run the commands in this section as `root` on the server unless a command says
otherwise.

### 3.1 Set local variables

On your workstation, for the commands below:

```bash
SERVER_IP=185.26.32.158
APP_DIR=/opt/apps/rad-gallery-backend
DEPLOY_USER=deploy
```

Commands that are run **inside the server shell** use `$APP_DIR` and
`$DEPLOY_USER` too. Export the same values there after you log in:

```bash
export APP_DIR=/opt/apps/rad-gallery-backend
export DEPLOY_USER=deploy
```

If the server changes, update `SERVER_IP`. All three DNS records currently
point at `185.26.32.158`.

### 3.2 Check the host

```bash
ssh root@"$SERVER_IP"

hostnamectl
docker --version
docker compose version        # must be >= 2.17 for `up --wait`
rsync --version | head -n1
curl --version | head -n1
openssl version
systemctl is-active docker
systemctl is-active ssh

# jq is used by the Traefik inspection commands later.
command -v jq >/dev/null || apt-get install -y jq

# Only needed if the frontend is built on the host (current workflow).
# Vite 7 requires Node 20.19+ or 22.12+.
command -v node && node --version || true
command -v npm && npm --version || true
```

The server already runs Docker and Traefik. Do not reinstall them just because
this section lists them; use it as a readiness check.

If Docker is not installed on a fresh host:

```bash
apt-get update
apt-get install -y ca-certificates curl rsync openssh-server
curl -fsSL https://get.docker.com | sh
systemctl enable --now docker
```

If `docker compose version` is older than `2.17`, install the Compose plugin
from Docker's repository. This project's workflow uses only widely supported
Compose features (`build`, `down`, `up -d`, `run --rm`, `ps`, `logs`), but a
current plugin is still recommended.

### 3.3 Create the deploy user and app directory

```bash
id "$DEPLOY_USER" >/dev/null 2>&1 \
  || adduser --disabled-password --gecos "" "$DEPLOY_USER"

usermod -aG docker "$DEPLOY_USER"

install -d -m 755 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$APP_DIR"
```

Verify Docker access as the deploy user:

```bash
su - "$DEPLOY_USER" -c 'docker info >/dev/null && echo DOCKER_OK'
```

The deploy user needs Docker access and write access to `$APP_DIR`. It does not
need `sudo`.

### 3.4 Generate and install the two SSH keys

Use two separate keys:

| Key | File | Purpose |
| --- | --- | --- |
| Local laptop key | `~/.ssh/rad_gallery_local` | Your personal SSH login from this laptop |
| GitHub deploy key | `~/.ssh/rad_gallery_deploy` | Used only by GitHub Actions |

If those two files already exist, do not regenerate them; use the existing
keys. Otherwise, generate both on your workstation (no passphrase):

```bash
ssh-keygen -t ed25519 -C "rad-gallery-local-laptop" \
  -f ~/.ssh/rad_gallery_local -N ''
ssh-keygen -t ed25519 -C "rad-gallery-github-deploy" \
  -f ~/.ssh/rad_gallery_deploy -N ''

chmod 600 ~/.ssh/rad_gallery_local ~/.ssh/rad_gallery_deploy
chmod 644 ~/.ssh/rad_gallery_local.pub ~/.ssh/rad_gallery_deploy.pub
```

If you want a passphrase on the local key, add one now. The GitHub deploy key
must stay without a passphrase:

```bash
ssh-keygen -p -f ~/.ssh/rad_gallery_local
```

Install the local laptop public key on the server:

```bash
ssh-copy-id -i ~/.ssh/rad_gallery_local.pub root@"$SERVER_IP"
```

If `ssh-copy-id` is unavailable:

```bash
cat ~/.ssh/rad_gallery_local.pub \
  | ssh root@"$SERVER_IP" \
    'umask 077; mkdir -p ~/.ssh; cat >> ~/.ssh/authorized_keys'
```

Test the local login:

```bash
ssh -i ~/.ssh/rad_gallery_local -o IdentitiesOnly=yes \
  root@"$SERVER_IP" 'echo LOCAL_OK'
```

Now install the GitHub deploy public key for the `deploy` user. Run this from
your workstation; it uses the local key to reach the server:

```bash
scp -i ~/.ssh/rad_gallery_local \
  ~/.ssh/rad_gallery_deploy.pub \
  root@"$SERVER_IP":/tmp/rad_gallery_deploy.pub

ssh -i ~/.ssh/rad_gallery_local root@"$SERVER_IP" '
  id deploy >/dev/null 2>&1 \
    || adduser --disabled-password --gecos "" deploy
  usermod -aG docker deploy

  install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
  touch /home/deploy/.ssh/authorized_keys
  cat /tmp/rad_gallery_deploy.pub >> /home/deploy/.ssh/authorized_keys
  chown -R deploy:deploy /home/deploy/.ssh
  chmod 700 /home/deploy/.ssh
  chmod 600 /home/deploy/.ssh/authorized_keys

  install -d -m 755 -o deploy -g deploy /opt/apps/rad-gallery-backend
  rm -f /tmp/rad_gallery_deploy.pub
'
```

Appending is safe; duplicate public-key lines are ignored by OpenSSH.

Test exactly the path GitHub Actions will use:

```bash
ssh -i ~/.ssh/rad_gallery_deploy -o IdentitiesOnly=yes \
  deploy@"$SERVER_IP" \
  'echo SSH_OK; docker info >/dev/null && echo DOCKER_OK; test -w /opt/apps/rad-gallery-backend && echo DIR_OK'
```

Optional: add a short alias to `~/.ssh/config` for the laptop key:

```sshconfig
Host rad-gallery
    HostName 185.26.32.158
    User root
    IdentityFile ~/.ssh/rad_gallery_local
    IdentitiesOnly yes
```

Then `ssh rad-gallery` works without repeating the key path.

### 3.5 Firewall and ports

Traefik must own `80` and `443`:

```bash
ss -lntp | grep -E ':(80|443)\b'
```

You should see `traefik`, not nginx or Apache, on both ports. If another web
server owns them, stop it or move Traefik to different host ports; do not run
two processes on the same port.

If UFW is active:

```bash
ufw status verbose

ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
```

Also check the provider's cloud firewall. A closed `80` breaks Let's Encrypt
HTTP-01 and HTTP→HTTPS redirects even when `443` works.

### 3.6 DNS

From your workstation:

```bash
for h in rad-gallery-isf.ir api.rad-gallery-isf.ir admin.rad-gallery-isf.ir; do
  printf '%-32s ' "$h"
  dig +short A "$h"
done
```

Expected:

```text
rad-gallery-isf.ir               185.26.32.158
api.rad-gallery-isf.ir           185.26.32.158
admin.rad-gallery-isf.ir         185.26.32.158
```

`www.rad-gallery-isf.ir` currently has no A record. The wildcard certificate
already covers `www` because it is one label below the apex, so adding a DNS
A/CNAME record is enough if you want `www` to work.

If DNS is behind Cloudflare, ArvanCloud, or another proxy:

- Set SSL/TLS mode to **Full (strict)**.
- Allow HTTP-01 validation through to the origin, or use DNS-01 if the proxy
  blocks `.well-known/acme-challenge`.
- Do not use “Flexible” SSL; it causes redirect loops with Traefik's HTTPS
  redirect.

---

## 4. Traefik and SSL

This is the section that fixes the problem seen before: a container is running
and healthy, but Traefik returns its own `404 page not found` because the
router, network, or entrypoint does not match.

### 4.1 Inspect the current Traefik container

The commands below assume the container is named `traefik`. If yours is named
`traefik-traefik-1` or similar, substitute the real name from
`docker ps --filter name=traefik`.

```bash
docker ps --filter name=traefik --format \
  'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'

docker inspect traefik --format \
  '{{range $n, $_ := .NetworkSettings.Networks}}{{$n}} {{end}}'

docker inspect traefik --format '{{json .Config.Labels}}' | jq .
docker logs --tail=200 traefik
```

The network line must contain `web`. If it does not, Traefik can see the
container labels but cannot reach the container.

### 4.2 Make sure the external network exists

```bash
docker network inspect web >/dev/null 2>&1 \
  || docker network create web
```

If Traefik is running but not attached:

```bash
docker network connect web traefik
```

An “already exists” error means it is already attached and can be ignored.
This is a temporary fix. It is lost when the Traefik container is recreated,
so also add `web` to Traefik's Compose file:

```yaml
services:
  traefik:
    networks:
      - web

networks:
  web:
    external: true
```

Apply without removing other projects:

```bash
cd /opt/traefik
docker compose config >/dev/null
docker compose up -d traefik

docker network inspect web \
  --format '{{range .Containers}}{{.Name}} {{end}}'
```

`traefik` must appear in the output. The storefront, admin, and API containers
must appear there too after they start.

### 4.3 The router labels

Traefik discovers Docker containers through labels. A router has three parts:
a **rule** (host), an **entrypoint** (`websecure`), and a **service** (container
port). Missing any one of them produces a 404 or 502.

Backend labels (this repo):

```yaml
    labels:
      - "traefik.enable=true"
      - "traefik.docker.network=web"
      - "traefik.http.routers.rad-gallery-api.rule=Host(`api.rad-gallery-isf.ir`)"
      - "traefik.http.routers.rad-gallery-api.entrypoints=websecure"
      - "traefik.http.routers.rad-gallery-api.tls=true"
      - "traefik.http.services.rad-gallery-api.loadbalancer.server.port=8000"
```

Storefront labels (React/Vite repo, `serve` on port `5173`):

```yaml
    labels:
      - "traefik.enable=true"
      - "traefik.docker.network=web"
      - "traefik.http.routers.rad-gallery-frontend.rule=Host(`rad-gallery-isf.ir`) || Host(`www.rad-gallery-isf.ir`)"
      - "traefik.http.routers.rad-gallery-frontend.entrypoints=websecure"
      - "traefik.http.routers.rad-gallery-frontend.tls=true"
      - "traefik.http.services.rad-gallery-frontend.loadbalancer.server.port=5173"
```

Admin labels (React repo, nginx on port 80):

```yaml
    labels:
      - "traefik.enable=true"
      - "traefik.docker.network=web"
      - "traefik.http.routers.rad-gallery-admin.rule=Host(`admin.rad-gallery-isf.ir`)"
      - "traefik.http.routers.rad-gallery-admin.entrypoints=websecure"
      - "traefik.http.routers.rad-gallery-admin.tls=true"
      - "traefik.http.services.rad-gallery-admin.loadbalancer.server.port=80"
```

Notes:

- Router and service names must be unique across the whole Traefik instance.
  The names above are already namespaced with `rad-gallery-`.
- `tls=true` tells Traefik to serve a certificate for the host. With the
  existing wildcard certificate in Traefik's ACME storage, no extra resolver
  label is needed.
- If you intentionally issue per-host certificates through a resolver named
  `letsencrypt`, add
  `traefik.http.routers.<name>.tls.certresolver=letsencrypt` to each router.
  Do not add it blindly: if the resolver name is wrong, TLS fails.
- Do not point `admin.rad-gallery-isf.ir` at the Django backend. That would
  show Django's `/admin/` login, not the React admin. The React admin is its
  own container on port 80.

### 4.4 Verify the certificate before changing it

The certificate currently deployed is:

```text
Subject: CN = *.rad-gallery-isf.ir
Issuer:  C=US, O=Let's Encrypt, CN=YR2
SAN:     DNS:*.rad-gallery-isf.ir, DNS:rad-gallery-isf.ir
Valid:   2026-10-12 → 2027-01-10
```

Verify it yourself:

```bash
for h in rad-gallery-isf.ir api.rad-gallery-isf.ir admin.rad-gallery-isf.ir; do
  echo "## $h"
  echo | openssl s_client -servername "$h" -connect "$h":443 2>/dev/null \
    | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
done
```

Interpretation:

| Result | Meaning | Action |
| --- | --- | --- |
| `CN=*.rad-gallery-isf.ir`, Let's Encrypt | Certificate is valid and covers all three hosts | Do not reissue; fix routing |
| `CN=TRAEFIK DEFAULT CERT` | Router is using Traefik's self-signed fallback | Check `tls=true`, resolver name, and ACME storage |
| `certificate has expired` | Renewal failed | Check Traefik logs and ACME storage |
| `no certificate available` | No matching router/cert | Check router labels and entrypoint |
| Browser warning on `www.rad-gallery-isf.ir` | No `www` DNS record, or browser cached an old cert | Add a `www` A/CNAME; the wildcard certificate already covers it |
| HTTP works, HTTPS fails | Traefik is not listening on `443`, or the firewall blocks it | Check `ss -lntp`, UFW, cloud firewall |

A wildcard certificate is valid for `rad-gallery-isf.ir`,
`api.rad-gallery-isf.ir`, `admin.rad-gallery-isf.ir`, and
`www.rad-gallery-isf.ir` because they are all one label below the apex. It is
**not** valid for `foo.bar.rad-gallery-isf.ir` or
`api.admin.rad-gallery-isf.ir`.

### 4.5 If TLS is genuinely broken

Do this only after section 4.4 shows a certificate problem. Preserve the
current ACME state before changing anything.

Find Traefik's ACME storage:

```bash
docker inspect traefik --format '{{json .Mounts}}' | jq .
docker logs traefik 2>&1 | grep -i -E 'acme|certificate|error' | tail -50
```

The ACME file is usually one of:

```text
/opt/traefik/letsencrypt/acme.json
/opt/traefik/acme.json
```

Back it up:

```bash
cd /opt/traefik
cp -a letsencrypt/acme.json "letsencrypt/acme.json.bak-$(date +%F-%H%M)" 2>/dev/null || true
ls -l letsencrypt/acme.json 2>/dev/null || true
```

`acme.json` must be mode `600`, otherwise Traefik refuses to use it:

```bash
chmod 600 /opt/traefik/letsencrypt/acme.json
```

Do **not** delete `acme.json` to “reset SSL”. That throws away the wildcard
certificate and forces re-issuance, which can hit Let's Encrypt rate limits.

Two valid ways to issue certificates:

1. **Keep the existing wildcard certificate.** It is already issued and
   valid. Only ensure routers use `tls=true` and that Traefik's existing
   resolver/storage is intact.
2. **Issue per-host certificates with HTTP-01.** This is the simplest fresh
   setup and does not require DNS provider credentials. It requires port `80`
   to reach Traefik. Add a resolver to the Traefik static configuration and
   add `tls.certresolver=<name>` to each router.

Wildcard certificates require a **DNS-01** challenge and DNS provider
credentials. Do not switch a wildcard setup to HTTP-01; HTTP-01 cannot issue
wildcards. If the current wildcard is working, leave its DNS-01 configuration
alone.

### 4.6 Confirm a container is reachable from Traefik

For the backend:

```bash
docker ps --filter name=rad-gallery-backend --format \
  'table {{.Names}}\t{{.Status}}\t{{.Ports}}'

docker inspect rad-gallery-backend --format \
  '{{range $n, $_ := .NetworkSettings.Networks}}{{$n}} {{end}}'

docker inspect rad-gallery-backend --format '{{json .Config.Labels}}' | jq .
```

Expected:

- `rad-gallery-backend` is `Up`.
- Its networks include `web` and the Compose `internal` network.
- Its labels include `traefik.enable=true`, the `Host(...)` rule, and
  `traefik.docker.network=web`.

If the labels are missing, the Compose file is wrong. Adding labels to a
running container with `docker update` does not work; recreate it:

```bash
cd /opt/apps/rad-gallery-backend
docker compose --env-file .env.production -f docker-compose.production.yml \
  up -d --force-recreate web
```

### 4.7 Why `admin` returns 404 today

`https://admin.rad-gallery-isf.ir` returns Traefik's 19-byte plain-text 404.
That means at least one of these is true:

1. No admin container is running.
2. The admin container is running but is not on the `web` network.
3. The admin container has no `traefik.enable=true` / `Host(...)` labels.
4. The label uses a different host (for example `admin.rad-gallery.ir`).
5. The router entrypoint is `web` instead of `websecure`, or the request is
   arriving on an entrypoint Traefik does not route.

Check in this order:

```bash
# 1. Is an admin container running? (adjust the grep if its name differs)
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}' \
  | grep -i admin || true

# 2. Which networks and labels does it have?
ADMIN_CONTAINER="$(docker ps --format '{{.Names}}' | grep -i admin | head -n1)"
echo "ADMIN_CONTAINER=$ADMIN_CONTAINER"
docker inspect "$ADMIN_CONTAINER" --format \
  '{{range $n, $_ := .NetworkSettings.Networks}}{{$n}} {{end}}'
docker inspect "$ADMIN_CONTAINER" --format '{{json .Config.Labels}}' | jq .

# 3. Can Traefik reach it?
docker network inspect web --format '{{range .Containers}}{{.Name}} {{end}}'

# 4. What does Traefik say?
docker logs --tail=200 traefik 2>&1 | grep -i -E 'admin|router|404|error'
```

Once the labels and network are correct, Traefik picks up the router within a
few seconds. No Traefik restart is normally required for Docker provider
changes.

---

## 5. Frontend deployment (storefront and admin)

The storefront and the React admin are separate repositories. This section
documents the storefront that exists in `~/projects/radgallery-frontend`, then
defines the contract for the admin app.

### 5.1 Storefront repository and current deployment

| Item | Value |
| --- | --- |
| Repository | `git@github.com:Nima77Moosavi/rad-gallery-react.git` |
| Deploy branch | `production` |
| Workflow | `.github/workflows/frontend-production.yml` |
| Compose file | `docker-compose.yml` |
| Dockerfile | `Dockerfile` |
| App directory on server | `/opt/apps/rad-gallery-frontend` (adjust if `RAD_FRONTEND_APP_DIR` differs) |
| Container | `frontend` service, `serve -s dist -l 5173` |
| Traefik router | `rad-gallery-frontend` |
| Traefik service port | `5173` |
| Domains | `rad-gallery-isf.ir` (the Compose rule also includes `www.rad-gallery-isf.ir`) |

Current repository files:

- `Dockerfile` uses `node:18-alpine` only to install `serve`; it copies a
  pre-built `dist` directory and listens on `5173`.
- `docker-compose.yml` attaches the service to the external `web` network,
  exposes `5173`, and carries the Traefik labels.
- `.github/workflows/frontend-production.yml` builds on the server:
  `npm install`, `npm run build`, then `docker compose down` and
  `docker compose up -d --build`.
- The `nginx` file in the repo is a **host-level nginx configuration** with
  SSL certificate paths and an API proxy. It is **not used** by
  `docker-compose.yml`. With Traefik terminating TLS, do not install this
  nginx file; it would conflict on ports 80/443 and duplicate TLS.
- `src/config.js` contains `API_URL=https://api.rad-gallery-isf.ir/`; most
  components import it, but a few still hard-code the same API URL. The app
  does not need `.env.production`, even though the Compose file references it.

### 5.2 Server directory and Node.js

Create the directory once:

```bash
ssh -i ~/.ssh/rad_gallery_local root@185.26.32.158 \
  'install -d -m 755 -o deploy -g deploy /opt/apps/rad-gallery-frontend'
```

The current workflow builds on the server, so Node and npm must be available
to the `deploy` user:

```bash
ssh -i ~/.ssh/rad_gallery_local root@185.26.32.158 'bash -s' <<'REMOTE'
command -v node && node --version
command -v npm && npm --version
REMOTE
```

Vite 7 requires Node **20.19+** or **22.12+**. If the server has an older
Node, either install Node 22 or use the multi-stage Dockerfile in section 5.4.
Host Node is not needed if you switch to the multi-stage build.

### 5.3 GitHub secrets for the frontend

The frontend workflow uses these secrets:

| Secret | Value |
| --- | --- |
| `RAD_FRONTEND_SSH_KEY` | Private key that can SSH as `deploy`; you can reuse `~/.ssh/rad_gallery_deploy` or use a separate key |
| `RAD_FRONTEND_HOST` | `185.26.32.158` |
| `RAD_FRONTEND_USER` | `deploy` |
| `RAD_FRONTEND_APP_DIR` | `/opt/apps/rad-gallery-frontend` |

If `gh` is installed:

```bash
gh secret set RAD_FRONTEND_SSH_KEY < ~/.ssh/rad_gallery_deploy
gh secret set RAD_FRONTEND_HOST --body "185.26.32.158"
gh secret set RAD_FRONTEND_USER --body "deploy"
gh secret set RAD_FRONTEND_APP_DIR --body "/opt/apps/rad-gallery-frontend"
```

### 5.4 Current workflow and the two issues to fix

Current workflow:

```text
1. checkout production
2. configure SSH with RAD_FRONTEND_SSH_KEY
3. rsync --delete ./ to $RAD_FRONTEND_APP_DIR/
     excludes node_modules, dist, .git
4. ssh: cd $RAD_FRONTEND_APP_DIR
5. npm install
6. npm run build
7. docker compose down
8. docker compose up -d --build
```

Two problems:

1. **`rsync --delete` will delete `.env.production` on the server.** The
   Compose file still declares `env_file: .env.production`. If that file is
   absent locally, the deploy removes it from the server and Compose may fail
   with `env file ... not found`. Either remove `env_file` from
   `docker-compose.yml` (the app does not need it), or add
   `--exclude='.env*'` to the rsync command and keep the file on the server.
2. **The build depends on the server's Node version.** Vite 7 needs Node
   20.19+ or 22.12+. A future server rebuild can fail if Node is old. Build
   inside Docker instead.

Recommended `Dockerfile` for the frontend repo:

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app

RUN npm install -g serve
COPY --from=build /app/dist ./dist

EXPOSE 5173
CMD ["serve", "-s", "dist", "-l", "5173"]
```

Also add a `.dockerignore`:

```text
node_modules
dist
.git
.github
```

With the multi-stage Dockerfile, remove `npm install` and `npm run build` from
the workflow and let Compose build the image:

```bash
rsync -az --delete \
  --exclude='node_modules' \
  --exclude='dist' \
  --exclude='.git' \
  --exclude='.env*' \
  -e "ssh -i ~/.ssh/id_rsa" \
  ./ "${{ secrets.RAD_FRONTEND_USER }}@${{ secrets.RAD_FRONTEND_HOST }}:${{ secrets.RAD_FRONTEND_APP_DIR }}/"

ssh -i ~/.ssh/id_rsa \
  "${{ secrets.RAD_FRONTEND_USER }}@${{ secrets.RAD_FRONTEND_HOST }}" <<'EOF'
  cd "${{ secrets.RAD_FRONTEND_APP_DIR }}"
  docker compose down
  docker compose up -d --build
EOF
```

Also remove `env_file: .env.production` from the frontend Compose service if
you do not use runtime environment variables. The storefront reads its API URL
from `src/config.js` at build time.

If you keep the current host-build workflow, at least change `npm install` to
`npm ci` and add `--exclude='.env*'` to `rsync`.

### 5.5 Traefik labels and DNS

The current frontend Compose labels are:

```yaml
    labels:
      - "traefik.enable=true"
      - "traefik.docker.network=web"
      - "traefik.http.routers.rad-gallery-frontend.rule=Host(`rad-gallery-isf.ir`) || Host(`www.rad-gallery-isf.ir`)"
      - "traefik.http.routers.rad-gallery-frontend.entrypoints=websecure"
      - "traefik.http.routers.rad-gallery-frontend.tls=true"
      - "traefik.http.services.rad-gallery-frontend.loadbalancer.server.port=5173"
```

Keep the service port at `5173` while the container runs `serve`. If you switch
to an nginx image listening on `80`, change the service port to `80`.

`www.rad-gallery-isf.ir` has no DNS A record right now. The wildcard
certificate covers it, so add a `www` A/CNAME record if you want that hostname,
or remove the `|| Host(...)` part from the router rule to keep only the apex.

The container must be on the external `web` network and must **not** publish
port `5173` on the host.

### 5.6 Deploy the frontend

Normal deployment: push to the frontend repository's `production` branch.

```bash
cd ~/projects/radgallery-frontend
git checkout production
git pull --ff-only
git push origin production
```

That triggers `.github/workflows/frontend-production.yml`. A manual run is also
available from the Actions tab.

Use the commands below when you do not want to wait for GitHub Actions.

With the current Dockerfile (build on the server):

```bash
rsync -az --delete \
  --exclude='node_modules' \
  --exclude='dist' \
  --exclude='.git' \
  --exclude='.env*' \
  -e "ssh -i ~/.ssh/rad_gallery_deploy" \
  ./ deploy@185.26.32.158:/opt/apps/rad-gallery-frontend/

ssh -i ~/.ssh/rad_gallery_deploy deploy@185.26.32.158 'bash -s' <<'REMOTE'
set -e
cd /opt/apps/rad-gallery-frontend
npm ci
npm run build
docker compose down
docker compose up -d --build
docker compose ps
REMOTE
```

If you adopt the multi-stage Dockerfile from section 5.4, omit `npm ci` and
`npm run build`; `docker compose up -d --build` builds the assets in Docker.

### 5.7 Verify the storefront

```bash
curl -sS -o /dev/null -w 'apex: %{http_code} %{content_type}\n' \
  https://rad-gallery-isf.ir/

curl -sS -o /dev/null -w 'deep link: %{http_code} %{content_type}\n' \
  https://rad-gallery-isf.ir/shop

curl -sS -o /dev/null -w 'api: %{http_code} %{content_type}\n' \
  https://api.rad-gallery-isf.ir/api/store/products/
```

Expected: `200 text/html` for the storefront and deep link, and
`200 application/json` for the API. `serve -s` provides the SPA fallback for
React Router; if deep links return a 404, the `-s` flag is missing.

Check the container and labels on the server:

```bash
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}' \
  | grep -i frontend

FRONTEND_CONTAINER="$(docker ps --format '{{.Names}}' | grep -i frontend | head -n1)"
docker inspect "$FRONTEND_CONTAINER" --format \
  '{{range $n, $_ := .NetworkSettings.Networks}}{{$n}} {{end}}'
docker inspect "$FRONTEND_CONTAINER" --format '{{json .Config.Labels}}' | jq .
```

If Traefik returns `404 page not found`, the labels or `web` network are
missing. If it returns `502`, the container is not running or the service port
does not match `5173`.

### 5.8 Point the storefront at the API

The production API URL currently lives in `src/config.js`:

```js
export const API_URL = "https://api.rad-gallery-isf.ir/";
```

Most components import it, but some components still hard-code the same URL.
For a cleaner frontend deployment, import `API_URL` everywhere and remove the
local `BASE_URL = "http://127.0.0.1:8000"` leftover. Rebuild the frontend after
changing it.

The backend must allow the storefront origin. Confirm the server
`.env.production` contains:

```env
CORS_ALLOWED_ORIGINS=https://rad-gallery-isf.ir,https://admin.rad-gallery-isf.ir
CSRF_TRUSTED_ORIGINS=https://rad-gallery-isf.ir,https://admin.rad-gallery-isf.ir,https://api.rad-gallery-isf.ir
```

### 5.9 React admin app

The admin repository is not present in `~/projects` yet. When it is available,
deploy it as a separate Compose project with a container listening on port 80
(or 5173, if it uses `serve`). The `kimiatoranj-admin-dashboard` and
`naqshe-toranj-admin-dashboard` repositories in `~/projects` belong to other
projects; treat them as UI references, not drop-in deployments.

The contract is:

```yaml
services:
  admin:
    build: .
    restart: unless-stopped
    expose:
      - "80"
    networks:
      - web
    labels:
      - "traefik.enable=true"
      - "traefik.docker.network=web"
      - "traefik.http.routers.rad-gallery-admin.rule=Host(`admin.rad-gallery-isf.ir`)"
      - "traefik.http.routers.rad-gallery-admin.entrypoints=websecure"
      - "traefik.http.routers.rad-gallery-admin.tls=true"
      - "traefik.http.services.rad-gallery-admin.loadbalancer.server.port=80"

networks:
  web:
    external: true
```

If the admin image serves on another port, change the loadbalancer port. Do not
point `admin.rad-gallery-isf.ir` at the Django backend; that would show
Django's `/admin/` login, not the React admin.

The admin build should use `https://api.rad-gallery-isf.ir` as its API base and
must be added to CORS/CSRF as shown above.

### 5.10 Verify all hosts

```bash
for u in \
  https://rad-gallery-isf.ir \
  https://api.rad-gallery-isf.ir/api/store/products/ \
  https://api.rad-gallery-isf.ir/admin/ \
  https://admin.rad-gallery-isf.ir; do
  printf '%-55s ' "$u"
  curl -sS -o /dev/null -w '%{http_code} %{content_type} %{size_download}\n' "$u"
done
```

Expected:

- Storefront: `200 text/html`.
- API product list: `200 application/json`.
- Django admin: `302 text/html` to `/admin/login/`.
- React admin: `200 text/html` once its container is deployed.
- A React-admin `404 text/plain` with 19 bytes means Traefik has no router;
  go back to section 4.7.

### 5.11 Frontend file map

| File | Purpose |
| --- | --- |
| `Dockerfile` | Current: copies pre-built `dist`, serves it with `serve` on `5173`; recommended: multi-stage build |
| `docker-compose.yml` | Frontend service, `web` network, Traefik labels |
| `.github/workflows/frontend-production.yml` | Deploys on pushes to `production` |
| `nginx` | Host-level nginx reference only; not used by Compose and should not run alongside Traefik |
| `src/config.js` | Production API URL |
| `package.json` | Vite/React build scripts and dependencies |
| `dist/` | Generated build output; git-ignored |
| `.env.production` | Optional; only needed while the Compose file keeps `env_file` |


## 6. Environment file

### 6.1 Where it lives

The live file is:

```text
/opt/apps/rad-gallery-backend/.env.production
```

It must be owned by the deploy user and mode `600`:

```bash
chown deploy:deploy /opt/apps/rad-gallery-backend/.env.production
chmod 600 /opt/apps/rad-gallery-backend/.env.production
```

It is git-ignored, excluded from the deploy `rsync`, and must never be
committed or stored in a GitHub secret. The server file is the source of
truth.

### 6.2 Template

Use this as the content of `.env.production`:

```env
# Django
DEBUG=0
SECRET_KEY=<openssl rand -base64 48>
ALLOWED_HOSTS=api.rad-gallery-isf.ir,rad-gallery-isf.ir,admin.rad-gallery-isf.ir,localhost,127.0.0.1

# Browser origins
CORS_ALLOWED_ORIGINS=https://rad-gallery-isf.ir,https://admin.rad-gallery-isf.ir
CSRF_TRUSTED_ORIGINS=https://rad-gallery-isf.ir,https://admin.rad-gallery-isf.ir,https://api.rad-gallery-isf.ir

# PostgreSQL (Compose builds DATABASE_URL from these in production settings)
POSTGRES_DB=radgallery
POSTGRES_USER=radgallery
POSTGRES_PASSWORD=<openssl rand -hex 24>
POSTGRES_HOST=db
POSTGRES_PORT=5432

# Melipayamak SMS
MELIPAYAMAK_USERNAME=<panel username>
MELIPAYAMAK_PASSWORD=<panel password>
MELIPAYAMAK_PATTERN_API_ENDPOINT=https://rest.payamak-panel.com/api/SendSMS/BaseServiceNumber
MELIPAYAMAK_TEMPLATE_OTP=339646
MELIPAYAMAK_ORDER_CONFIRMATION=397915
MELIPAYAMAK_ADMIN_NOTIFICATION=354904
MELIPAYAMAK_SENDER_NUMBER=50002710054632
MELIPAYAMAK_ADMIN_PHONE=<admin mobile>

# Torob (verification is currently commented out, but keep the value correct)
TOROB_AUDIENCE=https://api.rad-gallery-isf.ir

# Media storage
# 0 = write uploads to the media_data Docker volume.
# 1 = use S3-compatible storage (set the AWS_* values below).
USE_S3=0

# Required only when USE_S3=1
# AWS_ACCESS_KEY_ID=<access key>
# AWS_SECRET_ACCESS_KEY=<secret key>
# AWS_STORAGE_BUCKET_NAME=<bucket>
# AWS_S3_ENDPOINT_URL=https://<bucket-host>
# AWS_S3_REGION_NAME=us-east-1
# AWS_S3_ADDRESSING_STYLE=path
# AWS_QUERYSTRING_AUTH=0
# AWS_LOCATION=media
# AWS_S3_CUSTOM_DOMAIN=<public bucket domain, if any>
```

Rules:

- **Do not set `DATABASE_URL` unless you mean it.** `production` settings
  prefer `DATABASE_URL` over `POSTGRES_*`. An old value such as
  `DATABASE_URL=postgres://.../kimiatodb` silently overrides the new database.
  If you see a stale `DATABASE_URL` in the server file, remove it.
- Generate `POSTGRES_PASSWORD` with `openssl rand -hex 24`. Hex avoids `@`,
  `:`, `/`, `?`, and `#`, which can corrupt a database URL.
- Generate `SECRET_KEY` with `openssl rand -base64 48`. Rotating it invalidates
  existing JWT sessions; do it during a maintenance window.
- `ALLOWED_HOSTS` and the origin lists are comma-separated with no spaces.
- The Django admin login over HTTPS needs `CSRF_TRUSTED_ORIGINS` to include
  `https://api.rad-gallery-isf.ir`. Without it, login posts can return
  `403 CSRF verification failed`.
- `MELIPAYAMAK_*` values are required for OTP and order SMS. The `production`
  branch reads them from `settings`; it does not use the hard-coded values
  that exist on `main`.
- Zarinpal is configured in `payments/services.py`:
  `CALLBACK_URL=https://api.rad-gallery-isf.ir/api/zarinpal/verify/`. The
  merchant ID is hard-coded there too; no environment variable is required,
  but update the file if the merchant changes.

### 6.3 Generate the secrets

On your workstation:

```bash
python3 - <<'PY'
import secrets
print("SECRET_KEY=" + secrets.token_urlsafe(48))
print("POSTGRES_PASSWORD=" + secrets.token_hex(24))
PY
```

Paste the two values into `.env.production`.

### 6.4 Upload the environment to the server

Create the file locally from the tracked template, replace every
`change-me` value, then copy it to the server with the **local laptop key**:

```bash
cp .env.example .env.production
# edit .env.production and replace all placeholders

scp -i ~/.ssh/rad_gallery_local \
  .env.production root@"$SERVER_IP":"$APP_DIR"/.env.production

ssh -i ~/.ssh/rad_gallery_local root@"$SERVER_IP" \
  'chown deploy:deploy /opt/apps/rad-gallery-backend/.env.production &&
   chmod 600 /opt/apps/rad-gallery-backend/.env.production'
```

Alternative: create it directly on the server:

```bash
ssh -i ~/.ssh/rad_gallery_local root@"$SERVER_IP"
nano /opt/apps/rad-gallery-backend/.env.production
chown deploy:deploy /opt/apps/rad-gallery-backend/.env.production
chmod 600 /opt/apps/rad-gallery-backend/.env.production
```

The deploy `rsync` excludes `.env*`, so this file is not overwritten by a
deploy. The workflow only verifies that it exists and sets mode `600`.

### 6.5 Apply changed environment values

`docker compose restart` does **not** reread `env_file`. Recreate the
container:

```bash
cd /opt/apps/rad-gallery-backend
docker compose --env-file .env.production -f docker-compose.production.yml \
  up -d --force-recreate web
```

---

## 7. GitHub secrets

Path: **GitHub repo → Settings → Secrets and variables → Actions → Secrets →
New repository secret**.

The workflow in this repository uses repository secrets, not environment
secrets:

| Secret | Value |
| --- | --- |
| `RAD_BACKEND_SSH_KEY` | Private key file `~/.ssh/rad_gallery_deploy`, including `BEGIN`/`END` lines |
| `RAD_BACKEND_HOST` | `185.26.32.158` |
| `RAD_BACKEND_USER` | `deploy` (or the user you actually configured) |
| `RAD_BACKEND_APP_DIR` | `/opt/apps/rad-gallery-backend` |

There are only **four** secrets. The old `RAD_BACKEND_ENV_PRODUCTION` secret is
no longer used; delete it from GitHub (UI: open the secret and choose
**Delete**, or use the CLI command below).

CLI equivalent:

```bash
gh secret set RAD_BACKEND_SSH_KEY < ~/.ssh/rad_gallery_deploy
gh secret set RAD_BACKEND_HOST --body "185.26.32.158"
gh secret set RAD_BACKEND_USER --body "deploy"
gh secret set RAD_BACKEND_APP_DIR --body "/opt/apps/rad-gallery-backend"

# Remove the obsolete environment secret if it exists
gh secret delete RAD_BACKEND_ENV_PRODUCTION 2>/dev/null || true

gh secret list
```

### 7.1 Frontend repository secrets

The storefront workflow lives in the separate
`Nima77Moosavi/rad-gallery-react` repository. Set these secrets there:

| Secret | Value |
| --- | --- |
| `RAD_FRONTEND_SSH_KEY` | Private key that can SSH as `deploy`; `~/.ssh/rad_gallery_deploy` can be reused |
| `RAD_FRONTEND_HOST` | `185.26.32.158` |
| `RAD_FRONTEND_USER` | `deploy` |
| `RAD_FRONTEND_APP_DIR` | `/opt/apps/rad-gallery-frontend` |

CLI equivalent, run inside the frontend repository or with `-R`:

```bash
gh secret set RAD_FRONTEND_SSH_KEY -R Nima77Moosavi/rad-gallery-react < ~/.ssh/rad_gallery_deploy
gh secret set RAD_FRONTEND_HOST -R Nima77Moosavi/rad-gallery-react --body "185.26.32.158"
gh secret set RAD_FRONTEND_USER -R Nima77Moosavi/rad-gallery-react --body "deploy"
gh secret set RAD_FRONTEND_APP_DIR -R Nima77Moosavi/rad-gallery-react --body "/opt/apps/rad-gallery-frontend"
```

Do not put database passwords, JWT secrets, S3 keys, or SMS credentials in any
repository file or GitHub secret. They live only in
`/opt/apps/rad-gallery-backend/.env.production` on the server.

---

## 8. First deploy

### 8.1 Preconditions

- `.env.production` exists on the server at `$APP_DIR/.env.production`, is
  owned by `deploy`, and is mode `600`.
- The four `RAD_BACKEND_*` secrets exist. The obsolete
  `RAD_BACKEND_ENV_PRODUCTION` secret is not used and should be deleted.
- `docker-compose.production.yml` on `production` contains the Traefik labels
  from section 2.2.
- DNS for all three hostnames points at `185.26.32.158`.
- Traefik is running, attached to `web`, and owns ports `80`/`443`.
- The storefront and admin containers exist and have their labels (the
  storefront already answers; the admin needs its repo deployed).

### 8.2 Trigger the workflow

```bash
git checkout production
git pull --ff-only
git push origin production
```

Pushing to `production` runs `.github/workflows/backend-production.yml`. To
run it manually without a new commit, use **Actions → Deploy Backend
Production → Run workflow → production**, or:

```bash
gh workflow run "Deploy Backend Production" --ref production
gh run list --workflow="Deploy Backend Production" --limit=5
```

### 8.3 What the workflow does

```text
1.  Checkout the production branch
2.  Configure SSH with RAD_BACKEND_SSH_KEY
3.  mkdir -p $RAD_BACKEND_APP_DIR
4.  rsync the repo to the server, excluding .git/.github/.env*
5.  Check that $APP_DIR/.env.production exists and set mode 600
6.  docker compose config
7.  docker compose pull db
8.  docker compose build web
9.  docker compose down --remove-orphans
10. docker compose up -d db
11. Wait for PostgreSQL health
12. Run a one-shot `manage.py migrate --noinput`
13. Run a one-shot `manage.py collectstatic --noinput`
14. docker compose up -d --no-deps web
15. Inspect the container and print recent logs
16. docker image prune -f
```

The `web` Compose command also runs `migrate` and `collectstatic` on container
startup. That means those two commands run twice per deploy. It is harmless
with this project's migrations, but if you want exactly-once semantics, remove
the first two lines from the `web.command` block in the Compose file and rely
on the workflow's one-shot steps.

### 8.4 Verify on the server

```bash
ssh -i ~/.ssh/rad_gallery_local root@"$SERVER_IP"
cd /opt/apps/rad-gallery-backend

docker compose --env-file .env.production -f docker-compose.production.yml ps
docker compose --env-file .env.production -f docker-compose.production.yml \
  logs --tail=100 web
docker compose --env-file .env.production -f docker-compose.production.yml \
  logs --tail=100 db

docker compose --env-file .env.production -f docker-compose.production.yml \
  exec -T web python manage.py check --deploy
```

From outside:

```bash
curl -sS -o /dev/null -w '%{http_code}\n' \
  https://api.rad-gallery-isf.ir/api/store/products/

curl -sS -o /dev/null -w '%{http_code}\n' \
  https://api.rad-gallery-isf.ir/admin/

curl -sS -o /dev/null -w '%{http_code}\n' \
  https://rad-gallery-isf.ir
```

Expected: `200`, `302`, `200`. A `404` from `https://api.rad-gallery-isf.ir/`
is normal because Django has no root URL.

### 8.5 Create the Django superuser

The Django admin is at `https://api.rad-gallery-isf.ir/admin/`. Create an
account:

```bash
cd /opt/apps/rad-gallery-backend
docker compose --env-file .env.production -f docker-compose.production.yml \
  exec web python manage.py createsuperuser
```

Then test `POST /admin/login/` through the browser. If login returns a CSRF
error, fix `CSRF_TRUSTED_ORIGINS` in section 6 and recreate `web`.

---

## 9. Routine operations

### 9.1 Deploy a change

```bash
git checkout production
git pull --ff-only
# make changes, test locally
git add .
git commit -m "..."
git push origin production
```

The deploy concurrency group prevents two runs from overlapping. Cancelling a
run does not roll back containers already changed.

### 9.2 Logs

```bash
cd /opt/apps/rad-gallery-backend

docker compose --env-file .env.production -f docker-compose.production.yml \
  logs -f web
docker compose --env-file .env.production -f docker-compose.production.yml \
  logs -f db
docker compose --env-file .env.production -f docker-compose.production.yml \
  logs --tail=200 web
```

Traefik logs:

```bash
docker logs --tail=200 -f traefik
```

### 9.3 Migrations

- The workflow applies migrations before starting the new `web` container.
- To create a migration locally:

  ```bash
  python manage.py makemigrations
  python manage.py migrate
  git add <app>/migrations/
  git commit -m "add migration"
  git push origin production
  ```

- Migrations are forward-only in practice. A code rollback after a destructive
  migration requires a database restore.
- To inspect the current migration state:

  ```bash
  docker compose --env-file .env.production -f docker-compose.production.yml \
    exec -T web python manage.py showmigrations
  ```

### 9.4 Manual rebuild without a code change

```bash
cd /opt/apps/rad-gallery-backend

docker compose --env-file .env.production -f docker-compose.production.yml \
  build --no-cache web
docker compose --env-file .env.production -f docker-compose.production.yml \
  up -d --force-recreate web
```

### 9.5 Recreate from a fresh `docker compose down`

Only for this project's directory:

```bash
cd /opt/apps/rad-gallery-backend
docker compose --env-file .env.production -f docker-compose.production.yml \
  down --remove-orphans
docker compose --env-file .env.production -f docker-compose.production.yml \
  up -d
```

`down` does not delete named volumes (`postgres_data`, `static_data`,
`media_data`) unless you pass `-v`. Never pass `-v` unless you intend to erase
the database and uploads.

### 9.6 Rollback

1. Revert the offending commit on `production` and push.
2. If the schema changed destructively, restore PostgreSQL from a dump
   (section 10) before or after the code rollback.
3. If only a container image is bad, redeploy a known-good commit; the image is
   rebuilt on the server from source.

### 9.7 Frontend operations

```bash
ssh -i ~/.ssh/rad_gallery_local root@185.26.32.158
cd /opt/apps/rad-gallery-frontend

docker compose ps
docker compose logs -f frontend

# Rebuild after a code or Dockerfile change
docker compose down
docker compose up -d --build

# If using the current host-build workflow:
# npm ci && npm run build && docker compose up -d --build
```

The frontend is a separate Compose project. Do not run backend Compose
commands in that directory, and do not run frontend Compose commands in
`/opt/apps/rad-gallery-backend`.

---

## 10. Backups

There is no automated backup task in this repository. Take a dump before a
destructive migration or a major deploy.

### 10.1 Database dump

```bash
cd /opt/apps/rad-gallery-backend
mkdir -p /opt/backups/rad-gallery

docker compose --env-file .env.production -f docker-compose.production.yml \
  exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' \
  | gzip > "/opt/backups/rad-gallery/rad-gallery-$(date +%F-%H%M).sql.gz"

ls -lh /opt/backups/rad-gallery/
```

Copy the dump off the server. A database dump does not include:

- `media_data` files (product images stored on the volume), or
- objects in S3.

### 10.2 Restore

Stop the app first so it does not write during the restore:

```bash
cd /opt/apps/rad-gallery-backend
docker compose --env-file .env.production -f docker-compose.production.yml \
  stop web

gunzip -c /opt/backups/rad-gallery/rad-gallery-YYYY-MM-DD-HHMM.sql.gz \
  | docker compose --env-file .env.production -f docker-compose.production.yml \
    exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'

docker compose --env-file .env.production -f docker-compose.production.yml \
  start web
```

Test restores on a non-production database before relying on them.

---

## 11. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `admin.rad-gallery-isf.ir` returns `404 page not found`, 19 bytes, `text/plain` | Traefik has no matching router | Start the admin container; attach it to `web`; add the admin labels; check `docker logs traefik` |
| `rad-gallery-isf.ir` returns `404 page not found` from Traefik | Frontend container has no labels, is not on `web`, or is not running | Inspect the frontend container labels/networks; use the labels from section 5.5 |
| Storefront returns `502 Bad Gateway` | Frontend container is down or its port does not match `5173` | `docker compose ps`; check that `serve` listens on `5173`; fix the loadbalancer port |
| Storefront deep link returns 404 | React Router fallback is not enabled | Use `serve -s dist -l 5173`; the `-s` flag is required |
| Frontend deploy fails at `npm run build` | Server Node is older than Vite 7 requires | Install Node 20.19+/22.12+, or use the multi-stage Dockerfile from section 5.4 |
| Frontend deploy fails with `env file .env.production not found` | `rsync --delete` removed the server file, or Compose still declares `env_file` | Remove `env_file` from the frontend Compose file, or add `--exclude='.env*'` to rsync and keep the file on the server |
| `api.rad-gallery-isf.ir` returns `404 page not found` after a deploy | The deployed Compose file lost its labels | Add the labels block from section 2.2 to `docker-compose.production.yml` on `production`, commit, redeploy |
| `https://api.rad-gallery-isf.ir/` returns Django's HTML 404 | Django has no `/` route | Normal; test `/api/store/products/` or `/admin/` |
| `502 Bad Gateway` from Traefik | Container is down, not on `web`, or the port is wrong | `docker compose ps`; inspect networks/labels; service port must be `8000` for backend, `5173` for the storefront, `80` for an nginx-based admin |
| `504 Gateway Timeout` | Gunicorn is slow or deadlocked | Check `web` logs; increase `--timeout` in the Compose command only after finding the cause |
| Browser shows a certificate warning, but `openssl` shows a valid wildcard | Browser cached an old cert, or you are on a two-level subdomain | Hard-refresh; verify the exact hostname with `openssl`; use a hostname covered by the wildcard |
| Certificate is `TRAEFIK DEFAULT CERT` | No matching certificate in Traefik's store, or the router has no `tls`/resolver | Check `tls=true`, the resolver name, and `acme.json` |
| `CORS` error in the storefront/admin console | Origin is missing from `CORS_ALLOWED_ORIGINS` | Add the exact `https://...` origin, recreate `web` |
| `403 CSRF verification failed` on Django admin login | `CSRF_TRUSTED_ORIGINS` lacks the API origin | Add `https://api.rad-gallery-isf.ir` and recreate `web` |
| Static files 404 under `/static/` | `collectstatic` did not run, or WhiteNoise is missing | Check the workflow logs; run `collectstatic` manually; verify `production` requirements |
| Uploaded images 404 under `/media/` | `USE_S3=0` and no web server serves the `media_data` volume | Set `USE_S3=1` with S3 credentials, or put nginx/another static server in front of the volume |
| `relation "..." does not exist` after deploy | Migrations were not applied | Run `manage.py migrate --noinput` in `web`; check workflow logs |
| `django.db.utils.OperationalError` / authentication failed | Wrong `POSTGRES_*` values, stale `DATABASE_URL`, or DB not healthy | `docker compose config`; check `db` logs; remove stale `DATABASE_URL` |
| `Missing environment file on the server` | `.env.production` is missing, empty, or was not uploaded | Create it at `/opt/apps/rad-gallery-backend/.env.production`; `chown deploy:deploy`, `chmod 600` |
| Environment changes do not apply | `docker compose restart` does not reread `env_file` | `up -d --force-recreate web` |
| `Permission denied (publickey)` in Actions | Wrong key, wrong user, or key not installed | Compare `ssh-keygen -y -f ~/.ssh/rad_gallery_deploy` with `/home/deploy/.ssh/authorized_keys`; check `namei -l`; ensure user is in `docker` group |
| Docker image pull fails | Server cannot reach Docker Hub/ArvanCloud mirror | Check `/etc/docker/daemon.json` and `docker pull`; adjust the `db` image or add a registry mirror |
| Build fails at `pip install -r requirements.txt` | Wrong branch; `main` has UTF-16 requirements and no Gunicorn | Deploy `production`, which has ASCII requirements and Gunicorn |
| `admin` host shows Django's login page instead of React | Router points at the backend | Change the admin router's service to the React admin container port `80` |
| Traefik 404 returns even though labels look correct | Traefik is not attached to `web`, or the container is on a different network | `docker network connect web traefik`; add `web` to Traefik's Compose networks permanently |
| `www.rad-gallery-isf.ir` does not resolve | No `www` DNS record | Add a `www` A/CNAME; the wildcard certificate already covers `www` |

---

## 12. Security checklist before production

- [ ] Rotate every secret that has ever been committed or included in
      `rad.zip`: PostgreSQL password, Django `SECRET_KEY`, S3 keys, and
      Melipayamak credentials. The old `.env.production` values are in Git
      history and in the archive.
- [ ] `DEBUG=0` in the deployed environment. `production` defaults to false,
      but confirm with
      `docker compose exec web python manage.py shell -c 'from django.conf import settings; print(settings.DEBUG)'`.
- [ ] `SECRET_KEY` is a fresh random value, not the hard-coded fallback in
      `settings.py`.
- [ ] `ALLOWED_HOSTS` contains only the real hostnames.
- [ ] `CORS_ALLOWED_ORIGINS` contains only `https://rad-gallery-isf.ir` and
      `https://admin.rad-gallery-isf.ir`.
- [ ] `CSRF_TRUSTED_ORIGINS` contains the two React origins and
      `https://api.rad-gallery-isf.ir`.
- [ ] `.env.production` is mode `600`, owned by the deploy user.
- [ ] The deploy private key is only in `RAD_BACKEND_SSH_KEY` and your
      workstation; it is not in the repository.
- [ ] `docker compose down -v` is never used on production.
- [ ] A current database dump exists off the server.
- [ ] The Zarinpal callback URL in `payments/services.py` is
      `https://api.rad-gallery-isf.ir/api/zarinpal/verify/`.
- [ ] The SMS credentials are the production panel credentials, not the old
      hard-coded values from `main`.
- [ ] The server firewall exposes only `22`, `80`, and `443` (plus any
      explicitly required management ports).
- [ ] `rad.zip` is treated as a stale, secret-bearing archive, not a deployment
      source.
- [ ] The frontend `nginx` file is not installed as a host service; Traefik
      owns ports `80`/`443`.
- [ ] The frontend deploy excludes `.env*` from `rsync`, or `env_file` is
      removed from the frontend Compose file.

Optional hardening not currently enabled in `settings.py`:

- `SECURE_SSL_REDIRECT = True` (Traefik already redirects HTTP to HTTPS).
- `SESSION_COOKIE_SECURE = True` and `CSRF_COOKIE_SECURE = True`.
- HSTS with a conservative `SECURE_HSTS_SECONDS` value.

Do not enable HSTS until every subdomain you use is HTTPS-only.

---

## 13. File map

| File | Purpose |
| --- | --- |
| `Dockerfile` | Python 3.12 image; installs `requirements.txt` from the configured PyPI mirror |
| `docker-compose.production.yml` | Production PostgreSQL + Django/Gunicorn services, volumes, networks, Traefik labels |
| `docker-compose.yml` | Local development with bind mounts, port `8000`, and a local PostgreSQL |
| `backend/settings.py` | Django settings; `production` branch reads environment variables |
| `backend/urls.py` | URL map: `/api/store/`, `/api/users/`, `/api/blog/`, `/api/highlights/`, `/api/zarinpal/`, `/admin/` |
| `requirements.txt` | Python dependencies; use the `production` branch version |
| `manage.py` | Django management entrypoint |
| `.github/workflows/backend-production.yml` | Builds and deploys on pushes to `production` |
| `.env.example` | Tracked template for the server `.env.production` |
| `.env.production` | Live server file; git-ignored, never committed |
| `rad-gallery.md` | This runbook |
| `rad.zip` | Old source snapshot; contains stale secrets, not a deployment artifact |

Copy `.env.example` to `.env.production` on the server and replace every
`change-me` value. The section 6.2 template is kept in sync with it.

The storefront repository's file map is in section 5.11.

---

## Appendix A — Corrected `docker-compose.production.yml`

This is the production Compose file with the missing Traefik labels added.
It matches the `production` branch services and the paths used by this
project. Copy it to `docker-compose.production.yml` on the `production` branch
and commit it before deploying.

```yaml
services:
  db:
    image: docker.arvancloud.ir/postgres:17
    restart: unless-stopped

    env_file:
      - .env.production

    volumes:
      - postgres_data:/var/lib/postgresql/data

    healthcheck:
      test:
        [
          "CMD-SHELL",
          "pg_isready -U $$POSTGRES_USER -d $$POSTGRES_DB",
        ]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 10s

    networks:
      - internal

  web:
    build:
      context: .
      dockerfile: Dockerfile

    container_name: rad-gallery-backend
    restart: unless-stopped

    command:
      - sh
      - -c
      - |
        python manage.py migrate &&
        python manage.py collectstatic --noinput &&
        gunicorn backend.wsgi:application --bind 0.0.0.0:8000 --workers 3 --timeout 120 --access-logfile - --error-logfile -

    env_file:
      - .env.production

    volumes:
      - static_data:/app/staticfiles
      - media_data:/app/media

    depends_on:
      db:
        condition: service_healthy

    expose:
      - "8000"

    networks:
      - internal
      - web

    labels:
      - "traefik.enable=true"
      - "traefik.docker.network=web"
      - "traefik.http.routers.rad-gallery-api.rule=Host(`api.rad-gallery-isf.ir`)"
      - "traefik.http.routers.rad-gallery-api.entrypoints=websecure"
      - "traefik.http.routers.rad-gallery-api.tls=true"
      - "traefik.http.services.rad-gallery-api.loadbalancer.server.port=8000"

volumes:
  postgres_data:
  static_data:
  media_data:

networks:
  internal:
  web:
    external: true
```

If your server cannot pull `docker.arvancloud.ir/postgres:17`, replace the
`db.image` with `postgres:17` and configure a registry mirror, or use another
reachable mirror. The application image is built locally from the Dockerfile.

---

## Appendix B — Minimal Traefik reference

This is a reference for the pieces Traefik needs. **Do not paste this over a
working shared Traefik configuration without preserving its existing
providers, resolvers, and certificates.** The current server already has a
working wildcard certificate; changing the ACME block can invalidate it.

```yaml
services:
  traefik:
    image: traefik:v3.1
    restart: unless-stopped

    ports:
      - "80:80"
      - "443:443"

    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
      - ./letsencrypt:/letsencrypt

    networks:
      - web

    command:
      - --providers.docker=true
      - --providers.docker.exposedbydefault=false
      - --entrypoints.web.address=:80
      - --entrypoints.websecure.address=:443
      - --entrypoints.web.http.redirections.entrypoint.to=websecure
      - --entrypoints.web.http.redirections.entrypoint.scheme=https

      # Keep your existing resolver block if the wildcard certificate is
      # already managed by this Traefik. The block below is an HTTP-01
      # example for per-host certificates and does NOT issue wildcards.
      # - --certificatesresolvers.letsencrypt.acme.email=admin@rad-gallery-isf.ir
      # - --certificatesresolvers.letsencrypt.acme.storage=/letsencrypt/acme.json
      # - --certificatesresolvers.letsencrypt.acme.httpchallenge=true
      # - --certificatesresolvers.letsencrypt.acme.httpchallenge.entrypoint=web

networks:
  web:
    external: true
```

If you uncomment the HTTP-01 resolver, add
`traefik.http.routers.<router>.tls.certresolver=letsencrypt` to each router
that should obtain a certificate.

---

## Appendix C — Quick troubleshooting script

Run from your workstation:

```bash
#!/usr/bin/env bash
set -u

for h in rad-gallery-isf.ir api.rad-gallery-isf.ir admin.rad-gallery-isf.ir; do
  echo "=== $h ==="
  echo -n "A: "
  dig +short A "$h" | tr '\n' ' '
  echo

  echo -n "HTTPS: "
  curl -sS -o /dev/null -w '%{http_code} %{content_type} %{size_download}\n' \
    "https://$h/" 2>&1 || true

  echo -n "TLS: "
  echo | openssl s_client -servername "$h" -connect "$h":443 2>/dev/null \
    | openssl x509 -noout -subject -issuer -dates 2>/dev/null \
    | tr '\n' ' '
  echo
done

echo "=== API checks ==="
curl -sS -o /dev/null -w 'products: %{http_code}\n' \
  https://api.rad-gallery-isf.ir/api/store/products/
curl -sS -o /dev/null -w 'django-admin: %{http_code}\n' \
  https://api.rad-gallery-isf.ir/admin/
curl -sS -o /dev/null -w 'react-admin: %{http_code}\n' \
  https://admin.rad-gallery-isf.ir/
```

A `404` with `text/plain` and `size_download: 19` on the React admin line is
Traefik's “no router” response. A `404` with `text/html` and `size_download:
179` from the API root is Django's normal missing-root response.
