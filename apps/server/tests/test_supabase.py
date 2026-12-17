import httpx
import pytest
from fastapi.testclient import TestClient

from src import supabase
from src.agent import tasks
from src.main import app

client = TestClient(app)
ME, FILE = "11111111-1111-1111-1111-111111111111", "22222222-2222-2222-2222-222222222222"
HEAD = {"Authorization": "Bearer token"}


@pytest.fixture
def calls(monkeypatch):
    """로그인을 켜고, 주소별로 정해 둔 답을 돌려주는 가짜 Supabase."""
    monkeypatch.delenv("AI_LOGIN")
    monkeypatch.setenv("SUPABASE_URL", "https://db.example")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "public")
    monkeypatch.setattr(tasks, "summary", lambda facts: {"done": True})
    seen, answer = [], {"use_ai": httpx.Response(200, json="ok"), "GET": httpx.Response(200, content=b"pdf"), "DELETE": httpx.Response(200)}

    def request(method, url, headers, **more):
        seen.append((method, url))
        assert headers == {"apikey": "public", "Authorization": "Bearer token"}
        return answer["use_ai" if url.endswith("/use_ai") else method]
    monkeypatch.setattr(httpx, "request", request)
    return seen, answer


def summary(headers=HEAD):
    return client.post("/ai/summary", json={"facts": {}}, headers=headers).status_code


def test_login_is_needed(calls):
    assert summary({}) == 401
    assert summary({"Authorization": "Basic x"}) == 401
    assert calls[0] == []
    assert summary() == 200


def test_every_ai_address_needs_login_but_status_does_not(calls):
    for route in ("read", "summary", "shops", "copy", "design", "message", "chat", "wear"):
        assert client.post(f"/ai/{route}").status_code == 401, route
    assert client.get("/ai/status").status_code == 200


@pytest.mark.parametrize("response, want", [
    (httpx.Response(200, json="user"), 429), (httpx.Response(200, json="all"), 429), (httpx.Response(401), 401), (httpx.Response(403), 401),
    (httpx.Response(404), 503), (httpx.Response(500), 503), (httpx.Response(200, json=None), 503),
])
def test_blocked_unless_supabase_says_ok(calls, response, want):
    calls[1]["use_ai"] = response
    assert summary() == want


def test_missing_settings_blocks(calls, monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "")
    assert summary() == 503


def test_login_cannot_be_turned_off_on_vercel(calls, monkeypatch):
    monkeypatch.setenv("AI_LOGIN", "off")
    assert summary({}) == 200
    monkeypatch.setenv("VERCEL", "1")
    assert summary({}) == 401


def read(**data):
    return client.post("/ai/read", data=data, headers=HEAD)


def test_reads_stored_file_then_deletes_it(calls, monkeypatch):
    monkeypatch.setattr(tasks, "read_files", lambda uploads, note, brand=None: {"got": [(n, d.decode()) for n, d in uploads]})
    r = read(paths=[f"{ME}/{FILE}"], names=["카탈로그.pdf"])
    assert r.json() == {"got": [["카탈로그.pdf", "pdf"]]}
    assert [m for m, _ in calls[0]] == ["POST", "GET", "DELETE"]
    assert calls[0][1][1] == f"https://db.example/storage/v1/object/authenticated/ai-uploads/{ME}/{FILE}"


@pytest.mark.parametrize("path", ["../../auth/v1/user", f"{ME}/../{FILE}", f"{ME}/{FILE}?x=1", f"{ME}/{FILE}\n", "a"])
def test_strange_path_is_not_called(calls, path):
    assert read(paths=[path], names=["a.pdf"]).status_code == 400
    assert [m for m, _ in calls[0]] == ["POST"]


def test_stored_file_problems(calls):
    assert read(paths=[f"{ME}/{FILE}"]).status_code == 400  # 이름이 빠짐
    assert read(paths=[f"{ME}/{FILE}"] * 7, names=["a.pdf"] * 7).status_code == 400
    calls[1]["GET"] = httpx.Response(200, content=b"x" * 10_000_001)
    assert read(paths=[f"{ME}/{FILE}"], names=["a.pdf"]).status_code == 400
    calls[1]["GET"] = httpx.Response(404)
    assert read(paths=[f"{ME}/{FILE}"], names=["a.pdf"]).status_code == 400
