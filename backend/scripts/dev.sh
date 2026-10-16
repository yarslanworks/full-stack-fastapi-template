#!/usr/bin/env bash
set -e

# Backend dev script — run from the backend/ folder:
#   bash scripts/dev.sh
#
# Syncs dependencies and starts the backend dev server.
#
# NOTE: the database is NOT started here. Start it first from
# infrastructure/postgres/ (docker compose up -d).
#
# NOTE: migrations are NOT applied here. Run them explicitly when the
# schema changes:  uv run bash scripts/prestart.sh

BACKEND_DIR="$(cd "$(dirname "$0")/.." && pwd)"

# Load backend .env
if [ -f "$BACKEND_DIR/.env" ]; then
  set -a
  source "$BACKEND_DIR/.env"
  set +a
fi

# Locate uv binary
if command -v uv &> /dev/null; then
  UV_CMD="uv"
else
  LOCAL_UV="$BACKEND_DIR/bin/uv"
  if [ -f "$LOCAL_UV" ]; then
    UV_CMD="$LOCAL_UV"
  else
    echo "Error: uv is not installed and local copy not found at $LOCAL_UV" >&2
    exit 1
  fi
fi

# 1. Sync dependencies
echo "Syncing backend dependencies..."
cd "$BACKEND_DIR"
$UV_CMD sync

# 2. Start backend dev server (foreground — Ctrl+C to stop)
echo "Starting backend dev server on http://localhost:8000 ..."
$UV_CMD run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
