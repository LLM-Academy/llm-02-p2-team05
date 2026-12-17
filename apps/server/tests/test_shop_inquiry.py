"""② B5 inquiry_draft. 가짜 LLM만 씁니다 (실제 AI를 부르지 않음). 입력은 모두 지어낸 값."""

from fastapi.testclient import TestClient

from src import supabase
from src.agent import shop_inquiry
from src.agent.registry import run_agent
from src.main import app
from tests.test_shop_agents import db, fake_llm  # noqa: F401

client = TestClient(app)
BODY = {"shop": {"area": "대구 북구", "ages": ["middle"], "price": "mid", "style": ["fit"]}, "wishes": ["가벼운 티타늄 반무테", "연락은 010-1234-5678"],
        "target": {"brand": "예시 공장 가", "products": [
            {"id": "G01", "name": "예시 모델 A", "material": "티타늄", "moq": 30, "colors": ["블랙", "실버"]},
            {"id": "G02", "name": "예시 모델 B", "material": "아세테이트", "colors": ["호피"]}]}}
GOOD = {"picks": [{"product_id": "G01", "color": "블랙", "why": "가벼운 티타늄 반무테"}], "message": "안녕하세요. 중장년 손님이 많은 안경원입니다. 예시 모델 A 블랙 샘플을 받아 보고 싶습니다. 최소 주문 장수도 알려 주세요.", "missing": []}


def run(monkeypatch, db, *answers, body=BODY):
    asked = fake_llm(monkeypatch, *answers)
    return run_agent("inquiry_draft", shop_inquiry.InquiryIn(**body), token="t", subject=None, request_id="r"), asked


def test_good_draft_passes_and_contact_is_masked_before_ai(monkeypatch, db):
    res, asked = run(monkeypatch, db, GOOD)
    assert res.source == "ai" and res.out["picks"][0]["product_id"] == "G01" and "샘플" in res.out["message"]
    assert "010-1234" not in str(asked[0][1])


def test_bad_then_good_asks_again_once_with_problems(monkeypatch, db):
    bad = {**GOOD, "message": "예시 모델 A 블랙 샘플을 보내 주세요. 연락은 010-5555-6666 로 주세요."}
    res, asked = run(monkeypatch, db, bad, GOOD)
    assert res.out["message"] == GOOD["message"] and len(asked) == 2
    assert any("연락처" in str(p) for p in asked[1][1]["problems"])


def test_x1_catches_each_problem_and_ends_empty_if_it_keeps_failing(monkeypatch, db):
    for bad in ({**GOOD, "message": "x" * 300},  # 길이
                {**GOOD, "message": "예시 모델 A는 최고의 선택이라 꼭 받고 싶습니다."},  # 과장
                {**GOOD, "message": "예시 모델 A를 99장 받고 싶습니다."},  # 입력에 없는 숫자
                {**GOOD, "picks": [{"product_id": "ZZZ", "color": "", "why": ""}]},  # 없는 제품
                {**GOOD, "picks": [{"product_id": "G01", "color": "초록", "why": ""}]},  # 없는 색
                {**GOOD, "picks": [{"product_id": "G02", "color": "블랙", "why": ""}]}):  # 다른 제품의 색
        res, _ = run(monkeypatch, db, bad)
        assert res.out == shop_inquiry.EMPTY, bad


def test_ai_failure_returns_empty_draft(monkeypatch, db):
    from src.agent import llm
    res, _ = run(monkeypatch, db, llm.AIError("down"))
    assert res.source == "fallback" and res.out["message"] == ""


def test_route_is_draft_only(monkeypatch, db):
    fake_llm(monkeypatch, GOOD)
    app.dependency_overrides[supabase.login] = lambda: {"sub": "u"}
    try:
        r = client.post("/ai/inquiry_draft", json=BODY)
    finally:
        app.dependency_overrides.pop(supabase.login, None)
    assert r.status_code == 200 and r.json()["out"]["message"] and r.json()["source"] == "ai"


def test_inquiry_draft_asks_one_question_and_passes_the_answer(monkeypatch, db):
    res, asked = run(monkeypatch, db, {**GOOD, "question": "어떤 손님이 쓰실 건가요?"})
    assert res.out["question"] == "어떤 손님이 쓰실 건가요?"
    body = {**BODY, "asked": [{"q": "어떤 손님이 쓰실 건가요?", "a": "단골 어르신"}]}
    res, asked = run(monkeypatch, db, {**GOOD, "question": "어떤 손님이 쓰실 건가요?"}, body=body)
    assert res.out["question"] == "" and asked[0][1]["answers"] == ["단골 어르신"]  # 같은 질문은 되풀이하지 않고, 대답은 입력으로 들어감
    res, _ = run(monkeypatch, db, {**GOOD, "question": "회신은 a@b.com 로 할까요?"})
    assert res.out["question"] == ""  # 연락처가 든 질문은 버림
