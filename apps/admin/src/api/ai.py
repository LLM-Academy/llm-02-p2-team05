"""AI 기록 메뉴: 상태판, 호출 기록, 사용량·한도, 품질·비용."""

from collections import defaultdict
from datetime import datetime, timedelta, timezone

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query

from src import auth, config, supabase

router = APIRouter(prefix="/api", dependencies=[Depends(auth.admin)])
KST = timezone(timedelta(hours=9))
STATUSES = ("ok", "rate_limit", "busy", "timeout", "bad_shape", "low_quality", "error")


def today() -> str:
    return datetime.now(KST).date().isoformat()


def since(days: int) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()


def short(user_id: str | None) -> str:
    """화면에는 사용자 id 앞 8자만 보입니다."""
    return (user_id or "")[:8]


@router.get("/status")
def status():
    """서버가 켜져 있는지, 키가 채워졌는지(이름만), 최근에 실제로 답한 모델."""
    keys = {k: bool(config.env(k)) for k in config.KEYS}
    server = {"url": config.ai_server(), "up": False, "text": None, "image": None}
    try:
        r = httpx.get(server["url"] + "/ai/status", timeout=8)
        if r.status_code == 200:
            server |= {"up": True} | {k: r.json().get(k) for k in ("text", "image")}
    except (httpx.HTTPError, ValueError):
        pass
    models, last = {}, None
    if keys["SUPABASE_SECRET_KEY"]:
        rows = supabase.select("ai_calls", {"select": "at,prompt,provider,model,status", "status": "eq.ok",
                                            "at": f"gte.{since(1)}", "order": "at.desc", "limit": "500"})
        for r in rows:
            models.setdefault(r.get("prompt") or r["provider"], r["model"])
        last = rows[0]["at"] if rows else None
    return {"keys": keys, "server": server, "answered_models": models, "last_ok": last,
            "admin_login": not config.login_off(), "keep_days": config.keep_days()}


@router.get("/calls")
def calls(
    route: str = "", status: str = "", model: str = "", prompt: str = "", request_id: str = "",
    days: int = Query(1, ge=1, le=90), limit: int = Query(200, ge=1, le=1000), offset: int = Query(0, ge=0),
):
    """호출 기록. 같은 화면 요청(request_id)에 딸린 줄이 묶이도록 시간 순서로 돌려줍니다."""
    params = {"select": "*", "at": f"gte.{since(days)}", "order": "at.desc", "limit": str(limit), "offset": str(offset)}
    if route:
        params["route"] = f"eq.{route}"
    if status:
        if status not in STATUSES:
            raise HTTPException(400, "없는 결과입니다.")
        params["status"] = f"eq.{status}"
    if model:
        params["model"] = f"eq.{model}"
    if prompt:
        params["prompt"] = f"eq.{prompt}"
    if request_id:
        if not config.UUID.fullmatch(request_id.lower()):
            raise HTTPException(400, "요청 id 형식이 아닙니다.")
        params["request_id"] = f"eq.{request_id}"
    rows = supabase.select("ai_calls", params)
    for r in rows:
        r["user"] = short(r.pop("user_id", None))
    return {"rows": rows}


@router.get("/usage")
def usage(days: int = Query(7, ge=1, le=30)):
    """오늘 사용 횟수(한 사람·모두)와 지난 며칠."""
    start = (datetime.now(KST).date() - timedelta(days=days - 1)).isoformat()
    rows = supabase.select("ai_usage", {"select": "day,user_id,calls", "day": f"gte.{start}", "order": "day.desc"})
    by_day: dict[str, int] = defaultdict(int)
    for r in rows:
        by_day[r["day"]] += r["calls"]
    now = [r for r in rows if r["day"] == today()]
    top = sorted(now, key=lambda r: -r["calls"])[:20]
    return {
        "today": today(), "per_user_limit": config.PER_USER, "all_limit": config.PER_ALL,
        "all_today": by_day.get(today(), 0), "users_today": len(now),
        "top": [{"user": short(r["user_id"]), "calls": r["calls"], "near": r["calls"] >= config.PER_USER * 0.8} for r in top],
        "days": [{"day": d, "calls": by_day[d]} for d in sorted(by_day)],
    }


def _pct(values: list[int], p: float) -> int | None:
    if not values:
        return None
    values = sorted(values)
    return values[min(len(values) - 1, int(round(p * (len(values) - 1))))]


@router.get("/quality")
def quality(days: int = Query(7, ge=1, le=30)):
    """지시문별 성공률, 형식 오류로 다시 물은 비율, 다음 모델로 넘어간 비율, 걸린 시간, 토큰과 비용(유료일 때 값)."""
    rows = supabase.select("ai_calls", {"select": "request_id,prompt,provider,model,status,ms_total,tokens_in,tokens_out,prompt_hash",
                                        "at": f"gte.{since(days)}", "limit": "10000"})
    groups: dict[str, list[dict]] = defaultdict(list)
    for r in rows:
        groups[r.get("prompt") or r["provider"]].append(r)
    out = []
    for name, rs in sorted(groups.items()):
        reqs: dict[str, set] = defaultdict(set)
        for r in rs:
            reqs[r["request_id"]].add(r["model"])
        tin = sum(r.get("tokens_in") or 0 for r in rs)
        tout = sum(r.get("tokens_out") or 0 for r in rs)
        cost = 0.0
        for r in rs:
            price = config.PRICES.get(r["model"])
            if price:
                cost += ((r.get("tokens_in") or 0) * price[0] + (r.get("tokens_out") or 0) * price[1]) / 1_000_000
        count = {s: sum(r["status"] == s for r in rs) for s in STATUSES}
        ms = [r["ms_total"] for r in rs if r["status"] == "ok" and r.get("ms_total") is not None]
        out.append({
            "prompt": name, "calls": len(rs), "requests": len(reqs), "status": count,
            "ok_rate": round(count["ok"] / len(rs), 3),
            "retry_rate": round((count["bad_shape"] + count["low_quality"]) / len(rs), 3),
            "fallback_rate": round(sum(len(m) > 1 for m in reqs.values()) / len(reqs), 3),
            "p50_ms": _pct(ms, 0.5), "p95_ms": _pct(ms, 0.95),
            "tokens_in": tin, "tokens_out": tout, "cost_usd": round(cost, 4),
            "versions": sorted({r["prompt_hash"] for r in rs if r.get("prompt_hash")}),
        })
    return {"days": days, "prompts": out, "rows_read": len(rows), "price_note": "무료로 쓰는 중. 유료일 때의 값 [확인 필요]"}


# 지금: 누가 어느 AI를 돌리고 있는지 (ai_runs, apps/server/sql/ai_runs_v1.sql)
AGENTS = {  # 기능 주소 → 화면에 보일 이름. 주소 목록은 apps/server/src/api/*.py 의 라우터 [확인 필요: 새 기능이 생기면 여기에도 추가]
    "/ai/read": "파일 읽기 (제품·브랜드 정보)",
    "/ai/summary": "요약 (강점·고객)",
    "/ai/shops": "판매처 추천",
    "/ai/live": "적는 동안 확인",
    "/ai/look": "사진 판독 (테 모양·소재)",
    "/ai/photo_analyze": "사진 분석",
    "/ai/frame": "프레임 정리",
    "/ai/promo_plan": "홍보물 기획",
    "/ai/strengths": "브랜드 강점 추천",
    "/ai/copy": "문구 쓰기·검수",
    "/ai/block_text": "블록 문구",
    "/ai/design": "상세페이지 디자인",
    "/ai/ideas": "아이디어",
    "/ai/catalog": "카탈로그 만들기",
    "/ai/message": "영업 문구",
    "/ai/chat": "대화 (기획 AI)",
    "/ai/wear": "착용 사진",
    "/ai/match": "판매처 맞춤",
    "/ai/inquiry_digest": "문의 요약",
    "/ai/group/add": "묶음 추가",
    "/ai/group/regroup": "묶음 다시 나누기",
    "/ai/group/catalog": "묶음 카탈로그",
    "/ai/group/mail": "묶음 메일",
    "/ai/brands": "브랜드·안경 추천",
    "/ai/wishes_chat": "원하는 안경 대화",
    "/ai/want_photo": "원하는 사진 분석",
    "/ai/shop_look": "매장 사진 판독",
    "/ai/intro_draft": "소개 글 초안",
    "/ai/shop_read": "매장 정보 읽기",
    "/ai/shop_picks": "매장 맞춤 안경 추천",
    "/ai/inquiry_draft": "문의 글 초안",
}
# 기능이 어느 웹에서 쓰이는지: 서버 파일 기준 (shop_ai.py와 /ai/brands = 안경원 웹, 나머지 ai.py·brand_ai.py·brand_group.py = 브랜드 웹). 실행 기록에는 부른 웹이 남지 않음 [확인 필요]
OPTICAL_ROUTES = {"/ai/brands", "/ai/wishes_chat", "/ai/want_photo", "/ai/shop_look", "/ai/intro_draft", "/ai/shop_read", "/ai/shop_picks", "/ai/inquiry_draft"}
app_of = lambda route: "optical" if route in OPTICAL_ROUTES else "web"
ACTIVE_MIN = 5   # 최근 몇 분 안에 AI를 쓴 사람을 "접속"으로 봄
STALE_SEC = 330  # AI 서버 최대 실행 300초(apps/server/vercel.json) + 여유. 넘도록 running이면 끝을 못 남긴 것 ("끊김")


def _ts(v: str) -> datetime:
    return datetime.fromisoformat(v.replace("Z", "+00:00"))


@router.get("/live")
def live():
    """지금 도는 AI 실행, 최근 접속한 사람, 기능별 오늘 횟수. 화면이 몇 초마다 다시 부릅니다."""
    now = datetime.now(timezone.utc)
    start = datetime.combine(datetime.now(KST).date(), datetime.min.time(), KST).astimezone(timezone.utc)
    rows = supabase.select("ai_runs", {"select": "request_id,user_id,route,started_at,ended_at,status,ms_total",
                                       "started_at": f"gte.{start.isoformat()}", "order": "started_at.desc", "limit": "5000"})
    # 오늘 이전에 시작해 아직 도는 것 (자정을 넘긴 실행)
    rows += [r for r in supabase.select("ai_runs", {"select": "request_id,user_id,route,started_at,ended_at,status,ms_total",
                                                    "status": "eq.running", "started_at": f"lt.{start.isoformat()}",
                                                    "order": "started_at.desc", "limit": "100"})
             if (now - _ts(r["started_at"])).total_seconds() < STALE_SEC]

    def state(r: dict) -> str:
        if r["status"] != "running":
            return r["status"]
        return "running" if (now - _ts(r["started_at"])).total_seconds() < STALE_SEC else "lost"

    agents = {route: {"route": route, "name": name, "app": app_of(route), "running": 0, "today": 0, "errors": 0, "lost": 0, "ok": 0, "last_ok": None} for route, name in AGENTS.items()}
    times: dict[str, list[int]] = defaultdict(list)  # 기능별로 끝난 실행이 걸린 시간(ms)
    users: dict[str, dict] = {}
    recent_cut = now - timedelta(minutes=ACTIVE_MIN)
    for r in rows:
        st = state(r)
        a = agents.setdefault(r["route"], {"route": r["route"], "name": r["route"], "app": app_of(r["route"]), "running": 0, "today": 0, "errors": 0, "lost": 0, "ok": 0, "last_ok": None})
        a["today"] += 1
        a["ok"] += st == "ok"
        if st == "ok":
            end = r.get("ended_at") or r["started_at"]
            if a["last_ok"] is None or end > a["last_ok"]:
                a["last_ok"] = end  # 마지막으로 성공한 시각
            if r.get("ms_total") is not None:
                times[r["route"]].append(r["ms_total"])
        a["running"] += st == "running"
        a["errors"] += st == "error"
        a["lost"] += st == "lost"
        u = users.setdefault(short(r.get("user_id")) or "-", {"user": short(r.get("user_id")) or "-", "running": [], "today": 0,
                                                              "errors": 0, "last": None})
        u["today"] += 1
        u["errors"] += st == "error"
        last = r.get("ended_at") or r["started_at"]
        if u["last"] is None or last > u["last"]:
            u["last"] = last
        if st == "running":
            u["running"].append({"route": r["route"], "name": AGENTS.get(r["route"], r["route"]),
                                 "secs": int((now - _ts(r["started_at"])).total_seconds())})
    for route, a in agents.items():
        a["avg_ms"] = round(sum(times[route]) / len(times[route])) if times[route] else None
        a["p95_ms"] = _pct(times[route], 0.95)
    active = [u for u in users.values() if u["running"] or (u["last"] and _ts(u["last"]) >= recent_cut)]
    active.sort(key=lambda u: u["last"] or "", reverse=True)  # 최근에 쓴 사람부터
    active.sort(key=lambda u: -len(u["running"]))  # 지금 돌리는 사람을 맨 위로 (위 순서는 유지)
    recent = [{"user": short(r.get("user_id")), "route": r["route"], "name": AGENTS.get(r["route"], r["route"]),
               "started_at": r["started_at"], "ms_total": r.get("ms_total"), "status": state(r), "request_id": r["request_id"]}
              for r in sorted(rows, key=lambda r: r["started_at"], reverse=True)[:30]]
    return {
        "now": now.isoformat(), "active_min": ACTIVE_MIN, "stale_sec": STALE_SEC,
        "running": sum(a["running"] for a in agents.values()),
        "active_users": len(active), "running_users": sum(1 for u in active if u["running"]),
        "today": len(rows), "users_today": len(users), "errors_today": sum(a["errors"] for a in agents.values()),
        "agents": list(agents.values()), "users": active, "recent": recent,
    }


# 키: AI 키별 오늘 사용량과 한도 (ai_calls.key_slot, apps/server/sql/ai_calls_v2.sql)
def _pacific(now: datetime) -> timezone:
    """미국 태평양 시간 (Gemini 하루 한도가 다시 차는 시간대, https://aistudio.google.com/docs/rate-limits).

    Windows에는 시간대 자료가 없어 규칙으로 셈: 3월 둘째 일요일 2시 ~ 11월 첫째 일요일 2시는 UTC-7, 나머지는 UTC-8.
    """
    def sunday(month: int, nth: int) -> datetime:
        d = datetime(now.year, month, 1)
        return d + timedelta(days=(6 - d.weekday()) % 7 + 7 * (nth - 1), hours=2)
    local = now.astimezone(timezone(timedelta(hours=-8))).replace(tzinfo=None)
    return timezone(timedelta(hours=-7 if sunday(3, 2) <= local < sunday(11, 1) - timedelta(hours=1) else -8))


def _day_start(tz) -> datetime:
    """그 시간대의 오늘 0시 (UTC로)."""
    return datetime.combine(datetime.now(tz).date(), datetime.min.time(), tz).astimezone(timezone.utc)


def _server_keys() -> int | None:
    """AI 서버에 넣어 둔 Gemini 키 개수 (값은 받지 않음). 모르면 None."""
    try:
        r = httpx.get(config.ai_server() + "/ai/status", timeout=8)
        n = r.json().get("text_keys") if r.status_code == 200 else None
        return n if isinstance(n, int) else None
    except (httpx.HTTPError, ValueError):
        return None


@router.get("/keys")
def keys():
    """키(공급자·번호)마다 오늘 호출·성공·429, 모델별 사용량과 하루 한도, 남은 횟수.

    Gemini의 "오늘"은 태평양 시간, Cloudflare는 UTC 기준입니다 (각자 한도가 다시 차는 때).
    """
    gem_start, cf_start = _day_start(_pacific(datetime.now(timezone.utc))), _day_start(timezone.utc)
    start = min(gem_start, cf_start)
    rows = supabase.select("ai_calls", {"select": "at,provider,model,status,key_slot", "at": f"gte.{start.isoformat()}",
                                        "provider": "in.(gemini,cloudflare)", "order": "at.desc", "limit": "20000"})
    limits = config.daily_limits()
    n_keys = _server_keys()
    out: dict[tuple, dict] = {}

    def slot(provider: str, n: int) -> dict:
        return out.setdefault((provider, n), {"provider": provider, "slot": n, "calls": 0, "ok": 0, "limited": 0,
                                              "last_limited": None, "last": None, "models": {}})
    for n in range(1, (n_keys or 1) + 1):  # 쓰지 않은 키도 줄을 보임
        k = slot("gemini", n)
        for name in limits:  # 한도를 적어 둔 모델은 호출이 없어도 "0 / 한도"로 보임
            if name != "cloudflare":
                k["models"][name] = {"model": name, "calls": 0, "limited": 0}
    slot("cloudflare", 1)["models"]["(그림)"] = {"model": "(그림)", "calls": 0, "limited": 0}
    no_slot = 0
    for r in rows:
        at = _ts(r["at"])
        if at < (gem_start if r["provider"] == "gemini" else cf_start):
            continue
        if r.get("key_slot") is None:
            no_slot += 1  # 키 번호를 남기기 전(ai_calls_v2.sql 전)의 기록. 1번 키로 셈
        k = slot(r["provider"], r.get("key_slot") or 1)
        k["calls"] += 1
        k["ok"] += r["status"] == "ok"
        k["last"] = max(k["last"] or "", r["at"])
        if r["status"] == "rate_limit":
            k["limited"] += 1
            k["last_limited"] = max(k["last_limited"] or "", r["at"])
        name = "(그림)" if r["provider"] == "cloudflare" else r["model"]  # Cloudflare는 모델이 아니라 하루 그림 장수로 셈
        m = k["models"].setdefault(name, {"model": name, "calls": 0, "limited": 0})
        m["calls"] += 1
        m["limited"] += r["status"] == "rate_limit"
    result = []
    for (provider, n), k in sorted(out.items(), key=lambda x: (x[0][0] != "gemini", x[0][1])):  # Gemini 키부터
        models = []
        for m in sorted(k["models"].values(), key=lambda m: (-m["calls"], m["model"])):
            limit = limits.get("cloudflare" if provider == "cloudflare" else m["model"])
            models.append(m | {"limit": limit, "left": None if limit is None else max(0, limit - m["calls"])})
        unused = provider == "gemini" and n_keys is not None and n > n_keys
        result.append({
            "provider": provider, "slot": n, "name": ("GEMINI_API_KEY" + ("" if n == 1 else f"_{n}")) if provider == "gemini" else "CLOUDFLARE_API_TOKEN",
            "calls": k["calls"], "ok": k["ok"], "limited": k["limited"], "last": k["last"], "last_limited": k["last_limited"],
            # limited: 마지막 호출이 429 / unknown: 오늘 안 씀(또는 서버에 없는 번호) / ok
            "state": "limited" if k["last_limited"] and k["last_limited"] == k["last"] else ("unknown" if unused or not k["calls"] else "ok"),
            "models": models,
        })
    return {
        "keys": result, "server_keys": n_keys, "no_slot": no_slot,
        "gemini_day_start": gem_start.isoformat(), "cloudflare_day_start": cf_start.isoformat(),
        "limits_set": sorted(k for k in limits if k != "cloudflare"),
        "app": {"per_user": config.PER_USER, "all": config.PER_ALL},
    }
