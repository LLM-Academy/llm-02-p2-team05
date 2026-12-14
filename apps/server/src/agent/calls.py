"""AI 호출 기록. AI를 한 번 부를 때(다시 묻기 포함)마다 한 줄을 모아 두고, 요청이 끝나면 api/ai.py가 Supabase에 한 번에 보냅니다.

표와 받는 함수: sql/ai_calls_v1.sql. 읽는 곳: 관리자 앱(apps/admin). 설계: docs/plan/20261214_admin_page_needs_v1.md
키·토큰·주소와 사용자가 넣은 글은 담지 않습니다. 오류는 사용자에게 보인 문구만 담습니다.
"""

import hashlib
import time
import uuid
from contextvars import ContextVar

MAX = 50  # 한 요청에 남기는 줄 수 (sql의 log_ai_call과 같음)
STATUS = ("ok", "rate_limit", "busy", "timeout", "bad_shape", "low_quality", "error")

_now: ContextVar = ContextVar("calls", default=None)


def start(route: str) -> list[dict]:
    """이 요청의 기록을 시작합니다. 돌려준 목록에 줄이 쌓입니다."""
    rows: list[dict] = []
    _now.set({"id": str(uuid.uuid4()), "route": route[:40], "rows": rows})
    return rows


def request_id() -> str | None:
    """지금 요청의 id (ai_calls·ai_runs의 request_id). 기록을 시작하지 않았으면 None."""
    now = _now.get()
    return now["id"] if now else None


def phash(text: str) -> str:
    """지시문을 고쳤는지 알아보는 짧은 값."""
    return hashlib.sha256(text.encode()).hexdigest()[:12]


def add(provider: str, model: str, status: str, began: float, *, prompt: str | None = None, attempt: int = 1,
        first: float | None = None, http_status: int | None = None, error: str | None = None,
        tokens: tuple | None = None, prompt_hash: str | None = None, key_slot: int | None = None) -> None:
    """한 줄 남깁니다. began·first는 time.monotonic() 값. 기록을 시작하지 않은 곳(테스트 등)에서는 아무것도 하지 않습니다."""
    now = _now.get()
    if now is None or len(now["rows"]) >= MAX:
        return
    ended = time.monotonic()
    tokens_in, tokens_out = tokens or (None, None)
    now["rows"].append({
        "request_id": now["id"], "route": now["route"], "prompt": prompt, "provider": provider, "model": model[:80],
        "attempt": attempt, "ms_total": max(0, round((ended - began) * 1000)),
        "ms_first": max(0, round((first - began) * 1000)) if first else None,
        "status": status if status in STATUS else "error", "http_status": http_status,
        "error": (error or "")[:300] or None, "tokens_in": tokens_in, "tokens_out": tokens_out, "prompt_hash": prompt_hash,
        "key_slot": key_slot,  # 몇 번째 키로 불렀는지 (키 값은 담지 않음)
    })


def mark_last(status: str) -> None:
    """마지막 줄의 결과를 바꿉니다. 디자인처럼 답은 왔지만 쓸 수 없을 때 low_quality로."""
    now = _now.get()
    if now and now["rows"]:
        now["rows"][-1]["status"] = status
