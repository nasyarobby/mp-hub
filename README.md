# mp-project

Multi-project hub for a small team: plans and tasks in git-backed markdown, metadata in PostgreSQL.

| Path | Role |
|------|------|
| `apps/api` | Fastify API (Knex, sessions, git repos) |
| `apps/web` | React + Vite UI (HeroUI) |
| `packages/shared` | Shared types and constants |

## Requirements

Node 22+, pnpm 10+, Docker (Postgres), Git.

## First run

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm --filter @mp/shared build
pnpm db:migrate
pnpm db:seed
```

Seed admin uses `ADMIN_USERNAME` / `ADMIN_PASSWORD` in `.env` (defaults `admin` / `admin123456`).

## Dev

```bash
pnpm dev
```

Web: http://localhost:5173 (proxies `/api` to the API). API: http://localhost:3000.

## Build and run

```bash
pnpm build
pnpm start
```

Single process on http://localhost:3000 serves the API and the built SPA from `apps/web/dist`.

## Where data lives

- Postgres: users, projects, members, version records.
- `GIT_REPOS_ROOT` (default `./data/repos`): per-project git repos; plan and `tasks.md` content.
- Publish snapshots the repo with tag `vN` and records a `project_versions` row.
- Task assignees in `tasks.md` are comma-separated user ids.
