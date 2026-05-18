# Obah

Productivity and scheduling app (workspace → project → task), inspired by ClickUp.

## Stack

- **Web**: Vite, React, Tailwind CSS, vite-plugin-pwa
- **API**: Fastify, Prisma, PostgreSQL, Redis

## Prerequisites

- Node.js 20+
- Docker & Docker Compose

## Quick start

```bash
# 1. Start databases
cd obah
docker compose up -d

# 2. Install dependencies
npm install

# 3. Configure API
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

# 4. Run migrations & seed
npm run db:generate
cd apps/api && npx prisma migrate dev --name init && cd ../..
npm run db:seed

# 5. Start dev servers (API :3001, Web :5173)
npm run dev
```

Open http://localhost:5173

**Demo account** (after seed): `demo@obah.app` / `password123`

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Run API + web concurrently |
| `npm run build` | Build both apps |
| `npm run db:migrate` | Prisma migrate dev |
| `npm run db:seed` | Seed demo data |

## API

- Health: `GET /health`
- Auth: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- Workspaces, projects, tasks — see `apps/api/src/routes/`

JWT bearer token required for protected routes.

## PWA

The web app is installable via browser (Chrome → Install). Service worker caches static assets and uses network-first for API calls.
