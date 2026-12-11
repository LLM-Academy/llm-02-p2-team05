import io
import zipfile

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from src.agent import files, llm, rules, tasks
from src.main import app

client = TestClient(app)
FACTS = {"무게": "14g, 렌즈 빼고", "크기": "48-21-145", "시작한 해": "2005년"}


def fake(monkeypatch, *answers):
    it = iter(answers)
    monkeypatch.setattr(llm, "ask", lambda *a, **k: next(it))


@pytest.mark.parametrize("key, raw, want", [
    ("size", "48 □ 21 - 145", "48-21-145"), ("size", "480-21-145", None), ("weight", "14g", "14"), ("weight", "900", None),
    ("colors", "black, pink, gold", ["black", "gold"]), ("shape", "heart", None), ("email", "a@b.c", None),
])
def test_clean_value(key, raw, want):
    assert rules.clean_value(key, raw) == want


@pytest.mark.parametrize("text, ok", [
    ("렌즈를 뺀 무게 14g", True), ("무게 18g", False), ("세계 1위 안경", False), ("Hypoallergenic frame", False),
    ("2005년부터", True), ("20년 전통", False), ("Made to last", True),
])
def test_bad_line(text, ok):
    assert (rules.bad_line(text, FACTS) == "") is ok


def test_mask_hides_contacts():
    out = rules.mask("연락 010-1234-5678, a@example.com, 053-123-4567, 48-21-145")
    assert "5678" not in out and "example" not in out and "4567" not in out and "48-21-145" in out


def test_read_drops_values_not_in_text(monkeypatch):
    fake(monkeypatch, {"products": [{"fields": [
        {"key": "weight", "value": "14", "quote": "무게는 14그램"}, {"key": "moq", "value": "30", "quote": "최소 30장"}]}], "brand": [], "glasses": []})
    out = tasks.read_files([("a.txt", "이 안경의 무게는  14그램입니다.".encode())], "")
    assert [f["key"] for f in out["products"][0]] == ["weight"]


def test_read_photo_values_are_not_sure(monkeypatch):
    b = io.BytesIO()
    Image.new("RGB", (40, 30)).save(b, "PNG")
    fake(monkeypatch, {"products": [{"fields": [{"key": "shape", "value": "round", "quote": "둥근 테"}]}], "brand": [],
                       "glasses": [{"file": "1", "view": "front"}, {"file": "9", "view": "front"}]})
    out = tasks.read_files([("a.png", b.getvalue())], "")
    assert out["products"][0][0]["sure"] is False
    assert out["glasses"] == [{"file": 0, "view": "front"}]


def test_docx_xlsx_and_bad_files():
    def zipped(parts):
        b = io.BytesIO()
        with zipfile.ZipFile(b, "w") as z:
            for k, v in parts.items():
                z.writestr(k, v)
        return b.getvalue()
    assert files.read("a.docx", zipped({"word/document.xml": "<w:p>무게</w:p><w:p>14 &amp; 15</w:p>"}))[1] == "무게\n14 & 15"
    x = zipped({"xl/sharedStrings.xml": "<si><t>무게</t></si>", "xl/worksheets/sheet1.xml": '<row><c t="s"><v>0</v></c><c><v>14</v></c></row>'})
    assert files.read("a.xlsx", x)[1] == "무게 | 14"
    for name in ("a.hwp", "a.exe", "a.pdf", "a.docx", "a.png"):
        with pytest.raises(files.FileError):
            files.read(name, b"broken")


def test_shops_only_from_list(monkeypatch):
    fake(monkeypatch, {"picks": [{"id": "x", "reason": "좋음"}, {"id": "a", "reason": "착용감을 봅니다"}, {"id": "a", "reason": "또"}]})
    assert [p["id"] for p in tasks.shops({}, {}, [{"id": "a"}])["picks"]] == ["a"]


def test_copy_drops_wrong_lines(monkeypatch):
    def line(t, *e):
        return {"en": t, "ko": t, "evidence": list(e)}
    fake(monkeypatch,
         {"lead": line("14 g", "무게"), "sub": line("99 g", "무게"), "points": [line("No evidence"), line("Light", "무게"), line("Odd claim", "무게")], "brand": []},
         {"problems": [{"n": "2", "why": "근거 없음"}]})
    r = tasks.copy(FACTS, {})
    assert r["copy"]["lead"]["en"] == "14 g" and r["copy"]["sub"] is None
    assert [p["en"] for p in r["copy"]["points"]] == ["Light"]
    assert len(r["dropped"]) == 3


def test_copy_without_check_is_not_passed(monkeypatch):
    line = {"en": "Light", "ko": "가벼움", "evidence": ["무게"]}

    def ask(name, *a, **k):
        if name == "check":
            raise llm.AIError("x")
        return {"lead": line, "sub": line, "points": [], "brand": []}
    monkeypatch.setattr(llm, "ask", ask)
    assert tasks.copy(FACTS, {})["checked"] is False


def test_planner_cannot_invent_numbers(monkeypatch):
    step, end = {"tool": "set_fact", "key": "lead", "value": "45", "why": ""}, {"tool": "finish", "key": "", "value": "끝", "why": ""}
    fake(monkeypatch, step, end)
    assert tasks.chat("납기를 바꿔 줘", {}, {}, {}, None)["actions"] == []
    fake(monkeypatch, step, end)
    assert tasks.chat("납기 45일로", {}, {}, {}, None)["actions"] == [{"do": "fact", "key": "lead", "value": "45"}]


def test_planner_stops(monkeypatch):
    monkeypatch.setattr(llm, "ask", lambda *a, **k: {"tool": "toggle", "key": "", "value": "big", "why": ""})
    assert len(tasks.chat("크게", {}, {}, {}, None)["actions"]) == 1


def test_api_errors_are_plain(monkeypatch):
    monkeypatch.setattr(llm, "has_text", lambda: False)
    r = client.post("/ai/summary", json={"facts": {}})
    assert r.status_code == 503 and "키" in r.json()["detail"]
    assert client.post("/ai/read").status_code == 400
    assert client.post("/ai/wear", files={"photo": ("a.jpg", b"x")}, data={"model": "../1"}).status_code == 422


def test_busy_big_model_falls_back(monkeypatch):
    used = []

    def gemini(model, *a):
        used.append(model)
        if model == "big":
            raise llm.AIError("x")
        return {"a": "1"}
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    monkeypatch.setenv("GEMINI_MODEL_SMART", "big")
    monkeypatch.setenv("GEMINI_MODEL_FAST", "small")
    monkeypatch.setattr(llm, "_rest_until", 0.0)
    monkeypatch.setattr(llm, "_gemini", gemini)
    for _ in range(2):
        assert llm.ask("summary", {}, {"a": ""}, smart=True) == {"a": "1"}
    assert used == ["big", "small", "small"]
