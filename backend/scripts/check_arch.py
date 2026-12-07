"""Static architecture checker for the backend Controller-Service-Repository layout.

Enforces the contracts documented in .agents/skills/backend-architecture:

1. Routes must not import repositories or the ORM directly, and must not touch
   the session (the service layer owns database work).
2. Services must not import the API layer.
3. Repositories must not import the API or service layers.
4. Models must not import the API, service, repository, or core layers.
5. Core must not import the API, service, repository, or model layers.

The checker only uses the Python standard library, so it can run without the
project virtualenv.
"""

from __future__ import annotations

import ast
import sys
from pathlib import Path

APP_DIR = Path(__file__).resolve().parents[1] / "app"

# Import prefixes that each layer is not allowed to depend on.
FORBIDDEN_IMPORTS: dict[str, tuple[str, ...]] = {
    "api/routes/": ("app.repositories", "sqlalchemy", "sqlmodel"),
    "services/": ("app.api",),
    "repositories/": ("app.api", "app.services"),
    "models/": ("app.api", "app.services", "app.repositories", "app.core"),
    "core/": ("app.api", "app.services", "app.repositories", "app.models"),
}

# Session methods that belong in repositories, not in route handlers.
SESSION_METHODS = {
    "add",
    "add_all",
    "commit",
    "delete",
    "exec",
    "execute",
    "flush",
    "get",
    "merge",
    "refresh",
    "rollback",
    "scalar",
    "scalars",
}
SESSION_NAMES = {"session", "db"}


def _imported_modules(tree: ast.AST) -> list[tuple[int, str]]:
    imports: list[tuple[int, str]] = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                imports.append((node.lineno, alias.name))
        elif isinstance(node, ast.ImportFrom) and node.module:
            imports.append((node.lineno, node.module))
    return imports


def _matches_prefix(module: str, prefix: str) -> bool:
    return module == prefix or module.startswith(f"{prefix}.")


def _session_calls(tree: ast.AST) -> list[tuple[int, str, str]]:
    calls: list[tuple[int, str, str]] = []
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call) or not isinstance(node.func, ast.Attribute):
            continue
        receiver = node.func.value
        if not isinstance(receiver, ast.Name) or receiver.id not in SESSION_NAMES:
            continue
        if node.func.attr in SESSION_METHODS:
            calls.append((node.lineno, receiver.id, node.func.attr))
    return calls


def _layer_for(rel: str) -> str | None:
    for layer in FORBIDDEN_IMPORTS:
        if rel.startswith(layer):
            return layer
    return None


def check_architecture() -> list[str]:
    violations: list[str] = []

    for path in sorted(APP_DIR.rglob("*.py")):
        rel = path.relative_to(APP_DIR).as_posix()
        layer = _layer_for(rel)
        if layer is None:
            continue

        source = path.read_text(encoding="utf-8")
        tree = ast.parse(source, filename=rel)

        for line, module in _imported_modules(tree):
            for forbidden in FORBIDDEN_IMPORTS[layer]:
                if _matches_prefix(module, forbidden):
                    violations.append(
                        f"{rel}:{line}: {layer.rstrip('/')} layer must not import '{module}'"
                    )

        if layer == "api/routes/":
            for line, receiver, method in _session_calls(tree):
                violations.append(
                    f"{rel}:{line}: route must not call '{receiver}.{method}()'; move it into a service"
                )

    return violations


def main() -> None:
    violations = check_architecture()
    if violations:
        for violation in violations:
            sys.stderr.write(f"ARCH VIOLATION: {violation}\n")
        sys.exit(1)
    sys.stdout.write("Architecture checks passed!\n")


if __name__ == "__main__":
    main()
