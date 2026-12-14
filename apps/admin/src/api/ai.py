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
