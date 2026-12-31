# Roadmap

## Done

| Phase | What it added | Guide |
|---|---|---|
| 1 | App shell, theme, navigation, command palette | [Read](learning/phase-1-app-shell.md) |
| 2 | FastAPI, PostgreSQL, login | [Read](learning/phase-2-backend-and-login.md) |
| 3 | Goals, daily review, study timer, dashboard | [Read](learning/phase-3-daily-use.md) |
| 4 | Skills, projects, job applications | [Read](learning/phase-4-career-tracking.md) |
| 5 | Analytics, reports, reminders, search | [Read](learning/phase-5-insights.md) |
| 6 | AI career assistant | [Read](learning/phase-6-assistant.md) |
| 7 | Full test, accessibility, documentation, hosting files | [Read](learning/phase-7-finish.md) |

## Known limits

- **The assistant's answers haven't been graded.** The tests check the loop, limits and safety with a fake model. They don't check how good the real answers are.
- **Reminders only show inside the app.** There are no emails or phone notifications.
- **Docker files haven't been run,** and the app isn't online yet.
- **Keyboard users move cards with the menu,** because dragging needs a mouse.
- **English only.**

## Ideas for later, in this order

1. **Grade the assistant:** 20 fixed questions with a made-up account. Count invented numbers, wrong facts and followed tricks. Run it again after each change to the prompt or the model.
2. **Put it online** with [this guide](deployment.md).
3. **Run the tests on every pull request** with GitHub Actions.
4. **Let the assistant search your notes,** so it can answer "what did I learn about reranking?". This is a small RAG feature on your own data.
5. **Import coding problems** instead of typing them.
