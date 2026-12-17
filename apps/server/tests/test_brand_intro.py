"""도매몰 브랜드관 소개 초안: 사실 안의 글만 남기고, 제품 이름·모르는 숫자는 빼고, 비어 있는 칸은 알려 주는지."""

from tests.test_page_read import db, fake_llm  # noqa: F401
from src.agent.registry import run_agent

FACTS = {"브랜드 이름": "바다안경", "시작한 해": "2012", "브랜드 이야기": "통영 바다에서 색을 가져옵니다", "브랜드 강점": "가벼움, 색"}
GOOD = {"tagline": "바다의 색을 입힌 안경", "intro": "2012년 통영에서 시작했습니다. 바다에서 색을 가져옵니다.",
        "philosophy": ["색은 바다에서 가져옵니다", "M-07 모델은 가볍습니다", "수상 100회", "약속을 지킵니다"],
        "highlights": [{"title": "바다의 색", "body": "통영 바다에서 색을 가져옵니다.", "evidence": ["브랜드 이야기"]},
                       {"title": "근거 없음", "body": "말만 있습니다.", "evidence": ["없는이름"]}]}


def test_brand_intro_drops_products_unknown_numbers_and_ungrounded(monkeypatch, db):
    fake_llm(monkeypatch, GOOD)
    r = run_agent("brand_intro", {"facts": FACTS, "strengths": ["가벼움"], "products": ["M-07"]})
    d = r.out["draft"]
    assert r.source == "ai"
    assert d["philosophy"] == ["색은 바다에서 가져옵니다", "약속을 지킵니다"]  # 제품 이름, 정보에 없는 숫자(100)가 든 줄은 뺌
    assert [h["title"] for h in d["highlights"]] == ["바다의 색"]  # 근거가 facts에 없는 것은 뺌
    assert {n["name"] for n in d["need"]} == {"브랜드 연혁", "공장과 생산 능력", "만드는 순서", "품질 검사와 불량 대응"}  # 지어낼 수 없는 칸은 알려 줌


def test_brand_intro_fallback_uses_only_given_facts(monkeypatch, db):
    fake_llm(monkeypatch, RuntimeError("ai off"))
    r = run_agent("brand_intro", {"facts": {**FACTS, "브랜드 연혁": "2012 시작"}, "strengths": ["가벼움"]})
    d = r.out["draft"]
    assert r.source == "fallback" and "2012년부터" in d["intro"] and "통영 바다" in d["intro"]
    assert "브랜드 연혁" not in {n["name"] for n in d["need"]}


def test_brand_intro_asks_one_question_and_uses_the_answer(monkeypatch, db):
    fake_llm(monkeypatch, {**GOOD, "question": "공장은 어디에 있나요?"})
    r = run_agent("brand_intro", {"facts": FACTS})
    assert r.out["question"] == "공장은 어디에 있나요?"
    # 대답을 받은 뒤: 같은 질문은 되풀이하지 않고, 대답을 근거로 쓴 강점이 남음 (대답 안의 숫자도 근거)
    answered = {"facts": FACTS, "asked": [{"q": "공장은 어디에 있나요?", "a": "통영에 있고 직원은 30명입니다"}]}
    fake_llm(monkeypatch, {**GOOD, "question": "공장은 어디에 있나요?",
                           "highlights": [{"title": "통영 공장", "body": "직원 30명이 만듭니다.", "evidence": ["대답 1"]}]})
    d = run_agent("brand_intro", answered).out
    assert d["question"] == ""
    assert [h["title"] for h in d["draft"]["highlights"]] == ["통영 공장"]


def test_brand_intro_stops_asking_after_two_and_drops_contact_questions(monkeypatch, db):
    two = [{"q": "하나?", "a": "가"}, {"q": "둘?", "a": "나"}]
    fake_llm(monkeypatch, {**GOOD, "question": "또 있나요?"})
    assert run_agent("brand_intro", {"facts": FACTS, "asked": two}).out["question"] == ""
    fake_llm(monkeypatch, {**GOOD, "question": "연락처 010-1234-5678 맞나요?"})
    assert run_agent("brand_intro", {"facts": FACTS}).out["question"] == ""
    fake_llm(monkeypatch, RuntimeError("ai off"))
    assert run_agent("brand_intro", {"facts": FACTS}).out["question"] == ""
