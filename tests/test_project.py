from pathlib import Path

import pytest

from personal_godot_mcp.project import (
    ProjectError,
    read_project_metadata,
    resolve_project_root,
)


def test_resolve_project_root(tmp_path: Path) -> None:
    (tmp_path / "project.godot").write_text(
        '[application]\nconfig/name="Little Lights"\nconfig/features=["4.4", "GL Compatibility"]\n',
        encoding="utf-8",
    )

    assert resolve_project_root(str(tmp_path)) == tmp_path.resolve()


def test_requires_project_godot(tmp_path: Path) -> None:
    with pytest.raises(ProjectError, match="No project.godot"):
        resolve_project_root(str(tmp_path))


def test_reads_project_metadata(tmp_path: Path) -> None:
    (tmp_path / "project.godot").write_text(
        '[application]\nconfig/name="Little Lights"\nconfig/features=["4.4", "GL Compatibility"]\n'
        '[rendering]\nrenderer/rendering_method="gl_compatibility"\n',
        encoding="utf-8",
    )

    metadata = read_project_metadata(tmp_path)
    assert metadata["name"] == "Little Lights"
    assert metadata["features"] == ["4.4", "GL Compatibility"]
    assert metadata["renderer"] == "gl_compatibility"
