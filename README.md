# Personal AI Engineer OS

One workspace for an AI engineering career: study time, goals, skills, projects, job applications, and an AI assistant that answers from your own data.

![The dashboard with today's goals, study time and streak](docs/images/dashboard.png)

Built with Next.js, FastAPI, PostgreSQL and LangGraph. It is tested from the database to the browser.

## What it does

- **Goals:** plan by day, with priority, category and time estimate. See them as lists or a calendar, and write a daily review.
- **Study tracker:** a timer that survives a refresh, notes saved as you type, searchable history and charts by subject.
- **Skills:** five levels, and you can only move up with evidence. See the gap to your target, and what needs practice.
- **Projects:** a task board you can drag, milestones, deadlines, links and progress counted from finished tasks.
- **Job applications:** a board from saved to offer, interviews, follow-ups, and which resume version gets interviews.
- **Coding problems:** log what you tried, and see which topics and difficulties need work.
- **Analytics and weekly report:** any period next to the one before, and a report you can save as PDF.
- **AI career assistant:** reads your data with an agent, shows what it read, and keeps facts apart from estimates. It can suggest goals and projects, but only you can add them.
- **Everywhere:** `Cmd+K` search, reminders, dark and light mode, phone layout, data export and account deletion.

Every number comes from your own data. When there is too little of it, the app says so instead of showing a percentage that means nothing.

## Screenshots

The data in these pictures is made up. The assistant's answers come from the test model.

| | |
|---|---|
| ![Analytics with study time by day](docs/images/analytics.png) **Analytics** | ![An answer with facts and an estimate](docs/images/assistant.png) **AI assistant** |
| ![A project with its task board](docs/images/project.png) **Projects** | ![Job applications on a board](docs/images/applications.png) **Job applications** |

<img src="docs/images/phone.png" alt="The dashboard on a phone, in light mode" width="260">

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

Three choices worth a look:

- **The AI can't change anything.** It has no tool that writes. A suggestion becomes a goal only when you press **Add**, and normal code does the saving.
- **The user comes only from the checked token.** Tests try to read and change another person's data for each kind of item.
- **Totals are never stored.** The dashboard, reports and reminders are worked out when you look, so they can't be out of date.

More in [docs/architecture.md](docs/architecture.md).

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

The browser tests include one full journey through the app, and an accessibility check of every page in four layouts.

## Documentation

| Page | What is in it |
|---|---|
| [Architecture](docs/architecture.md) | How the parts work together, and why |
| [Database](docs/database-schema.md) | Every table and how they connect |
| [API](docs/api-documentation.md) | Every endpoint, with errors and examples |
| [Deployment](docs/deployment.md) | How to put it online, or run it with Docker |
| [Roadmap](docs/development-roadmap.md) | What is done, known limits and ideas |
| [Learning guides](docs/learning) | One for each phase, with exercises and interview questions |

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
