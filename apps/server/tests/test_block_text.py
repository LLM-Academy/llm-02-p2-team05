"""편집기 구역 모드 2차: /ai/block_text (구역 하나의 글만 다시 쓰기). 가짜 AI만 씁니다."""

from fastapi.testclient import TestClient

from src.agent import llm, rules
from src.main import app

client = TestClient(app)
FACTS = {"무게": "14g, 렌즈 빼고", "소재": "티타늄"}  # 지어낸 값
SLOTS = {"lead": {"en": "Light titanium", "ko": "가벼운 티타늄"}, "sub": {"en": "Made for all day", "ko": "하루 종일"}}


def fake(monkeypatch, lines, review=None):
    seen = []

    def ask(name, data, shape, **k):
        seen.append((name, data))
        if name == "review":
            return {"problems": review or []}
        return {"lines": lines}
    monkeypatch.setattr(llm, "ask", ask)
    return seen


def post(**more):
    return client.post("/ai/block_text", json={"facts": FACTS, "shop": {}, "block": "hero", "slots": SLOTS, **more})


def test_rewrites_only_given_slots_and_drops_unknown(monkeypatch):
    seen = fake(monkeypatch, [
        {"slot": "lead", "en": "14 g titanium", "ko": "14g 티타늄", "evidence": ["무게", "소재"]},
        {"slot": "point1", "en": "Other block", "ko": "다른 구역 글", "evidence": ["무게"]},  # 입력에 없는 칸은 버림
    ])
    r = post(note="짧게").json()
    assert r["block"] == "hero" and [x["slot"] for x in r["lines"]] == ["lead"]
    assert seen[0][0] == "block_text" and seen[0][1]["block"] == "hero" and set(seen[0][1]["slots"]) == {"lead", "sub"} and seen[0][1]["request"] == "짧게"


def test_code_check_drops_wrong_number_and_missing_evidence(monkeypatch):
    fake(monkeypatch, [
        {"slot": "lead", "en": "18 g frame", "ko": "무게 18g", "evidence": ["무게"]},  # facts에 없는 숫자
        {"slot": "sub", "en": "All day", "ko": "하루 종일", "evidence": []},  # 근거 없음
    ])
    r = post().json()
    assert r["lines"] == [] and {d["slot"] for d in r["dropped"]} == {"lead", "sub"}


def test_review_problem_drops_that_line(monkeypatch):
    fake(monkeypatch, [{"slot": "lead", "en": "Light", "ko": "가벼움", "evidence": ["무게"]}, {"slot": "sub", "en": "Titanium", "ko": "티타늄", "evidence": ["소재"]}],
         review=[{"n": 0, "why": "근거와 다름"}])
    r = post().json()
    assert [x["slot"] for x in r["lines"]] == ["sub"] and r["dropped"][-1]["slot"] == "lead" and r["checked"] is True


def test_bad_block_name_and_empty_slots_are_rejected():
    assert post(block="Hero!").status_code == 422
    assert post(slots={}).status_code == 422


def test_route_and_prompt_exist():
    from pathlib import Path
    assert (Path(__file__).resolve().parents[1] / "src" / "agent" / "prompts" / "block_text.md").is_file() and rules.bad_line("x", {}) is not None
