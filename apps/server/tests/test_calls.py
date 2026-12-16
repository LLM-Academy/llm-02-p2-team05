"""AI 호출 기록 (src/agent/calls.py): 시도마다 한 줄, 요청이 끝나면 한 번에 보냄."""

import base64
import json

import httpx
import pytest
from fastapi.testclient import TestClient

from src import supabase
from src.agent import calls, llm, tasks
from src.main import app

client = TestClient(app)
ANSWER = {"candidates": [{"content": {"parts": [{"text": '{"a": "1"}'}]}}], "usageMetadata": {"promptTokenCount": 120, "candidatesTokenCount": 30}}


@pytest.fixture
def gemini(monkeypatch):
    """정해 둔 응답을 차례로 돌려주는 가짜 Gemini (흘려받지 않을 때)."""
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    monkeypatch.setenv("GEMINI_MODEL_FAST", "small")
    replies = []
    monkeypatch.setattr(llm, "_gemini_once", lambda model, body, wait: replies.pop(0))
    monkeypatch.setattr(llm.time, "sleep", lambda s: None)
    return replies


def test_ok_call_is_recorded_with_tokens_and_prompt(gemini):
    gemini.append(httpx.Response(200, json=ANSWER))
    rows = calls.start("/ai/summary")
    assert llm.ask("summary", {}, {"a": ""}) == {"a": "1"}
    [row] = rows
    assert row["status"] == "ok" and row["prompt"] == "summary" and row["model"] == "small" and row["provider"] == "gemini"
    assert (row["tokens_in"], row["tokens_out"], row["attempt"], row["route"]) == (120, 30, 1, "/ai/summary")
    assert len(row["prompt_hash"]) == 12 and row["ms_total"] >= 0


def test_wrong_shape_is_recorded_each_try(gemini):
    bad = {"candidates": [{"content": {"parts": [{"text": '{"b": 1}'}]}}]}
    gemini.extend([httpx.Response(200, json=bad)] * 3)
    rows = calls.start("/ai/summary")
    with pytest.raises(llm.AIError):
        llm.ask("summary", {}, {"a": ""})
    assert [(r["status"], r["attempt"]) for r in rows] == [("bad_shape", 1), ("bad_shape", 2), ("bad_shape", 3)]


@pytest.mark.parametrize("code, status", [(429, "rate_limit"), (500, "error")])
def test_failures_are_recorded_with_the_shown_text(gemini, code, status):
    gemini.append(httpx.Response(code))
    rows = calls.start("/ai/summary")
    with pytest.raises(llm.AIError) as e:
        llm.ask("summary", {}, {"a": ""})
    assert rows[0]["status"] == status and rows[0]["http_status"] == code and rows[0]["error"] == str(e.value)


def test_timeout_is_recorded(monkeypatch, gemini):
    def late(*a):
        raise llm.AIError(llm.LATE)
    monkeypatch.setattr(llm, "_gemini_once", late)
    rows = calls.start("/ai/summary")
    with pytest.raises(llm.AIError):
        llm.ask("summary", {}, {"a": ""})
    assert rows[0]["status"] == "timeout"


def test_design_answer_that_is_not_good_is_low_quality(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    monkeypatch.delenv("GEMINI_MODEL_DESIGN", raising=False)
    monkeypatch.setattr(llm, "_gemini_live", lambda *a: (200, '{"a": 1}'))
    rows = calls.start("/ai/design")
    token = llm.watch.set(lambda x: None)
    try:
        llm.ask("design", {}, {"a": ""}, good=lambda x: False)
    finally:
        llm.watch.reset(token)
    assert {r["status"] for r in rows} == {"low_quality"} and len(rows) == len(llm.DESIGN_MODELS)


def test_stream_records_first_letter_time(monkeypatch):
    sse = "".join("data: " + json.dumps(x) + "\n\n" for x in (
        {"candidates": [{"content": {"parts": [{"text": '{"a": "1"}'}]}}]}, {"usageMetadata": {"promptTokenCount": 5, "candidatesTokenCount": 2}}))
    real = httpx.Client
    monkeypatch.setattr(httpx, "stream", lambda *a, **k: real(transport=httpx.MockTransport(lambda q: httpx.Response(200, text=sse))).stream(*a, **k))
    monkeypatch.setenv("GEMINI_API_KEY", "x")
    rows = calls.start("/ai/copy")
    token = llm.watch.set(lambda x: None)
    try:
        llm._gemini("m", {}, {"a": ""}, 5)
    finally:
        llm.watch.reset(token)
    assert rows[0]["ms_first"] is not None and (rows[0]["tokens_in"], rows[0]["tokens_out"]) == (5, 2)


def test_draw_records_retry_and_success(monkeypatch):
    monkeypatch.setenv("CLOUDFLARE_ACCOUNT_ID", "a")
    monkeypatch.setenv("CLOUDFLARE_API_TOKEN", "b")
    replies = [httpx.Response(400), httpx.Response(200, json={"result": {"image": base64.b64encode(b"img").decode()}})]
    monkeypatch.setattr(httpx, "post", lambda *a, **k: replies.pop(0))
    rows = calls.start("/ai/wear")
    assert llm.draw("x", [], 1) == b"img"
    assert [(r["provider"], r["status"], r["http_status"]) for r in rows] == [("cloudflare", "error", 400), ("cloudflare", "ok", 200)]
    assert rows[1]["attempt"] == 2


def test_draw_hands_a_rate_limited_account_to_the_next(monkeypatch):
    monkeypatch.setenv("CLOUDFLARE_ACCOUNT_ID", "a,b")
    monkeypatch.setenv("CLOUDFLARE_API_TOKEN", "x,y")
    llm._cf_rest.clear()
    used = []
    replies = [httpx.Response(429), httpx.Response(200, json={"result": {"image": base64.b64encode(b"img").decode()}})]

    def post(url, **k):
        used.append(k["headers"]["Authorization"])
        return replies.pop(0)
    monkeypatch.setattr(httpx, "post", post)
    rows = calls.start("/ai/wear")
    try:
        assert llm.draw("x", [], 1) == b"img"
    finally:
        llm._cf_rest.clear()
    assert used == ["Bearer x", "Bearer y"]
    assert [(r["status"], r["key_slot"]) for r in rows] == [("rate_limit", 1), ("ok", 2)]


def test_draw_says_when_comma_counts_differ(monkeypatch):
    monkeypatch.setenv("CLOUDFLARE_ACCOUNT_ID", "a,b")
    monkeypatch.setenv("CLOUDFLARE_API_TOKEN", "x")
    with pytest.raises(llm.AIError, match="개수가 달라요"):
        llm.draw("x", [], 1)


def test_nothing_is_kept_outside_a_request():
    calls._now.set(None)
    calls.add("gemini", "m", "ok", 0.0)  # 기록을 시작하지 않았으면 그냥 지나감


def test_at_most_fifty_rows():
    rows = calls.start("/ai/chat")
    for _ in range(60):
        calls.add("gemini", "m", "ok", 0.0)
    assert len(rows) == calls.MAX


@pytest.fixture
def saved(monkeypatch):
    got = []
    monkeypatch.setattr(supabase, "save_calls", lambda token, rows: got.append((token, list(rows))))

    def summary(facts):
        calls.add("gemini", "small", "ok", 0.0, prompt="summary")
        return {"done": True}
    monkeypatch.setattr(tasks, "summary", summary)
    monkeypatch.setattr(tasks, "copy", lambda facts, shop, *rest: summary(facts))
    return got


def test_request_sends_its_rows_once_with_the_users_token(saved):
    assert client.post("/ai/summary", json={"facts": {}}, headers={"Authorization": "Bearer t"}).status_code == 200
    [(token, rows)] = saved
    assert token == "t" and rows[0]["route"] == "/ai/summary" and rows[0]["prompt"] == "summary"


def test_streamed_request_sends_rows_before_the_last_line(saved):
    r = client.post("/ai/copy", json={"facts": {}}, headers={"Authorization": "Bearer t", "Accept": "application/x-ndjson"})
    assert r.text.strip().splitlines()[-1].startswith('{"t": "done"')
    [(token, rows)] = saved
    assert token == "t" and rows[0]["route"] == "/ai/copy"


def test_save_calls_needs_token_and_never_raises(monkeypatch):
    sent = []
    monkeypatch.setenv("SUPABASE_URL", "https://db.example")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "public")

    def request(method, url, headers, **more):
        sent.append((url, more["json"]))
        raise httpx.ConnectError("down")
    monkeypatch.setattr(httpx, "request", request)
    supabase.save_calls("", [{"a": 1}])
    supabase.save_calls("t", [])
    assert sent == []
    supabase.save_calls("t", [{"a": 1}])  # 연결이 안 돼도 오류를 내지 않음
    assert sent == [("https://db.example/rest/v1/rpc/log_ai_call", {"rows": [{"a": 1}]})]


# Gemini 키 여러 개: 429면 다음 키로, 어느 키인지 기록
@pytest.fixture
def three_keys(monkeypatch, gemini):
    monkeypatch.setenv("GEMINI_API_KEY_2", "y")
    monkeypatch.setenv("GEMINI_API_KEY_3", "z")
    llm._key_rest.clear()
    used = []
    replies = gemini

    def once(model, body, wait):
        used.append(llm._key_value())
        return replies.pop(0)
    monkeypatch.setattr(llm, "_gemini_once", once)
    yield replies, used
    llm._key_rest.clear()


def test_rate_limited_key_hands_over_to_the_next(three_keys):
    replies, used = three_keys
    replies.extend([httpx.Response(429), httpx.Response(200, json=ANSWER)])
    rows = calls.start("/ai/summary")
    assert llm.ask("summary", {}, {"a": ""}) == {"a": "1"}
    assert used == ["x", "y"]
    assert [(r["status"], r["key_slot"]) for r in rows] == [("rate_limit", 1), ("ok", 2)]


def test_resting_key_is_skipped_on_the_next_question(three_keys):
    replies, used = three_keys
    replies.extend([httpx.Response(429), httpx.Response(200, json=ANSWER), httpx.Response(200, json=ANSWER)])
    llm.ask("summary", {}, {"a": ""})
    llm.ask("summary", {}, {"a": ""})
    assert used == ["x", "y", "y"]  # 1번은 쉬는 중


def test_all_keys_rate_limited_gives_the_usual_message(three_keys):
    replies, used = three_keys
    replies.extend([httpx.Response(429)] * 3)
    rows = calls.start("/ai/summary")
    with pytest.raises(llm.AIError, match="횟수를 다 썼습니다"):
        llm.ask("summary", {}, {"a": ""})
    assert used == ["x", "y", "z"] and [r["key_slot"] for r in rows] == [1, 2, 3]


BAD_KEY = httpx.Response(400, json={"error": {"message": "API key not valid. Please pass a valid API key."}})


def test_invalid_key_hands_over_to_the_next(three_keys):
    replies, used = three_keys
    replies.extend([BAD_KEY, httpx.Response(200, json=ANSWER)])
    assert llm.ask("summary", {}, {"a": ""}) == {"a": "1"}
    assert used == ["x", "y"]


def test_all_keys_invalid_says_why(three_keys):
    replies, used = three_keys
    replies.extend([BAD_KEY] * 3)
    with pytest.raises(llm.AIError, match="400: API key not valid"):
        llm.ask("summary", {}, {"a": ""})
    assert used == ["x", "y", "z"]


def test_one_key_still_works_like_before(gemini):
    llm._key_rest.clear()
    gemini.append(httpx.Response(429))
    with pytest.raises(llm.AIError):
        llm.ask("summary", {}, {"a": ""})
    llm._key_rest.clear()


def test_log_sql_allows_every_name_the_server_uses():
    """기록 SQL의 허용 목록에 없는 이름이 섞이면 그 요청의 기록이 통째로 거부됩니다 (sql/ai_calls_v*.sql, 가장 새 것)."""
    import re
    from pathlib import Path
    root = Path(__file__).resolve().parents[1]
    sql = max((root / "sql").glob("ai_calls_v*.sql"), key=lambda f: int(f.stem.rsplit("_v", 1)[1])).read_text(encoding="utf-8")  # 가장 새 버전 (v10이 v9보다 새 것)
    code = "\n".join(p.read_text(encoding="utf-8") for p in (root / "src").rglob("*.py"))
    prompts = set(re.findall(r'(?:llm\.ask|review)\(\s*"([a-z_]+)"', code))
    routes = {"/ai" + r for f in ("ai.py", "shop_ai.py") for r in re.findall(r'@router\.post\("(/[a-z_]+)"', (root / "src" / "api" / f).read_text(encoding="utf-8"))}
    allowed = set(re.findall(r"'([a-z_/]+)'", sql))
    assert prompts and routes
    assert prompts <= allowed, prompts - allowed
    assert routes <= allowed, routes - allowed
