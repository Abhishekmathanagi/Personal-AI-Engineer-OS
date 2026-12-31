# Phase 5: analytics, reports, reminders and search

Phases 3 and 4 saved what you do. This phase reads it back to you: what is improving, what is late, and what to do next.

## The new ideas, in one line each

| Idea | What it does |
|---|---|
| Aggregation | Turns many rows into one number. Example: 40 study sessions become "30h 45m" |
| Comparing periods | Shows the last 30 days next to the 30 days before, so a number means something |
| Derived notification | A reminder worked out from your data when you look, instead of saved in advance |
| Debounce | Waits until you stop typing before it searches, so "graph" is one request and not five |
| Print styles | CSS that only applies on paper. The PDF is the same page without the menus |
| Hydration | React taking over the HTML the server sent, so that buttons start to work |

## How the weekly report is made

1. `components/reports/reports-page.tsx`: you open Reports. The browser asks for `GET /api/reports/weekly`.
2. `app/services/reports.py`: finds Monday to Sunday in **your** timezone, then reads that week's study time, goals, tasks and applications.
3. `app/services/priorities.py`: picks what to do next with fixed rules, such as "interviews come first". Each suggestion says why it is there.
4. **Save as PDF** opens the browser's print window. No PDF library is needed.

No AI is involved. The same data always gives the same report, so you can check every line of it. AI comes in phase 6.

## Why reminders aren't saved

Say a reminder "Goal is due today" was saved in the morning, and you finish the goal at noon. Something now has to find that reminder and delete it.

Here the app looks at your open goals each time and works out the reminders. A finished goal has no reminder, because there is nothing left to remind you of. Only one thing is saved: which reminders you have read.

## A real bug from this phase

Opening Settings sometimes showed "Hydration failed because the server rendered HTML didn't match the client".

- The server doesn't have your data, so it sends a grey loading box.
- The top bar asks for your profile as soon as it starts.
- Sometimes the profile arrived **before** the Settings part had started. That part then drew the form straight away, while the page still had the grey box.

React compares the two, sees a difference and complains.

**The fix** is in `hooks/use-api-query.ts`. The first draw always acts as if there is no data yet, the same as the server. The data shows up right after. Every hook that loads data uses it, so one fix covers every page.

**The lesson:** it depended on timing, so opening the page again and again didn't show it. The test in `tests/unit/hydration.test.tsx` sets up the exact situation instead, and it failed every time until the fix.

## Try it yourself

1. **Find something.** Press `Cmd+K` (or `Ctrl+K`) and type part of a project, note or company name. Press Enter to open it.
2. **Make a PDF.** Open Reports, press **Save as PDF** and choose "Save as PDF" as the printer. The app may be dark, but the paper is white.
3. **Change the limit.** In `backend/app/services/analytics.py`, change `TRIED_NEEDED_FOR_ACCURACY` from `5` to `1`. Run `.venv/bin/python -m pytest tests/test_insights.py` inside `backend/`. Which test fails, and what is it protecting? Put it back after.
4. **Bring the bug back.** In `frontend/hooks/use-api-query.ts`, change `if (started) return query;` to `return query;`. Run `npm test` inside `frontend/` and read the error. Put it back after.

## Questions an interviewer might ask

**Why does the app hide accuracy until you have tried 5 problems?**
One problem solved on the first try is 100%, and it says nothing. A number that looks exact but isn't is worse than no number.

**Whose "today" do you use?**
The user's. At 1 am in India it is still yesterday in UTC, which most servers use. Each profile has a timezone, and the backend uses it for every "today" and "this week".

**How does search stay private?**
Each query filters by the signed-in user's ID, which comes from the checked token. It is never taken from the address or the form.

**Why use fixed rules for the suggestions, and not an LLM?**
They are free, instant, testable and easy to explain. Start with the simple version, then use a model where rules aren't enough.

**What is hydration, and why can it fail?**
The server sends HTML so the page shows quickly. React then takes it over in the browser, and its first draw must match. Clocks, random numbers, browser settings and data that arrived early can all make them differ.
