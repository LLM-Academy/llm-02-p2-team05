"""Supabase에 묻는 일: 로그인과 AI 사용 횟수 확인, 큰 파일 가져오기, AI 호출 기록 남기기.

비밀 키를 쓰지 않습니다. 사용자의 로그인 토큰을 그대로 넘겨, 본인 것만 다루는지는 Supabase가 판단합니다 (sql/ai_server_v1.sql).
"""

import logging
import os
import re

import httpx
from fastapi import Header, HTTPException, Request

from src.agent.files import FileError

BUCKET = "ai-uploads"
PATH = re.compile(r"[0-9a-f-]{36}/[0-9a-f-]{36}")  # 사용자 id/파일 id
log = logging.getLogger("uvicorn.error")


RUN_WAIT = 3  # 실행 기록은 짧게 기다립니다 (못 남겨도 AI 답은 그대로)


def _url() -> str:
    return os.getenv("SUPABASE_URL", "").rstrip("/")


def _headers(token: str) -> dict:
    return {"apikey": os.getenv("SUPABASE_PUBLISHABLE_KEY", ""), "Authorization": f"Bearer {token}"}


def _call(method: str, path: str, token: str, **more) -> httpx.Response:
    url, key = os.getenv("SUPABASE_URL", "").rstrip("/"), os.getenv("SUPABASE_PUBLISHABLE_KEY", "")
    if not (url and key):
        raise HTTPException(503, "AI 서버에 로그인 설정이 없습니다. 팀에 알려 주세요.")
    try:
        return httpx.request(method, url + path, headers={"apikey": key, "Authorization": f"Bearer {token}"}, timeout=30, **more)
    except httpx.HTTPError:
        raise HTTPException(503, "로그인 서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요.") from None


def login(authorization: str = Header("")) -> str:
    """로그인한 사람인지 확인하고 오늘 쓴 횟수를 1 올립니다. 로그인 토큰을 돌려줍니다."""
    if os.getenv("AI_LOGIN") == "off" and not os.getenv("VERCEL"):  # 내 컴퓨터에서만
        return ""
    kind, _, token = authorization.partition(" ")
    if kind.lower() != "bearer" or not token:
        raise HTTPException(401, "로그인한 뒤 AI를 쓸 수 있습니다.")
    r = _call("POST", "/rest/v1/rpc/use_ai", token, json={})
    if r.status_code in (401, 403):
        raise HTTPException(401, "로그인이 끝났습니다. 다시 로그인해 주세요.")
    answer = r.text.strip('"') if r.status_code == 200 else None
    if answer == "user":
        raise HTTPException(429, "오늘 쓸 수 있는 AI 횟수를 다 썼습니다. 내일 다시 해 주세요.")
    if answer == "all":
        raise HTTPException(429, "오늘은 이용자가 많아 AI를 더 쓸 수 없습니다. 내일 다시 해 주세요.")
    if answer != "ok":  # 확인하지 못하면 막음
        log.error("use_ai 실패 (%s). sql/ai_server_v1.sql을 실행했는지 확인하세요.", r.status_code)
        raise HTTPException(503, "AI를 쓸 수 있는지 확인하지 못했습니다. 잠시 뒤 다시 해 주세요.")
    return token


def login_free(authorization: str = Header("")) -> str:
    """로그인한 사람인지만 확인합니다. login()과 달리 오늘 쓴 AI 횟수를 올리지 않습니다 (AI를 안 쓰는 주소: 읽기·승인·버리기 등).

    AI를 부르지 않는 주소가 하루 한도(ai_limits)를 깎지 않게 합니다. 토큰이 맞는지는 Supabase 로그인 서버가 판단합니다.
    """
    if os.getenv("AI_LOGIN") == "off" and not os.getenv("VERCEL"):  # 내 컴퓨터에서만
        return ""
    kind, _, token = authorization.partition(" ")
    if kind.lower() != "bearer" or not token:
        raise HTTPException(401, "로그인한 뒤 쓸 수 있습니다.")
    r = _call("GET", "/auth/v1/user", token)
    if r.status_code != 200:
        raise HTTPException(401, "로그인이 끝났습니다. 다시 로그인해 주세요.")
    return token


def take_file(token: str, path: str) -> bytes:
    """웹이 Supabase에 올려 둔 파일을 가져오고, 저장소에서는 지웁니다."""
    if not token or not PATH.fullmatch(path):
        raise FileError("파일 위치가 맞지 않습니다. 다시 올려 주세요.")
    r = _call("GET", f"/storage/v1/object/authenticated/{BUCKET}/{path}", token)
    if r.status_code != 200:
        raise FileError("올린 파일을 찾지 못했습니다. 다시 올려 주세요.")
    try:
        gone = _call("DELETE", f"/storage/v1/object/{BUCKET}/{path}", token).status_code == 200
    except HTTPException:
        gone = False
    if not gone:
        log.warning("올린 파일을 지우지 못했습니다.")  # 웹도 끝나면 한 번 더 지움
    return r.content


def token_of(req: Request) -> str:
    """요청에 담긴 로그인 토큰. 없으면 빈 글자."""
    kind, _, token = req.headers.get("authorization", "").partition(" ")
    return token if kind.lower() == "bearer" else ""


def save_calls(token: str, rows: list[dict]) -> None:
    """AI 호출 기록(agent/calls.py)을 한 번에 남깁니다. 남기지 못해도 AI 답은 막지 않고 경고만 남깁니다.

    비밀 키 없이 사용자 토큰으로 부르고, 누가 불렀는지는 Supabase가 토큰으로 정합니다 (sql/ai_calls_v1.sql).
    """
    if not token or not rows:
        return
    try:
        r = _call("POST", "/rest/v1/rpc/log_ai_call", token, json={"rows": rows})
        if r.status_code != 200:
            log.warning("AI 호출 기록을 남기지 못했습니다 (%s). sql/ai_calls_v1.sql을 실행했는지 확인하세요.", r.status_code)
    except Exception:  # noqa: BLE001 기록 때문에 AI 답을 막지 않음
        log.warning("AI 호출 기록을 남기지 못했습니다 (연결 실패).")


def run_start(token: str, request_id: str | None, route: str) -> bool:
    """AI 일을 시작했다고 남깁니다 (sql/ai_runs_v1.sql). 관리자 앱이 "지금 도는 중"을 봅니다.

    남기지 못해도 AI 답은 막지 않습니다. 남겼으면 True (그때만 run_end를 부름).
    """
    if not token or not request_id or not _url():
        return False
    try:
        r = httpx.post(_url() + "/rest/v1/rpc/ai_run_start", headers=_headers(token),
                       json={"p_id": request_id, "p_route": route}, timeout=RUN_WAIT)
    except Exception:  # noqa: BLE001 기록 때문에 AI 답을 막지 않음
        log.warning("AI 실행 시작을 남기지 못했습니다 (연결 실패).")
        return False
    if r.status_code not in (200, 204):
        log.warning("AI 실행 시작을 남기지 못했습니다 (%s). sql/ai_runs_v1.sql을 실행했는지 확인하세요.", r.status_code)
        return False
    return True


def run_end(token: str, request_id: str | None, ok: bool) -> None:
    """AI 일이 끝났다고 남깁니다. 남기지 못하면 관리자 앱이 시간이 지나 "끊김"으로 봅니다."""
    if not token or not request_id:
        return
    try:
        r = httpx.post(_url() + "/rest/v1/rpc/ai_run_end", headers=_headers(token),
                       json={"p_id": request_id, "p_status": "ok" if ok else "error"}, timeout=RUN_WAIT)
        if r.status_code not in (200, 204):
            log.warning("AI 실행 끝을 남기지 못했습니다 (%s).", r.status_code)
    except Exception:  # noqa: BLE001
        log.warning("AI 실행 끝을 남기지 못했습니다 (연결 실패).")


def _rpc(token: str, name: str, body: dict, what: str, sql: str) -> httpx.Response | None:
    """에이전트 기록용 함수 호출. 남기지 못해도 일은 막지 않으므로 실패하면 경고만 하고 None."""
    if not token or not _url():
        return None
    try:
        r = httpx.post(f"{_url()}/rest/v1/rpc/{name}", headers=_headers(token), json=body, timeout=RUN_WAIT)
    except Exception:  # noqa: BLE001 기록 때문에 일을 막지 않음
        log.warning("%s을(를) 남기지 못했습니다 (연결 실패).", what)
        return None
    if r.status_code not in (200, 204):
        log.warning("%s을(를) 남기지 못했습니다 (%s). sql/%s를 실행했는지 확인하세요.", what, r.status_code, sql)
        return None
    return r


def agent_run_start(token: str, run_id: str, agent: str, *, graph: str | None = None, subject: dict | None = None,
                    suggested_by: str | None = None, actor_role: str = "system", request_id: str | None = None) -> bool:
    """에이전트 실행 한 줄을 시작합니다 (sql/agent_base_v1.sql). 남겼으면 True."""
    body = {"p_id": run_id, "p_agent": agent, "p_graph": graph, "p_subject": subject or {}, "p_suggested_by": suggested_by,
            "p_actor_role": actor_role, "p_request_id": request_id}
    return _rpc(token, "agent_run_start", body, "에이전트 실행 시작", "agent_base_v1.sql") is not None


def agent_steps(token: str, run_id: str, rows: list[dict]) -> None:
    """단계를 한 번에 남깁니다. 요약만 담긴 줄이어야 합니다 (agent/registry.py가 보장)."""
    if rows:
        _rpc(token, "agent_step_add", {"p_run": run_id, "p_rows": rows}, "에이전트 단계", "agent_base_v1.sql")


def agent_run_end(token: str, run_id: str, status: str, waiting_for: str | None = None) -> None:
    _rpc(token, "agent_run_end", {"p_id": run_id, "p_status": status, "p_waiting_for": waiting_for}, "에이전트 실행 끝", "agent_base_v1.sql")


def agent_human(token: str, agent: str, action: str, *, graph: str | None = None, subject: dict | None = None, closes: str | None = None,
                summary: str = "", actor_role: str = "maker") -> bool:
    """사람 확인(승인·거절·고침)을 한 줄 실행 + human 단계로 남기고, closes로 멈춰 있던 실행을 닫습니다 (sql/agent_base_v2.sql)."""
    body = {"p_agent": agent, "p_action": action, "p_graph": graph, "p_subject": subject or {}, "p_closes": closes,
            "p_summary": summary, "p_actor_role": actor_role}
    return _rpc(token, "agent_human_add", body, "사람 확인 기록", "agent_base_v2.sql") is not None


def rpc_json(token: str, name: str, body: dict):
    """Supabase 함수(security definer)를 브랜드 로그인 토큰으로 불러 결과를 돌려줍니다 (매칭·문의 정리: sql/match_notes_v1.sql).

    비밀 키 없이 사용자 토큰으로 부르고, 누구의 것인지·브랜드 회원인지는 함수가 auth.uid()로 판단합니다.
    실패하면 쉬운 말의 HTTPException: 403 권한 없음, 404 없음, 400 입력이 맞지 않음, 503 함수가 없음·연결 실패."""
    r = _call("POST", f"/rest/v1/rpc/{name}", token, json=body)
    if r.status_code == 200:
        return r.json()
    text = r.text[:300]
    if r.status_code in (401, 403) or "forbidden" in text:
        raise HTTPException(403, "브랜드 계정으로 로그인해야 합니다.")
    if "not_found" in text:
        raise HTTPException(404, "찾을 수 없는 제품입니다.")
    if "check_violation" in text or r.status_code == 400:
        raise HTTPException(400, "보낸 값이 맞지 않습니다.")
    log.error("%s 실패 (%s). sql/match_notes_v1.sql을 실행했는지 확인하세요.", name, r.status_code)
    raise HTTPException(503, "저장된 자료를 읽지 못했습니다. 잠시 뒤 다시 해 주세요.")


def prompt_version(token: str, digest: str, name: str, body: str, refs: list | None = None) -> None:
    _rpc(token, "prompt_version_add", {"p_hash": digest, "p_name": name, "p_body": body, "p_refs": refs or []}, "지시문 버전", "agent_base_v1.sql")
