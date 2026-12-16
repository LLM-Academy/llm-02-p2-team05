"""누가 부르는지 확인합니다. 화면의 단추 숨기기는 안내용이고, 모든 /api는 여기서 다시 확인합니다.

사람: 로그인 토큰 → Supabase 계정 → 팀원 표(admin_members)의 역할 (owner 관리자 · reviewer 검토자 · viewer 보기).
로봇: 열쇠(헤더 X-Robot-Token) 하나가 로봇 하나. actions(TEST_REPORT_TOKEN), n8n(CHECK_ROBOT_TOKEN), review-bot(REVIEW_BOT_TOKEN).
비상 열쇠: 팀원 표가 비었거나 읽을 수 없을 때만 ADMIN_USER_IDS의 사람이 관리자로 통합니다.
"""

import hmac
from datetime import datetime, timezone

from fastapi import Depends, Header, HTTPException

from src import config, supabase

ALL = config.ROLES
WRITE = ("owner", "reviewer")  # 실행·판정·입력
OWNER = ("owner",)


def _members() -> list[dict] | None:
    """팀원 표 전체 (작은 표). 표가 없거나 읽지 못하면 None."""
    try:
        return supabase.select("admin_members", {"select": "user_id,email,display_name,role,status", "limit": "500"})
    except HTTPException:
        return None


def _person(token: str, *, allow_invited: bool = False) -> dict:
    user = supabase.user_of(token)
    uid = str(user.get("id", "")).lower()
    rows = _members()
    if not rows:  # 비었거나 못 읽음: 비상 열쇠
        if uid in config.admin_ids():
            return {"id": user["id"], "email": user.get("email", ""), "role": "owner", "kind": "person", "name": "", "emergency": True}
        raise HTTPException(403, "팀원이 아닙니다. 관리자에게 초대를 받아 주세요.")
    me = next((m for m in rows if str(m["user_id"]).lower() == uid), None)
    if not me or me["status"] == "removed":
        raise HTTPException(403, "팀원이 아닙니다. 관리자에게 초대를 받아 주세요.")
    if me["status"] == "invited" and not allow_invited:
        raise HTTPException(403, "아직 초대를 끝내지 않았습니다. 초대 링크에서 비밀번호를 정해 주세요.")
    return {"id": me["user_id"], "email": me.get("email") or user.get("email", ""), "role": me["role"], "kind": "person",
            "name": me.get("display_name") or "", "status": me["status"]}


def robot_name(token: str) -> str | None:
    """열쇠가 맞는 로봇 이름. 세 열쇠가 서로 같으면 아무도 인정하지 않습니다 (하나가 새면 다 새므로)."""
    values = {n: config.env(k) for n, k in config.ROBOT_KEYS.items()}
    filled = [v for v in values.values() if v]
    if len(filled) != len(set(filled)):
        raise HTTPException(503, "로봇 열쇠 값이 서로 같습니다. TEST_REPORT_TOKEN, CHECK_ROBOT_TOKEN, REVIEW_BOT_TOKEN은 서로 달라야 합니다.")
    found = None
    for name, want in values.items():
        if want and hmac.compare_digest(token.encode(), want.encode()):
            found = name
    return found


def who(roles: tuple = (), robots: tuple = ()):
    """roles에 든 사람, 또는 robots에 든 로봇이면 통과. 아니면 401·403."""

    def check(authorization: str = Header(""), x_robot_token: str = Header("")) -> dict:
        if config.login_off():
            return {"id": None, "email": "local", "role": "owner", "kind": "person", "name": "내 컴퓨터"}
        if x_robot_token:
            name = robot_name(x_robot_token)
            if not name or name not in robots:
                raise HTTPException(401, "이 열쇠로는 할 수 없습니다.")
            return {"id": None, "email": name, "role": None, "kind": name, "name": name}
        kind, _, token = authorization.partition(" ")
        if kind.lower() != "bearer" or not token:
            raise HTTPException(401, "로그인해 주세요.")
        p = _person(token)
        if p["role"] not in roles:
            raise HTTPException(403, f"{config.ROLE_LABEL.get(p['role'], p['role'])} 역할은 할 수 없습니다.")
        return p

    return check


# 자주 쓰는 확인 (Depends에 그대로)
member = Depends(who(ALL))                              # 팀원 누구나 (보기)
writer = Depends(who(WRITE))                            # 검토자·관리자
owner = Depends(who(OWNER))                             # 관리자만
admin = who(ALL)                                        # 예전 이름 (모든 팀원)


def member_or(*robots: str):
    return Depends(who(ALL, robots))


def writer_or(*robots: str):
    return Depends(who(WRITE, robots))


def robot_only(*robots: str):
    return Depends(who((), robots))


def me_even_if_invited(authorization: str = Header("")) -> dict:
    """비밀번호를 정하고 초대를 끝낼 때만 (invited 상태도 통과)."""
    kind, _, token = authorization.partition(" ")
    if config.login_off() or kind.lower() != "bearer" or not token:
        raise HTTPException(401, "로그인해 주세요.")
    return _person(token, allow_invited=True)


def reporter(x_report_token: str = Header("")) -> dict:
    """GitHub Actions가 테스트 결과를 보낼 때. TEST_REPORT_TOKEN이 같아야 합니다."""
    if not config.env("TEST_REPORT_TOKEN"):
        raise HTTPException(503, "관리자 앱에 TEST_REPORT_TOKEN이 없습니다.")
    if robot_name(x_report_token) != "actions":
        raise HTTPException(401, "결과를 보낼 수 없습니다.")
    return {"id": None, "email": "actions", "role": None, "kind": "actions", "name": "actions"}


def touch(person: dict) -> None:
    """마지막 로그인 시각. 실패해도 화면을 막지 않습니다."""
    if person.get("emergency") or not person.get("id"):
        return
    try:
        supabase.update("admin_members", {"user_id": f"eq.{person['id']}"}, {"last_seen_at": datetime.now(timezone.utc).isoformat()})
    except HTTPException:
        pass
