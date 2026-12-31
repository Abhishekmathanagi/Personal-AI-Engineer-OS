# API

The backend has 77 endpoints. With the app running, http://localhost:8000/docs shows every field, and lets you read the exact shape of each request and answer. This page is the overview.

## The basics

- **Login:** every request needs the token from Supabase, except the health check.

  ```text
  Authorization: Bearer <token>
  ```

- **Your data only:** the user comes from the token. There is no user ID in any address.
- **Dates** look like `2026-03-11`. **Times** are ISO 8601 with a timezone, such as `2026-03-11T09:00:00+05:30`.
- **Changing something:** `PATCH` changes only the fields you send. Unknown fields are refused.
- **Pages:** long lists take `limit` (up to 200) and `offset`.

## Example

```bash
curl -X POST http://localhost:8000/api/goals \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title": "Read the RAG chapter", "category": "learning", "due_date": "2026-03-11"}'
```

## Errors

Every error has a message that can be shown to a person:

```json
{ "detail": "That project doesn't exist." }
```

| Code | Meaning |
|---|---|
| 400 | The request breaks a rule, such as a higher level without evidence |
| 401 | No valid login. Sign in again |
| 404 | It doesn't exist, or it isn't yours |
| 409 | It doesn't fit with what is saved, such as a second running timer |
| 422 | Something in the request is wrong. `detail` lists each field |
| 429 | You reached the question limit of the assistant |
| 503 | The database, Supabase or OpenAI isn't responding |

## Endpoints

### Account and health

| Endpoint | What it does |
|---|---|
| `GET /api/health` | Is the backend and its database working? The only one without a login |
| `GET /api/me` | Your profile. Created on the first visit |
| `DELETE /api/me` | Delete all your data |
| `PATCH /api/me` | Change name, timezone, study target or reminders |
| `GET /api/me/export` | Everything you saved, as one JSON file |

### Subjects and topics

| Endpoint | What it does |
|---|---|
| `GET /api/subjects` | Your subjects with their topics |
| `POST /api/subjects` | Add a subject |
| `PATCH /api/subjects/{subject_id}` | Rename subject |
| `DELETE /api/subjects/{subject_id}` | Delete subject |
| `POST /api/subjects/{subject_id}/topics` | Add a topic |
| `PATCH /api/topics/{topic_id}` | Rename topic |
| `DELETE /api/topics/{topic_id}` | Delete topic |

### Goals and reviews

| Endpoint | What it does |
|---|---|
| `GET /api/goals` | Filter with `view` (today, upcoming, overdue, completed) or `start` and `end` |
| `POST /api/goals` | Add a goal |
| `GET /api/goals/{goal_id}` | Read one goal |
| `PATCH /api/goals/{goal_id}` | Update goal |
| `DELETE /api/goals/{goal_id}` | Delete goal |
| `GET /api/reviews` | List reviews |
| `PUT /api/reviews/{review_date}` | Save the review of one day |

### Study

| Endpoint | What it does |
|---|---|
| `GET /api/study/timer` | The running timer, or nothing |
| `POST /api/study/timer` | Start |
| `DELETE /api/study/timer` | Discard |
| `POST /api/study/timer/pause` | Pause |
| `POST /api/study/timer/resume` | Resume |
| `POST /api/study/timer/finish` | Stop, and save the session |
| `GET /api/study/sessions` | Filter by subject, dates and search text |
| `POST /api/study/sessions` | Add a session |
| `PATCH /api/study/sessions/{session_id}` | Update session |
| `DELETE /api/study/sessions/{session_id}` | Delete session |
| `GET /api/study/summary` | Totals for each day, for up to 366 days |

### Skills

| Endpoint | What it does |
|---|---|
| `GET /api/skills` | List skills |
| `POST /api/skills` | Add a skill |
| `GET /api/skills/{skill_id}` | Read one skill |
| `PATCH /api/skills/{skill_id}` | Change it. A higher level needs evidence |
| `DELETE /api/skills/{skill_id}` | Delete skill |
| `POST /api/skills/{skill_id}/evidence` | Add evidence |
| `DELETE /api/skills/{skill_id}/evidence/{evidence_id}` | Delete evidence |

### Projects

| Endpoint | What it does |
|---|---|
| `GET /api/projects` | List projects |
| `POST /api/projects` | Add a project |
| `GET /api/projects/stats` | Active, completed, late and average time |
| `GET /api/projects/{project_id}` | Read one project |
| `PATCH /api/projects/{project_id}` | Update project |
| `DELETE /api/projects/{project_id}` | Delete project |
| `POST /api/projects/{project_id}/tasks` | Add task |
| `PATCH /api/projects/{project_id}/tasks/{task_id}` | Update task |
| `DELETE /api/projects/{project_id}/tasks/{task_id}` | Delete task |
| `POST /api/projects/{project_id}/milestones` | Add milestone |
| `PATCH /api/projects/{project_id}/milestones/{milestone_id}` | Update milestone |
| `DELETE /api/projects/{project_id}/milestones/{milestone_id}` | Delete milestone |

### Job applications

| Endpoint | What it does |
|---|---|
| `GET /api/applications` | Filter by status, work mode and search text |
| `POST /api/applications` | Add an application |
| `GET /api/applications/stats` | How many reached each stage, and results for each resume version |
| `GET /api/applications/agenda` | Coming interviews and follow-ups |
| `GET /api/applications/{application_id}` | Read one application |
| `PATCH /api/applications/{application_id}` | Update application |
| `DELETE /api/applications/{application_id}` | Delete application |
| `POST /api/applications/{application_id}/interviews` | Add interview |
| `PATCH /api/applications/{application_id}/interviews/{interview_id}` | Update interview |
| `DELETE /api/applications/{application_id}/interviews/{interview_id}` | Delete interview |

### Coding problems

| Endpoint | What it does |
|---|---|
| `GET /api/problems` | Filter by topic, difficulty, solved and search text |
| `POST /api/problems` | Add a problem |
| `PATCH /api/problems/{problem_id}` | Update problem |
| `DELETE /api/problems/{problem_id}` | Delete problem |

### Dashboard, reports and search

| Endpoint | What it does |
|---|---|
| `GET /api/dashboard` | Everything the dashboard shows |
| `GET /api/analytics` | Any period, next to the period before |
| `GET /api/reports/weekly` | One week, Monday to Sunday |
| `GET /api/search` | Search all your work |
| `GET /api/notifications` | What is due or late |
| `POST /api/notifications/read` | Mark as read |

### AI assistant

| Endpoint | What it does |
|---|---|
| `GET /api/assistant` | Is a key set, and how many questions are left? |
| `POST /api/assistant/chat` | Ask. The answer comes in pieces, see below |
| `GET /api/assistant/conversations` | List conversations |
| `GET /api/assistant/conversations/{conversation_id}` | Read one conversation |
| `PATCH /api/assistant/conversations/{conversation_id}` | Rename conversation |
| `DELETE /api/assistant/conversations/{conversation_id}` | Delete conversation |
| `POST /api/assistant/suggestions/{suggestion_id}/accept` | Add the suggested goal or project |
| `POST /api/assistant/suggestions/{suggestion_id}/dismiss` | Say no to it |

## How an answer from the assistant arrives

`POST /api/assistant/chat` sends one JSON object on each line, while the model is still writing:

```text
{"type": "reading", "source": "today"}
{"type": "text", "text": "You have two "}
{"type": "text", "text": "goals left."}
{"type": "done", "conversation_id": "..."}
```

If something goes wrong halfway, the last line is `{"type": "error", "detail": "..."}` and nothing is saved.
