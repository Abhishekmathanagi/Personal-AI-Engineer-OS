# Phase 7: finish it properly

The features were ready. This phase checks that they work together, for everyone, and that the app can go online safely.

## The new ideas, in one line each

| Idea | What it does |
|---|---|
| End-to-end test | A robot uses the real app in a real browser, like a person would |
| Accessibility | The app works for people who can't see well, or can't use a mouse |
| Contrast | How much text stands out from its background. Too little is hard to read |
| Row level security | A lock inside the database: no rule for you means no rows for you |
| Container | A box with the app and everything it needs, so it runs the same everywhere |
| Migration on start | The server updates its own tables before it starts |

## One test for a whole day

`frontend/tests/e2e/journey.spec.ts` signs up, sets a name, finishes a goal, runs the timer, adds a skill with evidence, a project and a job application. Then it checks the dashboard and the report, asks the assistant, signs out and signs in again.

Small tests tell you **what** is broken. This one tells you if the parts still fit together.

## What the accessibility check found

`frontend/tests/e2e/accessibility.spec.ts` opens 16 pages in 4 layouts, and checks each one with a tool called axe. It found 7 kinds of problems that looked fine on the screen. Three examples:

- **A picker that lied.** "7 days, 30 days, 90 days" told screen readers it was a set of tabs, but there were no tab pages. It is now a "choose one" control.
- **A name that didn't match.** The button showed "Search or jump to…", but its hidden name was "Open command palette". A person using voice control says what they see, and nothing happened.
- **A chart you could get stuck in.** It was hidden from screen readers, but the keyboard could still stop on it.

A tool finds only some of the problems. It can't tell you if the order makes sense or if the words are clear. For that, use the app without a mouse.

## The most important find: a database that could be open to everyone

Supabase puts a public API in front of its database. Its key is in the web page, so anyone can have it. On many projects, that API can read every new table.

On your computer this problem doesn't exist. It would have started on the day the app went online.

**The fix** is `backend/alembic/versions/0006_row_level_security.py`. It turns on the lock for every table and adds no rules, so the public API gets nothing. The backend owns the tables, so it still works.

`backend/tests/test_database.py` acts as a stranger and tries to read every table. If you add a table and forget the lock, this test fails.

## Try it yourself

1. **Use it without a mouse.** Press `Tab` to move, `Enter` to open and `Esc` to close. Can you add a goal?
2. **Open the lock.** In `0006_row_level_security.py`, change `_for_every_table("ENABLE")` to `_for_every_table("DISABLE")`. Run `.venv/bin/python -m pytest tests/test_database.py` inside `backend/`. Read the error, then put it back.
3. **Make text hard to read.** In `frontend/app/globals.css`, change the first `--muted-foreground` from `oklch(0.5 0.012 285)` to `oklch(0.7 0.012 285)`. Run `npx playwright test accessibility` inside `frontend/`. Only the two light layouts fail. Why? Put it back after.
4. **Forget the docs.** In `docs/api-documentation.md`, delete the line with `GET /api/search`. Run `.venv/bin/python -m pytest tests/test_docs.py` inside `backend/`. Put it back after.

## Questions an interviewer might ask

**How do you know the app works?**
There are three kinds of tests. Backend tests use a real database, unit tests check small parts, and browser tests use the whole app. Only Supabase and OpenAI are replaced.

**Why not test everything in the browser?**
Browser tests are slow, and when one fails it takes longer to find out why. So there are many small tests and few big ones.

**You already check the user in the backend. Why lock the database too?**
There can be another way in, such as Supabase's public API. With two locks, one mistake isn't enough to leak data.

**What would you do before real customers use it?**
Move off the free plans, set up backups and error alerts, run the tests on every pull request, and grade the assistant's answers with fixed questions.

**What was the hardest bug?**
Pick one you can explain well. Good choices are the hydration error in the phase 5 guide, or the Stop button that sent the question again in the phase 6 guide. Say what you saw, how you found the cause, and which test makes sure it stays fixed.
