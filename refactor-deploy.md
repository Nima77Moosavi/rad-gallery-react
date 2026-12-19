# Refactor Deploy: Build in GitHub Actions, Run from GHCR

This document describes the deployment pattern proven on the Rad Gallery
storefront in December 2026. Use it as a template for other repositories that
currently build Docker images on the production server.

The core change:

- Before: GitHub Actions connected to the server and ran `docker compose build`.
- After: GitHub Actions builds the image, pushes it to GitHub Container
  Registry (GHCR), and the server only pulls and runs it.

---

## 1. Why this change

The old flow ran `npm ci` and `npm run build` inside Docker on the production
server. Vite/Rollup is memory-heavy while rendering chunks. On a small server
that also runs PostgreSQL, the backend, and Traefik, the build was killed by the
kernel:

```text
npm error signal SIGKILL
```

That is normally an out-of-memory kill, not a code error. Moving the build to a
GitHub-hosted runner removes Node, npm, and Vite from the production server
entirely.

Benefits:

- No build-time memory pressure on the production server.
- Builds run on a clean GitHub runner, not on the live host.
- The exact image is pushed once and reused.
- Rollback is possible with immutable commit-SHA tags.
- The server only needs Docker, Compose, and pull access.
- The same pattern works for frontends, backends, workers, and cron images.

---

## 2. Target architecture

```text
git push origin production
        |
        v
GitHub Actions (ubuntu-latest)
  - checkout
  - docker login ghcr.io
  - docker build
  - docker push ghcr.io/<owner>/<image>:production
  - docker push ghcr.io/<owner>/<image>:<commit-sha>
  - SSH to production server
        |
        v
Production server
  - copy docker-compose.prod.yml
  - docker compose pull <service>
  - docker compose up -d --no-build <service>
        |
        v
Traefik -> container
```

The server never runs `npm`, `node`, `vite`, or `docker compose build` for this
service.

---

## 3. Reference implementation in this repository

| File | Purpose |
| --- | --- |
| `.github/workflows/frontend-production.yml` | Builds and pushes the image, then deploys by pulling |
| `docker-compose.prod.yml` | Uses `image:` instead of `build:` |
| `Dockerfile` | Multi-stage image build, with `VITE_API_URL` build arg |
| `.dockerignore` | Keeps source, dumps, archives, and local env files out of the build context |
| `README.md` | Deployment and environment notes |

Server-side state:

```text
/home/deploy/.docker/config.json   # GHCR pull credentials for the deploy user
/opt/apps/<project>/               # Compose file and runtime files
```

---

## 4. One-time GitHub setup

### 4.1 Workflow permissions

The workflow needs:

```yaml
permissions:
  contents: read
  packages: write
```

`GITHUB_TOKEN` is used only inside GitHub Actions to push the image. It is
ephemeral and scoped to the repository. Do not use it on the server.

### 4.2 Private package visibility

After the first successful push, open:

GitHub -> your profile -> **Packages** -> `<package>` -> **Package settings**

Set the package to **Private**.

If the package is already private, confirm that the repository has **Write**
access under **Manage Actions access**. Without that, later workflow pushes can
fail with `permission_denied: write_package`.

### 4.3 Server pull token

At the time of writing, GHCR pull requires a **classic personal access token**.
Fine-grained tokens do not expose the Packages permission needed for GHCR.

Create one:

1. Open <https://github.com/settings/tokens/new>.
2. Note: `ghcr-pull-<server-name>`.
3. Expiration: 90 days or your policy.
4. Scope: select only `read:packages`.
5. Generate and copy the token.

Log in on the server as the user that runs `docker compose`:

```bash
ssh -t -i ~/.ssh/<deploy-key> deploy@<server-ip> \
  'docker login ghcr.io -u <github-username>'
```

Paste the token as the password. Expected:

```text
Login Succeeded
```

The credential is stored in `/home/deploy/.docker/config.json`. The
"unencrypted" warning is normal for a deploy server; the file is readable only
by that user. A credential helper can be configured later if required.

Recommendation: use **one pull token per server**, not one token shared by every
server. A classic token with `read:packages` can read every package the account
can access, so keep its scope minimal and rotate it on expiry.

---

## 5. Workflow template

Replace the placeholders:

- `<owner>`: GitHub user or organization, lowercase.
- `<image>`: image name, lowercase.
- `<service>`: Compose service name.
- `<compose-file>`: for example `docker-compose.prod.yml`.
- `<build-arg>`: only if the image needs build-time configuration.

```yaml
name: Deploy Production

on:
  push:
    branches:
      - production

permissions:
  contents: read
  packages: write

concurrency:
  group: <project>-production
  cancel-in-progress: true

jobs:
  deploy:
    runs-on: ubuntu-latest

    env:
      SSH_HOST: ${{ secrets.DEPLOY_HOST }}
      SSH_USER: ${{ secrets.DEPLOY_USER }}
      APP_DIR: ${{ secrets.DEPLOY_APP_DIR }}

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Log in to GitHub Container Registry
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build and push image
        uses: docker/build-push-action@v6
        with:
          context: .
          file: ./Dockerfile
          push: true
          # Remove build-args if the image has no build-time configuration.
          build-args: |
            VITE_API_URL=https://api.example.com/
          tags: |
            ghcr.io/<owner>/<image>:production
            ghcr.io/<owner>/<image>:${{ github.sha }}

      - name: Configure SSH
        env:
          SSH_PRIVATE_KEY: ${{ secrets.DEPLOY_SSH_KEY }}
        run: |
          set -Eeuo pipefail

          install -m 700 -d ~/.ssh
          printf '%s\n' "$SSH_PRIVATE_KEY" > ~/.ssh/deploy_key
          chmod 600 ~/.ssh/deploy_key

          ssh-keyscan -T 30 -p 22 -H "$SSH_HOST" >> ~/.ssh/known_hosts

      - name: Create application directory
        run: |
          set -Eeuo pipefail

          ssh -i ~/.ssh/deploy_key -p 22 \
            "$SSH_USER@$SSH_HOST" \
            "mkdir -p '$APP_DIR'"

      - name: Copy Compose file
        run: |
          set -Eeuo pipefail

          rsync -az \
            -e "ssh -i ~/.ssh/deploy_key -p 22" \
            <compose-file> \
            "$SSH_USER@$SSH_HOST:$APP_DIR/<compose-file>"

      - name: Deploy
        run: |
          ssh -i ~/.ssh/deploy_key -p 22 \
            "$SSH_USER@$SSH_HOST" \
            "cd '$APP_DIR' && bash -se" <<'REMOTE_EOF'
          set -Eeuo pipefail

          compose=(docker compose --ansi never -f <compose-file>)

          test -f <compose-file>
          "${compose[@]}" config > /dev/null

          echo "Pulling image..."
          "${compose[@]}" pull <service>

          echo "Starting container..."
          "${compose[@]}" up -d --no-build <service>

          sleep 5

          container_id="$("${compose[@]}" ps -q <service>)"
          test -n "$container_id"

          status="$(docker inspect --format='{{.State.Status}}' "$container_id")"
          echo "Status: $status"

          if [ "$status" != "running" ]; then
            "${compose[@]}" logs --tail=100 <service>
            exit 1
          fi

          "${compose[@]}" ps
          "${compose[@]}" logs --tail=50 <service>
          REMOTE_EOF

      - name: Remove temporary files
        if: always()
        run: |
          rm -f ~/.ssh/deploy_key
```

Notes:

- Keep `pull` before `up`. `up -d` alone does not fetch a new image.
- Use `--no-build` to guarantee the server never tries to build.
- The `:production` tag is mutable and convenient.
- The `:${{ github.sha }}` tag is immutable and useful for rollback.
- Copy only runtime files. Do not rsync source code, `node_modules`, or `.git`.
- If the project needs additional runtime files, copy those explicitly.
- `docker image prune -f` is optional; it removes dangling images only.

---

## 6. Compose template

```yaml
services:
  <service>:
    image: ghcr.io/<owner>/<image>:production

    container_name: <container-name>
    restart: unless-stopped

    expose:
      - "<container-port>"

    networks:
      - web

    labels:
      - "traefik.enable=true"
      - "traefik.docker.network=web"
      - "traefik.http.routers.<router>.rule=Host(`<domain>`)"
      - "traefik.http.routers.<router>.entrypoints=websecure"
      - "traefik.http.routers.<router>.tls=true"
      - "traefik.http.services.<router>.loadbalancer.server.port=<container-port>"

networks:
  web:
    external: true
```

Remove the old block:

```yaml
build:
  context: .
  dockerfile: Dockerfile
```

Keep labels, networks, volumes, health checks, and environment files exactly as
they were. The deployment method changes; Traefik routing does not.

---

## 7. Dockerfile requirements

The image must be buildable without server-side files.

Multi-stage frontend example:

```dockerfile
FROM node:22-alpine AS builder

ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-alpine

WORKDIR /app

RUN npm install -g serve
COPY --from=builder /app/dist ./dist

EXPOSE 5173
CMD ["serve", "-s", "dist", "-l", "5173"]
```

Add a `.dockerignore`:

```text
node_modules
dist
.git
.github
.env
.env.local
.env.*.local
*.dump
*.zip
*.log
```

For backend images, keep the same principle: install dependencies and build the
artifact in the builder stage, and copy only the runtime artifact into the final
stage. Do not rely on files that exist only on the server.

---

## 8. Migration checklist for another repository

1. Confirm the current server build is the problem. `SIGKILL` during
   `npm run build` is the usual sign.
2. Choose the image name:
   `ghcr.io/<owner>/<repo-or-service>`.
3. Make sure the Dockerfile builds from a clean checkout.
4. Add or update `.dockerignore`.
5. Add `packages: write` to the workflow permissions.
6. Add Buildx, GHCR login, and build/push steps.
7. Tag both `:production` and `:${{ github.sha }}`.
8. Replace `build:` with `image:` in the production Compose file.
9. Change the deploy step to `docker compose pull` and
   `docker compose up -d --no-build`.
10. Create a classic PAT with `read:packages`.
11. Log in to GHCR on the server as `deploy`.
12. Push to the production branch and watch the workflow.
13. Make the GHCR package private and grant the repository Actions write access.
14. Verify the live service and the container logs.
15. Test a rollback using a SHA tag before you need it.

---

## 9. Build-time vs runtime configuration

This distinction matters when moving the build off the server.

### Frontend builds

Vite variables are compiled into the browser bundle at build time. They are not
runtime environment variables.

- Use `VITE_`-prefixed variables.
- Pass them as Docker build args.
- Rebuild and redeploy when they change.
- Never put secrets in `VITE_*` variables.

Example:

```dockerfile
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
```

```yaml
build-args: |
  VITE_API_URL=https://api.example.com/
```

### Backend/runtime configuration

Backend secrets and database URLs should remain runtime environment variables on
the server, normally in a server-managed file such as:

```text
/opt/apps/<project>/.env.production
```

Do not copy that file from the repository. Do not commit it. The deployment
workflow should exclude `.env` and `.env.*` from rsync so it is not overwritten
or deleted.

If the server-managed file is removed, the service should fail clearly rather
than silently use a development value.

---

## 10. Rollback

The workflow pushes an immutable tag:

```text
ghcr.io/<owner>/<image>:<commit-sha>
```

To roll back:

1. Change the Compose image tag from `:production` to the previous SHA.
2. Run `docker compose pull <service>`.
3. Run `docker compose up -d --no-build <service>`.

Or revert the offending commit on the production branch and let the workflow
build a new image.

Do not rely on `:production` alone for rollback; it always points at the latest
build. Keep the SHA tags available.

---

## 11. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `npm error signal SIGKILL` during build | Server out of memory | Build on GitHub Actions instead |
| `unauthorized` or `authentication required` on pull | Server not logged in to GHCR | `docker login ghcr.io` as `deploy` |
| Pull still fails after login | Token missing `read:packages`, expired, or package not accessible | Recreate token, check package access and SSO |
| `permission_denied: write_package` on push | Workflow lacks `packages: write` or package Actions access | Add permission and grant repo write access |
| `manifest unknown` | Tag was not pushed or image name is wrong | Check workflow tags and lowercase image name |
| `Permission denied (publickey,password)` over SSH | Wrong key, wrong user, or key not in `authorized_keys` | Test the exact SSH command locally |
| Server pulls but old code still runs | Image not pulled or container not recreated | `pull` first, then `up -d --force-recreate` |
| Traefik returns `404 page not found` | Container not on `web` or labels missing | Check Compose labels and networks |
| Traefik returns `502` | Container down or wrong service port | Check `docker compose ps` and the loadbalancer port |
| Frontend uses the wrong API URL | Build arg missing or not passed | Add `ARG`/`ENV`, pass `build-args`, rebuild |
| Server cannot reach `ghcr.io` | Network restriction | Use a reachable private registry with the same build/push/pull pattern |
| `.env.production` disappeared after deploy | rsync `--delete` removed an excluded file | Exclude `.env` and `.env.*`, or manage it outside the app directory |

---

## 12. Security checklist

- [ ] GHCR package is private.
- [ ] Only the repository needs write access to the package.
- [ ] The server pull token is a classic PAT with only `read:packages`.
- [ ] The token has an expiry date and is rotated before expiry.
- [ ] Each server has its own pull token.
- [ ] The PAT is stored only in the deploy user's Docker config.
- [ ] `GITHUB_TOKEN` is used for pushes, never stored on the server.
- [ ] SSH deploy keys are separated per server or environment.
- [ ] No `.env`, database dump, private key, or token is committed.
- [ ] `VITE_*` variables contain no secrets.
- [ ] The server app directory is owned by the deploy user and is not world-writable.
- [ ] Traefik remains the only process publishing ports 80 and 443.
- [ ] `docker compose down -v` is never used on production.

---

## 13. Scaling to many repositories

Use one image per repository or per deployable service:

```text
ghcr.io/<owner>/<repo>:production
ghcr.io/<owner>/<repo>:<commit-sha>
```

Recommended conventions:

- One pull token per server, named after the server.
- One SSH deploy key per server or per repository/server pair.
- One Compose project per application directory.
- One service name per image in Compose.
- Keep `:production` mutable and `:sha` immutable.
- Keep the build/push/deploy steps identical across repositories.

If the workflow is duplicated across many repositories, extract the shared logic
into a reusable workflow using `workflow_call`. Keep the image name, Compose file,
service name, and build args as inputs. Each repository still uses its own
`GITHUB_TOKEN` to push its own image.

GitHub Packages storage and bandwidth count against your GitHub plan. Check the
plan before moving many large images to private GHCR.

---

## 14. Current Rad Gallery implementation

For reference, this repository currently uses:

- Workflow: `.github/workflows/frontend-production.yml`
- Compose: `docker-compose.prod.yml`
- Image: `ghcr.io/nima77moosavi/rad-gallery-frontend:production`
- Container: `rad-gallery-frontend`
- Port: `5173`
- Router: `rad-gallery-frontend`
- Build arg: `VITE_API_URL=https://api.rad-gallery-isf.ir/`
- Server app directory: `/opt/apps/rad-gallery-frontend`

The server logs in to GHCR as the `deploy` user. The workflow builds and pushes
the image on GitHub, copies only the Compose file, then pulls and starts the
container.
