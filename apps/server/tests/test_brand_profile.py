"""브랜드 상세 소개 칸(연혁, 만드는 생각, 공장, 만드는 순서, 품질)이 값 검사를 지나는지."""

from src.agent import rules


def test_profile_keys_are_brand_keys():
    assert set(rules.PROFILE) <= set(rules.BRAND)


def test_profile_text_keeps_lines_and_limits_length():
    assert rules.clean_value("history", " 2012 시작 \n\n 2016 사출기 ") == "2012 시작\n2016 사출기"
    assert len(rules.clean_value("factory", "가" * 900)) == 700
    assert rules.clean_value("process", "   \n  ") is None
