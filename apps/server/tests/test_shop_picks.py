"""② B6 shop_picks. 가짜 LLM·가짜 Supabase만 씁니다 (실제 AI를 부르지 않음). 입력은 모두 지어낸 값."""

import pytest
from fastapi.testclient import TestClient

from src import supabase
from src.agent import llm, review, shop_picks
from src.agent.registry import run_agent
from src.main import app
from tests.test_shop_agents import db, fake_llm  # noqa: F401

client = TestClient(app)
ITEMS = [
    {"id": "G01", "brand": "예시 공장 가", "name": "예시 모델 A", "kind": "optical", "material": "티타늄", "weight": 20, "colors": 3, "moq": 30, "lead": 28, "sample": "유료"},
    {"id": "G03", "brand": "예시 공장 나", "name": "예시 모델 C", "kind": "optical", "material": "TR90", "weight": 14, "colors": 2, "moq": 30},
    {"id": "G05", "brand": "예시 공장 다", "name": "예시 모델 E", "kind": "sun", "material": "울템", "weight": 15, "colors": 5, "moq": 100, "lead": 26},
]
WANTS = [{"id": "w1", "label": "가벼운 안경", "spec": {"weight_max": 18, "type": ["optical"]}, "priority": 1},
         {"id": "w2", "label": "적게 들이는 선글라스", "spec": {"type": ["sun"], "moq_max": 50}}]
BODY = {"shop": {"area": "대구 북구", "ages": ["middle"], "intro": "010-1234-5678"}, "wants": WANTS, "items": ITEMS}


@pytest.fixture(autouse=True)
def _no_review(monkeypatch):
    monkeypatch.setattr(shop_picks, "review", lambda *a, **k: ({}, True))


def pick(i, reason, ev=("weight",), unknown=""):
    return {"id": i, "reason": reason, "evidence": [{"id": i, "key": k} for k in ev], "unknown": unknown}


def run(monkeypatch, db, answer, body=BODY):
    asked = fake_llm(monkeypatch, answer)
    return run_agent("shop_picks", shop_picks.PicksIn(**body), token="t", subject=None, request_id="r"), asked


def test_candidates_are_filtered_by_card_in_code_before_ai(monkeypatch, db):
    res, asked = run(monkeypatch, db, {"by_want": []})
    cand = asked[0][1]["candidates"]
    assert [c["id"] for c in cand["w1"]] == ["G03"]  # 18g 이하이고 안경: A는 20g, E는 선글라스
    assert [c["id"] for c in cand["w2"]] == []  # 선글라스는 E뿐이고 최소 주문 100장이라 50장 이하에서 빠짐


def test_contact_is_masked_and_name_never_sent(monkeypatch, db):
    _, asked = run(monkeypatch, db, {"by_want": []})
    assert "010-1234" not in str(asked[0][1])


def test_review_ai_gets_masked_allowlisted_facts(monkeypatch, db):
    seen = []
    monkeypatch.setattr(shop_picks, "review", lambda task, facts, lines, **k: (seen.append(facts) or ({}, True)))
    body = {**BODY, "shop": {**BODY["shop"], "owner": "홍길동", "area": "대구 010-1234-5678"}, "wants": [{**WANTS[0], "note": "연락은 010-9999-8888"}, WANTS[1]]}
    ans = {"by_want": [{"want_id": "w1", "picks": [pick("G03", "예시 모델 C의 무게가 14g입니다.")], "none_reason": ""}]}
    run(monkeypatch, db, ans, body)
    text = str(seen[0])
    assert "010-" not in text and "홍길동" not in text and "owner" not in text


def test_good_pick_is_kept_with_checked_evidence(monkeypatch, db):
    ans = {"by_want": [{"want_id": "w1", "picks": [pick("G03", "예시 모델 C의 무게가 14g이라 가벼운 안경 카드에 맞습니다.")], "none_reason": ""}]}
    res, _ = run(monkeypatch, db, ans)
    p = res.out["by_want"][0]["picks"][0]
    assert res.source == "ai" and p["id"] == "G03" and p["evidence"][0]["text"] == "무게 14g"
    assert res.out["checked"] is True
    assert [r["want_id"] for r in res.out["by_want"]] == ["w1", "w2"]  # 빠뜨린 카드도 빈 줄로


def test_code_drops_bad_picks(monkeypatch, db):
    ans = {"by_want": [{"want_id": "w1", "picks": [
        pick("G01", "예시 모델 A는 20g이라 가볍습니다."),  # 카드 무게 상한을 넘어 후보에 없음
        pick("G03", "예시 모델 C는 12g입니다."),  # 값에 없는 숫자
        pick("G03", "예시 모델 C는 무게가 14g으로 최고의 선택입니다."),  # 과장
        {"id": "G03", "reason": "근거 없는 말입니다.", "evidence": [], "unknown": ""},
        pick("G03", "예시 모델 C의 색 수가 9가지입니다.", ("colors",)),  # 근거 값이 실제와 다름은 숫자 검사로
        pick("G03", "예시 모델 C의 무게가 14g입니다."),
        pick("G03", "예시 모델 C의 무게가 14g입니다. (중복)"),
        pick("ZZZ", "없는 안경의 무게가 14g입니다."),
    ], "none_reason": ""}, {"want_id": "nope", "picks": [pick("G03", "다른 카드입니다 14g")], "none_reason": ""}]}
    res, _ = run(monkeypatch, db, ans)
    picks = res.out["by_want"][0]["picks"]
    assert [p["id"] for p in picks] == ["G03"] and picks[0]["reason"].endswith("14g입니다.")
    assert [r["want_id"] for r in res.out["by_want"]] == ["w1", "w2"]


def test_review_ai_can_drop_a_pick(monkeypatch, db):
    monkeypatch.setattr(shop_picks, "review", lambda task, facts, lines, **k: ({0: "카드와 맞지 않음"}, True))
    ans = {"by_want": [{"want_id": "w1", "picks": [pick("G03", "예시 모델 C의 무게가 14g입니다.")], "none_reason": "이유"}]}
    res, _ = run(monkeypatch, db, ans)
    assert res.out["by_want"][0]["picks"] == []


def test_ai_failure_falls_back_to_rules(monkeypatch, db):
    res, _ = run(monkeypatch, db, llm.AIError("down"))
    assert res.source == "fallback" and res.out["checked"] is False
    w1 = res.out["by_want"][0]["picks"]
    assert [p["id"] for p in w1] == ["G03"] and "14g" in w1[0]["evidence"][0]["text"]
    assert res.out["by_want"][1]["picks"] == [] and res.out["by_want"][1]["none_reason"]


def test_input_limits():
    from pydantic import ValidationError
    with pytest.raises(ValidationError):
        shop_picks.PicksIn(shop={}, wants=[], items=ITEMS)
    with pytest.raises(ValidationError):
        shop_picks.PicksIn(shop={}, wants=WANTS * 4, items=ITEMS)


def test_route_returns_out_and_source(monkeypatch, db):
    fake_llm(monkeypatch, {"by_want": [{"want_id": "w1", "picks": [pick("G03", "예시 모델 C의 무게가 14g입니다.")], "none_reason": ""}]})
    app.dependency_overrides[supabase.login] = lambda: {"sub": "u"}
    try:
        r = client.post("/ai/shop_picks", json=BODY)
    finally:
        app.dependency_overrides.pop(supabase.login, None)
    assert r.status_code == 200, r.text
    assert r.json()["out"]["by_want"][0]["picks"][0]["id"] == "G03"
