# Backend Guide

This is a guide for backend-specific tasks like database migrations and tests.

---

## 1. Database Changes (Migrations)


If you add a new field or table to [entities.py](file:///home/user/coding/full-stack-fastapi-template/backend/app/models/entities.py), you must tell the database to update its tables.

1. **Create the update plan** (run this in the `backend` folder):
   ```bash
   uv run alembic revision --autogenerate -m "description of change"
   ```
2. **Apply the update plan** to the database:
   ```bash
   uv run alembic upgrade head
   ```

_(If you do not want to use migrations at all, you can uncomment `SQLModel.metadata.create_all(engine)` in [initial_data.py](file:///home/user/coding/full-stack-fastapi-template/backend/app/initial_data.py) so tables are created automatically)._

---

## 2. How to Run Tests

Tests make sure your code works and you didn't break anything.

- **Run tests locally using the Docker database**:
  ```bash
  bash scripts/test.sh
  ```
- **Run pytest directly** (requires database to be already running):
  ```bash
  uv run pytest
  ```

---

## 3. Architecture Checks

The backend Controller-Service-Repository boundaries are enforced by a stdlib-only checker:

```bash
uv run python scripts/check_arch.py
```

It fails when routes import repositories/ORM modules, routes touch the database
session directly, or a layer imports something above it.

