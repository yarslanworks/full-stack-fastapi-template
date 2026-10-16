#!/usr/bin/env bash
set -e

# ==========================================================
# dev.sh — Start the full local development environment.
#
# Starts Postgres + Adminer in Docker, syncs backend deps,
# runs migrations/seed, installs frontend deps, then runs
# the backend and frontend dev servers in the foreground.
#
# Prerequisites: Docker, Python 3.13.12 + uv, Node 22 + pnpm
# ==========================================================

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# Locate uv binary
if command -v uv &> /dev/null; then
  UV_CMD="uv"
else
  LOCAL_UV="$PROJECT_ROOT/backend/bin/uv"
  if [ -f "$LOCAL_UV" ]; then
    UV_CMD="$LOCAL_UV"
  else
    echo "Error: uv is not installed and local copy not found at $LOCAL_UV" >&2
    exit 1
  fi
fi

# 1. Start database in Docker
echo "Starting Postgres and Adminer in Docker..."
docker compose -f "$PROJECT_ROOT/infrastructure/postgres/compose.yml" --project-directory "$PROJECT_ROOT/infrastructure/postgres" up -d

# 2. Setup backend locally
echo "Syncing backend dependencies..."
cd "$PROJECT_ROOT/backend"
$UV_CMD sync

echo "Running backend migrations..."
$UV_CMD run bash scripts/prestart.sh

# 3. Setup frontend locally
echo "Installing frontend dependencies..."
cd "$PROJECT_ROOT/frontend"
pnpm install

# 4. Start local development servers
echo "Starting local development servers..."

cleanup() {
  echo ""
  echo "Shutting down local servers and Docker containers..."
  local pids
  pids=$(jobs -p)
  if [ -n "$pids" ]; then
    kill $pids 2>/dev/null || true
    wait $pids 2>/dev/null || true
  fi
  docker compose -f "$PROJECT_ROOT/infrastructure/postgres/compose.yml" --project-directory "$PROJECT_ROOT/infrastructure/postgres" stop db adminer 2>/dev/null || true
}

trap cleanup INT TERM EXIT

# Start backend dev server in background
cd "$PROJECT_ROOT/backend"
$UV_CMD run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 &

# Start frontend dev server in background
cd "$PROJECT_ROOT/frontend"
pnpm run dev --host &

wait -n
