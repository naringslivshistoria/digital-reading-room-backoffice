# Digital Reading Room Backoffice: backend

Koa API for the backoffice. The frontend is `packages/frontend` in this repo.

## Prerequisites

Postgres and Elasticsearch, started from the main repo:

```bash
cd ../../../digital-reading-room
docker compose up postgres elasticsearch
```

## Setup

1. Copy the example env file: `cp .env.example .env`
2. Adjust the values in `.env` if your setup differs from the defaults
3. `nvm install && nvm use`
4. `pnpm install`

## Development

```bash
pnpm dev
```

The API listens on http://localhost:7001.

## Configuration

Config is read with `@iteam/config` from `.env`, environment variables and an optional `config.json`. Defaults are in `src/common/config.ts`. Nested keys use a double underscore, for example `POSTGRES__HOST` or `ELASTIC_SEARCH__URL`. See `.env.example` for the variables you usually set locally.

## Lint and test

```bash
pnpm lint
pnpm test
```
