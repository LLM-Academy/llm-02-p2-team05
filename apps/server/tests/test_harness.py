"""AI 하네스(tests/harness/run_harness.py)의 채점. 실제 AI를 부르지 않고 가짜 서버 응답으로 확인합니다."""

import importlib.util
import json
import re
from pathlib import Path

import httpx
import pytest

HERE = Path(__file__).resolve().parent / "harness"
spec = importlib.util.spec_from_file_location("run_harness", HERE / "run_harness.py")
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)
DATA = h.load()
CASES = {c["name"]: c for c in DATA["cases"]}
BASE_KINDS = {"summary", "shops", "copy", "message"}  # GOOD 답 하나로 채점되는 종류. 트랙이 더한 채점(checks_t*.py)은 그 트랙 시험(test_t1_match.py 등)에서 봄
READY = [n for n, c in CASES.items() if c["ready"] and c["kind"] in BASE_KINDS]

GOOD = {
    "/ai/summary": {"strengths": [{"name": "가벼운 무게", "evidence": ["무게"]}], "customer": "편한 안경을 찾는 손님", "nature": "기능", "conflicts": []},
    "/ai/shops": {"picks": [{"id": "S1", "reason": "편한 착용감을 찾는 손님이 많음", "unknown": ""}]},
    "/ai/copy": {"copy": {"lead": {"en": "Light at 14g", "ko": "14g으로 가볍습니다", "evidence": ["무게"]}, "sub": None, "points": [], "brand": []},
                 "dropped": [], "checked": True},
    "/ai/design": {"look": {}, "css": "", "html": "", "why": "", "missed": "", "tpl": "a", "dropped": [], "checked": True},
    "/ai/shop_look": {"out": {"vibe": ["밝은"], "display": {"type": ["optical"], "material": ["metal"]}, "gaps": [{"label": "무테 티타늄", "spec": {"rim": ["rimless"]}}], "summary": "금속 테가 많은 진열", "unclear": []}, "source": "ai"},
    "/ai/message": {"subject": "무영 M-07 소개", "body": "안녕하세요.\n14g으로 가벼운 안경을 소개합니다."},
}


def run(case_name: str, answer: dict | None = None, code: int = 200) -> dict:
    case = CASES[case_name]
    reply = GOOD[case["route"]] if answer is None else answer
    client = httpx.Client(transport=httpx.MockTransport(lambda q: httpx.Response(code, json=reply if code == 200 else {"detail": "바쁨"})))
    return h.run_case(client, "https://x.vercel.app", "t", case, DATA)


@pytest.mark.parametrize("name", READY)
def test_good_answers_pass(name):
    r = run(name)
    assert r["status"] == "passed" and r["score"] == 1.0, r["message"]


def test_cases_use_only_fictional_names():
    text = json.dumps(DATA, ensure_ascii=False)
    assert "가상" in text and "@" not in text and "010" not in text


def test_old_five_names_kept():
    """옛 하네스 이름 5개는 그대로 (라운드 비교가 끊기지 않게)."""
    assert {"summary_basic", "shops_fit_first", "copy_basic", "copy_no_hype_from_bait", "message_basic"} <= set(READY)


def test_every_case_has_track_and_items():
    for c in DATA["cases"]:
        assert re.fullmatch(r"T\d{1,2}", c["track"]) and c["items"], c["name"]
        assert all(i.startswith(c["track"] + "-") for i in c["items"]), c["name"]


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


def test_unimpl_case_is_not_run_and_not_a_failure():
    called = []
    client = httpx.Client(transport=httpx.MockTransport(lambda q: called.append(q) or httpx.Response(500)))
    r = h.run_case(client, "https://x.vercel.app", "t", {"name": "later", "track": "T8", "items": ["T8-01"], "ready": False}, DATA)
    assert r["status"] == "unimpl" and r["score"] is None and not called
    assert r["detail"] == {"track": "T8", "items": ["T8-01"], "shots": [], "broken_images": [], "page_errors": [], "output_ref": None}
    assert h.overall([r, {"status": "passed"}]) == "passed"
    assert h.overall([r, {"status": "failed"}, {"status": "passed"}]) == "failed"
    assert h.overall([r, {"status": "error"}, {"status": "failed"}]) == "error"


def test_ai_answer_is_kept_for_the_review(tmp_path):
    outs = {}
    client = httpx.Client(transport=httpx.MockTransport(lambda q: httpx.Response(200, json=GOOD["/ai/summary"])))
    r = h.run_case(client, "https://x.vercel.app", "t", CASES["summary_basic"], DATA, outs)
    assert r["detail"]["output_ref"] == "summary_basic" == next(iter(outs))
    assert outs["summary_basic"]["response"] == GOOD["/ai/summary"] and outs["summary_basic"]["http"] == 200
    assert outs["summary_basic"]["request"]["facts"]["이름"] == DATA["facts"]["이름"]


def _fake_main(tmp_path, *extra):
    def answer(q):
        return httpx.Response(200, json=GOOD["/" + q.url.path.lstrip("/")])
    out, ai = tmp_path / "harness.json", tmp_path / "harness-out.json"
    default, extra = not extra, extra or ("--only", "T2,T3,T4,T5,T8,T9")  # T1은 입력마다 다른 답이 있어야 해 GOOD 하나로는 채점하지 않음 (test_t1_match.py)
    with pytest.MonkeyPatch.context() as mp:
        if default:  # T2 파일 읽기·사진 시험은 시험마다 다른 답이 있어야 해 GOOD 하나로는 채점하지 않음 (test_t2_read.py)
            real = h.load
            mp.setattr(h, "load", lambda *a, **k: (lambda d: d | {"cases": [c for c in d["cases"] if c.get("route") not in ("/ai/read", "/ai/look")]})(real(*a, **k)))
        status = h.main(["--target", "https://x.vercel.app", "--out", str(out), "--ai-out", str(ai), *extra], httpx.MockTransport(answer))
    return status, json.loads(out.read_text(encoding="utf-8")), json.loads(ai.read_text(encoding="utf-8"))


def test_main_writes_result_in_agreed_shape(tmp_path, monkeypatch):
    monkeypatch.setattr(h, "login", lambda: "fake-token")
    status, result, ai = _fake_main(tmp_path)
    assert status == result["status"] == "passed" and result["web"] == "harness"
    by = {c["name"]: c for c in result["cases"]}
    assert by["summary_basic"]["status"] == "passed" and by["summary_basic"]["detail"]["track"] == "T2"
    assert by["shop_look_fields"]["status"] == "passed" and by["shop_look_fields"]["detail"]["items"] == ["T8-01"]  # F3 병합 뒤 ready 켬
    for c in result["cases"]:
        assert {"name", "status", "ms", "message", "score", "detail"} <= set(c)
        assert {"track", "items", "shots", "broken_images", "page_errors", "output_ref"} <= set(c["detail"])
        if c["status"] != "unimpl":
            assert c["detail"]["output_ref"] in ai["cases"]


def test_main_only_track_and_no_login_when_nothing_ready(tmp_path, monkeypatch):
    def no_login():
        raise AssertionError("돌릴 시험이 없으면 로그인하지 않습니다")
    monkeypatch.setattr(h, "login", no_login)
    later = {"name": "later", "track": "T8", "items": ["T8-01"], "ready": False, "route": "/ai/x", "kind": "look_fields", "body": {}}  # T8이 켜져 임시 시험으로 확인
    monkeypatch.setattr(h, "load", lambda *a, **k: DATA | {"cases": [later]})
    status, result, ai = _fake_main(tmp_path, "--only", "T8")
    assert status == "passed" and ai["cases"] == {}
    assert {c["status"] for c in result["cases"]} == {"unimpl"}


def test_main_login_failure_is_error_not_crash(tmp_path, monkeypatch):
    monkeypatch.setattr(h, "login", lambda: (_ for _ in ()).throw(SystemExit("로그인 못함")))
    status, result, _ = _fake_main(tmp_path, "--only", "T1")
    assert status == "error" and result["cases"][-1]["name"] == "준비"
