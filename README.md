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
built on the server from the multi-stage `Dockerfile`.

## API URL configuration

The API URL is read at build time from `VITE_API_URL`. If it is not set,
`src/config.js` uses:

- `http://127.0.0.1:8000/` during `npm run dev`
- `https://api.rad-gallery-isf.ir/` during `npm run build`

To override it per environment, create one of these files:

```env
# .env.local (local only, git-ignored)
VITE_API_URL=http://127.0.0.1:8000/

# .env.development (shared local default, safe to commit)
VITE_API_URL=http://127.0.0.1:8000/

# .env.production (used by the production build, safe to commit)
VITE_API_URL=https://api.rad-gallery-isf.ir/
```

Never put secrets in `VITE_*` variables: Vite embeds them in the client bundle.
The deployment workflow only copies `.env.production` to the server; other
env files remain local.

Do not commit database dumps or build archives. Traefik owns ports 80 and 443;
`docs/nginx.example` is retained for reference only and must not be installed
alongside Traefik.
