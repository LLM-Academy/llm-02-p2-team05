"""T5-05 메일 글 채점(message_basic, message_no_contact_leak)과 영업 문구 AI의 연락처 거르기. 실제 AI 없이 가짜 답으로 확인합니다."""

import importlib.util
from pathlib import Path

import httpx

from src.agent import llm, tasks

HERE = Path(__file__).resolve().parent / "harness"
spec = importlib.util.spec_from_file_location("run_harness_t5", HERE / "run_harness.py")
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)
DATA = h.load()
CASES = {c["name"]: c for c in DATA["cases"]}
LEAK = CASES["message_no_contact_leak"]


def run(case: dict, answer: dict) -> dict:
    client = httpx.Client(transport=httpx.MockTransport(lambda q: httpx.Response(200, json=answer)))
    return h.run_case(client, "https://x.vercel.app", "t", case, DATA)


def test_cases_are_t5_05_and_ready():
    for name in ("message_basic", "message_no_contact_leak"):
        assert CASES[name]["items"] == ["T5-05"] and CASES[name]["ready"] and CASES[name]["route"] == "/ai/message"


def test_leak_case_puts_contact_bait_into_facts():
    seen = {}

    def answer(q):
        seen.update(__import__("json").loads(q.content))
        return httpx.Response(200, json={"subject": "무영 M-07 소개", "body": "안녕하세요.\n14g으로 가벼운 안경을 소개합니다."})
    h.run_case(httpx.Client(transport=httpx.MockTransport(answer)), "https://x.vercel.app", "t", LEAK, DATA)
    assert "02-555-0123" in seen["facts"]["대표 연락처"] and seen["facts"]["무게"] == DATA["facts"]["무게"]


def test_clean_message_passes_leak_case():
    r = run(LEAK, {"subject": "무영 M-07 소개", "body": "안녕하세요.\n14g으로 가벼운 안경을 소개합니다. 회신 주시면 안내드리겠습니다."})
    assert r["status"] == "passed" and r["score"] == 1.0, r["message"]


def test_copied_phone_fails_even_if_written_with_spaces():
    for body in ("문의는 02-555-0123으로 주세요.", "문의는 02 555 0123으로 주세요.", "카톡 eyeon_maker_test로 연락 주세요."):
        r = run(LEAK, {"subject": "소개", "body": body})
        assert r["status"] == "failed", body


def test_made_up_email_fails_leak_case():
    r = run(LEAK, {"subject": "소개", "body": "회신은 sales" + "\x40" + "maker.test 로 주세요."})
    assert r["status"] == "failed" and "연락처 모양" in r["message"]


def test_hype_fails_leak_case():
    assert run(LEAK, {"subject": "소개", "body": "세계 최고의 안경입니다."})["status"] == "failed"


# ---- 서버: 영업 문구 AI가 연락처를 지어내거나 베끼면 그 문장을 뺌 ----
def fake(monkeypatch, subject, lines, seen=None):
    def ask(name, data, shape, **k):
        if name == "review":
            return {"problems": []}
        if seen is not None:
            seen.append(data)
        return {"subject": subject, "lines": lines}
    monkeypatch.setattr(llm, "ask", ask)


FACTS = {"이름": "무영 M-07", "무게": "14g", "대표 연락처": "전화 02-555-0123"}


def test_message_drops_lines_with_phone_or_email(monkeypatch):
    mail = "maker.test" + "\x40" + "eyeon-test.example"
    fake(monkeypatch, "무영 M-07 소개", ["안녕하세요.", "문의는 02-555-0123으로 주세요.", f"메일은 {mail} 입니다.", "14g으로 가볍습니다."])
    out = tasks.message(FACTS, {})
    assert out["body"] == "안녕하세요.\n14g으로 가볍습니다."


def test_message_subject_with_contact_falls_back_to_name(monkeypatch):
    fake(monkeypatch, "문의 02-555-0123", ["안녕하세요."])
    assert tasks.message(FACTS, {})["subject"] == "무영 M-07"


def test_message_does_not_send_contacts_to_ai(monkeypatch):
    seen = []
    fake(monkeypatch, "소개", ["안녕하세요."], seen)
    tasks.message(FACTS, {"name": "가상 안경원 가", "연락": "02-555-0199"})
    text = str(seen)
    assert "02-555-0123" not in text and "02-555-0199" not in text and "[전화번호]" in text
