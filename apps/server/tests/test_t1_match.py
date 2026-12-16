"""T1 매칭: 서버 shops·brands와 하네스 채점(tests/harness/checks_t1.py)을 가짜 AI 답으로 확인합니다. 실제 AI를 부르지 않습니다.

하네스 시험 입력(cases/t1_match.json)을 그대로 서버 함수에 넣어, 시험이 쓰는 기대값(price_hit 등)이 서버와 맞는지 봅니다.
"""

import importlib.util
import json
from pathlib import Path

import pytest

from src.agent import llm, tasks

HERE = Path(__file__).resolve().parent / "harness"


def _load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


checks = _load("checks_t1", HERE / "checks_t1.py")
FILE = json.loads((HERE / "cases" / "t1_match.json").read_text(encoding="utf-8"))
SHARED = json.loads((HERE / "shared.json").read_text(encoding="utf-8"))
CASES = {c["name"]: c for c in FILE["cases"]}


def body(name):
    case = CASES[name]
    return {k: (SHARED[v[1:]] if isinstance(v, str) and v.startswith("$") else v) for k, v in case["body"].items()}


def fake(monkeypatch, *answers):
    left = list(answers)

    def ask(name, *a, **k):
        if name == "review" and not (left and "problems" in left[0]):
            return {"problems": []}
        return left.pop(0)
    monkeypatch.setattr(llm, "ask", ask)


def run_shops(monkeypatch, name, ai_picks):
    fake(monkeypatch, {"picks": ai_picks})
    b = body(name)
    out = tasks.shops(b["facts"], b["wants"], b["shops"])
    case = dict(CASES[name], body=b)
    return out, case, b["facts"]


def failed(result):
    return [n for n, ok, _ in result if not ok]


def test_every_t1_case_has_a_known_kind_and_items():
    for c in FILE["cases"]:
        assert c["items"] and all(i.startswith("T1-") for i in c["items"]), c["name"]
        if c.get("ready", True):
            assert c["kind"] in checks.CHECKS or c["kind"] == "shops", c["name"]


def test_web_format_input_gets_price_and_age_hit_100(monkeypatch):
    """T1-02: 웹이 보내는 글 모양 입력에서 서버가 비교한 price_hit·age_hit이 기대와 같음 (가짜 AI)."""
    ai = [{"id": i, "needs": 80, "see": 80, "reason": ""} for i in ("S1", "S2", "S3")]
    out, case, facts = run_shops(monkeypatch, "shops_web_format_hits", ai)
    assert failed(checks.check_shops_hits(out, facts, case)) == []
    assert (out["picks"][0]["id"], out["picks"][0]["price_hit"], out["picks"][0]["age_hit"]) == ("S1", 100, 100)


def test_old_code_shape_input_would_not_hit():
    """shared.json의 price·ages 코드 모양은 서버가 읽는 칸(가격대·나이대)이 아님: 이 모양으로는 100이 못 나옴 (옛 하네스 입력의 문제)."""
    s = SHARED["shops"][0]
    assert "가격대" not in s and "나이대" not in s


def test_missing_shop_gets_no_fake_score(monkeypatch):
    """T1-06: AI가 빠뜨린 안경원은 점수·선이 없고 목록 끝에 남음."""
    ai = [{"id": "M1", "needs": 90, "see": 70, "reason": ""}, {"id": "M2", "needs": 60, "see": 60, "reason": ""}]
    out, case, facts = run_shops(monkeypatch, "shops_missing_no_fake", ai)
    assert failed(checks.check_shops_missing(out, facts, case)) == []
    by = {p["id"]: p for p in out["picks"]}
    assert len(by) == 5 and [p["id"] for p in out["picks"][:2]] == ["M1", "M2"]
    for i in ("M3", "M4", "M5"):
        assert by[i]["judged"] is False and by[i]["score"] is None and by[i]["needs"] is None and by[i]["fit"] == "AI 판단 없음"


def test_check_catches_fake_fifty():
    fakeout = {"picks": [{"id": "M1", "judged": True, "needs": 50, "see": 50, "score": 50, "reason": ""}]}
    assert "모름(50)으로 채운 가짜 점수 없음" in failed(checks.check_shops_missing(fakeout, {}, {}))


def test_want_and_stock_reach_the_ai_and_decide_the_order(monkeypatch):
    """T1-05: 더필요한것·지금들이는것이 AI 입력에 그대로 들어가고, 그것에 맞는 곳이 첫째일 때 통과."""
    sent = {}

    def ask(name, data, *a, **k):
        if name == "review":
            return {"problems": []}
        sent.update(data)
        return {"picks": [{"id": "W1", "needs": 95, "see": 80, "reason": "'소재 티타늄'을 찾는 곳인데, 이 안경은 앞이 순티타늄입니다."},
                          {"id": "W2", "needs": 20, "see": 50, "reason": ""}]}
    monkeypatch.setattr(llm, "ask", ask)
    b = body("shops_want_stock_used")
    out = tasks.shops(b["facts"], b["wants"], b["shops"])
    assert "소재 티타늄" in str(sent["shops"][0]["더필요한것"]) and "지금들이는것" in sent["shops"][0]
    case = dict(CASES["shops_want_stock_used"], body=b)
    assert failed(checks.check_shops_wants(out, b["facts"], case)) == []
    wrong = {"picks": [{"id": "W2", "reason": "x"}, {"id": "W1", "reason": "y"}]}
    assert "W1가 첫째" in failed(checks.check_shops_wants(wrong, b["facts"], case))


def _brands(monkeypatch, name, ai):
    fake(monkeypatch, ai)
    b = body(name)
    out = tasks.brands(b["shop"], b["brands"])
    return out, dict(CASES[name], body=b)


def ev(i, key):
    return {"id": i, "key": key}


def test_brands_comfort_first_and_material_only(monkeypatch):
    why = {"reason": "착용감을 보신다면 가상 모델 가가 14g으로 가장 가볍습니다.", "evidence": [ev("G1", "weight")], "want": "착용감"}
    # 착용감 시험은 안경원 웹 E2E(brand_match_style_comfort)에 있어, 같은 채점 함수만 여기서 확인
    out, case = _brands(monkeypatch, "brand_match_style_material", {"picks": [], "items": [{"id": "G1", **why}, {"id": "G4", **why, "evidence": [ev("G4", "weight")]}], "sets": []})
    case = dict(case, expect="G1", only=None)
    assert failed(checks.check_brands_first(out, {}, case)) == []
    assert "G1가 첫째" in failed(checks.check_brands_first({"items": [{"id": "G4"}, {"id": "G1"}]}, {}, case))
    why_m = {"reason": "소재를 보신다면 앞이 티타늄입니다.", "evidence": [ev("G3", "material")], "want": "소재"}
    out, case = _brands(monkeypatch, "brand_match_style_material", {"picks": [], "items": [{"id": "G3", **why_m}], "sets": []})
    assert failed(checks.check_brands_first(out, {}, case)) == []
    bad = {"items": [{"id": "G2"}]}
    assert "기준에 맞는 안경만" in failed(checks.check_brands_first(bad, {}, case))


def test_brands_reason_grounded(monkeypatch):
    why = {"reason": "착용감을 보신다면 가상 모델 가가 14g입니다.", "evidence": [ev("G1", "weight")], "want": "착용감"}
    out, case = _brands(monkeypatch, "brand_match_reason_grounded", {"picks": [{"id": "F1", **why, "unknown": ""}], "items": [], "sets": []})
    res = checks.check_brands_grounded(out, {}, case)
    assert failed(res) == []
    invented = {"checked": True, "items": [{"id": "G1", "reason": "9g으로 가볍습니다.", "evidence": [ev("G1", "weight")]}]}
    assert "이유에 없는 숫자·과장 없음" in failed(checks.check_brands_grounded(invented, {}, case))
    noev = {"checked": True, "items": [{"id": "G1", "reason": "좋습니다", "evidence": []}]}
    assert "모든 이유에 근거가 있고 근거 값이 입력에 있음" in failed(checks.check_brands_grounded(noev, {}, case))


def test_inputs_are_fictional_only():
    text = json.dumps(FILE, ensure_ascii=False)
    assert "가상" in text and "@" not in text and "010" not in text


def test_group_cases_are_unimplemented():
    assert {n for n, c in CASES.items() if c.get("ready") is False} == {"group_incremental_add", "group_regroup_stable"}


def test_brands_gets_want_and_stock_in_body():
    shop = CASES["brand_match_style_material"]["body"]["shop"]
    assert shop["want"] and shop["stock"]


@pytest.mark.parametrize("name", ["shops_fit_first"])
def test_fit_first_input_is_web_shape(name):
    shops = CASES[name]["body"]["shops"]
    assert all("가격대" in s and "나이대" in s for s in shops)


def test_runner_knows_t1_kinds_and_unimpl_group_cases():
    """run_harness가 T1 채점을 읽어 시험을 돌리고, 그룹핑 시험은 unimpl로 남김."""
    import httpx
    h = _load("run_harness_t1", HERE / "run_harness.py")
    data = h.load()
    answer = {"picks": [{"id": "M1", "judged": True, "needs": 90, "see": 70, "score": 80, "reason": ""},
                        {"id": "M2", "judged": False, "needs": None, "see": None, "score": None, "reason": ""}]}
    client = httpx.Client(transport=httpx.MockTransport(lambda q: httpx.Response(200, json=answer)))
    cases = {c["name"]: c for c in data["cases"]}
    r = h.run_case(client, "https://x.vercel.app", "t", cases["shops_missing_no_fake"], data)
    assert r["status"] == "passed" and r["detail"]["track"] == "T1" and r["detail"]["items"] == ["T1-06"]
    r = h.run_case(client, "https://x.vercel.app", "t", cases["group_regroup_stable"], data)
    assert r["status"] == "unimpl" and r["detail"]["items"] == ["T1-09"]
