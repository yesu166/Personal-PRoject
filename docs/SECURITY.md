# Security and trust boundaries

This MCP server runs locally with the permissions of the user launching it.

## Current guarantees

- It reads only from the explicitly selected Godot project root.
- It does not run shell commands or execute GDScript.
- It does not write or delete project files.
- It skips common generated and version-control directories when listing.
- File reads are UTF-8 text only and have a configurable character cap.

## Important limitations

- A local process with the same user privileges can still access other resources; MCP is not a sandbox.
- Project files can contain secrets. Do not point the server at directories you do not trust.
- Symlinks resolving outside the project root are rejected for requested paths.

## Before adding write-capable tools

Every future mutation tool should:
1. Accept a narrow, typed operation rather than arbitrary code.
2. Validate the target path is inside the selected project root.
3. Validate the scene/resource format before writing.
4. Create a backup or use Godot's undo history.
5. Return a clear diff or preview before applying destructive changes.
6. Be covered by tests for traversal, symlink, malformed-input, and rollback cases.
