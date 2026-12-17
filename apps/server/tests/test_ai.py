import io
import re
import zipfile

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from src.agent import files, llm, rules, tasks, wearing
from src.main import app

client = TestClient(app)
FACTS = {"무게": "14g, 렌즈 빼고", "크기": "48-21-145", "시작한 해": "2005년"}


def fake(monkeypatch, *answers):
    """AI 답을 차례로 돌려줍니다. 검수 AI(review)에는 다음 답이 problems가 아니면 '문제 없음'을 돌려줍니다."""
    left = list(answers)

    def ask(name, *a, **k):
        if name == "review" and not (left and "problems" in left[0]):
            return {"problems": []}
        if name == "read_fill":  # 빈 칸 다시 찾기: 기본은 더 찾을 것이 없음
            return {"calls": [], "done": True, "fields": []}
        return left.pop(0)
    monkeypatch.setattr(llm, "ask", ask)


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


def test_shops_keeps_every_shop_and_sorts_by_score(monkeypatch):
    shops = [{"id": str(i)} for i in range(12)]
    fake(monkeypatch, {"picks": [{"id": "5", "needs": "100", "see": "100", "reason": "착용감을 봅니다"}]})  # 나머지는 AI가 빠뜨림
    picks = tasks.shops({}, {}, shops)["picks"]
    assert len(picks) == len(shops) and picks[0]["id"] == "5"  # 전체를 점수 순으로
    assert picks[1]["score"] is None and picks[1]["judged"] is False and picks[1]["reason"] == ""  # 빠뜨린 곳은 가짜 50점 없이 "AI 판단 없음" (T1-06)
    assert picks[1]["needs"] is None and picks[1]["fit"] == "AI 판단 없음"


def test_match_score_is_harmonic_mean_of_both_sides():
    out = tasks.match_scores(100, 0, 100, 0)  # 안경원 100, 우리 0: 평균이면 50이지만
    assert (out["shop_score"], out["brand_score"], out["score"], out["fit"]) == (100, 0, 0, "조건 다름")
    out = tasks.match_scores("90", "이상한 값", 100, 100)
    assert (out["shop_score"], out["brand_score"], out["score"], out["fit"]) == (94, 70, 80, "잘 맞음")


def test_shops_compares_price_and_age_in_code(monkeypatch):
    fake(monkeypatch, {"picks": []})
    shops = [{"id": "a", "가격대": "중가", "나이대": "40~50대, 60대 이상"}, {"id": "b", "가격대": "고가", "나이대": "모름"}]
    picks = {p["id"]: p for p in tasks.shops({}, {"가격대": "중가", "나이대": "40~50대"}, shops)["picks"]}
    assert (picks["a"]["price_hit"], picks["a"]["age_hit"]) == (100, 100)
    assert (picks["b"]["price_hit"], picks["b"]["age_hit"]) == (0, 50)


def test_summary_keeps_all_strengths_with_evidence(monkeypatch):
    s = lambda n, *e: {"name": n, "evidence": list(e)}
    fake(monkeypatch, {
        "strengths": [s("가벼움", "무게"), s("오랜 경험", "시작한 해"), s("작은 얼굴에 맞음", "크기"), s("튼튼함", "없는 칸"),
                      s("최고의 착용감", "무게"), s("가벼움", "무게")],
        "must": [{"name": "무게와 착용감", "why": "가벼움을 받쳐 줌", "evidence": ["무게"]},
                 {"name": "30g 강조", "why": "가벼움", "evidence": ["무게"]}, {"name": "보증", "why": "", "evidence": []}],
        "customer": "", "nature": "기능", "conflicts": []})
    out = tasks.summary(FACTS)
    assert [x["name"] for x in out["strengths"]] == ["가벼움", "오랜 경험", "작은 얼굴에 맞음"]  # 3개를 넘어도 남기고, 근거 없음·과장·겹침은 뺌
    assert [x["name"] for x in out["must"]] == ["무게와 착용감"]  # 없는 숫자, 근거 없음은 뺌


def test_summary_does_not_limit_strength_count(monkeypatch):
    facts = {f"근거 {i}": str(i) for i in range(12)}
    fake(monkeypatch, {"strengths": [{"name": f"강점 {i}", "evidence": [f"근거 {i}"]} for i in range(12)],
                       "must": [], "customer": "", "nature": "기능", "conflicts": []})
    assert len(tasks.summary(facts)["strengths"]) == 12


def test_live_checks_only_what_was_written(monkeypatch):
    fake(monkeypatch, {
        "problems": [{"name": "무게", "why": "가벼움을 자랑하기엔 무겁습니다"}, {"name": "없는 칸", "why": "?"}],
        "tips": [{"name": "최소 주문", "why": "판매처가 먼저 봅니다"}, {"name": "무게", "why": "이미 있음"}],
        "lines": [{"ko": "14g이라 하루 종일 편합니다", "evidence": ["무게"]}, {"ko": "20g입니다", "evidence": ["무게"]},
                  {"ko": "근거 없음", "evidence": []}]})
    out = tasks.live(FACTS, ["무게"])
    assert [p["name"] for p in out["problems"]] == ["무게"]
    assert [t["name"] for t in out["tips"]] == ["최소 주문"]  # 이미 적은 칸은 다시 권하지 않음
    assert [x["ko"] for x in out["lines"]] == ["14g이라 하루 종일 편합니다"]


def test_live_without_facts_does_not_call_ai(monkeypatch):
    monkeypatch.setattr(llm, "ask", lambda *a, **k: pytest.fail("AI를 부르면 안 됨"))
    assert tasks.live({}, []) == {"problems": [], "tips": [], "lines": []}


BRANDS = [{"id": "F01", "items": [{"id": "G01", "name": "모델 A", "material": "티타늄", "weight": 20}, {"id": "G02", "name": "모델 B", "weight": 31}]},
          {"id": "F02", "items": [{"id": "G03", "name": "모델 C", "weight": 14}]}, {"id": "F03", "items": []}]


def ev(*pairs):
    return [{"id": i, "key": k} for i, k in pairs]


def test_brands_checks_list_numbers_and_evidence(monkeypatch):
    seen = {}

    def ask(name, data, shape, **k):
        if name == "review":
            return {"problems": []}
        seen.update(data)
        return {"picks": [
            {"id": "F09", "reason": "없는 곳", "evidence": ev(("G01", "weight"))},
            {"id": "F01", "reason": "소재를 보신다면 모델 A가 티타늄이고 20g입니다.", "evidence": ev(("G01", "material"), ("G01", "weight"), ("G03", "weight")), "want": "소재", "unknown": ""},
            {"id": "F02", "reason": "12g이라 가볍습니다", "evidence": ev(("G03", "weight"))},  # 없는 숫자
            {"id": "F03", "reason": "근거 없는 곳", "evidence": []}],
            "items": [{"id": "G01", "reason": "티타늄이라 20g입니다", "evidence": ev(("G01", "weight")), "want": "모르는 기준"},
                      {"id": "G02", "reason": "31g입니다", "evidence": ev(("G01", "weight"))},  # 다른 안경을 근거로 댐
                      {"id": "G03", "reason": "14g입니다", "evidence": ev(("G03", "colors"))}],  # 없는 값
            "sets": [{"id": "F01", "items": ["G02", "G01", "G03"], "reason": "모델 A부터 들이기 좋습니다", "evidence": ev(("G01", "material")), "want": "소재"},
                     {"id": "F02", "items": ["G01"], "reason": "다른 브랜드 안경", "evidence": ev(("G01", "material"))}]}
    monkeypatch.setattr(llm, "ask", ask)
    out = tasks.brands({"style": ["소재"], "intro": "연락 010-1234-5678"}, BRANDS)
    assert "5678" not in seen["shop"]["intro"]
    assert [p["id"] for p in out["picks"]] == ["F01"]  # 목록 밖, 없는 숫자, 근거 없는 곳은 뺌
    assert [e["text"] for e in out["picks"][0]["evidence"]] == ["소재 티타늄", "무게 20g"]  # 다른 브랜드 안경(G03)은 근거가 아님
    assert out["picks"][0]["want"] == "소재" and out["picks"][0]["evidence"][0]["name"] == "모델 A"
    assert [(x["id"], x["want"]) for x in out["items"]] == [("G01", "")]  # 매장에 없는 기준은 비움
    assert out["sets"] == [{"id": "F01", "items": ["G02", "G01"], "reason": "모델 A부터 들이기 좋습니다", "want": "소재",
                            "evidence": [{"id": "G01", "name": "모델 A", "key": "material", "text": "소재 티타늄"}]}]


def test_brands_keeps_all_and_ignores_id_numbers(monkeypatch):
    brands = [{"id": f"F0{n}", "items": [{"id": f"G0{n}", "weight": 14}]} for n in range(1, 6)]
    fake(monkeypatch, {"picks": [{"id": b["id"], "reason": "색이 3가지입니다" if b["id"] == "F03" else "14g으로 가볍습니다",
                                  "evidence": ev((b["items"][0]["id"], "weight"))} for b in brands],
                       "items": [{"id": f"G0{n}", "reason": "14g입니다", "evidence": ev((f"G0{n}", "weight"))} for n in range(1, 6)], "sets": []})
    out = tasks.brands({}, brands)
    assert len(out["items"]) == 5  # 개수를 자르지 않음
    assert [p["id"] for p in out["picks"]] == ["F01", "F02", "F04", "F05"]  # F03의 3은 근거가 아님


def test_brands_review_drops_flagged(monkeypatch):
    def ask(name, data, shape, **k):
        if name == "review":
            assert [x["n"] for x in data["lines"]] == [0, 1] and "intro" not in data["facts"]["shop"]
            return {"problems": [{"n": "1", "why": "튼튼하다는 근거 없음"}, {"n": "9", "why": "없는 번호"}]}
        return {"picks": [{"id": "F01", "reason": "모델 A는 티타늄입니다.", "evidence": ev(("G01", "material"))}],
                "items": [{"id": "G01", "reason": "모델 A는 튼튼합니다.", "evidence": ev(("G01", "material"))}], "sets": []}
    monkeypatch.setattr(llm, "ask", ask)
    out = tasks.brands({"style": ["소재"], "intro": "소개"}, BRANDS)
    assert [p["id"] for p in out["picks"]] == ["F01"] and out["items"] == [] and out["checked"] is True
    assert out["dropped"] == [{"id": "G01", "text": "모델 A는 튼튼합니다.", "why": "튼튼하다는 근거 없음"}]


def test_brands_without_review_is_not_passed(monkeypatch):
    def ask(name, *a, **k):
        if name == "review":
            raise llm.AIError("x")
        return {"picks": [{"id": "F01", "reason": "모델 A는 티타늄입니다.", "evidence": ev(("G01", "material"))}], "items": [], "sets": []}
    monkeypatch.setattr(llm, "ask", ask)
    out = tasks.brands({}, BRANDS)
    assert out["checked"] is False and len(out["picks"]) == 1


def test_brands_route(monkeypatch):
    fake(monkeypatch, {"picks": [{"id": "F01", "reason": "가벼운 테가 있습니다", "evidence": ev(("G01", "weight")), "want": "", "unknown": "도매가는 아직 모름"}],
                       "items": [], "sets": []})
    r = client.post("/ai/brands", json={"shop": {"style": ["착용감"]}, "brands": [{"id": "F01", "items": [{"id": "G01", "weight": 14}]}]})
    assert r.status_code == 200 and r.json()["picks"][0]["unknown"] == "도매가는 아직 모름"
    assert client.post("/ai/brands", json={"shop": {}, "brands": []}).status_code == 422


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
        if name == "review":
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


def zipped(parts):
    import io
    import zipfile
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for name, text in parts.items():
            z.writestr(name, text)
    return out.getvalue()


@pytest.mark.parametrize("piece", ["<row>", "<row><c>", "<row><c><v>", "<si>", "<"])
def test_unclosed_xml_is_not_slow(piece):
    """닫지 않은 태그를 잔뜩 넣은 파일이 서버를 붙잡지 못하게."""
    import time
    xml = piece * (1_000_000 // len(piece))
    start = time.monotonic()
    files.read("a.xlsx", zipped({"xl/sharedStrings.xml": xml, "xl/worksheets/sheet1.xml": xml}))
    files.read("a.docx", zipped({"word/document.xml": xml}))
    assert time.monotonic() - start < 5


def test_xlsx_cells():
    x = zipped({"xl/sharedStrings.xml": '<sst><si><t>무게</t></si><si><r><t>순</t></r><r><t>티타늄</t></r></si></sst>',
                "xl/worksheets/sheet1.xml": '<row r="1"><c t="s"><v>0</v></c><c r="B1"/><c t="s" r="C1"><v>1</v></c><c t="inlineStr"><is><t>A&amp;B</t></is></c></row>'})
    assert files.read("a.xlsx", x)[1] == "무게 |  | 순티타늄 | A&B"


LOOK = {"bg": "#ffffff", "tint": "#f0f0f0", "ink": "#101010", "accent": "#335577", "dark": "#112233", "font": "sans", "air": "wide", "hero": "split", "feat": "cards", "wear": "grid"}


CSS = ".fd { background: #fff; } .hero { padding: 6cqw; } " * 8
HTML = '<section class="hero"><h1 data-slot="lead"></h1><img data-photo="front"></section>' * 4
PAGE = {**LOOK, "plan": "", "css": CSS, "html": HTML, "why": "차분하게", "missed": ""}


PICK = {"tpl": "c", "why": ""}


def test_design_writes_html(monkeypatch):
    fake(monkeypatch, PICK, PAGE)
    assert tasks.design({}, {}, "차분하게") == {"look": LOOK, "css": CSS, "html": tasks.mark_template(HTML, "c"), "why": "차분하게",
                                              "missed": "", "tpl": "c", "dropped": [], "checked": True}
    for bad in ({"bg": "red"}, {"ink": "#fff;x:1"}, {"hero": "basic"}):
        fake(monkeypatch, PICK, {**PAGE, **bad})
        with pytest.raises(llm.AIError):
            tasks.design({}, {})


def test_design_sends_the_picked_template(monkeypatch):
    seen = []
    answers = iter([PICK, PAGE])
    monkeypatch.setattr(llm, "ask", lambda name, data, *a, **k: seen.append((name, data)) or next(answers))
    r = tasks.design({}, {}, "")
    assert [x[0] for x in seen] == ["design_pick", "design"]
    assert seen[1][1]["ref"]["tpl"] == "c" and "#1e3a2f" in seen[1][1]["ref"]["css"] and 'data-photo="front"' in seen[1][1]["ref"]["html"]
    assert r["html"].startswith('<section class="tpl-c hero"')


@pytest.mark.parametrize("key", list(tasks.TEMPLATES))
def test_templates_follow_design_rules(key):
    """틀 파일은 디자인 AI가 그대로 따라 써도 지워지는 곳이 없어야 합니다 (prompts/design.md의 규칙)."""
    t = tasks.template(key)
    css, html = t["css"], t["html"]
    assert not rules.bad_page(css, html) and len(css) <= 9000 and len(html) <= 5000
    assert 5 <= len(re.findall(r"^<section\b", html, re.M)) <= 9
    allowed = {"section", "div", "header", "figure", "figcaption", "h1", "h2", "h3", "p", "span", "ul", "ol", "li", "img", "b", "i", "em", "hr"}
    assert set(re.findall(r"<([a-z0-9]+)", html)) <= allowed
    assert set(re.findall(r"\s([a-z-]+)=", html)) <= {"class", "data-slot", "data-photo", "aria-hidden"}
    slots = set(re.findall(r'data-slot="([^"]+)"', html))
    assert slots <= {"name", "lead", "sub", "cta", "contact_title", "contact", "points_title", "specs_title", "specs", "size_title", "size",
                     "terms_title", "terms", "colors_title", "colors", *(f"story{i}" for i in range(1, 4)), *(f"point{i}" for i in range(1, 6))}
    assert {"name", "lead", "sub", "cta", "specs", "terms", "size", "contact", "point1", "story1"} <= slots
    assert {"front", "wear1"} <= set(re.findall(r'data-photo="([^"]+)"', html))
    assert ".fd{" in css and "@container (max-width:520px)" in css and not re.search(r"\b(vw|vh)\b|@media|tpl-", css + html)
    assert not re.search(r"""content:\s*["'][^"']*\w""", css)  # 따옴표 안 글은 화면에서 지워집니다


@pytest.mark.parametrize("note, want", [
    ("틀 F로 바꿔 주세요", "f"), ("B안처럼", "b"), ("잡지처럼 만들어 줘", "a"), ("좀 더 고급스럽게", "f"), ("착용 사진 위주로", "g"),
    ("글자를 크게", None), ("Bold하게", None),
])
def test_named_template(note, want):
    assert tasks.named_template(note) == want


def test_pick_template_keeps_or_changes(monkeypatch):
    now = {"html": tasks.mark_template(HTML, "d")}
    assert tasks.pick_template({}, {}, "글자를 크게", now, None) == "d"  # 일부만 고치면 같은 틀
    fake(monkeypatch, {"tpl": "d", "why": ""})
    assert tasks.pick_template({}, {}, "", now, None) == "e"  # 새로 하면 다른 틀
    fake(monkeypatch, {"tpl": "h", "why": ""})
    assert tasks.pick_template({}, {}, "", now, None) == "h"
    assert tasks.pick_template({}, {}, "어둡게", now, None) == "f"


def test_mark_template_replaces_old_mark():
    assert tasks.mark_template('<section class="tpl-a hero"></section><section>', "b") == '<section class="tpl-b hero"></section><section>'
    assert tasks.mark_template("<section><p></p></section>", "h") == '<section class="tpl-h"><p></p></section>'


@pytest.mark.parametrize("bad", [
    {"html": HTML + "<script>x</script>"}, {"html": HTML.replace("<img", '<img onerror="x"')}, {"html": HTML + '<iframe src="https://a.b">'},
    {"html": "<p>짧음</p>"}, {"html": HTML.replace("data-slot", "x")}, {"css": CSS + "@import 'x';"}, {"css": CSS + ".a { background: url(//a.b) }"},
    {"css": CSS + r".a { background: \75rl(x) }"}, {"css": CSS + ".a {"}, {"css": CSS + "</style>"},
])
def test_bad_html_keeps_colors_and_says_so(monkeypatch, bad):
    fake(monkeypatch, PICK, {**PAGE, **bad})
    r = tasks.design({}, {})
    assert r["css"] == r["html"] == "" and r["missed"] and r["look"] == LOOK


def test_planner_redesigns(monkeypatch):
    fake(monkeypatch, {"tool": "set_design", "key": "", "value": "남색으로", "why": ""}, {"tool": "finish", "key": "", "value": "만들고 있습니다", "why": ""})
    assert tasks.chat("남색으로", {}, {}, {}, None)["actions"] == [{"do": "design", "note": "남색으로"}]


def test_design_asks_next_model_until_good(monkeypatch):
    asked, waits = [], []

    def gemini(model, body, shape, wait, turns, quiet):
        asked.append(model)
        waits.append(quiet)
        if len(asked) == 1:
            raise llm.AIError("x")
        return {"a": len(asked)}
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    monkeypatch.delenv("GEMINI_MODEL_DESIGN", raising=False)
    monkeypatch.setattr(llm, "_gemini", gemini)
    assert llm.ask("design", {}, {"a": ""}, good=lambda x: x["a"] == 3) == {"a": 3}
    assert tuple(asked) == llm.DESIGN_MODELS[:3] and waits == [llm.QUIET] * 3 and llm.LONG_WAIT * (len(llm.DESIGN_MODELS) + 1) <= 240


def test_design_photo_must_be_base64(monkeypatch):
    monkeypatch.setenv("AI_LOGIN", "off")
    assert client.post("/ai/design", json={"facts": {}, "photo": "!!"}).status_code == 400


def test_큰_사진은_메모리를_많이_쓰기_전에_막음():
    import io

    import pytest
    from PIL import Image

    from src.agent.files import FileError, small_jpeg

    def picture(kind, size):
        out = io.BytesIO()
        Image.new("L", size, 255).save(out, kind)
        return out.getvalue()

    with pytest.raises(FileError):
        small_jpeg(picture("PNG", (6000, 5000)), 800)
    got = Image.open(io.BytesIO(small_jpeg(picture("JPEG", (8000, 6000)), 800)))  # 4800만 화소 휴대폰 사진
    assert max(got.size) == 800


def test_wear_prompt_follows_shot_scene_and_model():
    from src.agent import wearing

    texts = [wearing.wear_prompt(m, s, p, c) for m in "12345678" for s in wearing.SHOTS for p in wearing.POSES for c in wearing.SCENES]
    assert not any("{" in t for t in texts)
    woman, man = (wearing.wear_prompt(m, "full", "walk", "street") for m in "12")
    assert "trench coat" in woman and "wool coat" in man and "his" not in woman.split()
    assert "mug" not in wearing.wear_prompt("1", "full", "cup", "cafe")  # 구도에 안 맞는 포즈는 정면으로
    assert "jeans" not in wearing.wear_prompt("1", "half", "front", "street")  # 하의를 쓰면 전신으로 멀어짐
    assert "is wearing" not in wearing.wear_prompt("1", "zoom", "front", "cafe")


def test_wear_backdrops_look_like_brand_photos():
    from src.agent import wearing

    for scene in wearing.BACKDROPS:
        assert "fashion-editorial" in wearing.wear_prompt("1", "face", "front", scene)
        assert "fashion-editorial" not in wearing.wear_prompt("7", "face", "front", scene)
    assert "natural smile" in wearing.wear_prompt("1", "face", "front", "cafe")
    assert "The model has" not in wearing.wear_prompt("1", "face", "front", "studio", {"action": "She laughs."})
    assert "chin on one loose fist" in wearing.wear_prompt("1", "wide", "chin", "studio")


def test_wear_marks_bad_hands(monkeypatch):
    from src.agent import wearing

    fake(monkeypatch, {"hands": "2", "wrists": "1", "hand_ok": False, "diff": [], "same_frame": True, "natural": True})
    assert wearing.look(b"x", b"y", "wear")["status"] == "different"


def test_wear_note_changes_only_what_was_written(monkeypatch):
    from src.agent import wearing

    fake(monkeypatch, {"ok": True, "reason": "", "person": "", "place": "in a park {x}", "clothes": "", "action": ""})
    text = wearing.wear_prompt("1", "half", "front", "cafe", wearing.read_note("공원에서", "1"))
    assert "in a park {x}" in text and "cardigan" in text and "from image 1" in text
    text = wearing.wear_prompt("1", "half", "front", "cafe", {"person": "a man with curly hair"})
    assert "a man with curly hair" in text and "eyeglasses from image 1" in text
    assert wearing.read_note("  ", "1") == {}
    fake(monkeypatch, {"ok": False, "reason": "실제 사람은 만들 수 없습니다.", "person": "", "place": "", "clothes": "", "action": ""})
    with pytest.raises(llm.AIError, match="실제 사람"):
        wearing.read_note("연예인처럼", "1")


def test_teen_models_wear_school_clothes():
    from src.agent import wearing

    for scene in wearing.SCENES:
        text = wearing.wear_prompt("7", "full", "front", scene)
        assert "school cardigan" in text and "satin" not in text


def rows(r):
    import json
    return [json.loads(x) for x in r.text.splitlines()]


def test_live_answer_shows_steps_then_result(monkeypatch):
    def copy(*a):
        llm.tell("text", text="글")
        return {"copy": 1}
    monkeypatch.setattr(tasks, "copy", copy)
    r = client.post("/ai/copy", json={"facts": {}}, headers={"Accept": "application/x-ndjson"})
    assert r.headers["content-type"].startswith("application/x-ndjson")
    assert rows(r) == [{"t": "text", "text": "글"}, {"t": "done", "out": {"copy": 1}}]
    assert client.post("/ai/copy", json={"facts": {}}).json() == {"copy": 1}  # 부탁하지 않으면 예전처럼 한 번에


@pytest.mark.parametrize("error, said", [(llm.AIError("쉬운 설명"), "쉬운 설명"), (ValueError("secret"), "AI가 처리하지 못했습니다. 다시 해 주세요.")])
def test_live_error_hides_details(monkeypatch, error, said):
    def copy(*a):
        raise error
    monkeypatch.setattr(tasks, "copy", copy)
    r = client.post("/ai/copy", json={"facts": {}}, headers={"Accept": "application/x-ndjson"})
    assert rows(r) == [{"t": "error", "detail": said}]


def test_gemini_live_joins_pieces(monkeypatch):
    import json
    import httpx
    sse = "".join("data: " + json.dumps({"candidates": [{"content": {"parts": [p]}}]}) + "\n\n"
                  for p in ({"text": "생각", "thought": True}, {"text": '{"a": '}, {"text": '"1"}'})) + 'data: {"usageMetadata": {}}\n\n'
    real, seen, codes = httpx.Client, [], iter((200, 429))
    monkeypatch.setattr(httpx, "stream", lambda *a, **k: real(transport=httpx.MockTransport(lambda q: httpx.Response(next(codes), text=sse))).stream(*a, **k))
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    token = llm.watch.set(seen.append)
    try:
        assert llm._gemini("m", {}, {"a": ""}, 5) == {"a": "1"}
        with pytest.raises(llm.AIError, match="횟수"):
            llm._gemini("m", {}, {"a": ""}, 5)
    finally:
        llm.watch.reset(token)
    assert [x.get("text") for x in seen if x["t"] == "text"] == ['{"a": ', '"1"}']


def test_wear_shows_picture_before_checking(monkeypatch):
    b, seen = io.BytesIO(), []
    Image.new("RGB", (40, 30)).save(b, "JPEG")
    monkeypatch.setattr(llm, "draw", lambda *a: b.getvalue())
    monkeypatch.setattr(wearing, "look", lambda *a: seen.append({"t": "look"}) or {"status": "same", "diff": []})
    token = llm.watch.set(seen.append)
    try:
        out = wearing.make(b.getvalue(), "wear", "1", "front", "studio", 1)
    finally:
        llm.watch.reset(token)
    assert [x["t"] for x in seen] == ["draw", "image", "look"] and seen[1]["image"] == out["image"]


def test_quiet_model_is_given_up(monkeypatch):
    """생각만 하고 글자를 안 보내면 다음 모델로 넘어갑니다."""
    import json
    import httpx
    thought = "data: " + json.dumps({"candidates": [{"content": {"parts": [{"text": "생각", "thought": True}]}}]}) + "\n\n"
    real, clock = httpx.Client, iter(range(0, 1000, 6))
    monkeypatch.setattr(httpx, "stream", lambda *a, **k: real(transport=httpx.MockTransport(lambda q: httpx.Response(200, text=thought * 9))).stream(*a, **k))
    monkeypatch.setattr(llm, "time", type("T", (), {"monotonic": staticmethod(lambda: next(clock))}))
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    with pytest.raises(llm.AIError, match="시간"):
        llm._gemini_live("m", {}, 45, 15)
    assert next(clock) <= 30


@pytest.mark.parametrize(("note", "seen", "school"), [
    ("17세 여학생", False, True), ("10대 모델", True, True), ("10대 소녀", False, True), ("a teenage girl", False, True),
    ("대학생 느낌의 25살 여성", False, False), ("30대 남성", False, False), ("19세 여성", False, False),
])
def test_teens_written_in_note_wear_school_clothes(monkeypatch, note, seen, school):
    from src.agent import wearing

    fake(monkeypatch, {"ok": True, "reason": "", "teen": seen, "person": "a person", "place": "", "clothes": "a satin dress", "action": ""})
    plan = wearing.read_note(note, "1")
    text = wearing.wear_prompt("1", "half", "front", "dark", plan)
    assert plan["teen"] is school
    assert ("school cardigan" in text) is school and ("satin dress" in text) is not school


def test_product_cuts_follow_angle_and_mark_guesses(monkeypatch):
    from src.agent import wearing

    said = []
    monkeypatch.setattr(llm, "draw", lambda text, *a: said.append(text) or photo())
    monkeypatch.setattr(wearing, "look", lambda *a: {"status": "same", "diff": []})
    for angle in wearing.ANGLES:
        got = wearing.make(photo(), "product", "1", "front", "studio", 1, angle=angle)
        assert wearing.ANGLES[angle] in said[-1] and "no person" in said[-1]
        assert got["guess"] is (angle in ("a45", "side")) is ("plain temples" in said[-1])
    assert wearing.make(photo(), "wear", "1", "front", "studio", 1, angle="side")["guess"] is False
    assert client.post("/ai/wear", files={"photo": ("a.jpg", b"x")}, data={"angle": "back"}).status_code == 422


def photo() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (600, 400), "white").save(buf, "JPEG")
    return buf.getvalue()


def flag(*ns):
    return {"problems": [{"n": str(n), "why": "근거 없음"} for n in ns]}


def test_review_runs_for_every_text_ai(monkeypatch):
    asked = []

    def ask(name, data, shape, **k):
        asked.append(name)
        if name == "review":
            return flag(*[x["n"] for x in data["lines"] if "튼튼" in str(x)])
        return {"summary": {"strengths": [{"name": "가벼운 테", "evidence": ["무게"]}, {"name": "튼튼한 테", "evidence": ["무게"]}],
                            "must": [], "customer": "", "nature": "기능", "conflicts": []},
                "shops": {"picks": [{"id": "S1", "reason": "가벼운 테를 찾는 곳", "unknown": ""}, {"id": "S2", "reason": "튼튼한 테를 찾는 곳", "unknown": ""}]},
                "message": {"subject": "튼튼한 안경 소개", "lines": ["가벼운 테입니다.", "튼튼합니다."]}}[name]
    monkeypatch.setattr(llm, "ask", ask)
    facts = {"무게": "14", "이름": "모델 A"}
    s = tasks.summary(facts)
    assert [x["name"] for x in s["strengths"]] == ["가벼운 테"] and s["checked"] and len(s["dropped"]) == 1
    sh = tasks.shops(facts, {}, [{"id": "S1"}, {"id": "S2"}])
    assert [(p["id"], p["reason"]) for p in sh["picks"]] == [("S1", "가벼운 테를 찾는 곳"), ("S2", "")]  # 걸린 이유만 지우고 판매처는 남김
    assert sh["dropped"][0]["text"] == "튼튼한 테를 찾는 곳"
    m = tasks.message(facts, {})
    assert m["subject"] == "모델 A" and m["body"] == "가벼운 테입니다." and len(m["dropped"]) == 2
    assert asked.count("review") == 3


def test_review_failure_is_not_passed(monkeypatch):
    def ask(name, *a, **k):
        if name == "review":
            raise llm.AIError("x")
        return {"subject": "소개", "lines": ["가벼운 테입니다."]}
    monkeypatch.setattr(llm, "ask", ask)
    out = tasks.message({"이름": "모델 A"}, {})
    assert out["checked"] is False and out["body"] == "가벼운 테입니다."


def test_design_review_flags_page_text(monkeypatch):
    page = {**PAGE, "html": HTML + "<section><p>튼튼한 티타늄</p><p>가벼운 테</p></section>"}
    fake(monkeypatch, PICK, page, flag(0))
    out = tasks.design({}, {}, "차분하게")
    assert out["dropped"] == [{"text": "튼튼한 티타늄", "why": "근거 없음"}] and "튼튼한 티타늄" in out["html"]  # 페이지는 그대로, 알리기만


def test_chat_reply_is_reviewed(monkeypatch):
    fake(monkeypatch, {"tool": "finish", "key": "", "value": "이 테는 10년을 씁니다", "why": ""}, flag(0))
    out = tasks.chat("어때?", {}, {}, {}, None)
    assert out["reply"] == "" and out["dropped"][0]["text"] == "이 테는 10년을 씁니다"


def test_read_review_drops_flagged_value(monkeypatch):
    fake(monkeypatch, {"products": [{"fields": [{"key": "weight", "value": "14", "quote": "무게는 14그램"},
                                                {"key": "lead", "value": "7", "quote": "14그램"}]}], "brand": [], "glasses": []}, flag(1))
    out = tasks.read_files([("a.txt", "이 안경의 무게는  14그램입니다.".encode())], "")
    assert [f["key"] for f in out["products"][0]] == ["weight"] and out["dropped"][0]["text"] == "lead: 7"


def _png():
    b = io.BytesIO()
    Image.new("RGB", (40, 30)).save(b, "PNG")
    return b.getvalue()


def test_look_photo_keeps_known_values(monkeypatch):
    fake(monkeypatch, {"glasses": "yes", "type": "optical", "shape": "round", "rim": "모름", "colors": ["black", "pink"],
                       "material": "metal", "why": "둥근 금속 테"})
    out = tasks.look_photo(_png())
    got = {f["key"]: f["value"] for f in out["fields"]}
    assert got == {"type": "optical", "shape": "round", "colors": ["black"], "material": "금속"}


def test_look_photo_no_glasses(monkeypatch):
    fake(monkeypatch, {"glasses": "no", "type": "모름", "shape": "round", "rim": "full", "colors": [], "material": "모름", "why": ""})
    assert tasks.look_photo(_png())["fields"] == []


def test_strengths_need_evidence(monkeypatch):
    facts = {"소재": "전체 티타늄", "무게": "14g"}
    fake(monkeypatch, {"picks": [{"key": "material", "why": "티타늄 소재", "evidence": ["소재"]},
                                 {"key": "price", "why": "싸다", "evidence": ["가격대"]},
                                 {"key": "fit", "why": "세계 최고 착용감", "evidence": ["무게"]},
                                 {"key": "material", "why": "또", "evidence": ["소재"]}]})
    out = tasks.strengths(facts)
    assert [p["key"] for p in out["picks"]] == ["material"]


def test_read_asks_each_file_separately_then_merges(monkeypatch):
    asked = []

    def ask(name, data, shape, **k):
        if name == "review":
            return {"problems": []}
        if name == "read_fill":
            return {"calls": [], "done": True, "fields": []}
        if name == "merge_read":  # 전체 보기: 같은 제품 묶기, 연도는 1번(2005)이 아니라 0번(2001)
            assert len(data["products"]) == 2 and [b["n"] for b in data["brand"]] == [0, 1]
            return {"same_products": [{"items": ["0", "1"]}], "brand_pick": [{"key": "year", "n": "0"}]}
        asked.append(data["text"])
        if "14그램" in data["text"]:
            return {"products": [{"fields": [{"key": "name", "value": "무영 M-07", "quote": "무영 M-07"}, {"key": "weight", "value": "14", "quote": "14그램"}]}],
                    "brand": [{"key": "year", "value": "2001", "quote": "2001년"}], "glasses": []}
        return {"products": [{"fields": [{"key": "name", "value": "무영  m-07", "quote": "무영 M-07"}, {"key": "moq", "value": "30", "quote": "최소 30장"}]}],
                "brand": [{"key": "year", "value": "2005", "quote": "2005년"}], "glasses": []}
    monkeypatch.setattr(llm, "ask", ask)
    out = tasks.read_files([("a.txt", "무영 M-07 무게 14그램, 2001년 시작".encode()), ("b.txt", "무영 M-07 최소 30장, 2005년 시작".encode())], "")
    assert len(asked) == 2 and "최소 30장" not in asked[0]  # 파일마다 따로 물음
    assert len(out["products"]) == 1 and {f["key"] for f in out["products"][0]} == {"name", "weight", "moq"}  # 같은 제품은 합침
    assert [f["value"] for f in out["brand"]] == ["2001"] and out["conflicts"] == [{"key": "year", "kept": "2001", "other": "2005"}]


# ---- 읽기 에이전트: 빈 칸 다시 찾기 (도구 사용) ----
def test_read_fills_a_gap_by_calling_search_source_and_checks_the_quote(monkeypatch):
    rounds = []

    def ask(name, data, shape, **k):
        if name == "review":
            return {"problems": []}
        if name == "read_fill":
            rounds.append(data["round"])
            if data["round"] == 1:
                assert any(g == {"target": 0, "key": "weight"} for g in data["gaps"])
                return {"calls": [{"tool": "search_source", "query": "무게", "k": "2"}, {"tool": "approve_page", "query": "x"}], "done": False, "fields": []}
            assert data["found"] and "14그램" in str(data["found"][0]["result"])
            return {"calls": [], "done": True, "fields": [
                {"target": "0", "key": "weight", "value": "14", "quote": "14그램"},
                {"target": "0", "key": "moq", "value": "30", "quote": "지어낸 문장"},  # 원문에 없는 인용
                {"target": "0", "key": "name", "value": "다른 이름", "quote": "무영 M-07"}]}  # 빈 칸이 아닌 칸
        return {"products": [{"fields": [{"key": "name", "value": "무영 M-07", "quote": "무영 M-07"}]}], "brand": [], "glasses": []}
    monkeypatch.setattr(llm, "ask", ask)
    out = tasks.read_files([("a.txt", "무영 M-07 은 가볍습니다.\n프레임 무게는 14그램입니다.".encode())], "")
    got = {f["key"]: f["value"] for f in out["products"][0]}
    assert got == {"name": "무영 M-07", "weight": "14"} and rounds == [1, 2]
    assert out["filled"] == [{"target": "0", "key": "weight", "value": "14", "quote": "14그램"}]


def test_read_fill_failure_keeps_the_first_read(monkeypatch):
    def ask(name, data, shape, **k):
        if name == "review":
            return {"problems": []}
        if name == "read_fill":
            raise llm.AIError("붐빕니다")
        return {"products": [{"fields": [{"key": "name", "value": "무영 M-07", "quote": "무영 M-07"}]}], "brand": [], "glasses": []}
    monkeypatch.setattr(llm, "ask", ask)
    out = tasks.read_files([("a.txt", "무영 M-07".encode())], "")
    assert [f["key"] for f in out["products"][0]] == ["name"] and out["filled"] == []


def test_read_view_file_crops_a_photo_and_checks_values_seen_in_it(monkeypatch):
    b = io.BytesIO()
    Image.new("RGB", (400, 300), "white").save(b, "PNG")
    parts_seen = []

    def ask(name, data, shape, parts=None, **k):
        if name == "read_fill":
            parts_seen.append(len(parts or []))
            if data["round"] == 1:
                assert any(t["name"] == "view_file" for t in data["tools"])
                return {"calls": [{"tool": "view_file", "file": "1", "region": "0,50,50,100"}, {"tool": "view_file", "file": "9", "region": "0,0,10,10"}], "done": False, "fields": []}
            return {"calls": [], "done": True, "fields": [{"target": "0", "key": "weight", "value": "14", "quote": ""}]}
        if name == "review":
            return {"problems": []}
        return {"products": [{"fields": [{"key": "shape", "value": "round", "quote": ""}]}], "brand": [], "glasses": []}
    monkeypatch.setattr(llm, "ask", ask)
    out = tasks.read_files([("a.png", b.getvalue())], "")
    assert parts_seen == [0, 1]  # 두 번째 질문에 크게 본 그림이 함께 감
    assert {f["key"]: f["sure"] for f in out["products"][0]} == {"shape": False, "weight": False} and out["filled"][0]["key"] == "weight"


def test_read_value_without_quote_or_view_is_dropped(monkeypatch):
    def ask(name, data, shape, **k):
        if name == "read_fill":
            return {"calls": [], "done": True, "fields": [{"target": "0", "key": "weight", "value": "14", "quote": ""}]}
        if name == "review":
            return {"problems": []}
        return {"products": [{"fields": [{"key": "name", "value": "무영", "quote": "무영"}]}], "brand": [], "glasses": []}
    monkeypatch.setattr(llm, "ask", ask)
    out = tasks.read_files([("a.txt", "무영".encode())], "")
    assert out["filled"] == []


def test_read_reports_brand_value_that_differs_from_the_one_already_written(monkeypatch):
    def ask(name, data, shape, **k):
        if name == "read_fill":
            return {"calls": [], "done": True, "fields": []}
        if name == "review":
            return {"problems": []}
        return {"products": [], "brand": [{"key": "year", "value": "2005", "quote": "2005년"}], "glasses": []}
    monkeypatch.setattr(llm, "ask", ask)
    out = tasks.read_files([("a.txt", "2005년 시작".encode())], "", {"year": "2001"})
    assert out["conflicts"] == [{"key": "year", "kept": "2001", "other": "2005"}]


def test_recommend_scouts_with_tools_and_found_pieces_become_evidence(monkeypatch):
    from src.agent import recommend
    seen = {}

    def ask(name, data, shape, **k):
        if name == "scout":
            if data["round"] == 1:
                return {"calls": [{"tool": "search_brand", "query": "티타늄 공방", "k": "2"}, {"tool": "approve_page", "query": "x"}], "done": False}
            return {"calls": [], "done": True}
        if name == "review":
            return {"problems": []}
        seen["names"] = data["facts_names"]
        return {"strengths": [{"point": "대구 공방의 티타늄", "evidence": ["브랜드 자료 1"]}], "audiences": [], "slogans": []}
    monkeypatch.setattr(llm, "ask", ask)
    class Cx:
        def step(self, *a, **k):
            pass
    out = recommend.run(Cx(), recommend.In(brand={"story": "대구 티타늄 공방입니다"}, products=[{"name": "무영", "소재": "티타늄"}]))
    assert "브랜드 자료 1" in seen["names"] and [x["point"] for x in out["strengths"]] == ["대구 공방의 티타늄"]
