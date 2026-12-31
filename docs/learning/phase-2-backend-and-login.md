# Phase 2: backend, database and login

Phase 1 was only a screen. Now the app can remember things, and it knows who you are.

## The tools, in one line each

| Tool | What it does |
|---|---|
| FastAPI | Python functions that answer web requests |
| Pydantic | Checks that incoming data has the right shape |
| PostgreSQL | The database: tables with rows and columns |
| SQLAlchemy | Lets you use database tables as Python classes |
| Alembic | Records every change to the tables, like git for your database structure |
| Supabase Auth | Handles sign-up, passwords and emails, so we never store a password |
| TanStack Query | Loads data into the page and handles loading, errors and retries |

## What happens when you sign in

Think of a festival wristband. You show your ID once at the gate, and after that staff only check the wristband.

1. You send your email and password to **Supabase** (the gate).
2. Supabase gives your browser a signed **token**, called a JWT (the wristband).
3. Your browser sends the token with every request to **FastAPI**.
4. FastAPI checks the signature using Supabase's public key. Nobody can fake it without Supabase's private key.
5. FastAPI reads your user ID from the token and returns only your rows.

## What happens when you add a subject

1. `components/settings/subject-settings.tsx`: you press Add.
2. `lib/api/client.ts`: sends `POST /api/subjects` with your token.
3. `app/api/routes/subjects.py`: the route receives it. Pydantic has already checked the name.
4. `app/services/subjects.py`: saves it with your user ID.
5. PostgreSQL stores the row, and the page loads the list again.

Routes are kept short on purpose. The real logic is in `services`, so it can be tested and reused.

## The most important lines in this phase

From `backend/app/services/subjects.py`:

```python
select(Subject).where(Subject.id == subject_id, Subject.user_id == user_id)
```

Without `Subject.user_id == user_id`, anyone who guessed an ID could read your data. This mistake is called **broken access control**, and it's one of the most common security problems in web apps. The test `test_one_user_cannot_see_or_change_anothers_data` guards against it.

## Look at your own data

Sign in to the app first, then run this from the project folder:

```bash
PGPASSWORD=career_os_dev /Library/PostgreSQL/19/bin/psql -h localhost -p 5433 -U career_os career_os
```

Then try `\dt` to list the tables, `SELECT name FROM subjects;` to see your subjects, and `\q` to leave.

## Try it yourself

1. **Read the API documentation.** With the app running, open http://localhost:8000/docs. FastAPI builds this page from your code.
2. **Break the security, then fix it.** In `get_subject`, remove `, Subject.user_id == user_id`. Run `.venv/bin/python -m pytest` inside `backend/` and see which test catches it. Then put it back.
3. **Change the starting topics.** Add a topic in `backend/app/services/default_subjects.py`. Only accounts created after that will get it. Can you explain why?

## Questions an interviewer might ask

**Why not write the login yourself?**
Storing passwords safely, resetting them and limiting login attempts are hard to get right. A tested service lowers the risk.

**The page already redirects signed-out visitors. Why check again in the backend?**
Anyone can call the API directly without opening the page. The redirect is for convenience. The backend check is the security.

**Why accept only ES256 and RS256 tokens?**
They use a private key to sign and a public key to check. If shared-secret tokens were accepted too, an attacker could try to trick the server into checking a forged token the wrong way.

**Why return "not found" instead of "forbidden" for someone else's data?**
"Forbidden" would confirm that the ID exists.

**What is a migration?**
A small file that changes the database structure one step at a time. Everyone who runs the migrations ends up with the same tables.

**What happens if two first requests arrive at once?**
Both try to create the profile. PostgreSQL lets only one insert succeed, and only that one adds the starting subjects. `test_two_first_visits_at_once_create_one_profile` checks this.
