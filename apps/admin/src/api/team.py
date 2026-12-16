"""팀 메뉴: 내 정보, 팀원 더하기(초대 링크)·역할·빼기, 열쇠 상태.

초대 링크는 만들어 돌려주기만 하고 어디에도 저장하지 않습니다. 메일은 보내지 않습니다.
"""

import re
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from src import actions, auth, config, supabase

router = APIRouter(prefix="/api")
EMAIL = re.compile(r"[^@\s]{1,64}@[^@\s]{1,120}\.[^@\s]{2,}")
INVITE_HOURS = 24  # Supabase 기본 링크 만료 [확인 필요: 프로젝트 설정]


def _redirect(request: Request) -> str:
    base = config.env("ADMIN_BASE_URL") or str(request.base_url)
    return base.rstrip("/") + "/?set-password=1"


def _public(m: dict) -> dict:
    return {k: m.get(k) for k in ("user_id", "email", "display_name", "role", "status", "added_by", "added_at", "last_seen_at")}


def _owners_left(rows: list[dict], skip: str) -> int:
    return sum(1 for m in rows if m["role"] == "owner" and m["status"] == "active" and m["user_id"] != skip)


@router.get("/me")
def me(who: dict = auth.member):
    auth.touch(who)
    return {"id": who.get("id"), "email": who.get("email"), "name": who.get("name"), "role": who.get("role"),
            "role_label": config.ROLE_LABEL.get(who.get("role"), ""), "emergency": bool(who.get("emergency")),
            "login_off": config.login_off()}


@router.post("/me/activate")
def activate(who: dict = Depends(auth.me_even_if_invited)):
    """초대 링크로 비밀번호를 정한 뒤 호출합니다. invited → active. (비밀번호 자체는 화면이 Supabase에 직접 보냄)"""
    if who.get("status") == "invited":
        supabase.update("admin_members", {"user_id": f"eq.{who['id']}"}, {"status": "active"})
        actions.record(who, "team.activate", who["email"], {})
    return {"ok": True}


@router.get("/team")
def team(who: dict = auth.member):
    rows = supabase.select("admin_members", {"select": "*", "order": "added_at.asc", "limit": "500"})
    if who.get("role") != "owner":  # 자기 줄만
        rows = [m for m in rows if str(m["user_id"]).lower() == str(who.get("id")).lower()]
    return {"rows": [_public(m) for m in rows], "can_manage": who.get("role") == "owner", "roles": config.ROLE_LABEL}


class Invite(BaseModel):
    email: str = Field(max_length=200)
    role: str = Field(default="reviewer", pattern="^(owner|reviewer|viewer)$")


@router.post("/team/invite")
def invite(q: Invite, request: Request, who: dict = auth.owner):
    """초대 링크 만들기. 링크는 이 응답에만 있습니다."""
    email = q.email.strip().lower()
    if not EMAIL.fullmatch(email):
        raise HTTPException(400, "이메일 형식이 아닙니다.")
    if supabase.select("admin_members", {"select": "user_id", "email": f"eq.{email}"}):
        raise HTTPException(409, "이미 팀원 표에 있는 이메일입니다. 다시 더하려면 목록에서 [다시 더하기]를 쓰세요.")
    actions.record(who, "team.invite", email, {"role": q.role})
    g = supabase.generate_link("invite", email, _redirect(request))
    uid = g.get("id") or (g.get("user") or {}).get("id")
    link = g.get("action_link")
    if not uid or not link:
        raise HTTPException(502, "Supabase가 초대 링크를 만들지 못했습니다 (응답에 링크나 계정 id가 없음) [확인 필요].")
    supabase.insert("admin_members", {"user_id": uid, "email": email, "role": q.role, "status": "invited", "added_by": who.get("id")})
    return {"email": email, "role": q.role, "link": link,
            "expires_at": (datetime.now(timezone.utc) + timedelta(hours=INVITE_HOURS)).isoformat(), "hours": INVITE_HOURS}


class AddExisting(BaseModel):
    email: str = Field(max_length=200)
    role: str = Field(default="reviewer", pattern="^(owner|reviewer|viewer)$")


@router.post("/team/add-existing")
def add_existing(q: AddExisting, who: dict = auth.owner):
    email = q.email.strip().lower()
    user = next((u for u in supabase.users() if (u.get("email") or "").lower() == email), None)
    if not user:
        raise HTTPException(404, "그 이메일의 계정이 없습니다. 초대 링크를 쓰세요.")
    if supabase.select("admin_members", {"select": "user_id", "user_id": f"eq.{user['id']}"}):
        raise HTTPException(409, "이미 팀원 표에 있는 계정입니다.")
    actions.record(who, "team.add", email, {"role": q.role})
    supabase.insert("admin_members", {"user_id": user["id"], "email": email, "role": q.role, "status": "active", "added_by": who.get("id")})
    return {"email": email, "role": q.role}


class Change(BaseModel):
    role: str | None = Field(default=None, pattern="^(owner|reviewer|viewer)$")
    status: str | None = Field(default=None, pattern="^(active|removed)$")


class Name(BaseModel):
    display_name: str = Field(max_length=30)


@router.post("/team/me")
def rename(q: Name, who: dict = auth.member):
    if not who.get("id") or who.get("emergency"):
        raise HTTPException(400, "팀원 표에 있는 계정만 이름을 바꿀 수 있습니다.")
    actions.record(who, "team.rename", who["email"], {})
    supabase.update("admin_members", {"user_id": f"eq.{who['id']}"}, {"display_name": q.display_name.strip()})
    return {"ok": True}


@router.post("/team/{user_id}")
def change(user_id: str, q: Change, who: dict = auth.owner):
    if not config.UUID.fullmatch(user_id.lower()):
        raise HTTPException(400, "id 형식이 아닙니다.")
    rows = supabase.select("admin_members", {"select": "*", "limit": "500"})
    target = next((m for m in rows if str(m["user_id"]).lower() == user_id.lower()), None)
    if not target:
        raise HTTPException(404, "없는 팀원입니다.")
    values = {k: v for k, v in q.model_dump().items() if v is not None}
    if not values:
        raise HTTPException(400, "바꿀 값이 없습니다.")
    if q.status == "active" and target["status"] == "invited":
        raise HTTPException(400, "초대를 끝내지 않은 팀원입니다.")
    leaves = (q.role and q.role != "owner") or q.status == "removed"
    if target["role"] == "owner" and target["status"] == "active" and leaves and not _owners_left(rows, target["user_id"]):
        raise HTTPException(409, "마지막 관리자는 빼거나 바꿀 수 없습니다.")
    actions.record(who, "team.change", target["email"], values)
    supabase.update("admin_members", {"user_id": f"eq.{target['user_id']}"}, values)
    return {"ok": True}


@router.get("/team/keys/status")
def keys(who: dict = auth.owner):
    """열쇠가 채워졌는지(○/×)와 마지막으로 쓴 때. 값은 보내지 않습니다."""
    rows = supabase.select("admin_actions", {"select": "at,actor_kind", "actor_kind": "in.(n8n,review-bot,actions)",
                                             "order": "at.desc", "limit": "300"})
    last = {}
    for r in rows:
        last.setdefault(r["actor_kind"], r["at"])
    return {"keys": [{"name": k, "robot": r, "set": bool(config.env(k)), "last_used": last.get(r)} for r, k in config.ROBOT_KEYS.items()],
            "emergency": len(config.admin_ids())}
