"""파일 읽기 종류 확장: 마크다운·웹 문서·도면·3D 파일에서 글을 뽑는지 봅니다."""

import struct

import pytest

from src.agent import files


def test_stl_box():
    tri = struct.pack("<9f", 0, 0, 0, 140, 0, 0, 0, 48, 20)
    kind, text, raw = files.read("f.stl", b"\0" * 80 + struct.pack("<I", 1) + struct.pack("<3f", 0, 0, 1) + tri + b"\0\0")
    assert kind == "doc" and raw is None and "140.0 x 세로 Y 48.0 x 깊이 Z 20.0" in text and "확인 필요" in text


def test_dxf_text_and_dim():
    _, text, _ = files.read("a.dxf", b"0\nTEXT\n1\nTEMPLE 145\n0\nDIMENSION\n42\n51.5\n0\nEOF\n")
    assert "TEMPLE 145" in text and "치수 51.5" in text


def test_html_and_markdown():
    assert "안녕" in files.read("a.html", "<script>x</script><p>안녕</p>".encode())[1] and "x" not in files.read("a.html", b"<script>x</script>")[1]
    assert files.read("a.md", "# 제목".encode())[1] == "# 제목"


def test_unsupported_cad_message():
    with pytest.raises(files.FileError, match="DXF"):
        files.read("a.dwg", b"x")
