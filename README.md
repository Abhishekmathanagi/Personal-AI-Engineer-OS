# Personal AI Engineer OS

A full-stack career workspace for AI engineers. It brings study time, goals, skills, projects and job applications together in one place, with an AI assistant that answers from the user's own data.

**[Live application](https://personal-ai-engineer-os.vercel.app)** · [API health](https://ai-engineer-os-api.onrender.com/api/health) · [Architecture](docs/architecture.md) · [API reference](docs/api-documentation.md)

![Dashboard showing today's goals, study time and streak](docs/images/dashboard.png)

> **Note:** The application requires an account. The backend runs on a free plan that sleeps when idle, so the first visit can take about a minute. The application shows a message while it waits.

## Overview

Preparing for an AI engineering role usually means tracking progress across notes, spreadsheets and job boards. This project replaces them with a single application that records the work, measures progress from evidence, and highlights what to do next.

All metrics are calculated from recorded data. When there is too little data for a reliable figure, the application says so instead of displaying a misleading percentage.

## Features

| Area | Capabilities |
|---|---|
| **Goals** | Daily planning with priorities, categories and time estimates, list and calendar views, and a daily review |
| **Study tracker** | A timer that persists across refreshes, autosaved notes, searchable history and charts by subject |
| **Skills** | Five proficiency levels that require evidence to advance, with gap analysis against a target |
| **Projects** | Drag-and-drop task board, milestones, deadlines and progress derived from completed tasks |
| **Job applications** | Pipeline from saved to offer, with interviews, follow-ups and resume version performance |
| **Coding practice** | Problem log with analysis by topic and difficulty |
| **Analytics** | Period-over-period comparison and a weekly report that can be saved as PDF |
| **AI career assistant** | A LangGraph agent that reads the user's data, shows its sources, and separates facts from estimates |
| **Platform** | Global search (`Cmd+K`), reminders, light and dark themes, responsive layout, data export and account deletion |

## Screenshots

The screenshots use sample data, and the assistant's response comes from a test model.

| | |
|---|---|
| ![Analytics page with study time by day](docs/images/analytics.png) **Analytics** | ![Assistant answer with facts and an estimate](docs/images/assistant.png) **AI assistant** |
| ![Project page with its task board](docs/images/project.png) **Projects** | ![Job applications on a board](docs/images/applications.png) **Job applications** |

<img src="docs/images/phone.png" alt="Dashboard on a phone in the light theme" width="260">

## Technology

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui, TanStack Query, Zod, Recharts, dnd-kit, Motion |
| **Backend** | Python 3.12, FastAPI, SQLAlchemy 2, Pydantic 2, Alembic |
| **Database and authentication** | PostgreSQL, Supabase Auth |
| **AI** | LangGraph, LangChain, OpenAI |
| **Testing and quality** | pytest, Vitest, Playwright, axe-core, Ruff, mypy, ESLint |
| **Hosting** | Vercel (frontend), Render (backend), Supabase (database) |

## Architecture

```mermaid
flowchart LR
  Browser["Browser (Next.js)"] -- "email and password" --> Supabase["Supabase Auth"]
  Supabase -- "signed token" --> Browser
  Browser -- "request + token" --> API["FastAPI"]
  API -- "public keys, to verify tokens" --> Supabase
  API --> DB[("PostgreSQL")]
  API -- "question + relevant data" --> OpenAI["OpenAI"]
```

### Key design decisions

- **The AI assistant is read-only.** The agent has no tool that can modify data. Its suggestions are saved only after the user approves them, and standard application code performs the write.
- **Agent usage is bounded.** Each question is limited to 5 model calls and 150 seconds, and each user to 20 questions an hour and 60 a day.
- **User data is isolated.** Identity comes only from the verified token, every query is scoped to that user, and automated tests attempt cross-user access for each kind of item.
- **Totals are calculated on request.** Dashboards, reports and reminders always reflect the current data, because derived values are never stored.

See [Architecture](docs/architecture.md) for the request flow, security model and trade-offs.

## Getting started

### Prerequisites

- Node.js 24
- Python 3.12
- PostgreSQL
- A free [Supabase](https://supabase.com) project
- Optional: an [OpenAI API key](https://platform.openai.com/api-keys) for the assistant. OpenAI charges for usage. All other features work without it.

### Configuration

1. Create the environment file:

   ```bash
   cp .env.example .env
   ```

2. In Supabase, select **Connect**, then copy the project URL and publishable key into `.env`.
3. In Supabase, under **Authentication → URL Configuration**, add `http://localhost:3000/**` to the redirect URLs.
4. To enable the assistant, set `OPENAI_API_KEY` in `.env`. The default model is `gpt-6-luna`, and `OPENAI_MODEL` overrides it.

Usage limits are defined in `backend/app/core/config.py`.

### Run locally

```bash
./dev.sh
```

This starts the database, backend and frontend.

| Service | Address |
|---|---|
| Application | http://localhost:3000 |
| API documentation | http://localhost:8000/docs |

Press `Ctrl+C` to stop the application. The database keeps running until `backend/scripts/db.sh stop`.

## Testing

| Suite | Tests | Scope |
|---|---|---|
| Backend | 234 | API, business rules and data isolation against a real PostgreSQL database |
| Unit | 91 | Frontend functions and components |
| Browser | 57 | Complete user journeys and accessibility checks in Chrome |

Supabase and OpenAI are replaced with local stand-ins, so the tests make no paid API calls.

```bash
backend/scripts/db.sh start

# Backend
cd backend
.venv/bin/python -m pytest
.venv/bin/ruff check .
.venv/bin/mypy

# Frontend
cd ../frontend
npm run lint
npm run typecheck
npm test
npm run test:e2e    # requires Google Chrome
```

The quality of the assistant's answers has not been formally evaluated yet. This is the next item on the [roadmap](docs/development-roadmap.md).

## Project structure

```text
frontend/
  app/          Pages and routes
  components/   User interface components
  hooks/        Data loading and shared React logic
  lib/          API client, Supabase setup and utilities
  tests/        Unit and browser tests
backend/
  app/api/      API routes and dependencies
  app/services/ Business logic
  app/agents/   AI assistant: prompt, tools and graph
  app/models/   Database models
  app/schemas/  Request and response schemas
  app/core/     Configuration, security and error handling
  alembic/      Database migrations
  tests/        Backend tests
docs/           Technical documentation and learning guides
```

## Documentation

| Document | Contents |
|---|---|
| [Architecture](docs/architecture.md) | System design, security model and technical decisions |
| [Database schema](docs/database-schema.md) | Tables and relationships |
| [API reference](docs/api-documentation.md) | Endpoints, errors and examples |
| [Deployment](docs/deployment.md) | Hosting on Supabase, Render and Vercel, and the Docker setup |
| [Roadmap](docs/development-roadmap.md) | Completed work, known limitations and planned improvements |
| [Learning guides](docs/learning) | A guide to each development phase |

## Author

Developed by [Abhishek Mathangi](https://github.com/Abhishekmathanagi).
