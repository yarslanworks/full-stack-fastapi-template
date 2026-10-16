# Full Stack FastAPI Template (Offline & Air-Gapped)

Full stack web application (FastAPI backend + React/Vite frontend).

Development runs locally on your host. Docker is used only for the database
(infrastructure) and production deployment.

## Prerequisites

- Docker
- Python 3.13.12 + [uv](https://docs.astral.sh/uv/)
- Node.js 22 + pnpm (`npm install -g pnpm` or `corepack enable`)

## Development

Run each part separately, one by one:

**1. Database** (from `infrastructure/postgres/`):
```bash
docker compose up -d
```

**2. Backend** (from `backend/`):
```bash
bash scripts/dev.sh
```

**3. Frontend** (from `frontend/`):
```bash
pnpm install
pnpm run dev
```

- Frontend: http://localhost:5173
- Backend API docs: http://localhost:8000/docs
- Adminer: http://localhost:8080 (System: `PostgreSQL`, Server: `localhost`, DB/User: `app`/`postgres`, Password: `changethis`)

## Production

Each service and the database are handled separately:

- `infrastructure/postgres/compose.yml` — database stack
- `backend/deploy/compose.yml` — backend stack
- `frontend/deploy/compose.yml` — frontend (static `dist/` via nginx)

Machine addresses are configured in each stack's `.env`:
- `backend/deploy/.env` — `POSTGRES_SERVER` (address of the machine running Postgres)
- `frontend/deploy/.env` — `BACKEND_HOST` (address of the machine running the backend)

Build the backend images (from `backend/`; the builder image only when
dependencies change):
```bash
docker build --network host -t backend-build:${TAG:-1.0.0} -f Dockerfile.build .
docker build -t backend:${TAG:-1.0.0} .
```

Run the backend (from `backend/deploy/`):
```bash
TAG=1.0.0 docker compose up -d
```
The backend container applies migrations and seed data automatically before starting.

Build the frontend dist into `frontend/dist` (from `frontend/`), then move
it into the deploy folder (from the project root):
```bash
docker build -o dist .
rm -rf frontend/deploy/dist
cp -r frontend/dist frontend/deploy/dist
chmod 755 frontend/deploy/dist
docker compose -f frontend/deploy/compose.yml up -d
```
The `chmod` is required: `docker build -o` creates the folder with 0700
permissions, which the nginx worker process cannot read.
To deploy a new frontend build, repeat these steps — nginx serves the new
files immediately.

## Client SDK

After changing backend routes, regenerate the TypeScript client (from `frontend/`):
```bash
bash scripts/generate-client.sh
```

## IDE Support

1. Run the backend once (`cd backend && bash scripts/dev.sh`) to create `backend/.venv`.
2. Select `backend/.venv/bin/python` as the workspace interpreter in VS Code.
