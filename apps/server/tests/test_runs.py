"""AI 실행 기록 (ai_runs): 요청마다 시작·끝을 한 번씩 남김. 관리자 앱 대시보드가 읽음."""

import httpx
import pytest
from fastapi.testclient import TestClient

from src import supabase
from src.agent import calls, llm, tasks
from src.main import app

client = TestClient(app)
AUTH = {"Authorization": "Bearer t"}


@pytest.fixture
def runs(monkeypatch):
    """run_start·run_end를 가짜로 바꾸고, 부른 순서를 남깁니다."""
    got = []
    monkeypatch.setattr(supabase, "save_calls", lambda token, rows: got.append(("calls", token, len(rows))))

    def start(token, rid, route):
        got.append(("start", token, rid, route))
        return True
    monkeypatch.setattr(supabase, "run_start", start)
    monkeypatch.setattr(supabase, "run_end", lambda token, rid, ok: got.append(("end", token, rid, ok)))
    return got


def test_request_starts_and_ends_one_run_with_the_same_id(runs, monkeypatch):
    monkeypatch.setattr(tasks, "summary", lambda facts: {"done": True})
    assert client.post("/ai/summary", json={"facts": {}}, headers=AUTH).status_code == 200
    start, saved, end = runs
    assert start[0] == "start" and start[1] == "t" and start[3] == "/ai/summary"
    assert saved[0] == "calls"
    assert end == ("end", "t", start[2], True)


def test_failed_request_ends_as_error(runs, monkeypatch):
    def fail(facts):
        raise llm.AIError("AI가 바쁩니다.")
    monkeypatch.setattr(tasks, "summary", fail)
    assert client.post("/ai/summary", json={"facts": {}}, headers=AUTH).status_code == 503
    assert runs[-1][0] == "end" and runs[-1][3] is False


@pytest.mark.parametrize("out, ok", [({"done": True}, True), (None, False)])
def test_streamed_request_ends_before_the_last_line(runs, monkeypatch, out, ok):
    def copy(facts, shop, *rest):
        if out is None:
            raise llm.AIError("실패")
        return out
    monkeypatch.setattr(tasks, "copy", copy)
    r = client.post("/ai/copy", json={"facts": {}}, headers=AUTH | {"Accept": "application/x-ndjson"})
    assert r.status_code == 200
    kinds = [x[0] for x in runs]
    assert kinds == ["start", "calls", "end"] and runs[0][3] == "/ai/copy" and runs[-1][3] is ok


def test_run_is_not_ended_when_start_was_not_saved(runs, monkeypatch):
    monkeypatch.setattr(supabase, "run_start", lambda token, rid, route: False)
    monkeypatch.setattr(tasks, "summary", lambda facts: {"done": True})
    client.post("/ai/summary", json={"facts": {}}, headers=AUTH)
    assert [x[0] for x in runs] == ["calls"]


def test_big_file_fetch_is_not_a_run_of_its_own(runs, monkeypatch):
    monkeypatch.setattr(supabase, "take_file", lambda token, path: b"hello")
    monkeypatch.setattr(tasks, "read_files", lambda uploads, note, brand=None: {"n": len(uploads)})
    path = "11111111-1111-1111-1111-111111111111/22222222-2222-2222-2222-222222222222"
    r = client.post("/ai/read", data={"paths": [path], "names": ["a.txt"]}, headers=AUTH)
    assert r.status_code == 200
    assert [x[0] for x in runs] == ["calls", "start", "calls", "end"]  # 파일 가져오기는 기록만, 실행은 read_files 하나
    assert runs[1][3] == "/ai/read"


def test_run_start_and_end_never_raise_and_send_the_route(monkeypatch):
    sent = []
    monkeypatch.setenv("SUPABASE_URL", "https://db.example")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "public")

    def post(url, headers, json, timeout):
        sent.append((url, json, headers["Authorization"]))
        return httpx.Response(204)
    monkeypatch.setattr(httpx, "post", post)
    assert supabase.run_start("t", "rid", "/ai/chat") is True
    supabase.run_end("t", "rid", False)
    assert sent == [("https://db.example/rest/v1/rpc/ai_run_start", {"p_id": "rid", "p_route": "/ai/chat"}, "Bearer t"),
                    ("https://db.example/rest/v1/rpc/ai_run_end", {"p_id": "rid", "p_status": "error"}, "Bearer t")]

    def down(*a, **k):
        raise httpx.ConnectError("down")
    monkeypatch.setattr(httpx, "post", down)
    assert supabase.run_start("t", "rid", "/ai/chat") is False  # 연결이 안 돼도 오류를 내지 않음
    supabase.run_end("t", "rid", True)
    monkeypatch.setattr(httpx, "post", lambda *a, **k: httpx.Response(404))
    assert supabase.run_start("t", "rid", "/ai/chat") is False  # SQL을 아직 안 돌렸을 때


def test_run_start_needs_token_id_and_address(monkeypatch):
    monkeypatch.setattr(httpx, "post", lambda *a, **k: pytest.fail("부르면 안 됨"))
    monkeypatch.setenv("SUPABASE_URL", "https://db.example")
    assert supabase.run_start("", "rid", "/ai/chat") is False
    assert supabase.run_start("t", None, "/ai/chat") is False
    monkeypatch.delenv("SUPABASE_URL")
    assert supabase.run_start("t", "rid", "/ai/chat") is False


def test_request_id_follows_the_request():
    calls._now.set(None)
    assert calls.request_id() is None
    calls.start("/ai/chat")
    assert len(calls.request_id()) == 36
