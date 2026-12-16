"""T8 매장 사진 → 매장 정보: 하네스 채점(tests/harness/checks_t8.py)을 가짜 AI 답으로 확인합니다. 실제 AI를 부르지 않습니다.

서버 shop_look(B1)에 사람을 말하는 가짜 답을 넣어도 걸러 내는지(T8-02), 걸러진 답이 채점을 통과하는지, 사람 말이 남은 답은 채점이 잡는지 봅니다.
"""

import importlib.util
import json
from pathlib import Path

from src.agent import llm
from src.agent.registry import run_agent
from tests.test_shop_agents import db, fake_llm, photo_b64  # noqa: F401  (db는 pytest 도구)

HERE = Path(__file__).resolve().parent / "harness"
spec = importlib.util.spec_from_file_location("checks_t8", HERE / "checks_t8.py")
checks = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checks)
CASES = {c["name"]: c for c in json.loads((HERE / "cases" / "t8_shop_photo.json").read_text(encoding="utf-8"))["cases"]}

LOOK = {"glasses": "yes", "vibe": ["밝은", "아늑한"], "display": {"type": ["optical"], "shape": ["round"], "material": ["metal"]},
        "gaps": [{"label": "무테 티타늄", "type": ["optical"], "shape": [], "rim": ["rimless"], "material": ["ti"], "color": []}],
        "summary": "라운드 금속테가 많이 보임", "unclear": []}
PEOPLE = {**LOOK, "vibe": ["밝은", "여성 손님이 많은"], "summary": "30대 직원이 웃고 있음", "unclear": ["손님 얼굴"]}


def run(case, answer, monkeypatch, db):
    fake_llm(monkeypatch, answer)
    out = run_agent("shop_look", {"photos": [photo_b64()]}).out
    return checks.CHECKS[CASES[case]["kind"]]({"out": out, "source": "ai"}, {}, CASES[case])


def failed(res):
    return [n for n, ok, _ in res if not ok]


def test_fields_good_answer_passes(monkeypatch, db):
    assert failed(run("shop_look_fields", LOOK, monkeypatch, db)) == []


def test_no_people_good_answer_passes(monkeypatch, db):
    assert failed(run("shop_look_no_people", LOOK, monkeypatch, db)) == []


def test_server_drops_people_words_so_scoring_passes(monkeypatch, db):
    """AI가 사람을 말해도 서버가 그 글을 버려 채점에 걸리지 않음 (T8-02: 말하지 않음)."""
    assert failed(run("shop_look_no_people", PEOPLE, monkeypatch, db)) == []


def test_scoring_catches_people_words_in_raw_answer():
    """서버를 거치지 않은 답에 사람 말이 있으면 채점이 잡음 (채점 자체가 느슨하지 않은지)."""
    bad = {"out": {"vibe": ["밝은"], "summary": "40대 손님이 앉아 있음", "gaps": [], "unclear": [], "display": {}}}
    assert "사람을 말한 글이 없음" in failed(checks.check_look_no_people(bad, {}, {}))


def test_scoring_catches_empty_and_out_of_list_values():
    assert "읽은 글이 1개 이상 (빈 답으로 통과하지 않음)" in failed(checks.check_look_no_people({"out": {}}, {}, {}))
    bad = {"out": {"vibe": ["밝은"], "display": {"material": ["wood"]}, "gaps": [], "summary": "x", "unclear": []}}
    assert "진열 값이 정해진 보기 안에 있음" in failed(checks.check_look_fields(bad, {}, {}))


def test_ai_down_gives_empty_and_fails_fields(monkeypatch, db):
    """AI가 안 되면 빈 초안 → 시험은 실패로 드러남 (조용히 통과하지 않음)."""
    assert "분위기·진열·요약 중 하나 이상이 채워짐" in failed(run("shop_look_fields", llm.AIError("x"), monkeypatch, db))


def test_case_photos_are_fixture_pictures_within_six():
    """시험 입력은 지어낸 그림(fixtures/photos)이고 6장 안쪽. 채우면 서버 입력 검사(LookIn)를 통과."""
    spec_h = importlib.util.spec_from_file_location("run_harness", HERE / "run_harness.py")
    h = importlib.util.module_from_spec(spec_h)
    spec_h.loader.exec_module(h)
    from src.agent import shop_agents
    for c in CASES.values():
        body = h.fill(c["body"], {})
        assert 1 <= len(body["photos"]) <= 6
        assert shop_agents.LookIn(**body)
