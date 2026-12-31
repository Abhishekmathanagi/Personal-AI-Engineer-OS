# Personal AI Engineer OS

A personal workspace for managing an AI engineering career: study time, skills, projects, job applications and an AI assistant.

## Status

Phases 1 to 6 of 7 are built.

What works today:

- **Goals:** plan by day, with priority, category and time estimate. See them as lists or a calendar, and write a daily review.
- **Study tracker:** a timer that survives a refresh, notes saved as you type, sessions added by hand, searchable history and charts by subject.
- **Skills:** five levels, and you can only move up with evidence. See the gap to your target, and what needs practice.
- **Projects:** a task board you can drag, milestones, deadlines, links and progress counted from finished tasks.
- **Job applications:** a board from saved to offer, interviews, follow-ups, search, and which resume version gets interviews.
- **Dashboard:** today's focus, study time, streak, active projects, upcoming interviews and a year of activity, all worked out from your own data.
- **DSA problems:** log what you tried, and see which topics and difficulties need work.
- **Analytics:** learning, DSA, projects and job search over any period, next to the period before.
- **Weekly report:** what you finished, what blocked you and what to do next, with a PDF version.
- **AI career assistant:** answers questions from your own data, shows what it read, and keeps facts apart from estimates. It can suggest goals and projects, but only you can add them.
- **Reminders and search:** a bell for what is due, and `Cmd+K` to find anything you saved.
- **Your data:** download everything as one file, or delete it.
- **Account:** sign-up, sign-in, profile, timezone, and your own subjects and topics.

| Phase | What it adds | Status |
|---|---|---|
| 1 | App shell, theme, navigation, command palette | Built |
| 2 | FastAPI, PostgreSQL, login | Built |
| 3 | Goals, daily review, study timer, dashboard | Built |
| 4 | Skills, projects, job applications | Built |
| 5 | Analytics, reports, notifications, search | Built |
| 6 | AI career assistant | Built |
| 7 | Full testing, documentation, deployment setup | Next |

## How it fits together

```mermaid
flowchart LR
  Browser["Browser (Next.js)"] -- "email and password" --> Supabase["Supabase Auth"]
  Supabase -- "signed token" --> Browser
  Browser -- "request + token" --> API["FastAPI"]
  API -- "fetches public keys to check tokens" --> Supabase
  API --> DB[("PostgreSQL")]
  API -- "question + the data it needs" --> OpenAI["OpenAI"]
```

## Set up once

You need Node.js 24, Python 3.12, PostgreSQL and a free [Supabase](https://supabase.com) project.

1. Run `cp .env.example .env`.
2. In Supabase, press **Connect** and copy the project URL and publishable key into `.env`.
3. In Supabase, open **Authentication → URL Configuration** and check that the **Site URL** is `http://localhost:3000`. This is the default, and email links need it.
4. Optional, for the AI assistant: create a key on the [OpenAI platform](https://platform.openai.com/api-keys) and add it to `.env` as `OPENAI_API_KEY=...`. OpenAI charges for each question. Everything else works without it.

The assistant uses `gpt-6-luna`. To try another model, add `OPENAI_MODEL=...` to `.env`. Other limits, such as questions per hour, are in `backend/app/core/config.py`.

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

The browser tests run the real frontend, backend and database. Only Supabase and OpenAI are replaced, by small stand-ins, so the tests are free.

## Folders

```text
frontend/app/          pages: each folder is one URL
frontend/components/   reusable pieces of the interface
frontend/hooks/        shared React logic, including loading data
frontend/lib/          helpers, API client and Supabase setup
frontend/proxy.ts      runs before each page and checks the login
backend/app/api/       API routes
backend/app/services/  the logic behind the routes
backend/app/agents/    the AI assistant: prompt, tools and loop
backend/app/models/    database tables
backend/app/schemas/   the shape of requests and responses
backend/app/core/      settings, security and errors
backend/alembic/       database migrations
docs/learning/         a short guide for each phase
```

## Tech

Next.js, TypeScript, Tailwind CSS, shadcn/ui, Motion, Recharts, dnd-kit, TanStack Query, FastAPI, SQLAlchemy, Alembic, PostgreSQL, Supabase Auth, LangGraph and OpenAI.
