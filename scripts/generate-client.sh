#!/usr/bin/env bash
set -e

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

BACKEND_DIR="$PROJECT_ROOT/backend"
FRONTEND_DIR="$PROJECT_ROOT/frontend"

# Locate a Python interpreter with the backend app installed (venv preferred)
if [ -x "$BACKEND_DIR/.venv/bin/python" ]; then
  PYTHON="$BACKEND_DIR/.venv/bin/python"
elif command -v python3 >/dev/null 2>&1; then
  PYTHON="python3"
else
  echo "Error: no Python found. Create backend/.venv or install python3." >&2
  exit 1
fi

echo "Regenerating frontend TypeScript client SDK..."

# Export OpenAPI spec from backend
(
  cd "$BACKEND_DIR"
  "$PYTHON" -c "import app.main; import json; print(json.dumps(app.main.app.openapi()))" \
    > "$FRONTEND_DIR/openapi.json"
)

# Generate TypeScript client SDK (openapi.json was already exported locally above)
(
  cd "$FRONTEND_DIR"
  pnpm exec openapi-ts
)

# Lint the generated code
(
  cd "$FRONTEND_DIR"
  pnpm run lint:fix
)

echo "Done! Client SDK successfully regenerated."
