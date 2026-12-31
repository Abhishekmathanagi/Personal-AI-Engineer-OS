# Phase 3: goals, study timer and dashboard

Phase 2 gave the app a memory. Now it has something worth remembering: what you plan, what you study and how each day went.

## The new ideas, in one line each

| Idea | What it does |
|---|---|
| Recharts | Draws charts from a list of numbers |
| Aggregation | The database adds rows together, for example "seconds per subject per day" |
| Partial unique index | A database rule that only applies to some rows. Here: one running timer per person |
| Query invalidation | Tells the page "this data is old, load it again" |
| React context | Lets any component open the goal form without passing it down through every page |

## How the timer survives a refresh

The browser doesn't own the clock. The **database** does.

Think of a parking ticket. Nobody stands there counting minutes. The ticket has the arrival time on it, and you work out the rest when you need it.

1. You press **Start timer**. The backend saves one row with `started_at`.
2. When the page asks, the backend works out `now - started_at - paused time`.
3. The browser takes that number and adds the seconds since the answer arrived, so the clock moves smoothly.
4. You refresh or close the laptop. Nothing is lost, because the row is still there.

Example: you start at 10:00, pause from 10:20 to 10:30, and look at 10:45. That's 45 minutes minus 10 paused, so the clock shows `00:35:00`.

## What happens when you finish a session

1. `components/study/session-dialog.tsx`: checks the form and sends it.
2. `POST /api/study/timer/finish`: the route receives it.
3. `app/services/study.py`: works out the duration and saves it.
4. `hooks/use-data-mutation.ts`: marks the loaded data as old. The history, charts and dashboard all load again, so they can't disagree.

## What "today" means

It can be 1 a.m. on Tuesday in India while it's still Monday in London. If the server used its own date, your streak could break for no reason.

So the database stores every time in **UTC**, and `app/core/clock.py` turns it into a date using the timezone in your profile.

## How the streak is counted

A day counts if you studied or finished a goal. The code is `calculate_streaks` in `backend/app/services/dashboard.py`.

- You were active Monday, Tuesday and Wednesday, and it's Thursday morning. Your streak is **3**. Today isn't over, so it doesn't count against you.
- If you do nothing on Thursday, your streak on Friday is **0**.

## Try it yourself

1. **Test the timer.** Start it, close the tab, wait a minute and open the page again. Which row in the database made that work?
2. **See the API.** Open http://localhost:8000/docs and find `/api/study/summary`. What does `days` change?
3. **Change the heatmap.** In `frontend/lib/heatmap.ts`, `LEVELS` sets how many minutes each darker shade needs. Change `60` to `30`, then run `npm test` inside `frontend/`. Which test fails, and why is that useful? Put it back after.
4. **Break the streak.** In `calculate_streaks`, replace `today - ONE_DAY` with `today`. Run `.venv/bin/python -m pytest` inside `backend/`, see what fails, then put it back.

## Questions an interviewer might ask

**Why not count the seconds in the browser?**
A refresh would reset them, and browsers slow down timers in background tabs. Saving the start time gives the right answer every time.

**What if someone presses Start in two tabs at once?**
Both requests could check "is a timer running?" before either has saved one. The partial unique index lets PostgreSQL accept only one.

**Why add up the hours in SQL instead of Python?**
The database can add thousands of rows and send back a few. Doing it in Python would mean moving every row first.

**Why does the form check for a future end time when the backend already does?**
The form gives a quick, clear message beside the field. The backend check is the real protection, because anyone can call the API without the form.

**Why does each subject keep the same colour?**
The colour comes from the subject's place in your full list, not from its rank in the chart. If DSA were orange today and green tomorrow, you would misread the chart.

**A bug found while building this**
The timer form and the pop-up form used the same field ID. Clicking the label "Subject" in the pop-up selected the field behind it. A browser test found it. An ID must be unique on the page, so the fix was React's `useId`.
