"""에이전트를 새 파일로 등록하는 틀 (docs/agent/20261215_agent_master_v7.md 6절 공통 규칙, 10절 0단계).

에이전트 하나 = 파일 하나. 파일 안에서 `@register(...)`로 이름·입력 모양·도구 호출 한도·규칙 대체를 적어 둡니다.

    from pydantic import BaseModel, Field
    from src.agent.registry import Ctx, register

    class In(BaseModel):
        note: str = Field(max_length=300)

    def by_rule(inp: In) -> dict:            # AI가 안 될 때 규칙으로 대신
        return {"summary": inp.note[:40]}

    @register("inquiry_digest", In, graph="g4", role="maker", max_tool_calls=3, fallback=by_rule, prompt="summary")
    def run(ctx: Ctx, inp: In) -> dict:
        ...                                   # ctx.tool(...)로 도구를, llm.ask(...)로 AI를 부름

`run_agent(name, 입력)`이 하는 일, 순서대로:
 1. 입력 모양을 검사합니다 (어긋나면 InputError. 규칙으로 대신하지 않음: 부른 쪽 잘못이라서).
 2. 기록을 시작합니다 (agent_runs). 쓴 지시문 해시를 남깁니다 (prompt_versions).
 3. 에이전트 함수를 돌립니다. 도구는 ctx.tool로만 부르고, 한도(max_tool_calls)와 같은 도구·같은 인자 두 번 금지를 지킵니다.
 4. 출력을 check로 검사합니다 (X1). 어긋나면 **한 번만** 다시 돌리고(ctx.problems에 이유), 또 어긋나면 버립니다.
 5. AI가 실패하거나(AIError), 한도를 넘거나, 오류가 나거나, 검사를 못 넘으면 fallback(규칙)으로 대신합니다. fallback이 없으면 빈 결과.
 6. 단계(agent_steps)는 요약만 남깁니다. 입력 원문·AI 답 원문은 어디에도 담지 않습니다 (summarize).

지금 있는 /ai/* 경로는 이 틀을 쓰지 않고 그대로입니다. 새 에이전트부터 이 틀로 만듭니다.
"""

import hashlib
import json
import logging
import time
import uuid
from collections.abc import Callable
from dataclasses import dataclass, field

from pydantic import BaseModel, ValidationError

from src import supabase
from src.agent import llm, rules

log = logging.getLogger("uvicorn.error")

GRAPHS = ("g1", "g2", "g3", "g4")
ROLES = ("shop", "maker", "system")
SUMMARY_MAX = 300  # sql의 agent_steps 요약 칸과 같음
RETRIES = 1  # 검사에 걸렸을 때 다시 돌리는 횟수 (v7 6절 "한 번만")


class InputError(ValueError):
    """에이전트에 넘긴 입력이 모양에 맞지 않음. 쉬운 말로 어느 칸이 문제인지만 담습니다 (입력 값은 담지 않음)."""


class ToolLimitError(Exception):
    """도구를 너무 많이 불렀거나 같은 도구를 같은 인자로 또 불렀음."""


def summarize(value, depth: int = 0) -> str:
    """기록에 남길 요약. 값은 담지 않고 모양과 크기만: {"note": "<12자>", "ids": "[3개]"}처럼.

    이메일·전화·문의 원문이 기록에 들어가지 않게 하는 마지막 보루라서, 짧은 숫자·참거짓만 값을 그대로 둡니다.
    """
    if isinstance(value, bool) or value is None:
        return str(value)
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, str):
        return f"<{len(value)}자>"
    if isinstance(value, (bytes, bytearray)):
        return f"<{len(value)}바이트>"
    if isinstance(value, BaseModel):
        return summarize(value.model_dump(), depth)
    if isinstance(value, (list, tuple, set)):
        return f"[{len(value)}개]"
    if isinstance(value, dict):
        if depth >= 1:
            return f"{{{len(value)}칸}}"
        text = "{" + ", ".join(f"{str(k)[:30]}: {summarize(v, depth + 1)}" for k, v in list(value.items())[:12]) + "}"
        return text if len(text) <= SUMMARY_MAX else text[: SUMMARY_MAX - 1] + "…"
    return f"<{type(value).__name__}>"


def _key(args: tuple, kwargs: dict) -> str:
    """같은 인자인지 알아보는 값. 해시만 보관해 인자 원문이 메모리에 오래 남지 않게 합니다."""
    raw = json.dumps([args, kwargs], sort_keys=True, default=str, ensure_ascii=False)
    return hashlib.sha256(raw.encode()).hexdigest()


@dataclass
class Agent:
    name: str
    input_model: type[BaseModel]
    run: Callable
    graph: str | None = None
    role: str = "system"
    max_tool_calls: int = 5
    fallback: Callable | None = None
    check: Callable | None = None  # (out: dict, inp) -> list[rules.Problem]. 보통 rules.check_rules를 감쌈
    prompt: str | None = None  # prompts/ 의 지시문 이름. 쓴 해시를 prompt_versions에 남김


REGISTRY: dict[str, Agent] = {}


def register(name: str, input_model: type[BaseModel], *, graph: str | None = None, role: str = "system", max_tool_calls: int = 5,
             fallback: Callable | None = None, check: Callable | None = None, prompt: str | None = None):
    """에이전트 함수를 등록하는 데코레이터. 이름이 겹치면 오류 (조용히 덮지 않음)."""
    if graph is not None and graph not in GRAPHS:
        raise ValueError(f"graph는 {GRAPHS} 중 하나: {graph}")
    if role not in ROLES:
        raise ValueError(f"role은 {ROLES} 중 하나: {role}")
    if not 0 <= max_tool_calls <= 20:
        raise ValueError("max_tool_calls는 0~20")

    def put(fn: Callable) -> Callable:
        if name in REGISTRY:
            raise ValueError(f"이미 등록된 에이전트 이름: {name}")
        if not name or len(name) > 40 or not name.replace("_", "").isalnum():
            raise ValueError("에이전트 이름은 영문·숫자·_ 40자 이하")
        REGISTRY[name] = Agent(name, input_model, fn, graph, role, max_tool_calls, fallback, check, prompt)
        return fn

    return put


def get(name: str) -> Agent:
    if name not in REGISTRY:
        raise KeyError(f"등록되지 않은 에이전트: {name}")
    return REGISTRY[name]


def names() -> list[str]:
    return sorted(REGISTRY)


@dataclass
class Ctx:
    """에이전트 함수가 받는 것: 도구 부르기, 단계 남기기, 이전 검사에서 걸린 이유."""

    agent: Agent
    run_id: str
    rows: list[dict] = field(default_factory=list)
    problems: list[rules.Problem] = field(default_factory=list)  # 다시 돌 때 지난번에 걸린 이유 (처음엔 빈 목록)
    attempt: int = 1
    token: str = ""  # 하위 에이전트를 부를 때 같은 기록 주인으로 이어 가기 위해
    _seen: set = field(default_factory=set)
    _tools: int = 0

    def step(self, kind: str, *, tool: str | None = None, input=None, output=None, ms: int | None = None, model: str | None = None,
             tokens: tuple | None = None, ok: bool = True, error: str | None = None, human_action: str | None = None) -> None:
        """한 단계를 남깁니다. input·output은 값을 그대로 넘겨도 요약(summarize)만 기록됩니다."""
        self.rows.append({
            "n": len(self.rows), "actor_role": self.agent.role, "kind": kind, "agent": self.agent.name, "tool": tool,
            "input_summary": summarize(input)[:SUMMARY_MAX] if input is not None else "",
            "output_summary": summarize(output)[:SUMMARY_MAX] if output is not None else "",
            "ms": ms, "model": model, "tokens_in": tokens[0] if tokens else None, "tokens_out": tokens[1] if tokens else None,
            "human_action": human_action, "ok": ok, "error": (error or "")[:SUMMARY_MAX] or None,
        })

    def tool(self, name: str, fn: Callable, *args, **kwargs):
        """도구를 한 번 부릅니다. 한도를 넘거나 같은 인자로 또 부르면 ToolLimitError (v7 6절 "같은 일 되풀이 금지")."""
        key = (name, _key(args, kwargs))
        if key in self._seen:
            raise ToolLimitError(f"같은 도구를 같은 인자로 두 번 부를 수 없습니다: {name}")
        if self._tools >= self.agent.max_tool_calls:
            raise ToolLimitError(f"도구 호출 한도({self.agent.max_tool_calls}번)를 넘었습니다")
        self._seen.add(key)
        self._tools += 1
        began = time.monotonic()
        try:
            out = fn(*args, **kwargs)
        except Exception as e:  # noqa: BLE001 단계에 남기고 다시 던짐
            self.step("tool", tool=name, input=[args, kwargs], ms=_ms(began), ok=False, error=type(e).__name__)
            raise
        self.step("tool", tool=name, input=[args, kwargs], output=out, ms=_ms(began))
        return out


def _ms(began: float) -> int:
    return max(0, round((time.monotonic() - began) * 1000))


@dataclass
class Result:
    """에이전트 실행 결과. source: ai(에이전트가 만든 것) · fallback(규칙으로 대신) · empty(비움)."""

    ok: bool
    out: dict
    source: str
    run_id: str
    problems: list[rules.Problem] = field(default_factory=list)


def _record_prompt(token: str, agent: Agent) -> None:
    if not agent.prompt:
        return
    try:
        body = llm.prompt(agent.prompt)
    except OSError:
        log.warning("지시문 파일을 읽지 못했습니다: %s", agent.prompt)
        return
    supabase.prompt_version(token, hashlib.sha256(body.encode()).hexdigest()[:16], agent.prompt, body)


def run_agent(name: str, raw: dict | BaseModel, *, token: str = "", subject: dict | None = None, suggested_by: str | None = None,
              request_id: str | None = None, waits: str | None = None) -> Result:
    """등록된 에이전트를 돌립니다. 모양이 맞지 않은 입력만 InputError, 나머지 실패는 규칙 대체나 빈 결과로 돌려줍니다.

    suggested_by: card(추천 카드) · user(사람이 누름, 기본) · planner(총괄 기획 AI).
    waits: 이 일이 끝나면 사람 확인에서 멈추는 곳의 이름 (예: group_approve). 주면 성공한 실행은 done이 아니라 waiting_owner로 끝나고,
           사람이 확인하면 record_human이 닫습니다 (관리자 앱이 "누가 무엇을 기다리나"를 봄). 사람 확인이 서버를 거치지 않는 에이전트는 주지 않습니다.
    """
    agent = get(name)
    try:
        inp = raw if isinstance(raw, agent.input_model) else agent.input_model.model_validate(raw)
    except ValidationError as e:
        where = ", ".join(sorted({".".join(str(p) for p in err["loc"]) or "입력" for err in e.errors()}))
        raise InputError(f"{name}: 입력 칸이 맞지 않습니다 ({where})") from None

    run_id = str(uuid.uuid4())
    started = supabase.agent_run_start(token, run_id, name, graph=agent.graph, subject=subject, suggested_by=suggested_by or "user",
                                       actor_role=agent.role, request_id=request_id)
    ctx = Ctx(agent, run_id, token=token)
    ctx.step("code", input=inp)
    if started:
        _record_prompt(token, agent)

    out: dict | None = None
    problems: list[rules.Problem] = []
    for attempt in range(1, RETRIES + 2):
        ctx.attempt, ctx.problems = attempt, problems
        ctx._seen.clear()
        ctx._tools = 0
        began = time.monotonic()
        try:
            got = agent.run(ctx, inp)
        except (llm.AIError, ToolLimitError) as e:
            ctx.step("code", tool="run", ms=_ms(began), ok=False, error=f"{type(e).__name__}: {e}")
            break  # AI가 안 되거나 한도를 넘음: 다시 돌려도 같으므로 바로 규칙으로
        except Exception as e:  # noqa: BLE001 한 에이전트의 오류가 요청 전체를 죽이지 않게
            log.exception("에이전트 오류: %s", name)
            ctx.step("code", tool="run", ms=_ms(began), ok=False, error=type(e).__name__)
            break
        if not isinstance(got, dict):
            problems = [rules.Problem("bad_output", "출력", "사전이 아님")]
            ctx.step("code", tool="check", output=got, ok=False, error="출력이 사전이 아님")
            continue
        problems = agent.check(got, inp) if agent.check else []
        ctx.step("code", tool="check", output={"problems": len(problems)}, ok=not problems, error="; ".join(p.text() for p in problems) or None)
        if not problems:
            out = got
            break

    if out is not None:
        result = Result(True, out, "ai", run_id)
    elif agent.fallback:
        began = time.monotonic()
        try:
            result = Result(True, agent.fallback(inp), "fallback", run_id, problems)
            ctx.step("code", tool="fallback", output=result.out, ms=_ms(began))
        except Exception as e:  # noqa: BLE001
            log.exception("규칙 대체도 실패: %s", name)
            ctx.step("code", tool="fallback", ms=_ms(began), ok=False, error=type(e).__name__)
            result = Result(False, {}, "empty", run_id, problems)
    else:
        result = Result(False, {}, "empty", run_id, problems)

    if started:
        supabase.agent_steps(token, run_id, ctx.rows)
        if result.ok and waits:
            supabase.agent_run_end(token, run_id, "waiting_owner", waits)
        else:
            supabase.agent_run_end(token, run_id, "done" if result.ok else "failed")
    return result


HUMAN_ACTIONS = ("approve", "reject", "edit")


def record_human(token: str, agent: str, action: str, *, graph: str | None = None, subject: dict | None = None, closes: str | None = None,
                 summary: str = "", actor_role: str = "maker") -> bool:
    """사람이 확인 지점에서 한 일(승인·거절·고침)을 기록합니다. 값은 담지 않고 번호·건수 정도만 (subject, summary).

    closes가 있으면 같은 사람의 waiting_owner 실행 중 그 이름으로 멈춘 것을 done으로 닫습니다 (run_agent의 waits와 같은 이름).
    남기지 못해도 일은 막지 않습니다 (sql/agent_base_v2.sql을 안 돌렸으면 경고만).
    """
    if action not in HUMAN_ACTIONS:
        raise ValueError(f"action은 {HUMAN_ACTIONS} 중 하나: {action}")
    if graph is not None and graph not in GRAPHS:
        raise ValueError(f"graph는 {GRAPHS} 중 하나: {graph}")
    return supabase.agent_human(token, agent, action, graph=graph, subject=subject, closes=closes, summary=summary[:SUMMARY_MAX], actor_role=actor_role)
