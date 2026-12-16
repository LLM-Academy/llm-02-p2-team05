"""Supabase에 묻는 일. 로그인 확인은 공개 키로, 데이터 읽기·정리는 비밀 키로 합니다.

비밀 키(SUPABASE_SECRET_KEY)는 모두의 데이터를 읽고 지울 수 있어 관리자 앱에만 둡니다. 사용자 웹·AI 서버에는 두지 않습니다.
값은 로그나 화면에 내보내지 않습니다.
"""

import httpx
from fastapi import HTTPException

from src import config

BUCKET = "ai-uploads"


def _url() -> str:
    url = config.env("SUPABASE_URL").rstrip("/")
    if not url:
        raise HTTPException(503, "관리자 앱에 SUPABASE_URL이 없습니다.")
    return url


def _secret() -> dict:
    key = config.env("SUPABASE_SECRET_KEY")
    if not key:
        raise HTTPException(503, "관리자 앱에 Supabase 비밀 키(SUPABASE_SECRET_KEY)가 없습니다.")
    # 새 비밀 키(sb_secret_)는 apikey에만 넣습니다. 예전 service_role 키(JWT)는 Authorization에도 넣습니다. [확인 필요: 실제 프로젝트에서]
    return {"apikey": key} | ({"Authorization": f"Bearer {key}"} if key.startswith("eyJ") else {})


def call(method: str, path: str, *, headers: dict | None = None, **more) -> httpx.Response:
    """비밀 키로 부릅니다."""
    try:
        return httpx.request(method, _url() + path, headers=_secret() | (headers or {}), timeout=20, **more)
    except httpx.HTTPError:
        raise HTTPException(503, "Supabase에 연결하지 못했습니다.") from None


def _ok(r: httpx.Response, what: str) -> httpx.Response:
    if r.status_code >= 300:
        hint = " SQL을 실행했는지 확인하세요." if r.status_code == 404 else ""
        raise HTTPException(502, f"Supabase가 {what}을(를) 처리하지 못했습니다 ({r.status_code}).{hint}")
    return r


def select(table: str, params: dict) -> list[dict]:
    return _ok(call("GET", f"/rest/v1/{table}", params=params), table).json()


def count(table: str, params: dict | None = None) -> int:
    r = _ok(call("HEAD", f"/rest/v1/{table}", params=params or {}, headers={"Prefer": "count=exact", "Range": "0-0"}), table)
    return int(r.headers.get("content-range", "*/0").rsplit("/", 1)[-1] or 0)


def insert(table: str, rows: list[dict] | dict) -> list[dict]:
    return _ok(call("POST", f"/rest/v1/{table}", json=rows, headers={"Prefer": "return=representation"}), table).json()


def upsert(table: str, rows: list[dict] | dict, on_conflict: str) -> list[dict]:
    """같은 키가 있으면 값을 바꿔 넣습니다 (on_conflict: 쉼표로 이은 칸 이름)."""
    return _ok(call("POST", f"/rest/v1/{table}", params={"on_conflict": on_conflict}, json=rows,
                    headers={"Prefer": "resolution=merge-duplicates,return=representation"}), table).json()


def update(table: str, params: dict, values: dict) -> None:
    _ok(call("PATCH", f"/rest/v1/{table}", params=params, json=values, headers={"Prefer": "return=minimal"}), table)


def delete(table: str, params: dict) -> int:
    """지운 줄 수를 돌려줍니다. 조건 없이 지우지 않습니다."""
    if not params:
        raise ValueError("조건 없이 지우지 않습니다.")
    r = _ok(call("DELETE", f"/rest/v1/{table}", params=params, headers={"Prefer": "count=exact,return=minimal"}), table)
    return int(r.headers.get("content-range", "*/0").rsplit("/", 1)[-1] or 0)


def user_of(token: str) -> dict:
    """로그인 토큰의 주인. 공개 키로 확인합니다 (비밀 키를 쓰지 않음)."""
    key = config.env("SUPABASE_PUBLISHABLE_KEY")
    if not key:
        raise HTTPException(503, "관리자 앱에 SUPABASE_PUBLISHABLE_KEY가 없습니다.")
    try:
        r = httpx.get(_url() + "/auth/v1/user", headers={"apikey": key, "Authorization": f"Bearer {token}"}, timeout=10)
    except httpx.HTTPError:
        raise HTTPException(503, "로그인 서버에 연결하지 못했습니다.") from None
    if r.status_code != 200:
        raise HTTPException(401, "로그인이 끝났습니다. 다시 로그인해 주세요.")
    return r.json()


# 계정 (시험 데이터용)
def users() -> list[dict]:
    r = _ok(call("GET", "/auth/v1/admin/users", params={"page": 1, "per_page": 1000}), "계정 목록")
    data = r.json()
    return data.get("users", []) if isinstance(data, dict) else data


def create_user(email: str, password: str, meta: dict) -> dict:
    return _ok(call("POST", "/auth/v1/admin/users", json={
        "email": email, "password": password, "email_confirm": True, "user_metadata": meta}), "계정 만들기").json()


def generate_link(kind: str, email: str, redirect_to: str = "") -> dict:
    """Supabase가 만든 일회용 링크·인증번호 (메일은 보내지 않음). kind: invite · recovery · magiclink.

    응답: action_link(링크), email_otp(인증번호), id(invite면 새 계정 id). 값은 호출한 쪽이 화면에 한 번만 보이고 저장하지 않습니다.
    """
    body = {"type": kind, "email": email} | ({"redirect_to": redirect_to} if redirect_to else {})
    r = call("POST", "/auth/v1/admin/generate_link", json=body)
    if r.status_code in (400, 422):
        raise HTTPException(409, "이미 있는 계정이거나 이메일 형식이 맞지 않습니다.")
    return _ok(r, "링크 만들기").json()


def delete_user(user_id: str) -> None:
    _ok(call("DELETE", f"/auth/v1/admin/users/{user_id}"), "계정 지우기")


# 업로드 파일 (ai-uploads)
def files(prefix: str = "") -> list[dict]:
    r = _ok(call("POST", f"/storage/v1/object/list/{BUCKET}", json={"prefix": prefix, "limit": 1000, "offset": 0}), "파일 목록")
    return r.json()


def remove_files(paths: list[str]) -> None:
    for i in range(0, len(paths), 100):
        _ok(call("DELETE", f"/storage/v1/object/{BUCKET}", json={"prefixes": paths[i:i + 100]}), "파일 지우기")
