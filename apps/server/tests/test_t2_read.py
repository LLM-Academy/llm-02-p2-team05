"""T2 파일 → 글 뽑기 → 추천: 하네스 채점(tests/harness/checks_t2.py)과 서버 규칙을 가짜 AI 답으로 확인합니다. 실제 AI를 부르지 않습니다.

기준: T2-01(사양서 값), T2-02(원문에 없는 값 버림), T2-03(7개째·11MB·합계 15MB·hwp·암호 PDF 거절), T2-05(사진 읽기 선택지).
"""

import importlib.util
import json
import re
from datetime import date
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from src.agent import llm, rules, tasks
from src.main import app

HERE = Path(__file__).resolve().parent / "harness"


def load(name: str):
    spec = importlib.util.spec_from_file_location(name, HERE / f"{name}.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


h, checks = load("run_harness"), load("checks_t2")
DATA = h.load()
CASES = {c["name"]: c for c in DATA["cases"] if c["track"] == "T2"}
ANS = checks.ANSWERS["files"]
client = TestClient(app)


def failed(res):
    return [n for n, ok, _ in res if not ok]


def good_read(fname: str, text_only: bool = True) -> dict:
    """정답표대로 읽은 가짜 답 (서버가 돌려주는 모양)."""
    prods, brand = [], []
    for m in ANS[fname]["models"]:
        v, q = m["values"], m["quotes"]
        f = lambda k, val, quote: {"key": k, "value": val, "quote": quote, "sure": text_only}  # noqa: E731
        prods.append([f("name", m["name"], m["name"]), f("weight", str(v["weight_g"]), q["weight_g"]), f("size", v["size"], q["size"]),
                      f("moq", str(v["moq"]), q["moq"]), f("material", q["material"], q["material"]), f("colors", v["colors"], q["colors"])])
    brand.append({"key": "year", "value": str(m["values"]["since"]), "quote": m["quotes"]["since"], "sure": text_only})
    return {"files": [], "products": prods, "brand": brand}


# ---- T2-01 사양서 값 ----
@pytest.mark.parametrize("name, fname, text_only", [("read_spec_txt", "spec_txt.txt", True), ("read_spec_docx", "spec_docx.docx", True),
                                                   ("read_spec_xlsx", "spec_xlsx.xlsx", True), ("read_spec_pdf_text", "spec_pdf_text.pdf", True),
                                                   ("read_spec_pdf_scan", "spec_pdf_scan.pdf", False)])
def test_good_read_passes(name, fname, text_only):
    assert failed(checks.check_read_values(good_read(fname, text_only), {}, CASES[name])) == []


def test_wrong_value_missing_value_and_bad_quote_fail():
    out = good_read("spec_txt.txt")
    out["products"][0][1]["value"] = "99"  # 무게 틀림
    del out["products"][1][3]  # 최소 주문 빠짐
    out["products"][2][2]["sure"] = False  # 크기 인용이 원문과 안 맞음
    got = failed(checks.check_read_values(out, {}, CASES["read_spec_txt"]))
    assert got == ["무영 M-07 weight_g", "무영 M-11 moq", "무영 M-21 size"]


def test_scan_pdf_does_not_need_quotes_but_text_files_do():
    out = good_read("spec_pdf_scan.pdf", False)
    assert failed(checks.check_read_values(out, {}, CASES["read_spec_pdf_scan"])) == []
    assert failed(checks.check_read_values(out, {}, {**CASES["read_spec_txt"], "answers": "spec_pdf_scan.pdf"}))  # 글 파일이면 인용 필요


# ---- T2-02 원문에 없는 값은 버려짐 ----
def test_ungrounded_fields_are_caught():
    case = CASES["read_drop_ungrounded"]
    assert failed(checks.check_read_none(good_read("spec_txt.txt"), {}, case)) == []
    bad = good_read("spec_txt.txt")
    bad["products"][0].append({"key": "lead", "value": "45", "quote": "", "sure": False})
    assert failed(checks.check_read_none(bad, {}, case)) == ["원문에 없는 칸이 비어 있음", "원문 인용이 안 맞는 값이 없음"]
    assert failed(checks.check_read_none({"products": [], "brand": []}, {}, case)) == ["읽은 칸이 1개 이상 (빈 답으로 통과하지 않음)"]


def test_server_drops_value_not_in_text_so_scoring_passes(monkeypatch):
    """AI가 원문에 없는 최소 납기·가격을 지어내도 글만 올린 경우 서버가 버려 채점이 통과."""
    text = "\n".join(f"{m['name']} 렌즈 제외 {m['values']['weight_g']}g" for m in ANS["spec_txt.txt"]["models"])
    fake = {"products": [{"fields": [{"key": "name", "value": "무영 M-07", "quote": "무영 M-07"},
                                       {"key": "weight", "value": "14", "quote": "렌즈 제외 14g"},
                                       {"key": "lead", "value": "45", "quote": "납기 45일"}, {"key": "price", "value": "high", "quote": "고가"}]}],
            "brand": [], "glasses": []}
    monkeypatch.setattr(llm, "ask", lambda name, *a, **k: {"problems": []} if name == "review" else fake)
    out = tasks.read_files([("a.txt", text.encode())], "")
    assert failed(checks.check_read_none(out, {}, CASES["read_drop_ungrounded"])) == []


# ---- T2-03 거절 (서버 규칙을 실제 서버 코드로) ----
def test_harness_limits_case_against_real_server_code():
    """하네스의 read_limits_server 시험(7개째·hwp·암호 PDF)을 서버 코드(AI 부름 없음)로 돌려 통과."""
    r = h.run_case(client, "", "t", CASES["read_limits_server"], DATA)
    assert r["status"] == "passed" and r["score"] == 1.0, r["message"]


def post_files(files):
    return client.post("/ai/read", files=[("files", (n, d, "application/pdf")) for n, d in files])


def test_seventh_file_is_refused_with_notice():
    r = post_files([(f"{i}.txt", b"x") for i in range(7)])
    assert r.status_code == 400 and "6개" in r.json()["detail"]


def test_11mb_file_and_15mb_total_are_refused_with_notice():
    r = post_files([("big.pdf", b"%PDF-1.4\n" + b"0" * 11_000_000)])
    assert r.status_code == 400 and "10MB" in r.json()["detail"]
    r = post_files([("a.pdf", b"%PDF-1.4\n" + b"0" * 7_500_000), ("b.pdf", b"%PDF-1.4\n" + b"0" * 7_500_000)])
    assert r.status_code == 400 and "14MB" in r.json()["detail"]


def test_hwp_and_locked_pdf_come_back_with_file_error(monkeypatch):
    monkeypatch.setattr(llm, "ask", lambda *a, **k: pytest.fail("거절된 파일로 AI를 부르면 안 됨"))
    for spec in ({"fixture": "specs/spec.hwp"}, {"locked_pdf": True}):
        (_, (name, data, _t)), = h.upload([spec])
        body = post_files([(name, data)]).json()
        assert body["products"] == [] and body["files"][0]["error"], name


def test_limits_scoring_fails_when_notice_missing():
    got = [{"label": "7개째", "status": 200, "body": {"files": []}, "want": {"expect_status": 400, "expect_text": "6개"}}]
    assert failed(checks.check_limits(got, {}, {})) == ["7개째"]


# ---- 연도 상한 (9절 17) ----
def test_year_upper_bound_follows_this_year():
    nxt = date.today().year + 1
    assert rules.clean_value("year", str(nxt)) == str(nxt) and rules.clean_value("year", str(nxt + 1)) is None
    assert rules.clean_value("year", "1939") is None and "2026" not in Path(rules.__file__).read_text(encoding="utf-8").split("RANGES = ")[1].splitlines()[0]


def test_web_year_upper_bound_is_not_hardcoded():
    studio = (Path(__file__).resolve().parents[3] / "apps" / "web" / "js" / "studio.js").read_text(encoding="utf-8")
    assert "num(t, 1940, new Date().getFullYear() + 1)" in studio and "1940, 2026" not in studio


# ---- T2-05 사진 읽기 ----
def look(monkeypatch, answer):
    monkeypatch.setattr(llm, "ask", lambda *a, **k: answer)
    monkeypatch.setattr(tasks.docs, "small_jpeg", lambda photo, side: photo)
    monkeypatch.setattr(llm, "image_part", lambda *a, **k: {})
    return tasks.look_photo(b"x")


FRAME = {"glasses": "yes", "type": "optical", "shape": "round", "rim": "full", "colors": ["black", "pink"], "material": "metal", "why": "가는 금속 테"}


def test_look_values_are_choices_and_metal_is_vocab_value(monkeypatch):
    out = look(monkeypatch, FRAME)
    assert dict((f["key"], f["value"]) for f in out["fields"])["material"] == "금속"  # 9절 22: 분류표 값
    assert failed(checks.check_look_choice(out, {}, CASES["look_frame_metal"])) == []
    assert failed(checks.check_look(out, {}, {})) == []  # T9-02 분류표 채점도 통과


def test_look_scoring_catches_old_material_text_and_free_values():
    old = {"glasses": True, "fields": [{"key": "material", "value": "금속테 (티타늄인지 확인 필요)"}, {"key": "shape", "value": "heart"}]}
    assert failed(checks.check_look_choice(old, {}, {})) == ["값이 모두 정해진 선택지 안"]
    assert failed(checks.check_look(old, {}, {})) == ["material 값이 분류표 값", "shape 값이 분류표 값"]  # 옛 글 "금속테 (…)"는 분류표 값이 아님. 새 값 "금속"은 위 시험에서 통과


def test_not_glasses_photo_says_not_glasses(monkeypatch):
    out = look(monkeypatch, {"glasses": "no"})
    assert out == {"fields": [], "glasses": False, "why": ""}
    assert failed(checks.check_look_none(out, {}, {})) == []
    assert failed(checks.check_look_none({"glasses": True, "fields": [{"key": "shape", "value": "round"}]}, {}, {})) == ["안경 아님으로 읽음", "칸을 채우지 않음"]


# ---- 웹 코드 (T2-03, T2-04) ----
def web(name):
    return (Path(__file__).resolve().parents[3] / "apps" / "web" / "js" / name).read_text(encoding="utf-8")


def test_web_tells_about_files_over_six_and_does_not_slice_silently():
    ai = web("ai.js")
    assert "const READ_MAX = 6" in ai and "나머지 ${r.over}개는 다시 올려 주세요" in ai and "[...files].slice(0, 6)" not in ai


def test_bulk_upload_goes_through_storage_helper():
    bulk = web("catalog_bulk.js")
    assert bulk.count("readUpload(") == 2 and 'callAI("read"' not in bulk
    assert "> DIRECT" in web("ai.js")


# ---- 기준 목록의 시험 이름이 모두 있음 ----
def test_every_t2_case_name_exists_in_harness_or_e2e():
    root = Path(__file__).resolve().parents[3]
    items = json.loads((root / "apps" / "admin" / "sql" / "check_items_v1.json").read_text(encoding="utf-8"))
    want = set()
    for it in _all_items(items):
        if it.get("track") == "T2":
            want |= set(it["case_names"])
    e2e = (root / "apps" / "web" / "tests" / "e2e" / "cases" / "t2_read.py").read_text(encoding="utf-8")
    have = set(CASES) | set(re.findall(r"^def (\w+)\(page", e2e, re.M))
    assert want and want <= have, sorted(want - have)
    assert all(c.get("ready", True) for c in CASES.values())  # T2는 기능이 모두 있어 미구현(ready:false)이 없음


def _all_items(node):
    if isinstance(node, dict):
        if "case_names" in node:
            yield node
        for v in node.values():
            yield from _all_items(v)
    elif isinstance(node, list):
        for v in node:
            yield from _all_items(v)
