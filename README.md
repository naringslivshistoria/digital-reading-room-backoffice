# Digital Reading Room Backoffice

Admin portal for the Digital Reading Room that belongs to Centrum för Näringslivshistoria (CFN), the Swedish Business History Foundation. Admins use it to manage reading room users and their platform access, follow Comprima imports, and remove imported levels from the search index.

## Packages

| Package             | Stack                           | Port |
| ------------------- | ------------------------------- | ---- |
| `packages/backend`  | Koa, TypeScript, Knex, Postgres | 7001 |
| `packages/frontend` | React, Vite, MUI                | 7000 |

The frontend dev server proxies `/api` to the backend on port 7001.

The backend talks to:

- **Postgres `readingroom`**: users and platform access (the migrations live in `digital-reading-room/packages/reading-room-search`)
- **Postgres `crawler`**: import status written by `comprima-crawler`
- **Elasticsearch**: the document index, for deleting imported levels and fetching field filters

## Getting started

Requires Node 18 (see `.nvmrc` in each package) and pnpm.

Start Postgres and Elasticsearch from the main repo:

```bash
cd ../digital-reading-room
docker compose up postgres elasticsearch
```

### Backend

```bash
cd packages/backend
nvm use
pnpm install
pnpm dev
```

### Frontend

```bash
cd packages/frontend
nvm use
pnpm install
pnpm dev
```

Then open http://localhost:7000.

## Configuration

The backend uses `@iteam/config`. Defaults in `packages/backend/src/common/config.ts` match the local docker compose setup (Postgres on port 5433, Elasticsearch on port 9200). Override them with environment variables (a `.env` file in `packages/backend` is loaded) using double underscores for nested keys, for example:

```bash
POSTGRES__HOST=127.0.0.1
INDEX_DATABASE__DATABASE=crawler
ELASTIC_SEARCH__URL=http://localhost:9200
ELASTIC_SEARCH__INDEX_NAME=comprima-new
AUTH__SECRET=...
AUTH__COOKIE_DOMAIN=localhost
```

## Lint and test

In either package:

```bash
pnpm lint
pnpm test
```

## CI/CD

- Pull requests to `main` run lint for both packages (tests are currently disabled).
- Pushes to `main` bump the version and push Docker images to `ghcr.io/naringslivshistoria/reading-room-backoffice-{frontend,backend}`. Tags starting with `staging` bump the minor version and tags starting with `production` bump the major version.
- Deployment is handled by FluxCD from the `operations-new` repo.
