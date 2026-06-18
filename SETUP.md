# Ignition — Setup Guide

A hackathon-centric talent discovery platform. Hackers build portfolios, teams form around events, and recruiters evaluate candidates via technical artifacts.

## Stack

| Layer    | Technology                        |
|----------|-----------------------------------|
| Frontend | Next.js 15 (App Router) + SASS    |
| Backend  | Express.js + TypeScript + Prisma  |
| Database | PostgreSQL 16                     |
| Auth     | Clerk                             |
| Infra    | Docker (backend), Vercel (frontend) |

---

## Prerequisites

- Node.js 20+
- Docker + Docker Compose
- A [Clerk](https://clerk.com) account (free tier works)
- PostgreSQL 16 (or just use Docker — see below)

---

## 1. Clone & install

```bash
git clone <your-repo-url>
cd ignition/application

# Frontend deps
cd frontend && npm install

# Backend deps
cd ../backend && npm install
```

---

## 2. Environment variables

### Frontend (`application/frontend/`)

Copy the example and fill in your Clerk keys:

```bash
cp .env.local.example .env.local
```

Get `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` from your Clerk dashboard → API Keys.

### Backend (`application/backend/`)

For **local dev without Docker**:

```bash
cp .env.example .env
```

For **Docker dev** (backend + Postgres container):

```bash
cp .env.docker.example .env.docker
```

> The only difference between `.env` and `.env.docker` is that `DATABASE_URL` points to `localhost` vs the Docker service name `db`.

---

## 3. Database

### Option A — Docker (recommended for local dev)

Spins up the backend API + a local PostgreSQL container:

```bash
cd application
docker compose -f docker-compose.dev.yml up --build
```

Postgres will be available at `localhost:5432` with:
- user: `postgres`
- password: `postgres`
- database: `hackathondb`

### Option B — Local PostgreSQL

Create the database manually:

```sql
CREATE DATABASE hackathondb;
```

Then run Prisma migrations:

```bash
cd application/backend
npx prisma migrate dev
```

---

## 4. Run the app

### Frontend

```bash
cd application/frontend
npm run dev
# → http://localhost:3000
```

### Backend (without Docker)

```bash
cd application/backend
npm run dev
# → http://localhost:8000
GET /health  — should return 200
```

---

## 5. GitHub Actions (CI/CD)

The workflows in `.github/workflows/` are currently **disabled** (renamed to `.yml.disabled`). They were configured for the original deployment environment (AWS EC2 + Vercel).

To re-enable a workflow for your own deployment:
1. Rename `deploy.yml.disabled` → `deploy.yml`
2. Update the script inside to match your server setup
3. Add the required secrets to your GitHub repo settings:
   - `EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY` — for backend deploy
   - `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` — for frontend deploy

---

## 6. Project structure

```
application/
├── frontend/          # Next.js app (src/app/ — App Router)
├── backend/           # Express API (src/server.ts entrypoint)
├── docker-compose.yml          # Production (backend only)
└── docker-compose.dev.yml      # Dev (backend + Postgres)
```

---

## What still needs to be done

The platform is partially built. Key areas that need work:

- **Auth integration** — Clerk is wired up but role-based access (hacker / recruiter) needs enforcement across routes
- **Portfolio features** — hackers should be able to link projects, repos, and hackathon submissions
- **Team formation** — event-scoped team discovery and joining flows
- **Recruiter dashboard** — search/filter candidates by skills, events, and artifacts
- **Production deployment** — re-configure CI/CD workflows for your hosting environment (EC2 or otherwise)
- **Database migrations** — review `prisma/schema.prisma` and run `prisma migrate dev` against a fresh DB to validate the schema

---

## Questions

Open an issue or reach out to the original team if you have questions about the intent behind a feature.
