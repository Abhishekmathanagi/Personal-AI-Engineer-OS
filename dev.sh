#!/usr/bin/env bash
# Starts the database, backend and frontend together. Press Ctrl+C to stop the last two.
set -euo pipefail
cd "$(dirname "$0")"

[ -f .env ] || cp .env.example .env
if [ ! -d backend/.venv ]; then
  python3.12 -m venv backend/.venv
  backend/.venv/bin/pip install -q -r backend/requirements-dev.txt
fi
[ -d frontend/node_modules ] || (cd frontend && npm install)

backend/scripts/db.sh start
(cd backend && .venv/bin/alembic upgrade head)

pids=()
stop() { kill "${pids[@]}" 2>/dev/null || true; }
trap stop EXIT
trap 'exit 0' INT TERM

(cd backend && exec .venv/bin/uvicorn app.main:app --port 8000 --reload --reload-dir app) &
pids+=($!)
(cd frontend && exec node_modules/.bin/next dev --port 3000) &
pids+=($!)
wait
