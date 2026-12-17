"""Claude로 부를 때 쓰는 변환 (실제 호출 없음)."""

from src.agent import llm


def test_json_schema_matches_short_shape():
    got = llm.json_schema({"a": "설명", "b": [{"c": ("x", "y")}], "d": bool})
    assert got["type"] == "object" and got["additionalProperties"] is False and got["required"] == ["a", "b", "d"]
    assert got["properties"]["a"] == {"type": "string", "description": "설명"}
    item = got["properties"]["b"]["items"]
    assert item["properties"]["c"] == {"type": "string", "enum": ["x", "y"]} and item["additionalProperties"] is False
    assert got["properties"]["d"] == {"type": "boolean"}


def test_claude_part_converts_photo_pdf_and_drops_office():
    assert llm._claude_part({"text": "파일 1"}) == {"type": "text", "text": "파일 1"}
    photo = llm._claude_part(llm.image_part(b"jpg", "image/jpeg"))
    assert photo["type"] == "image" and photo["source"]["media_type"] == "image/jpeg"
    assert llm._claude_part(llm.image_part(b"pdf", "application/pdf"))["type"] == "document"
    docx = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    assert llm._claude_part(llm.image_part(b"doc", docx)) is None


def test_only_page_and_catalog_tasks_use_claude(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test")
    for name in ("design", "design_fresh", "copy", "catalog", "catalog_fresh", "wearing_check"):
        assert llm._claude_on(name)
    for name in ("read_files", "summary", "match", "review", "inquiry_draft", "shops"):
        assert not llm._claude_on(name)
    monkeypatch.setenv("ANTHROPIC_API_KEY", "")
    assert not llm._claude_on("design")
