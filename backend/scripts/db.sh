#!/usr/bin/env bash
# Runs a PostgreSQL server just for this project, on port 5433.
# Usage: scripts/db.sh start | stop | status
set -euo pipefail

BACKEND_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DATA_DIR="$BACKEND_DIR/.postgres"
PORT=5433
DB_USER=career_os
DB_PASSWORD=career_os_dev # local only: the server accepts connections from this computer only

if [ -z "${PG_BIN:-}" ]; then
  for dir in /Library/PostgreSQL/*/bin /opt/homebrew/opt/postgresql*/bin /usr/lib/postgresql/*/bin; do
    if [ -x "$dir/initdb" ]; then PG_BIN="$dir"; fi
  done
fi
if [ -z "${PG_BIN:-}" ]; then
  echo "PostgreSQL was not found. Install it, or set PG_BIN to the folder containing initdb." >&2
  exit 1
fi

is_running() { "$PG_BIN/pg_ctl" -D "$DATA_DIR" status >/dev/null 2>&1; }

start() {
  if [ ! -f "$DATA_DIR/PG_VERSION" ]; then
    echo "Creating the database in backend/.postgres ..."
    "$PG_BIN/initdb" -D "$DATA_DIR" -U "$DB_USER" --auth=scram-sha-256 \
      --encoding=UTF8 --locale=C --pwfile=<(echo "$DB_PASSWORD") >/dev/null
    # Sockets are off, so the only way in is localhost with the password.
    printf "port = %s\nlisten_addresses = 'localhost'\nunix_socket_directories = ''\n" "$PORT" \
      >>"$DATA_DIR/postgresql.conf"
  fi
  if ! is_running; then
    "$PG_BIN/pg_ctl" -D "$DATA_DIR" -l "$DATA_DIR/server.log" -w start >/dev/null
  fi
  for name in career_os career_os_test career_os_e2e; do
    if ! sql "SELECT 1 FROM pg_database WHERE datname = '$name'" | grep -q 1; then
      sql "CREATE DATABASE $name" >/dev/null
    fi
  done
  echo "PostgreSQL is running on localhost:$PORT"
}

sql() {
  PGPASSWORD="$DB_PASSWORD" "$PG_BIN/psql" -h localhost -p "$PORT" -U "$DB_USER" -d postgres -tAc "$1"
}

case "${1:-}" in
  start) start ;;
  stop)
    if is_running; then "$PG_BIN/pg_ctl" -D "$DATA_DIR" -m fast stop >/dev/null; fi
    echo "PostgreSQL is stopped"
    ;;
  status) if is_running; then echo "running on localhost:$PORT"; else echo "stopped"; fi ;;
  *) echo "Usage: scripts/db.sh start | stop | status" >&2; exit 1 ;;
esac
