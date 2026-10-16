# Build command (run this from backend/):
# docker build -t backend:${TAG:-1.0.0} .

ARG TAG=1.0.0
FROM backend-build:${TAG}

LABEL org.opencontainers.image.version=${TAG}

WORKDIR /app/backend

COPY . /app/backend

ENV PYTHONUNBUFFERED=1
ENV PYTHONPATH="/app/backend"
ENV PATH="/app/.venv/bin:$PATH"

# Production entrypoint: apply migrations + seed data, then start the server
CMD ["bash", "-c", "bash scripts/prestart.sh && uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1"]