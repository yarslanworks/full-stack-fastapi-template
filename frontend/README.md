# Frontend Guide

This is a guide for frontend-specific tasks like client SDK generation, development, and configuration.

---

## 1. Getting Started

### 1.1. Install pnpm (if not already installed)
```bash
npm install -g pnpm
```

### 1.2. Install dependencies
```bash
pnpm install
```

### 1.3. Start development server
```bash
pnpm run dev
```

---

## 2. Client SDK Generation

To regenerate the frontend TypeScript API client SDK when the backend routes change (run from the project root):
```bash
bash ./scripts/generate-client.sh
```

---

## 3. Using a Remote API

If you want to use a remote API, you can set the environment variable `VITE_API_URL` to the URL of the remote API in your `frontend/.env` file:
```env
VITE_API_URL=https://api.my-domain.example.com
```

---

## 4. Code Structure

```text
frontend/
└── src/                  # Main source code
    ├── assets/           # Static assets
    ├── client/           # Generated OpenAPI client SDK
    ├── components/       # Common UI components
    ├── hooks/            # Custom React hooks
    └── routes/           # TanStack File-based routing pages
```

---

## 5. Quality Checks

```bash
pnpm run lint                 # Biome lint/format check
pnpm run lint:arch            # FSD layer/slice import boundaries
pnpm run lint:best-practices  # Zustand, file size, naming, env, API isolation, i18n
pnpm run check                # lint + architecture + best practices + production build
```

`lint:arch` enforces the downward import flow
`shared -> components -> features -> layouts -> pages -> routes -> app`.
`lint:best-practices` keeps API access in hooks, enforces the 250-line file
limit (UI primitives excluded), checks `en`/`tr` locale parity, and validates
Zustand usage.
