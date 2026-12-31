# Personal AI Engineer OS

A personal workspace for managing an AI engineering career: study time, skills, projects, job applications and an AI assistant.

## Status

Phases 1 and 2 of 7 are built. You can create an account, sign in, and edit your profile and learning categories. The other pages say which phase they arrive in.

| Phase | What it adds | Status |
|---|---|---|
| 1 | App shell, theme, navigation, command palette | Built |
| 2 | FastAPI, PostgreSQL, login | Built |
| 3 | Goals, study timer, dashboard | Next |
| 4 | Skills, projects, job applications | Planned |
| 5 | Analytics, reports, notifications, search | Planned |
| 6 | AI career assistant | Planned |
| 7 | Full testing, documentation, deployment setup | Planned |

## How it fits together

```mermaid
flowchart LR
  Browser["Browser (Next.js)"] -- "email and password" --> Supabase["Supabase Auth"]
  Supabase -- "signed token" --> Browser
  Browser -- "request + token" --> API["FastAPI"]
  API -- "fetches public keys to check tokens" --> Supabase
  API --> DB[("PostgreSQL")]
```

## Set up once

You need Node.js 24, Python 3.12, PostgreSQL and a free [Supabase](https://supabase.com) project.

1. Run `cp .env.example .env`.
2. In Supabase, press **Connect** and copy the project URL and publishable key into `.env`.
3. In Supabase, open **Authentication → URL Configuration** and check that the **Site URL** is `http://localhost:3000`. This is the default, and email links need it.

## Run it

```bash
./dev.sh
```

This starts the database, the backend and the frontend. Then open:

- http://localhost:3000 for the app
- http://localhost:8000/docs for the API documentation

Press `Ctrl+C` to stop. The database keeps running until you run `backend/scripts/db.sh stop`.

## Check it

```bash
backend/scripts/db.sh start

cd backend
.venv/bin/python -m pytest
.venv/bin/ruff check .
.venv/bin/mypy

cd ../frontend
npm run lint
npm run typecheck
npm test
npm run test:e2e    # needs Google Chrome
```

The browser tests run the real frontend, backend and database. Only Supabase is replaced, by a small stand-in that signs real tokens.

## Folders

```text
frontend/app/          pages: each folder is one URL
frontend/components/   reusable pieces of the interface
frontend/hooks/        shared React logic, including loading data
frontend/lib/          helpers, API client and Supabase setup
frontend/proxy.ts      runs before each page and checks the login
backend/app/api/       API routes
backend/app/services/  the logic behind the routes
backend/app/models/    database tables
backend/app/schemas/   the shape of requests and responses
backend/app/core/      settings, security and errors
backend/alembic/       database migrations
docs/learning/         a short guide for each phase
```

## Tech

Next.js, TypeScript, Tailwind CSS, shadcn/ui, Motion, TanStack Query, FastAPI, SQLAlchemy, Alembic, PostgreSQL and Supabase Auth. LangGraph comes in phase 6.
