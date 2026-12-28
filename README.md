# Personal Project — Godot MCP

A from-scratch, lightweight Model Context Protocol (MCP) server for inspecting and controlling a Godot project during development.

> Status: starter scaffold. The initial version focuses on safe project discovery and editor/scene inspection. Mutating tools will be added behind explicit, narrowly scoped operations.

## Goals

- Work with Godot 4.x projects.
- Connect from OpenCode through MCP over stdio.
- Keep the server independent from Blender MCP.
- Prefer inspect/read operations before introducing scene or script mutation.
- Keep the integration small, understandable, and easy to extend.

## Planned architecture

```text
OpenCode
   │ MCP (stdio)
   ▼
personal-project-mcp (Python)
   │
   ├── project discovery and validation
   ├── safe file/project inspection
   └── local Godot editor bridge (future addon)
          │ WebSocket on localhost only
          ▼
       Godot Editor
```

## Repository layout

- `src/personal_godot_mcp/` — MCP server package.
- `tests/` — unit tests.
- `docs/` — protocol and security notes.
- `godot_addon/` — reserved for the Godot-side editor plugin.

## Requirements

- Python 3.11+
- `uv`
- Godot 4.4+ recommended (the server itself does not bundle Godot)

## Setup

```powershell
uv sync
uv run personal-godot-mcp --help
```

Run the server for a project:

```powershell
uv run personal-godot-mcp --project "D:\\path\\to\\your\\godot-project"
```

The initial scaffold exposes only safe project inspection tools. It does not execute arbitrary shell commands, evaluate GDScript, or modify project files.

## OpenCode configuration

Add a server entry to your OpenCode configuration (adjust the project path):

```json
{
  "mcp": {
    "servers": {
      "personal-godot": {
        "type": "local",
        "command": ["uv", "run", "--directory", "D:\\path\\to\\Personal-PRoject", "personal-godot-mcp", "--project", "D:\\path\\to\\your\\godot-project"]
      }
    }
  }
}
```

Check the current OpenCode MCP configuration format for your installed version before merging this example into an existing config. Preserve your Blender and other server entries.

## Development

```powershell
uv sync --all-groups
uv run pytest
uv run ruff check .
uv run mypy src
```

## Roadmap

1. Safe project discovery and project metadata.
2. Scene tree and node inspection through a Godot editor addon.
3. Runtime control, logs, screenshots, and input simulation.
4. Explicit scene/node editing with validation and undo support.
5. Profiling and export helpers.

## Security model

- Default to read-only.
- Only bind local bridge services to loopback.
- Validate project paths and restrict file reads to the selected project root.
- Never expose arbitrary command execution as an MCP tool.
- Require explicit opt-in for any future write-capable tool.

## License

MIT. See [LICENSE](LICENSE).
