# Phase 4: skills, projects and job applications

Phase 3 tracked your days. This phase tracks what those days add up to: what you can do, what you built and where you applied.

## The new ideas, in one line each

| Idea | What it does |
|---|---|
| dnd-kit | Lets you drag a card and tells the code where it was dropped |
| Optimistic update | Shows a change right away, before the server has answered |
| Foreign key | A database rule: a task must belong to a project that exists |
| Derived value | A number worked out when needed, instead of saved. Example: project progress |
| Dynamic route | One page file for many addresses. `app/projects/[id]` serves every project |

## Why you can't just set a skill to Advanced

Anyone can write "Python: expert" on a resume. An interviewer will ask for proof, so the app asks first.

| Evidence | Highest level it supports |
|---|---|
| Completed an exercise | 2, Learning |
| Implemented a feature | 3, Intermediate |
| Debugged something on my own | 4, Proficient |
| Built an independent project | 4, Proficient |
| Solved a real-world problem | 5, Advanced |

Evidence never moves the level by itself. It unlocks the level, and you decide if you're there.

The rule is in the **backend** (`app/services/skills.py`). The locked buttons on the page are only there to help. Someone could skip the page and call the API, and they would still be refused.

## What happens when you drag a card

1. `components/shared/board.tsx`: you drop the card on **Completed**. It stays there straight away.
2. `PATCH /api/projects/{id}/tasks/{task_id}`: the browser sends `{"status": "done"}`.
3. `app/services/projects.py`: checks that the project is yours, saves the status and notes when it was finished.
4. **If it worked**, the page loads the fresh data, and the progress bar moves.
5. **If it failed**, the card goes back to its old column and you see a message.

Step 5 is the important one. A card that looks saved but isn't is worse than a slow one.

The task board and the job board share this one component. It only needs to know the column names and how to draw a card.

## Why progress isn't saved

A project with 3 of 8 tasks finished is 38% done. The app counts the tasks each time you look.

If the number were saved, every place that adds, finishes or deletes a task would have to update it too. Forget one and the bar is wrong for ever.

## Why some percentages are missing

Say you send 1 application and get 1 interview. That's a 100% interview rate, and it means nothing.

The app shows these percentages only after you've sent **5** applications. Even then, treat them as a hint.

## Try it yourself

1. **Unlock a level.** Add a skill, then add evidence of the type "Completed an exercise". Which levels are open now?
2. **Break the network.** Open the task board and stop the app with `Ctrl+C`. Drag a card. Where does it end up? Start the app again after.
3. **Change the limit.** In `backend/app/services/applications.py`, change `SENT_NEEDED_FOR_RATES` from `5` to `1`. Run `.venv/bin/python -m pytest tests/test_applications.py` inside `backend/`. Which test fails, and what is it protecting? Put it back after.
4. **Change the reminder.** In `frontend/lib/skills.ts`, change `STALE_DAYS` from `14` to `30`. Run `npm test` inside `frontend/`, see what fails, then put it back.

## Questions an interviewer might ask

**Why are the interviews in their own table, not in a text field on the application?**
One application can have many interviews. With a table you can ask "what's coming up this week?" across all companies.

**How do you stop one user from opening another user's project?**
Every query looks for the ID **and** the owner. If they don't match, the answer is 404, the same as for a project that doesn't exist. That way the app doesn't even confirm that the ID is real.

**What is an optimistic update, and what can go wrong?**
You show the result before the server confirms it. If the request fails, you must undo it and say so. There is a browser test for exactly that.

**How can someone use the board without a mouse?**
Each card has a menu with "Move to". It works with a keyboard and a screen reader, and it's easier on a phone too.

**Why do you accept only links that start with http or https?**
A link can also start with `javascript:`, which runs code when clicked. Both the form and the backend refuse those.

**What if the application goes back a step?**
Then the later steps didn't really happen, so they are removed from the history. Otherwise a card dropped in the wrong column would count as an offer in your statistics.
