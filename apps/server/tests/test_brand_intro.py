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
