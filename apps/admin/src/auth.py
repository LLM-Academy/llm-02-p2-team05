"""누가 관리자인지 확인합니다. 화면의 막기는 안내용이고, 모든 /api는 여기서 다시 확인합니다."""

import hmac

from fastapi import Header, HTTPException

from src import config, supabase


def admin(authorization: str = Header("")) -> dict:
    """로그인한 사람이 ADMIN_USER_IDS에 있으면 {id, email}. 아니면 401·403."""
    if config.login_off():
        return {"id": None, "email": "local"}
    kind, _, token = authorization.partition(" ")
    if kind.lower() != "bearer" or not token:
        raise HTTPException(401, "로그인해 주세요.")
    user = supabase.user_of(token)
    if str(user.get("id", "")).lower() not in config.admin_ids():
        raise HTTPException(403, "관리자가 아닙니다. 팀에 ADMIN_USER_IDS에 넣어 달라고 하세요.")
    return {"id": user["id"], "email": user.get("email", "")}


def reporter(x_report_token: str = Header("")) -> None:
    """GitHub Actions가 테스트 결과를 보낼 때. TEST_REPORT_TOKEN이 같아야 합니다."""
    want = config.env("TEST_REPORT_TOKEN")
    if not want:
        raise HTTPException(503, "관리자 앱에 TEST_REPORT_TOKEN이 없습니다.")
    if not hmac.compare_digest(x_report_token.encode(), want.encode()):
        raise HTTPException(401, "결과를 보낼 수 없습니다.")
