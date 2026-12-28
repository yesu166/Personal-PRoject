"""Safe Godot project discovery and metadata helpers."""

from __future__ import annotations

import configparser
from pathlib import Path
from typing import Any


class ProjectError(ValueError):
    """Raised when a Godot project path is invalid or unsafe."""


def resolve_project_root(raw_path: str) -> Path:
    """Resolve and validate a project root containing project.godot."""
    path = Path(raw_path).expanduser().resolve(strict=True)

    if not path.is_dir():
        raise ProjectError(f"Project path is not a directory: {path}")

    marker = path / "project.godot"
    if not marker.is_file():
        raise ProjectError(f"No project.godot found in: {path}")

    return path


def read_project_metadata(project_root: Path) -> dict[str, Any]:
    """Read basic metadata from project.godot without executing project code."""
    marker = (project_root / "project.godot").resolve(strict=True)

    try:
        marker.relative_to(project_root.resolve(strict=True))
    except ValueError as exc:
        raise ProjectError("project.godot resolves outside the selected project root") from exc

    parser = configparser.ConfigParser(interpolation=None, strict=False)
    try:
        parser.read(marker, encoding="utf-8")
    except (OSError, UnicodeError, configparser.Error) as exc:
        raise ProjectError(f"Unable to read project.godot: {exc}") from exc

    application = parser["application"] if parser.has_section("application") else {}
    rendering = parser["rendering"] if parser.has_section("rendering") else {}

    return {
        "project_root": str(project_root),
        "project_file": str(marker),
        "name": application.get("config/name", project_root.name),
        "features": _parse_feature_list(application.get("config/features", "[]")),
        "renderer": rendering.get("renderer/rendering_method", "unspecified"),
        "default_canvas_item_texture_filter": rendering.get(
            "textures/default_filters", "unspecified"
        ),
    }


def _parse_feature_list(value: str) -> list[str]:
    """Parse Godot's simple bracketed feature-list representation."""
    stripped = value.strip()
    if not (stripped.startswith("[") and stripped.endswith("]")):
        return []
    inner = stripped[1:-1].strip()
    if not inner:
        return []
    return [part.strip().strip('"').strip("'") for part in inner.split(",") if part.strip()]
