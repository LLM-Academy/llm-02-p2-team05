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


def test_shops_returns_more_than_three(monkeypatch):
    shops = [{"id": str(i)} for i in range(12)]
    fake(monkeypatch, {"picks": [{"id": str(i), "fit": "잘 맞음" if i < 2 else "모름", "reason": "착용감을 봅니다"} for i in range(12)]})
    picks = tasks.shops({}, {}, shops)["picks"]
    assert len(picks) == tasks.MAX_SHOPS
    assert [p["fit"] for p in picks[:3]] == ["잘 맞음", "잘 맞음", "맞음"]  # 정해진 값이 아니면 "맞음"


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


def test_kind_picks_one_of_three(monkeypatch):
    fake(monkeypatch, {"pick": "optician", "why": "14g이라 착용감을 보는 안경원에 맞습니다", "evidence": ["무게", "없는 칸"],
                       "others": [{"kind": "fashion", "fit": "색 정보가 적습니다"}, {"kind": "optician", "fit": "겹침"},
                                  {"kind": "general", "fit": "99g이라 무겁습니다"}]})
    out = tasks.kind(FACTS, [], "기능")
    assert out["pick"] == "optician" and out["evidence"] == ["무게"]
    assert [o["kind"] for o in out["others"]] == ["fashion"]  # 고른 유형, 없는 숫자는 뺌


def test_kind_drops_made_up_reason(monkeypatch):
    fake(monkeypatch, {"pick": "general", "why": "최고의 가성비", "evidence": [], "others": []})
    assert tasks.kind(FACTS, [])["why"] == ""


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
                                              "missed": "", "tpl": "c"}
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
