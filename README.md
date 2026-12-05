# Rad Gallery Storefront

React/Vite storefront for [rad-gallery-isf.ir](https://rad-gallery-isf.ir).

## Local development

```bash
npm install
npm run dev
```

## Build

```bash
npm ci
npm run build
npm run preview
```

## Production deployment

- Deploy branch: `production`
- Workflow: `.github/workflows/frontend-production.yml`
- Compose file: `docker-compose.prod.yml`
- Container: `rad-gallery-frontend`, serving `dist` with `serve -s dist -l 5173`
- Ingress: Traefik on the external `web` network, router `rad-gallery-frontend`
- API base URL: `VITE_API_URL` (see below)

Pushing to `production` triggers the deployment workflow. The Docker image is
built on the GitHub Actions runner and pushed to GitHub Container Registry
(`ghcr.io/nima77moosavi/rad-gallery-frontend`). The server only pulls the image
and starts the container; it does not run the Node/Vite build.

## API URL configuration

The API URL is read at build time from `VITE_API_URL`. If it is not set,
`src/config.js` uses:

- `http://127.0.0.1:8000/` during `npm run dev`
- `https://api.rad-gallery-isf.ir/` during `npm run build`

Local development reads `.env`; production builds read `.env.production`.
Both are git-ignored and are not committed. `.env.example` is the committed
template.

```env
# .env (local only, git-ignored)
VITE_API_URL=http://127.0.0.1:8000/

# .env.production (server-managed, git-ignored)
VITE_API_URL=https://api.rad-gallery-isf.ir/

# .env.example (committed template)
VITE_API_URL=http://127.0.0.1:8000/
```

Vite gives `.env.production` higher priority than `.env` during a production
build. Never put secrets in `VITE_*` variables: Vite embeds them in the client
bundle. The deployment workflow leaves `.env.production` on the server
untouched; create it manually at `/opt/apps/rad-gallery-frontend/.env.production`
if you want to override the built-in production URL. If it is absent,
`src/config.js` falls back to `https://api.rad-gallery-isf.ir/`.

Do not commit database dumps or build archives. Traefik owns ports 80 and 443;
`docs/nginx.example` is retained for reference only and must not be installed
alongside Traefik.
