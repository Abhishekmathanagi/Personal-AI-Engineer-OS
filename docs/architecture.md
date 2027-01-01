# Architecture

## The big picture

```mermaid
flowchart LR
  Browser["Browser"] --> Next["Next.js pages"]
  Browser -- "email and password" --> Supabase["Supabase Auth"]
  Supabase -- "signed token" --> Browser
  Browser -- "request + token" --> API["FastAPI"]
  API -- "public keys, to check tokens" --> Supabase
  API --> DB[("PostgreSQL")]
  API -- "question + the data it needs" --> OpenAI["OpenAI"]
```

- **Next.js** makes the pages. It has no access to the database and no secrets.
- **FastAPI** holds all the rules. It is the only part that talks to the database and to OpenAI.
- **Supabase** only handles sign-in. It never sees goals, projects or notes, unless you choose to host the database there.

## What happens in one request

Example: you add a goal.

1. `components/goals/goal-dialog.tsx` checks the form with Zod, so mistakes show right away.
2. `hooks/use-goals.ts` sends `POST /api/goals` with your token.
3. `app/api/deps.py` checks the token's signature and finds your user. A missing or false token stops here with 401.
4. `app/schemas/goal.py` checks the data again, because a request can be sent without the form.
5. `app/services/goals.py` saves the goal under your user ID.
6. The page loads the new data, and the dashboard follows.

## Layers in the backend

| Folder | Job | Must not |
|---|---|---|
| `app/api/` | Receives requests, returns answers | Contain business rules |
| `app/schemas/` | Describes and checks the data | Touch the database |
| `app/services/` | The rules and the queries | Know about HTTP |
| `app/models/` | The tables | Contain business rules |
| `app/agents/` | The AI assistant: prompt, tools, loop | Write to the database |
| `app/core/` | Settings, security, errors | Know about features |

## Decisions, and why

| Decision | Why |
|---|---|
| The user ID comes only from the checked token | A user ID in the address or the form could be changed by anyone |
| Someone else's data gives 404, not 403 | 403 would tell a stranger that the item exists |
| Numbers are worked out when you look | A stored total can become wrong. The dashboard, reports and reminders always match the data |
| The timer is saved in the database | A refresh or another device shows the same timer |
| "Today" follows your timezone | At 1 am in India it is still yesterday on most servers |
| The weekly report uses fixed rules, not AI | It is free, instant and can be checked line by line |
| A sleeping backend is woken before anything is sent | Free hosting stops it after 15 quiet minutes. Waiting first means a save is never sent twice |
| The assistant has no tool that writes | A tricked or mistaken model can't change your data |
| Percentages are hidden until there is enough data | One solved problem would show 100% and mean nothing |

## Security

- Tokens are checked with Supabase's public keys. Only public-key algorithms are accepted.
- Every query filters by user. Tests try to read and change another person's data for each kind of item.
- Only the frontend's address may call the API from a browser (CORS).
- Every table has row level security on. A public API in front of the database, such as Supabase's, gets nothing.
- Other sites can't show the app inside their page, which stops fake-click tricks.
- Links must start with `http://` or `https://`, and AI answers can't contain images or HTML.
- Secrets live in `.env`, which Git ignores.

## The AI assistant

```mermaid
flowchart LR
  Q["Question"] --> Think
  Think -- "needs data" --> Read["Read (6 read-only tools)"]
  Read --> Think
  Think -- "ready" --> A["Answer + suggestions"]
  A -- "you press Add" --> Save["Normal code saves it"]
```

Limits for one question: 5 model calls and 150 seconds. For one person: 20 questions an hour and 60 a day. All of them are in `app/core/config.py`.

## Tests

| Kind | What is real | What is replaced |
|---|---|---|
| Backend (`backend/tests`) | FastAPI and PostgreSQL | Supabase's keys, OpenAI |
| Unit (`frontend/tests/unit`) | Functions and components | The network |
| Browser (`frontend/tests/e2e`) | Frontend, backend and PostgreSQL in Chrome | Supabase and OpenAI, by small stand-ins |

The browser tests include one full journey, and a check of every page for accessibility and width in four layouts.
