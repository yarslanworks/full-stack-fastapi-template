#!/usr/bin/env python
"""Odak backend task runner.

Mirrors the core-service `odak` task runner so backend workflows stay the
same across the monorepo:

    uv run odak dev
    uv run odak init
    uv run odak lint
"""

from __future__ import annotations

import os
import subprocess
import sys

TASKS: dict[str, list[str] | None] = {
    "lint": ["ruff", "check", "."],
    "lint-fix": ["ruff", "check", ".", "--fix"],
    "format": ["ruff", "format", "."],
    "type-check": ["ty", "check", "app"],
    "check": None,  # Special case: lint, format check and type-check
    "revision": ["alembic", "revision", "--autogenerate"],
    "upgrade": ["alembic", "upgrade", "head"],
    "downgrade": ["alembic", "downgrade", "-1"],
    "seed": [sys.executable, "-m", "app.initial_data"],
    "init": None,  # Special case: wait for DB, migrate, seed
    "test": [sys.executable, "-m", "pytest", "tests"],
    "dev": [
        sys.executable,
        "-m",
        "uvicorn",
        "app.main:app",
        "--host",
        "0.0.0.0",
        "--reload",
        "--log-level",
        "info",
    ],
    "start": [
        sys.executable,
        "-m",
        "uvicorn",
        "app.main:app",
        "--host",
        "0.0.0.0",
        "--workers",
        "4",
        "--log-level",
        "info",
        "--proxy-headers",
        "--forwarded-allow-ips=*",
    ],
}


def run(command: list[str]) -> int:
    return subprocess.run(command, check=False).returncode


def main() -> None:
    if len(sys.argv) < 2 or sys.argv[1] not in TASKS:
        sys.stderr.write(
            f"Usage: {os.path.basename(sys.argv[0])} <task_name> [args...]\n"
        )
        sys.stderr.write(f"Available tasks: {', '.join(TASKS)}\n")
        sys.exit(1)

    task_name = sys.argv[1]
    extra = sys.argv[2:]

    if task_name == "check":
        commands = [
            ["ruff", "check", "."],
            ["ruff", "format", "--check", "."],
            ["ty", "check", "app"],
        ]
        for command in commands:
            code = run(command)
            if code != 0:
                sys.exit(code)
        return

    if task_name == "init":
        commands = [
            [sys.executable, "app/backend_pre_start.py"],
            ["alembic", "upgrade", "head"],
            [sys.executable, "-m", "app.initial_data"],
        ]
        for command in commands:
            code = run(command)
            if code != 0:
                sys.exit(code)
        return

    command = (TASKS[task_name] or []) + extra
    sys.exit(run(command))


if __name__ == "__main__":
    main()
