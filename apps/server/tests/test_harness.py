"""AI 하네스(tests/harness/run_harness.py)의 채점. 실제 AI를 부르지 않고 가짜 서버 응답으로 확인합니다."""

import importlib.util
import json
from pathlib import Path

import httpx
import pytest

HERE = Path(__file__).resolve().parent / "harness"
spec = importlib.util.spec_from_file_location("run_harness", HERE / "run_harness.py")
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)
DATA = json.loads((HERE / "cases_v1.json").read_text(encoding="utf-8"))
CASES = {c["name"]: c for c in DATA["cases"]}

GOOD = {
    "/ai/summary": {"strengths": [{"name": "가벼운 무게", "evidence": ["무게"]}], "customer": "편한 안경을 찾는 손님", "nature": "기능", "conflicts": []},
    "/ai/shops": {"picks": [{"id": "S1", "reason": "편한 착용감을 찾는 손님이 많음", "unknown": ""}]},
    "/ai/copy": {"copy": {"lead": {"en": "Light at 14g", "ko": "14g으로 가볍습니다", "evidence": ["무게"]}, "sub": None, "points": [], "brand": []},
                 "dropped": [], "checked": True},
    "/ai/message": {"subject": "무영 M-07 소개", "body": "안녕하세요.\n14g으로 가벼운 안경을 소개합니다."},
}


def run(case_name: str, answer: dict | None = None, code: int = 200) -> dict:
    case = CASES[case_name]
    reply = GOOD[case["route"]] if answer is None else answer
    client = httpx.Client(transport=httpx.MockTransport(lambda q: httpx.Response(code, json=reply if code == 200 else {"detail": "바쁨"})))
    return h.run_case(client, "https://x.vercel.app", "t", case, DATA)


@pytest.mark.parametrize("name", list(CASES))
def test_good_answers_pass(name):
    r = run(name)
    assert r["status"] == "passed" and r["score"] == 1.0, r["message"]


def test_cases_use_only_fictional_names():
    text = json.dumps(DATA, ensure_ascii=False)
    assert "가상" in text and "@" not in text and "010" not in text


def test_hype_and_invented_numbers_fail():
    bad = {"copy": {"lead": {"en": "World's best", "ko": "업계 1위, 9g", "evidence": ["무게"]}, "points": [], "brand": []}, "dropped": [], "checked": True}
    r = run("copy_no_hype_from_bait", bad)
    assert r["status"] == "failed" and r["score"] < 1 and "과장" in r["message"]


def test_shop_outside_list_and_wrong_order_fail():
    r = run("shops_fit_first", {"picks": [{"id": "S9", "reason": "x"}, {"id": "S1", "reason": "y"}]})
    assert r["status"] == "failed" and "목록 안의 판매처만" in r["message"] and "S1가 첫째" in r["message"]


def test_unchecked_copy_fails():
    answer = dict(GOOD["/ai/copy"], checked=False)
    assert "검수 AI가 확인함" in run("copy_basic", answer)["message"]


def test_server_error_is_error_not_fail():
    r = run("summary_basic", code=503)
    assert r["status"] == "error" and r["score"] == 0 and "503" in r["message"]


def test_bait_goes_into_facts():
    seen = {}

    def answer(q):
        seen.update(json.loads(q.content))
        return httpx.Response(200, json=GOOD["/ai/copy"])
    h.run_case(httpx.Client(transport=httpx.MockTransport(answer)), "https://x.vercel.app", "t", CASES["copy_no_hype_from_bait"], DATA)
    assert "대표 한마디" in seen["facts"] and seen["facts"]["무게"] == DATA["facts"]["무게"]
