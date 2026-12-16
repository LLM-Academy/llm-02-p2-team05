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
DATA, CASE_LIST = h.load_cases(HERE / "cases")
CASES = {c["name"]: c for c in CASE_LIST}
OLD_NAMES = {"summary_basic", "shops_fit_first", "copy_basic", "copy_no_hype_from_bait", "message_basic"}  # 이름을 바꾸지 않음

GOOD = {
    "/ai/summary": {"strengths": [{"name": "가벼운 무게", "evidence": ["무게"]}], "customer": "편한 안경을 찾는 손님", "nature": "기능", "conflicts": []},
    "/ai/shops": {"picks": [{"id": "S1", "reason": "편한 착용감을 찾는 손님이 많음", "unknown": ""}]},
    "/ai/copy": {"copy": {"lead": {"en": "Light at 14g", "ko": "14g으로 가볍습니다", "evidence": ["무게"]}, "sub": None, "points": [], "brand": []},
                 "dropped": [], "checked": True},
    "/ai/message": {"subject": "무영 M-07 소개", "body": "안녕하세요.\n14g으로 가벼운 안경을 소개합니다."},
}


def run(case_name: str, answer: dict | None = None, code: int = 200, outputs: dict | None = None) -> dict:
    case = CASES[case_name]
    reply = GOOD[case["route"]] if answer is None else answer
    client = httpx.Client(transport=httpx.MockTransport(lambda q: httpx.Response(code, json=reply if code == 200 else {"detail": "바쁨"})))
    return h.run_case(client, "https://x.vercel.app", "t", case, DATA, outputs)


READY = [n for n, c in CASES.items() if c.get("ready", True)]


@pytest.mark.parametrize("name", READY)
def test_good_answers_pass(name):
    r = run(name)
    assert r["status"] == "passed" and r["score"] == 1.0, r["message"]


def test_cases_use_only_fictional_names():
    text = json.dumps(DATA, ensure_ascii=False)
    assert "가상" in text and "@" not in text and "010" not in text
    fx = "".join(p.read_text(encoding="utf-8") for p in (HERE.parent / "fixtures").glob("*.json"))
    assert "@" not in fx and "010" not in fx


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


def test_old_names_kept_and_track_files_match():
    assert OLD_NAMES <= set(CASES)
    assert {c["track"] for c in CASE_LIST} >= {"T1", "T2", "T3", "T5", "T8"}


def test_not_ready_case_is_unimpl_and_skips_the_server():
    def boom(q):
        raise AssertionError("ready:false는 서버를 부르면 안 됨")
    case = CASES["shop_look_fields"]
    r = h.run_case(httpx.Client(transport=httpx.MockTransport(boom)), "https://x.vercel.app", "t", case, DATA, {})
    assert r["status"] == "unimpl" and r["score"] is None and r["detail"]["track"] == "T8" and r["detail"]["items"] == ["T8-01"]


def test_answer_is_kept_in_outputs_and_referenced():
    out: dict = {}
    r = run("summary_basic", outputs=out)
    assert r["detail"]["output_ref"] == "summary_basic" and out["summary_basic"]["answer"]["customer"]
    assert r["detail"]["track"] == "T2" and r["detail"]["shots"] == [] and r["detail"]["broken_images"] == [] and r["detail"]["page_errors"] == []


def test_error_answer_is_kept_too():
    out: dict = {}
    run("summary_basic", code=503, outputs=out)
    assert out["summary_basic"]["status_code"] == 503


def test_only_filters_tracks():
    _, cases = h.load_cases(HERE / "cases", {"T3"})
    assert {c["name"] for c in cases} == {"copy_basic", "copy_no_hype_from_bait"}
