"""데이터 관리 메뉴: 표 둘러보기, 정리 작업, 시험 데이터, 작업 기록.

지우는 일은 두 번에 나눕니다. 먼저 미리보기(preview)로 몇 개인지 보여 주고, 그 숫자를 그대로 보내야(expected) 지웁니다.
그 사이에 숫자가 바뀌면 지우지 않습니다. 지우기 전에 작업 기록을 남깁니다.
"""

import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from src import actions, auth, config, supabase
from src.api.ai import since, today

router = APIRouter(prefix="/api/data")
admin = auth.member
UPLOAD_AGE = timedelta(hours=1)  # 서버는 읽은 뒤 바로 지우므로, 1시간 넘게 남은 파일은 지우지 못한 것

# 시험 데이터: 지어낸 업체만 씁니다 (실제 업체·사람 아님). D8 [결정 필요]
FAKE_BRANDS = ["시험 브랜드 하나", "시험 브랜드 둘", "시험 브랜드 셋"]
FAKE_SHOPS = [
    {"name": "시험 안경원 가", "area": "서울 시험구", "ages": ["young"], "price": "mid", "styles": ["design"]},
    {"name": "시험 안경원 나", "area": "부산 시험구", "ages": ["middle", "senior"], "price": "high", "styles": ["fit", "material"]},
    {"name": "시험 안경원 다", "area": "대구 시험구", "ages": ["kids"], "price": "low", "styles": ["price"]},
    {"name": "시험 안경원 라", "area": "광주 시험구", "ages": ["young", "middle"], "price": "mid", "styles": ["few"]},
    {"name": "시험 안경원 마", "area": "대전 시험구", "ages": ["senior"], "price": "low", "styles": ["fit"]},
]


@router.get("/tables", dependencies=[admin])
def tables():
    out = []
    for name in config.TABLES:
        try:
            out.append({"name": name, "rows": supabase.count(name)})
        except HTTPException as e:
            out.append({"name": name, "rows": None, "error": e.detail})
    return {"tables": out}


@router.get("/table/{name}", dependencies=[admin])
def table(name: str, limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0)):
    if name not in config.TABLES:
        raise HTTPException(404, "둘러볼 수 없는 표입니다.")
    _, order = config.TABLES[name]
    rows = supabase.select(name, {"select": "*", "order": f"{order}.desc", "limit": str(limit), "offset": str(offset)})
    for r in rows:
        for col in config.HIDDEN.get(name, ()):
            if r.get(col):
                r[col] = "●●● (가림)"
    return {"name": name, "rows": rows, "hidden": list(config.HIDDEN.get(name, ()))}


# 정리 작업
def _old_uploads() -> list[str]:
    cut = datetime.now(timezone.utc) - UPLOAD_AGE
    paths = []
    for folder in supabase.files(""):
        if folder.get("id") is not None:  # 맨 위에 파일이 있으면 (규칙상 없음)
            continue
        for f in supabase.files(folder["name"]):
            made = f.get("created_at") or f.get("updated_at")
            if f.get("id") and made and datetime.fromisoformat(made.replace("Z", "+00:00")) < cut:
                paths.append(f"{folder['name']}/{f['name']}")
    return paths


def _test_user_ids() -> list[str]:
    end = "@" + config.test_domain()
    return [u["id"] for u in supabase.users() if (u.get("email") or "").lower().endswith(end)]


def _old_views(cut: str) -> int:
    """오래된 화면 방문 기록 수. page_views_v1.sql을 아직 실행하지 않았으면 0으로 봅니다."""
    try:
        return supabase.count("page_views", {"at": f"lt.{cut}"})
    except HTTPException:
        return 0


def _plan(job: str) -> tuple[int, dict]:
    """job을 하면 몇 개가 지워지는지, 그리고 지울 때 쓸 값."""
    if job == "uploads":
        paths = _old_uploads()
        return len(paths), {"paths": paths}
    if job == "ai_calls":
        cut = since(config.keep_days())
        return supabase.count("ai_calls", {"at": f"lt.{cut}"}) + supabase.count("ai_runs", {"started_at": f"lt.{cut}"}) + _old_views(cut), {"cut": cut}
    if job == "test_usage":
        ids = _test_user_ids()
        if not ids:
            return 0, {"ids": []}
        return supabase.count("ai_usage", {"day": f"eq.{today()}", "user_id": f"in.({','.join(ids)})"}), {"ids": ids}
    raise HTTPException(400, "없는 정리 작업입니다.")


JOBS = {
    "uploads": "지우지 못하고 남은 업로드 파일 (1시간 넘음)",
    "ai_calls": "오래된 AI 호출·실행·화면 방문 기록",
    "test_usage": "시험 계정의 오늘 사용 횟수 되돌리기",
}


class Job(BaseModel):
    job: str
    expected: int | None = Field(default=None, ge=0)


@router.post("/cleanup/preview", dependencies=[auth.writer])
def cleanup_preview(q: Job):
    n, _ = _plan(q.job)
    return {"job": q.job, "label": JOBS[q.job], "count": n}


@router.post("/cleanup/run")
def cleanup_run(q: Job, who: dict = auth.owner):
    n, plan = _plan(q.job)
    if q.expected is None or q.expected != n:
        raise HTTPException(409, f"미리 본 숫자와 지금 숫자({n})가 다릅니다. 다시 미리 보고 확인해 주세요.")
    if n == 0:
        return {"job": q.job, "done": 0}
    actions.record(who, f"cleanup.{q.job}", JOBS[q.job], {"count": n})
    if q.job == "uploads":
        supabase.remove_files(plan["paths"])
        done = n
    elif q.job == "ai_calls":
        done = supabase.delete("ai_calls", {"at": f"lt.{plan['cut']}"}) + supabase.delete("ai_runs", {"started_at": f"lt.{plan['cut']}"})
        if _old_views(plan["cut"]):
            done += supabase.delete("page_views", {"at": f"lt.{plan['cut']}"})
    else:
        done = supabase.delete("ai_usage", {"day": f"eq.{today()}", "user_id": f"in.({','.join(plan['ids'])})"})
    return {"job": q.job, "done": done}


# 시험 데이터
@router.get("/seed", dependencies=[admin])
def seed_list():
    end = "@" + config.test_domain()
    users = [u for u in supabase.users() if (u.get("email") or "").lower().endswith(end)]
    return {"domain": config.test_domain(), "accounts": [
        {"id": u["id"], "email": u["email"], "role": (u.get("user_metadata") or {}).get("role", ""),
         "name": ((u.get("user_metadata") or {}).get("biz") or {}).get("shopName", ""), "created_at": u.get("created_at")} for u in users]}


def _meta(role: str, name: str, area: str) -> dict:
    """웹에서 가입을 마친 계정과 같은 모양 (apps/web/js/auth.js joinData). 연락처는 지어낸 값."""
    biz = {"shopName": name, "person": "시험 담당자", "phone": "010-0000-0000", "area": area}
    return {"role": role, "biz": biz, "news": False, "joined": datetime.now(timezone.utc).isoformat(), "test": True}


class Seed(BaseModel):
    brands: int = Field(default=1, ge=0, le=len(FAKE_BRANDS))
    shops: int = Field(default=3, ge=0, le=len(FAKE_SHOPS))


@router.post("/seed")
def seed_create(q: Seed, who: dict = auth.writer):
    """지어낸 브랜드·안경원 계정을 만듭니다. 메일 주소 끝이 시험 도메인이라 시험 데이터 지우기로 한 번에 지울 수 있습니다.

    비밀번호는 TEST_ACCOUNT_PASSWORD(관리자 앱 환경 변수)를 씁니다. 없으면 임의로 만들고 화면에 보여 주지 않습니다.
    """
    if q.brands + q.shops == 0:
        raise HTTPException(400, "만들 계정이 없습니다.")
    actions.record(who, "seed.create", config.test_domain(), {"brands": q.brands, "shops": q.shops})
    password = config.env("TEST_ACCOUNT_PASSWORD") or secrets.token_urlsafe(18)
    tag = datetime.now(timezone.utc).strftime("%m%d%H%M%S")
    made = []
    for i in range(q.brands):
        u = supabase.create_user(f"brand{i + 1}.{tag}@{config.test_domain()}", password, _meta("maker", FAKE_BRANDS[i], "서울 시험구"))
        made.append(u.get("email"))
    for i in range(q.shops):
        shop = FAKE_SHOPS[i]
        u = supabase.create_user(f"shop{i + 1}.{tag}@{config.test_domain()}", password, _meta("shop", shop["name"], shop["area"]))
        # 매칭 시험용: 소개·찾는 안경(want)·들이는 안경(stock)과 가입을 마친 회원 줄. want·stock의 모양은 지어낸 값 [확인 필요: apps/optical 저장 모양]
        supabase.insert("shops", {"id": u["id"]} | shop | {"intro": f"{shop['name']}은(는) 시험용으로 만든 지어낸 안경원입니다.",
                                                           "want": {"style": shop["styles"][0], "price": shop["price"]},
                                                           "stock": {"brands": [FAKE_BRANDS[0]]}})
        supabase.upsert("members", {"user_id": u["id"], "role": "shop", "name": shop["name"], "person": "시험 담당자", "phone": "010-0000-0000",
                                    "area": shop["area"], "news": False, "joined_at": datetime.now(timezone.utc).isoformat()}, "user_id")
        made.append(u.get("email"))
    return {"made": made, "password_set": bool(config.env("TEST_ACCOUNT_PASSWORD"))}


class Clear(BaseModel):
    expected: int = Field(ge=0)


@router.post("/seed/clear")
def seed_clear(q: Clear, who: dict = auth.owner):
    """시험 도메인 계정을 모두 지웁니다. 그 계정의 안경원·제안·문의·사용 횟수도 함께 지워집니다 (on delete cascade)."""
    ids = _test_user_ids()
    if q.expected != len(ids):
        raise HTTPException(409, f"미리 본 숫자와 지금 계정 수({len(ids)})가 다릅니다. 다시 확인해 주세요.")
    if not ids:
        return {"done": 0}
    actions.record(who, "seed.clear", config.test_domain(), {"count": len(ids)})
    for uid in ids:
        supabase.delete_user(uid)
    return {"done": len(ids)}


@router.get("/actions", dependencies=[admin])
def action_list(limit: int = Query(100, ge=1, le=500)):
    return {"rows": supabase.select("admin_actions", {"select": "*", "order": "at.desc", "limit": str(limit)})}
