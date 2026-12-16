"""작업 기록(admin_actions). 지우거나 바꾸는 일은 하기 **전에** 남깁니다. 기록을 못 남기면 하지 않습니다."""

from src import supabase


def record(who: dict, action: str, target: str = "", detail: dict | None = None) -> None:
    """who: auth가 돌려준 실행자 {id, email, kind(person·n8n·review-bot·actions), role}."""
    supabase.insert("admin_actions", {
        "admin_id": who.get("id"), "admin_email": (who.get("email") or "")[:200],
        "action": action[:40], "target": target[:200], "detail": detail or {},
        "actor_kind": who.get("kind") or "person", "role": who.get("role"),
    })
