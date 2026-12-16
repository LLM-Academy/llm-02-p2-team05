"""서버 기록 맞추기(A1 정리)와 한도 확인. 가짜 Supabase만 씁니다 (실제 AI·DB를 부르지 않음).

- 한도(ai_limits): AI를 부르는 모든 /ai 주소가 use_ai()를 거치는지, AI를 안 쓰는 주소는 횟수를 올리지 않는지.
- 기록(agent_runs·agent_steps): 사람 확인 지점에서 멈춤(waiting_owner), 사람 확인(human 단계), suggested_by 기본값.
"""

import re
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel

from src import supabase
from src.agent import registry
from src.agent.registry import register, run_agent
from src.main import app

SQL = Path(__file__).parent.parent / "sql"

# AI를 안 부르는 주소 (login_free: 로그인만 확인하고 횟수는 올리지 않음). 새 주소는 이 둘 중 하나에 있어야 함.
FREE = {"/ai/status", "/ai/group/compare", "/ai/group/apply", "/ai/group/discard", "/ai/group/check", "/ai/group/cleanup", "/ai/group/cleanup/resolve",
        "/ai/group/settings", "/ai/group/cards", "/ai/group/cards/act", "/ai/group/list", "/ai/group/promo/approve", "/ai/group/promo/drafts",
        "/ai/group/promo/sent"}


def counted_routes(monkeypatch) -> dict[str, bool]:
    """/ai 아래 모든 POST 주소를 빈 몸으로 불러, 그 주소가 use_ai()(횟수를 올림)를 부르는지 봅니다. 실제 Supabase·AI는 부르지 않음."""
    monkeypatch.setenv("AI_LOGIN", "on")
    monkeypatch.setenv("SUPABASE_URL", "https://x.test")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "k")
    calls: list[str] = []

    def fake(method, url, **k):
        calls.append(url)
        return httpx.Response(200, text='"ok"') if url.endswith("/rpc/use_ai") else httpx.Response(200, json={"id": "u"})

    monkeypatch.setattr(httpx, "request", fake)
    client = TestClient(app, raise_server_exceptions=False)
    paths = sorted(p for p, ops in app.openapi()["paths"].items() if p.startswith("/ai") and "post" in ops)
    out = {}
    for path in paths:
        calls.clear()
        client.post(path, json={}, headers={"Authorization": "Bearer tok"})
        out[path] = any(u.endswith("/rpc/use_ai") for u in calls)
    return out


def test_every_ai_route_counts_against_the_limit_unless_listed_free(monkeypatch):
    got = counted_routes(monkeypatch)
    assert len(got) >= 30  # 주소를 못 찾았는데 통과하는 일을 막음
    for path, counted in got.items():
        if path in FREE:
            assert not counted, f"{path}: AI를 안 쓰는 주소인데 횟수를 올림"
        else:
            assert counted, f"{path}: AI를 쓰는 주소인데 use_ai()(ai_limits)를 거치지 않음"
    assert (FREE - {"/ai/status"}) <= set(got), f"목록에만 있는 주소: {FREE - set(got)}"


def test_all_registered_agents_are_reachable_only_through_counted_routes(monkeypatch):
    """모든 등록 에이전트가 있고, 그 에이전트를 부르는 주소는 횟수를 올리는 쪽입니다."""
    import src.agent.group, src.agent.inquiry_digest, src.agent.match, src.agent.mail_plan, src.agent.promo_plan  # noqa: F401,E401
    import src.agent.frame, src.agent.photo_analyze, src.agent.shop_agents, src.agent.shop_inquiry, src.agent.shop_picks  # noqa: F401,E401
    assert {"group", "match", "mail_plan", "promo_plan", "inquiry_digest", "frame", "photo_analyze", "shop_look", "shop_read", "wishes_chat",
            "want_photo", "intro_draft", "inquiry_draft", "shop_picks"} <= set(registry.names())
    got = counted_routes(monkeypatch)
    routes_of = {"photo_analyze": "/ai/photo_analyze", "frame": "/ai/frame", "promo_plan": "/ai/promo_plan", "shop_look": "/ai/shop_look",
                 "shop_read": "/ai/shop_read", "wishes_chat": "/ai/wishes_chat", "want_photo": "/ai/want_photo", "intro_draft": "/ai/intro_draft",
                 "inquiry_draft": "/ai/inquiry_draft", "shop_picks": "/ai/shop_picks", "match": "/ai/match", "inquiry_digest": "/ai/inquiry_digest",
                 "group": "/ai/group/regroup", "mail_plan": "/ai/group/mail"}
    assert all(got[path] for path in routes_of.values()), {a: p for a, p in routes_of.items() if not got.get(p)}


def test_login_sends_no_role_so_the_server_picks_it_from_members(monkeypatch):
    monkeypatch.setenv("AI_LOGIN", "on")
    monkeypatch.setenv("SUPABASE_URL", "https://x.test")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "k")
    sent = {}

    def fake(method, url, headers=None, timeout=None, **more):
        sent.update(url=url, json=more.get("json"))
        return httpx.Response(200, text='"ok"')

    monkeypatch.setattr(httpx, "request", fake)
    assert supabase.login("Bearer tok") == "tok"
    assert sent["url"].endswith("/rest/v1/rpc/use_ai") and sent["json"] == {}


@pytest.mark.parametrize("answer,status", [("user", 429), ("all", 429), ("weird", 503)])
def test_login_blocks_when_over_limit_or_unknown(monkeypatch, answer, status):
    monkeypatch.setenv("AI_LOGIN", "on")
    monkeypatch.setenv("SUPABASE_URL", "https://x.test")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "k")
    monkeypatch.setattr(httpx, "request", lambda *a, **k: httpx.Response(200, text=f'"{answer}"'))
    with pytest.raises(supabase.HTTPException) as e:
        supabase.login("Bearer tok")
    assert e.value.status_code == status


def test_login_free_checks_the_token_without_counting(monkeypatch):
    monkeypatch.setenv("AI_LOGIN", "on")
    monkeypatch.setenv("SUPABASE_URL", "https://x.test")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "k")
    urls = []
    monkeypatch.setattr(httpx, "request", lambda method, url, **k: urls.append((method, url)) or httpx.Response(200, json={"id": "u"}))
    assert supabase.login_free("Bearer tok") == "tok"
    assert urls == [("GET", "https://x.test/auth/v1/user")]  # use_ai(rpc)를 부르지 않음
    with pytest.raises(supabase.HTTPException) as e:
        supabase.login_free("")
    assert e.value.status_code == 401
    monkeypatch.setattr(httpx, "request", lambda *a, **k: httpx.Response(401, json={}))
    with pytest.raises(supabase.HTTPException) as e:
        supabase.login_free("Bearer tok")
    assert e.value.status_code == 401


def test_use_ai_sql_reads_mode_and_role_limits_for_everyone():
    sql = (SQL / "agent_base_v1.sql").read_text(encoding="utf-8")
    body = sql[sql.index("create or replace function public.use_ai"):]
    assert "ai_limit_mode" in body and "ai_limits" in body and "per_user_day" in body and "per_all_day" in body
    assert "@eyeon.test" in body and "m := 'test'" in body  # 시험 계정은 항상 test 값
    assert "per_user constant" not in body  # 상수 100·500이 남아 있지 않음
    for role in ("maker", "shop"):
        for mode in ("test", "live"):
            assert f"('{mode}', '{role}'," in sql


# 기록 -------------------------------------------------------------------

class In(BaseModel):
    n: int = 0


@pytest.fixture(autouse=True)
def clean_registry():
    before = dict(registry.REGISTRY)
    yield
    registry.REGISTRY.clear()
    registry.REGISTRY.update(before)


@pytest.fixture
def db(monkeypatch):
    got = {"start": [], "end": [], "human": []}
    monkeypatch.setattr(supabase, "agent_run_start", lambda token, rid, agent, **kw: got["start"].append((agent, kw)) or True)
    monkeypatch.setattr(supabase, "agent_steps", lambda token, rid, rows: None)
    monkeypatch.setattr(supabase, "agent_run_end", lambda token, rid, status, waiting_for=None: got["end"].append((status, waiting_for)))
    monkeypatch.setattr(supabase, "prompt_version", lambda *a, **k: None)
    monkeypatch.setattr(supabase, "agent_human", lambda token, agent, action, **kw: got["human"].append((agent, action, kw)) or True)
    return got


def test_run_that_needs_a_human_ends_waiting_owner(db):
    register("t_wait", In, graph="g3", role="maker")(lambda ctx, inp: {"ok": 1})
    run_agent("t_wait", {}, token="t", waits="group_approve")
    assert db["end"] == [("waiting_owner", "group_approve")]


def test_failed_run_does_not_wait_and_plain_run_is_done(db):
    def boom(ctx, inp):
        raise RuntimeError("x")

    register("t_boom", In, graph="g3", role="maker")(boom)
    register("t_plain", In, graph="g3", role="maker")(lambda ctx, inp: {"ok": 1})
    run_agent("t_boom", {}, token="t", waits="group_approve")
    run_agent("t_plain", {}, token="t")
    assert db["end"] == [("failed", None), ("done", None)]


def test_suggested_by_defaults_to_user_and_can_be_card_or_planner(db):
    register("t_s", In, graph="g3", role="maker")(lambda ctx, inp: {"ok": 1})
    run_agent("t_s", {}, token="t")
    run_agent("t_s", {}, token="t", suggested_by="card")
    run_agent("t_s", {}, token="t", suggested_by="planner")
    assert [kw["suggested_by"] for _, kw in db["start"]] == ["user", "card", "planner"]


def test_record_human_checks_action_and_graph(db):
    assert registry.record_human("t", "group", "approve", graph="g3", closes="group_approve") is True
    assert db["human"][0][:2] == ("group", "approve") and db["human"][0][2]["closes"] == "group_approve"
    with pytest.raises(ValueError):
        registry.record_human("t", "group", "maybe")
    with pytest.raises(ValueError):
        registry.record_human("t", "group", "approve", graph="g9")


def test_record_human_summary_is_cut_to_the_column_size(db):
    registry.record_human("t", "group", "edit", graph="g3", summary="가" * 1000)
    assert len(db["human"][0][2]["summary"]) == registry.SUMMARY_MAX


def test_agent_human_rpc_body_and_failure_is_quiet(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://x.test")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "k")
    sent = {}
    monkeypatch.setattr(httpx, "post", lambda url, **k: sent.update(url=url, json=k["json"]) or httpx.Response(200, json="id"))
    assert supabase.agent_human("tok", "group", "approve", graph="g3", subject={"kind": "group_set", "id": "1"}, closes="group_approve", summary="s")
    assert sent["url"].endswith("/rpc/agent_human_add")
    assert sent["json"] == {"p_agent": "group", "p_action": "approve", "p_graph": "g3", "p_subject": {"kind": "group_set", "id": "1"},
                            "p_closes": "group_approve", "p_summary": "s", "p_actor_role": "maker"}
    monkeypatch.setattr(httpx, "post", lambda url, **k: httpx.Response(404, json={}))
    assert supabase.agent_human("tok", "group", "approve") is False  # 함수가 없어도 일을 막지 않음
    assert supabase.agent_human("", "group", "approve") is False


def test_group_routes_leave_human_records(monkeypatch):
    """[적용]·[버리기]·정리할 것·카탈로그/메일 승인은 사람 확인으로 기록되고, 실패한 적용(409)은 기록하지 않음."""
    from src.agent import group, promo

    got = []
    monkeypatch.setattr(registry, "record_human", lambda token, agent, action, **kw: got.append((agent, action, kw.get("closes"), kw["subject"]["kind"])) or True)
    monkeypatch.setattr(group, "apply", lambda token, sid, confirm_big=False: {"id": sid})
    monkeypatch.setattr(group, "discard", lambda token, sid: {"id": sid})
    monkeypatch.setattr(group, "resolve", lambda token, table, i, res: {"ok": True})
    monkeypatch.setattr(promo, "approve", lambda token, doc, what: {"ok": True})
    c = TestClient(app)
    sid = "11111111-1111-1111-1111-111111111111"
    assert c.post("/ai/group/apply", json={"set_id": sid}).status_code == 200
    assert c.post("/ai/group/discard", json={"set_id": sid}).status_code == 200
    assert c.post("/ai/group/cleanup/resolve", json={"table": "promo_docs", "id": "d1", "resolution": "remade"}).status_code == 200
    assert c.post("/ai/group/promo/approve", json={"doc_id": sid, "what": "mail"}).status_code == 200
    assert c.post("/ai/group/promo/approve", json={"doc_id": sid, "what": "catalog"}).status_code == 200
    assert got == [("group", "approve", "group_approve", "group_set"), ("group", "reject", "group_approve", "group_set"),
                   ("group", "edit", None, "promo_docs"), ("mail_plan", "approve", "mail_approve", "promo_doc"),
                   ("promo_plan", "approve", None, "promo_doc")]

    def conflict(token, sid, confirm_big=False):
        raise supabase.HTTPException(409, "큰 변화")

    monkeypatch.setattr(group, "apply", conflict)
    assert c.post("/ai/group/apply", json={"set_id": sid}).status_code == 409
    assert len(got) == 5  # 409에는 기록 없음


def test_agent_base_v2_sql():
    sql = (SQL / "agent_base_v2.sql").read_text(encoding="utf-8")
    assert "agent_human_add" in sql and "'human'" in sql and "waiting_owner" in sql and "security definer" in sql
    assert "revoke execute on function public.agent_human_add" in sql and "grant execute on function public.agent_human_add" in sql
    assert re.search(r"p_action not in \('approve', 'reject', 'edit'\)", sql)
    assert "agent_runs" in sql and "300" in sql  # 하루 실행 수 상한은 다른 쓰기 함수와 같음
