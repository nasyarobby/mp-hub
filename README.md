# MP Project Hub

pnpm monorepo for a small-team multi-project hub.

- **apps/api** — Fastify API, Knex + PostgreSQL, git-backed project docs/tasks
- **apps/web** — React + Vite + HeroUI + Heroicons
- **packages/shared** — shared TypeScript types and constants

## Prerequisites

- Node.js 22+
- pnpm 10+
- Docker (for PostgreSQL)
- Git (for project repositories)

## Setup

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm --filter @mp/shared build
pnpm db:migrate
pnpm db:seed
```

Default admin (from `.env`):

- username: `admin`
- password: `admin123456`

## Development

```bash
pnpm dev
```

- Web: http://localhost:5173 (Vite proxies `/api` → API)
- API: http://localhost:3000

## Production-style serve

Build the SPA and run the API (serves `apps/web/dist` via `@fastify/static` when present):

```bash
pnpm build
pnpm start
```

Open http://localhost:3000

## Notes

- Project content lives under `GIT_REPOS_ROOT` (default `./data/repos`)
- Task assignees are comma-separated user ids in `tasks.md`
- Publish creates Git tag `vN` and a `project_versions` row
