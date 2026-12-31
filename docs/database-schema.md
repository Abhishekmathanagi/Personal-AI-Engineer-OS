# Database

PostgreSQL, 21 tables. Alembic creates and changes them, so never edit a table by hand.

```bash
cd backend
.venv/bin/alembic upgrade head      # apply all changes
.venv/bin/alembic revision --autogenerate -m "what changes"
```

## How the tables connect

```mermaid
erDiagram
  users ||--o{ subjects : has
  subjects ||--o{ topics : has
  users ||--o{ study_sessions : records
  subjects ||--o{ study_sessions : about
  topics |o--o{ study_sessions : about
  users ||--o{ goals : plans
  users ||--o{ daily_reviews : writes
  users ||--o{ dsa_problems : solves
  users ||--o{ skills : builds
  skills ||--o{ skill_evidence : "proved by"
  skills ||--o{ skill_level_changes : has
  projects |o--o{ skill_evidence : "used in"
  users ||--o{ projects : owns
  projects ||--o{ project_tasks : has
  projects ||--o{ project_milestones : has
  users ||--o{ job_applications : sends
  job_applications ||--o{ interviews : has
  job_applications ||--o{ application_events : has
  users ||--o{ notification_reads : has
  users ||--o{ conversations : has
  conversations ||--o{ assistant_messages : has
  assistant_messages ||--o{ assistant_suggestions : offers
  users ||--o{ assistant_runs : uses
```

## What each table holds

| Table | One row is | Worth knowing |
|---|---|---|
| `users` | A person | The ID is the one from Supabase. Holds the timezone, study target and muted reminders |
| `subjects` | A study subject, such as DSA | The name is unique for each person |
| `topics` | A topic inside a subject | |
| `study_sessions` | One study session, finished or running | An index allows only one running timer for each person |
| `goals` | A goal for a day | `completed_at` is empty until it is done |
| `daily_reviews` | The review of one day | One for each person and day |
| `dsa_problems` | A coding problem you tried | |
| `skills` | A skill with level and target | Levels go from 1 to 5 |
| `skill_evidence` | Proof for a skill | Stays when its project is deleted |
| `skill_level_changes` | One move up or down | Used for reports |
| `projects` | A project | The deadline can't be before the start |
| `project_tasks` | A card on the board | A finished task always has a finish time |
| `project_milestones` | A big step in a project | |
| `job_applications` | An application | |
| `application_events` | The first time an application reached a stage | Used for "how many reached an interview" |
| `interviews` | An interview round | |
| `notification_reads` | A reminder you have read | Reminders themselves are not saved |
| `conversations` | A chat with the assistant | |
| `assistant_messages` | A question or an answer | Also keeps which data was read |
| `assistant_suggestions` | A suggested goal or project | Nothing is added until you accept |
| `assistant_runs` | One question to OpenAI | Tokens, time and status, for the limits. No text |

Weekly reports have no table. They are worked out from the data each time, so they can't go out of date.

## Rules for every table

- **IDs are UUIDs,** so nobody can guess the next one.
- **Times are saved in UTC,** and shown in your timezone.
- **Deleting a person deletes everything they own** (`ON DELETE CASCADE`).
- **The database checks the data too,** for example that priority is 1 to 3. A bug in the code can't save nonsense.
- **Row level security is on.** Only the owner of the tables, which is the backend, can read them.
