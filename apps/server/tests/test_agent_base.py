"""에이전트 기반(F0): 등록 틀, 규칙 대체, 도구 한도, 기록 요약, X1 check_rules, X3 mask_all. 가짜 LLM·가짜 Supabase만 씁니다."""

import re
from pathlib import Path

import pytest
from pydantic import BaseModel, Field

from src import supabase
from src.agent import llm, registry, rules
from src.agent.registry import Ctx, InputError, ToolLimitError, register, run_agent


class In(BaseModel):
    note: str = Field(max_length=300)
    ids: list[str] = []


@pytest.fixture(autouse=True)
def clean_registry():
    before = dict(registry.REGISTRY)
    yield
    registry.REGISTRY.clear()
    registry.REGISTRY.update(before)


@pytest.fixture
def db(monkeypatch):
    """Supabase 기록 함수를 가짜로 바꾸고 받은 것을 모읍니다."""
    got = {"start": [], "steps": [], "end": [], "prompts": []}
    monkeypatch.setattr(supabase, "agent_run_start", lambda token, rid, agent, **kw: got["start"].append((token, rid, agent, kw)) or True)
    monkeypatch.setattr(supabase, "agent_steps", lambda token, rid, rows: got["steps"].append((rid, rows)))
    monkeypatch.setattr(supabase, "agent_run_end", lambda token, rid, status, waiting_for=None: got["end"].append((rid, status)))
    monkeypatch.setattr(supabase, "prompt_version", lambda token, digest, name, body, refs=None: got["prompts"].append((digest, name)))
    return got


def rule(inp: In) -> dict:
    return {"summary": "규칙", "n": len(inp.ids)}


# 등록 -------------------------------------------------------------------

def test_register_and_names():
    @register("t_one", In)
    def one(ctx, inp):
        return {}

    assert "t_one" in registry.names() and registry.get("t_one").run is one


def test_register_rejects_duplicates_and_bad_names():
    register("t_dup", In)(lambda ctx, inp: {})
    with pytest.raises(ValueError):
        register("t_dup", In)(lambda ctx, inp: {})
    with pytest.raises(ValueError):
        register("bad name!", In)(lambda ctx, inp: {})
    with pytest.raises(ValueError):
        register("t_g", In, graph="g9")
    with pytest.raises(ValueError):
        register("t_r", In, role="boss")
    with pytest.raises(ValueError):
        register("t_m", In, max_tool_calls=99)


def test_unknown_agent():
    with pytest.raises(KeyError):
        run_agent("nope", {})


# 입력 모양 ---------------------------------------------------------------

def test_bad_input_shape_is_refused_without_fallback(db):
    register("t_in", In, fallback=rule)(lambda ctx, inp: {"ok": 1})
    with pytest.raises(InputError) as e:
        run_agent("t_in", {"note": "x" * 301}, token="t")
    assert "note" in str(e.value) and "xxx" not in str(e.value)  # 어느 칸인지만, 값은 담지 않음
    assert db["start"] == []  # 기록도 시작하지 않음


# 돌리기 ------------------------------------------------------------------

def test_success_records_run_and_steps(db):
    register("t_ok", In, graph="g4", role="maker", prompt="summary")(lambda ctx, inp: {"summary": "요약"})
    r = run_agent("t_ok", {"note": "010-1234-5678 으로 연락 주세요", "ids": ["a", "b"]}, token="tok", subject={"kind": "inquiry", "id": "q1"})
    assert (r.ok, r.source, r.out) == (True, "ai", {"summary": "요약"})
    (token, rid, agent, kw), = db["start"]
    assert token == "tok" and rid == r.run_id and agent == "t_ok"
    assert kw["graph"] == "g4" and kw["actor_role"] == "maker" and kw["subject"] == {"kind": "inquiry", "id": "q1"}
    assert db["end"] == [(r.run_id, "done")]
    assert db["prompts"] and db["prompts"][0][1] == "summary"
    rows = db["steps"][0][1]
    assert [x["n"] for x in rows] == list(range(len(rows)))
    assert all(x["actor_role"] == "maker" and x["agent"] == "t_ok" for x in rows)


def test_steps_never_hold_raw_text(db):
    secret = "문의 원문 a@example.com 010-1234-5678 안경이 필요해요"

    def run(ctx, inp):
        ctx.tool("echo", lambda text: text, inp.note)
        return {"summary": "x"}

    register("t_raw", In)(run)
    run_agent("t_raw", {"note": secret}, token="t")
    dump = repr(db["steps"])
    assert "example" not in dump and "5678" not in dump and "원문" not in dump and "안경이" not in dump
    assert f"<{len(secret)}자>" in dump  # 크기만 남음


def test_no_token_means_no_records_but_still_runs(monkeypatch):
    register("t_nt", In)(lambda ctx, inp: {"a": 1})
    calls = []
    monkeypatch.setattr(supabase, "_rpc", lambda *a, **k: calls.append(a))
    r = run_agent("t_nt", {"note": "n"})  # token 없음
    assert r.ok and r.out == {"a": 1}
    assert calls == [] or all(not c[0] for c in calls)  # 토큰이 비어 있어 실제 호출 없음


# 실패하면 규칙으로 -----------------------------------------------------------

def test_ai_error_falls_back_to_rule(db):
    def run(ctx, inp):
        raise llm.AIError("AI가 바쁩니다.")

    register("t_ai", In, fallback=rule)(run)
    r = run_agent("t_ai", {"note": "n", "ids": ["a"]}, token="t")
    assert (r.ok, r.source, r.out) == (True, "fallback", {"summary": "규칙", "n": 1})
    assert db["end"][-1][1] == "done"
    assert any(x["tool"] == "fallback" for x in db["steps"][0][1])


def test_unexpected_error_falls_back(db):
    def run(ctx, inp):
        raise RuntimeError("boom a@example.com")

    register("t_boom", In, fallback=rule)(run)
    r = run_agent("t_boom", {"note": "n"}, token="t")
    assert r.source == "fallback"
    assert "example" not in repr(db["steps"])  # 오류 글은 종류만


def test_no_fallback_gives_empty(db):
    def run(ctx, inp):
        raise llm.AIError("x")

    register("t_empty", In)(run)
    r = run_agent("t_empty", {"note": "n"}, token="t")
    assert (r.ok, r.source, r.out) == (False, "empty", {})
    assert db["end"][-1][1] == "failed"


def test_failing_fallback_gives_empty(db):
    def bad(inp):
        raise ValueError("x")

    register("t_ff", In, fallback=bad)(lambda ctx, inp: (_ for _ in ()).throw(llm.AIError("x")))
    assert run_agent("t_ff", {"note": "n"}, token="t").source == "empty"


# 검사 → 한 번만 다시 → 규칙 --------------------------------------------------

def checker(out, inp):
    return rules.check_rules(out, max_chars={"message": 10})


def test_check_failure_retries_once_then_passes(db):
    seen = []

    def run(ctx, inp):
        seen.append((ctx.attempt, [p.code for p in ctx.problems]))
        return {"message": "x" * 50} if ctx.attempt == 1 else {"message": "짧게"}

    register("t_retry", In, check=checker, fallback=rule)(run)
    r = run_agent("t_retry", {"note": "n"}, token="t")
    assert r.source == "ai" and r.out == {"message": "짧게"}
    assert seen == [(1, []), (2, ["too_long"])]


def test_check_failure_twice_uses_fallback_not_third_try(db):
    n = []

    def run(ctx, inp):
        n.append(1)
        return {"message": "x" * 50}

    register("t_twice", In, check=checker, fallback=rule)(run)
    r = run_agent("t_twice", {"note": "n"}, token="t")
    assert len(n) == 2 and r.source == "fallback" and [p.code for p in r.problems] == ["too_long"]


def test_non_dict_output_counts_as_problem(db):
    register("t_nd", In)(lambda ctx, inp: "글")
    assert run_agent("t_nd", {"note": "n"}, token="t").source == "empty"


# 도구 한도 --------------------------------------------------------------

def test_tool_limit(db):
    def run(ctx, inp):
        for i in range(5):
            ctx.tool("find", lambda i: i, i)
        return {"a": 1}

    register("t_lim", In, max_tool_calls=3, fallback=rule)(run)
    r = run_agent("t_lim", {"note": "n"}, token="t")
    assert r.source == "fallback"  # 4번째에서 막혀 규칙으로


def test_same_tool_same_args_twice_is_refused(db):
    def run(ctx, inp):
        ctx.tool("find", lambda x: x, "a")
        ctx.tool("find", lambda x: x, "a")
        return {"a": 1}

    register("t_same", In, fallback=rule)(run)
    assert run_agent("t_same", {"note": "n"}, token="t").source == "fallback"


def test_same_tool_different_args_is_fine(db):
    def run(ctx, inp):
        return {"v": [ctx.tool("find", lambda x: x, "a"), ctx.tool("find", lambda x: x, "b")]}

    register("t_diff", In)(run)
    assert run_agent("t_diff", {"note": "n"}, token="t").out == {"v": ["a", "b"]}


def test_ctx_tool_raises_toollimit():
    ctx = Ctx(registry.Agent("a", In, lambda *a: {}, max_tool_calls=1), "r")
    ctx.tool("x", lambda: 1)
    with pytest.raises(ToolLimitError):
        ctx.tool("y", lambda: 2)


# 가짜 LLM으로 에이전트 한 개 -------------------------------------------------

def test_agent_with_fake_llm(db, monkeypatch):
    monkeypatch.setattr(llm, "ask", lambda name, data, shape, **kw: {"message": "안녕하세요"})

    def run(ctx, inp):
        return llm.ask("summary", {"note": rules.mask_all(inp.note)}, {})

    register("t_llm", In, check=checker, fallback=rule, prompt="summary")(run)
    r = run_agent("t_llm", {"note": "n"}, token="t")
    assert r.source == "ai" and r.out == {"message": "안녕하세요"}


# 기록 보내기 (가짜 Supabase) -------------------------------------------------

class FakeResp:
    status_code = 204


def test_supabase_agent_helpers_send_summaries_only(monkeypatch):
    sent = []
    monkeypatch.setenv("SUPABASE_URL", "https://x.test")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "k")
    monkeypatch.setattr(supabase.httpx, "post", lambda url, **kw: sent.append((url, kw["json"])) or FakeResp())
    assert supabase.agent_run_start("tok", "rid", "a", graph="g1", actor_role="shop") is True
    supabase.agent_steps("tok", "rid", [{"n": 0, "kind": "code"}])
    supabase.agent_run_end("tok", "rid", "done")
    supabase.prompt_version("tok", "h", "name", "body")
    assert [u.rsplit("/", 1)[1] for u, _ in sent] == ["agent_run_start", "agent_step_add", "agent_run_end", "prompt_version_add"]


def test_supabase_helpers_do_nothing_without_token(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://x.test")
    monkeypatch.setattr(supabase.httpx, "post", lambda *a, **k: pytest.fail("부르면 안 됨"))
    assert supabase.agent_run_start("", "rid", "a") is False
    supabase.agent_steps("", "rid", [{"n": 0}])


def test_supabase_failure_does_not_raise(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://x.test")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "k")

    def down(*a, **k):
        raise supabase.httpx.ConnectError("no")

    monkeypatch.setattr(supabase.httpx, "post", down)
    assert supabase.agent_run_start("tok", "rid", "a") is False


# X3 mask_all ------------------------------------------------------------

def test_mask_all_nested():
    out = rules.mask_all({"a": "mail a@example.com", "b": ["010-1234-5678", {"c": "ok 48-21-145"}], "n": 3, "t": ("053-123-4567",)})
    flat = repr(out)
    assert "example" not in flat and "5678" not in flat and "4567" not in flat
    assert out["n"] == 3 and "48-21-145" in flat and "[이메일]" in flat


@pytest.mark.parametrize("text", ["+82 10-1234-5678", "010 1234 5678", "02-123-4567", "tel.031.123.4567", "x.y+z@sub.example.co.kr"])
def test_mask_formats(text):
    assert not re.search(r"\d{4}|@", rules.mask(text))


# X1 check_rules ---------------------------------------------------------

FACTS = {"weight": "무게 14g"}


def codes(out, **kw):
    return [(p.code, p.where) for p in rules.check_rules(out, **kw)]


def test_check_rules_clean():
    assert codes({"message": "가벼운 14g 안경"}, max_chars={"message": 30}, facts=FACTS, no_contact=("message",)) == []


def test_check_rules_finds_each_problem():
    assert codes({"m": "x" * 31}, max_chars={"m": 30}) == [("too_long", "m")]
    assert codes({"m": "세계 1위 안경"}, facts=FACTS) == [("bad_line", "m")]
    assert codes({"m": "무게 18g"}, facts=FACTS) == [("bad_line", "m")]
    assert codes({"m": "문의 a@example.com"}, no_contact=("m",)) == [("contact", "m")]
    assert codes({"picks": ["a", "z"]}, allowed={"picks": {"a", "b"}}) == [("not_in_list", "picks")]
    assert codes({"color": "red"}, allowed={"color": ["black"]}) == [("not_in_list", "color")]
    assert codes({"html": "<script>x</script>"}, html=("html",)) == [("bad_html", "html")]


def test_check_rules_html_field_is_not_judged_as_a_sentence():
    assert codes({"html": "<p>세계 1위</p>"}, facts=FACTS, html=("html",)) == []


def test_check_rules_contact_defaults_to_all_text_fields():
    assert codes({"a": "ok", "b": "010-1234-5678"}) == [("contact", "b")]


def test_check_rules_unhashable_allowed_values():
    assert codes({"x": [{"a": 1}]}, allowed={"x": [{"a": 1}]}) == []


def test_problem_text_has_no_user_values():
    p = rules.Problem("too_long", "m", "31자 (최대 30자)")
    assert p.text() == "m: 31자 (최대 30자)" and p == rules.Problem("too_long", "m", "31자 (최대 30자)")


# 옛 길은 그대로 ----------------------------------------------------------

def test_base_does_not_register_agents_by_itself():
    assert all(a.run.__module__ != "src.agent.registry" for a in registry.REGISTRY.values())  # 틀 파일은 직접 등록하지 않음 (에이전트는 각자 파일에서)


# SQL 파일 모양 (운영 DB에 적용하지 않고 글만 확인) -----------------------------

SQL = Path(__file__).parents[1] / "sql"


def test_agent_base_sql_has_tables_and_limits():
    s = (SQL / "agent_base_v1.sql").read_text(encoding="utf-8")
    for table in ("agent_runs", "agent_steps", "prompt_versions", "ai_limits", "ai_limit_mode"):
        assert f"create table if not exists public.{table}" in s and f"alter table public.{table} enable row level security" in s
    assert "agent_steps_append_only" in s
    for row in ("('test', 'maker', 100, 5, 500)", "('test', 'shop', 100, 5, 500)", "('live', 'maker', 200, 20, 3000)", "('live', 'shop', 30, 20, 3000)"):
        assert row in s
    assert "create policy" not in s  # 웹에서는 못 읽고 못 고침


def test_shops_guard_sql_checks_roles():
    s = (SQL / "shops_guard_v1.sql").read_text(encoding="utf-8")
    assert "using (true)" not in s.split("create policy")[1]
    assert s.count("has_role('maker')") == 1 and s.count("has_role('shop')") >= 3
