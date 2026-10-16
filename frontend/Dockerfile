# ---------------------------------------------------------------
# Build and extract dist to ./dist (run this from frontend/):
#   docker build -o dist .
# ---------------------------------------------------------------
ARG TAG=1.0.0

FROM frontend-build:${TAG} AS builder

WORKDIR /app/frontend

COPY . .

RUN pnpm run build

FROM scratch

COPY --from=builder /app/frontend/dist .

