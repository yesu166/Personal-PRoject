"""MCP server entry point."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from mcp.server.fastmcp import FastMCP

from personal_godot_mcp.project import ProjectError, read_project_metadata, resolve_project_root

mcp = FastMCP("personal-godot-mcp")
_project_root: Path | None = None


def _require_project() -> Path:
    if _project_root is None:
        raise ProjectError("No Godot project selected. Start with --project PATH.")
    return _project_root


@mcp.tool()
def get_project_info() -> dict[str, Any]:
    """Return safe metadata from the selected Godot project's project.godot."""
    return read_project_metadata(_require_project())


@mcp.tool()
def list_project_files(relative_path: str = ".", limit: int = 200) -> dict[str, Any]:
    """List files under a directory inside the project, without reading their contents."""
    root = _require_project()
    if limit < 1 or limit > 500:
        raise ValueError("limit must be between 1 and 500")

    requested = (root / relative_path).resolve(strict=True)
    try:
        requested.relative_to(root)
    except ValueError as exc:
        raise ValueError("Requested path is outside the selected project") from exc

    if not requested.is_dir():
        raise ValueError("Requested path is not a directory")

    ignored = {".godot", ".git", ".import"}
    entries: list[dict[str, str]] = []
    for child in sorted(requested.iterdir(), key=lambda item: (not item.is_dir(), item.name.lower())):
        if child.name in ignored:
            continue
        kind = "directory" if child.is_dir() else "file"
        entries.append(
            {
                "name": child.name,
                "type": kind,
                "path": child.relative_to(root).as_posix(),
            }
        )
        if len(entries) >= limit:
            break

    return {
        "directory": requested.relative_to(root).as_posix() or ".",
        "entries": entries,
        "truncated": len(entries) >= limit,
    }


@mcp.tool()
def read_project_text_file(relative_path: str, max_chars: int = 20_000) -> dict[str, Any]:
    """Read a UTF-8 text file inside the project. Binary files are not supported."""
    root = _require_project()
    if max_chars < 1 or max_chars > 50_000:
        raise ValueError("max_chars must be between 1 and 50000")

    candidate = (root / relative_path).resolve(strict=True)
    try:
        candidate.relative_to(root)
    except ValueError as exc:
        raise ValueError("Requested file is outside the selected project") from exc

    if not candidate.is_file():
        raise ValueError("Requested path is not a file")

    try:
        content = candidate.read_text(encoding="utf-8")
    except (OSError, UnicodeError) as exc:
        raise ValueError(f"Unable to read UTF-8 text file: {exc}") from exc

    return {
        "path": candidate.relative_to(root).as_posix(),
        "content": content[:max_chars],
        "truncated": len(content) > max_chars,
        "characters": min(len(content), max_chars),
    }


def main() -> None:
    """Parse CLI options and start the stdio MCP server."""
    parser = argparse.ArgumentParser(description="Personal Godot MCP server")
    parser.add_argument("--project", required=True, help="Path to a Godot project root")
    args = parser.parse_args()

    global _project_root
    try:
        _project_root = resolve_project_root(args.project)
    except (ProjectError, OSError) as exc:
        parser.error(str(exc))

    mcp.run(transport="stdio")


if __name__ == "__main__":
    main()
