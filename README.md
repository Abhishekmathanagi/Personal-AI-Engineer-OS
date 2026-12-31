# Personal AI Engineer OS

A personal workspace for managing an AI engineering career: study time, skills, projects, job applications and an AI assistant.

## Status

Phase 1 of 7 is built: the app shell. Pages exist and navigation works, but there is no backend, login or saved data yet.

| Phase | What it adds | Status |
|---|---|---|
| 1 | App shell, theme, navigation, command palette | Built |
| 2 | FastAPI, PostgreSQL, login | Next |
| 3 | Goals, study timer, dashboard | Planned |
| 4 | Skills, projects, job applications | Planned |
| 5 | Analytics, reports, notifications, search | Planned |
| 6 | AI career assistant | Planned |
| 7 | Full testing, documentation, deployment setup | Planned |

## Run it

You need Node.js 24.

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:3000.

## Check it

Run these from `frontend/`:

```bash
npm run lint
npm run typecheck
npm test                             # unit tests
npm run build && npm run test:e2e    # browser tests, need Google Chrome
```

## Folders

```text
frontend/app/          pages: each folder is one URL
frontend/components/   reusable pieces of the interface
frontend/hooks/        shared React logic
frontend/lib/          plain helpers and settings
frontend/tests/        unit and browser tests
backend/               FastAPI app (phase 2)
docs/learning/         a short guide for each phase
```

## Tech

Next.js, TypeScript, Tailwind CSS, shadcn/ui and Motion. FastAPI, PostgreSQL, Supabase Auth and LangGraph come in later phases.
