"""첫 화면(대시보드): 지금 상태, 주의할 것, 기능별 오늘 현황, 화면 방문(어디에 사람이 많이 가나), 추이를 한 번에.

화면이 요청을 여러 개 따로 부르지 않게 합니다. 한 부분을 못 읽어도 나머지는 그대로 돌려줍니다 (못 읽은 부분은 warnings).
기존 함수(ai.live·ai.keys·ai.usage·checks.home)를 그대로 씁니다.
"""

import logging
from collections import defaultdict
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter

from src import auth, supabase
from src.api import ai, checks

router = APIRouter(prefix="/api")
KST = timezone(timedelta(hours=9))
DAYS = 7
TOP = 12


def _kst_day(v: str) -> str:
    return datetime.fromisoformat(v.replace("Z", "+00:00")).astimezone(KST).date().isoformat()


def views(now: datetime | None = None) -> dict:
    """화면 방문(page_views). 건수(views)와 서로 다른 탭 수(visitors)를 오늘·7일·날짜별·화면별로."""
    now = now or datetime.now(timezone.utc)
    start = datetime.combine(now.astimezone(KST).date() - timedelta(days=DAYS - 1), datetime.min.time(), KST).astimezone(timezone.utc)
    rows = supabase.select("page_views", {"select": "at,app,screen,session", "at": f"gte.{start.isoformat()}", "order": "at.desc", "limit": "50000"})
    today = now.astimezone(KST).date().isoformat()
    day = defaultdict(lambda: {"views": 0, "sessions": set()})
    screen = defaultdict(lambda: {"views": 0, "sessions": set(), "today": 0})
    app = defaultdict(lambda: {"views": 0, "sessions": set()})
    for r in rows:
        d = _kst_day(r["at"])
        day[d]["views"] += 1
        day[d]["sessions"].add(r["session"])
        s = screen[(r["app"], r["screen"])]
        s["views"] += 1
        s["sessions"].add(r["session"])
        s["today"] += d == today
        if d == today:
            app[r["app"]]["views"] += 1
            app[r["app"]]["sessions"].add(r["session"])
    total = len(rows) or 1
    top = sorted(screen.items(), key=lambda kv: -kv[1]["views"])[:TOP]
    days = [(datetime.fromisoformat(today) - timedelta(days=i)).date().isoformat() for i in range(DAYS - 1, -1, -1)]
    return {
        "days": [{"day": d, "views": day[d]["views"], "visitors": len(day[d]["sessions"])} for d in days],
        "today": {"views": day[today]["views"], "visitors": len(day[today]["sessions"])},
        "week": {"views": len(rows), "visitors": len({r["session"] for r in rows})},
        "apps": {a: {"views": v["views"], "visitors": len(v["sessions"])} for a, v in app.items()},
        "top": [{"app": a, "screen": s, "views": v["views"], "visitors": len(v["sessions"]), "today": v["today"], "share": round(v["views"] / total, 3)}
                for (a, s), v in top],
        "truncated": len(rows) >= 50000,
    }


@router.get("/overview")
def overview(who: dict = auth.member):
    log = logging.getLogger("uvicorn.error")
    out = {"now": datetime.now(timezone.utc).isoformat(), "live": None, "server": None, "usage": None, "views": None, "campaign": None,
           "todo": [], "recent_actions": [], "attention": [], "warnings": []}

    def part(name: str, fn):
        try:
            fn()
        except Exception:
            log.exception("관리자 첫 화면: %s을(를) 읽지 못했습니다", name)
            out["warnings"].append(name)

    def live_part():
        s = ai.live()
        out["live"] = {k: s[k] for k in ("running", "running_users", "active_users", "active_min", "today", "users_today", "errors_today", "agents", "recent")}
        out["live"]["recent"] = s["recent"][:10]
        lost = sum(a["lost"] for a in s["agents"])
        if lost:
            out["attention"].append({"level": "warn", "text": f"끝을 남기지 못한 AI 실행 {lost}건 (서버가 중간에 멈췄을 수 있음)", "go": "#ai/dashboard"})
        if s["errors_today"]:
            out["attention"].append({"level": "bad", "text": f"오늘 AI 오류 {s['errors_today']}건", "go": "#ai/calls"})

    def server_part():
        s = ai.status()
        out["server"] = {"up": s["server"]["up"], "text": s["server"]["text"], "image": s["server"]["image"], "last_ok": s["last_ok"],
                         "models": s["answered_models"]}
        if not s["server"]["up"]:
            out["attention"].append({"level": "bad", "text": "AI 서버가 응답하지 않습니다", "go": "#ai/status"})

    def keys_part():
        k = ai.keys()
        for key in k["keys"]:
            if key["limited"]:
                out["attention"].append({"level": "bad", "text": f"{key['name']}: 오늘 한도(429) {key['limited']}번", "go": "#ai/dashboard"})
            for m in key["models"]:
                if m.get("limit") and m["calls"] >= m["limit"] * 0.8:
                    out["attention"].append({"level": "warn", "text": f"{key['name']} · {m['model']}: 하루 한도의 80%를 넘음 ({m['calls']}/{m['limit']})", "go": "#ai/dashboard"})

    def usage_part():
        u = ai.usage(DAYS)
        out["usage"] = {k: u[k] for k in ("all_today", "all_limit", "users_today", "per_user_limit", "days")}
        if u["all_today"] >= u["all_limit"] * 0.8:
            out["attention"].append({"level": "warn", "text": f"오늘 AI 전체 사용 {u['all_today']}/{u['all_limit']}", "go": "#ai/usage"})

    def views_part():
        out["views"] = views()

    def home_part():
        h = checks.home(who)
        out["campaign"] = h["campaign"] and {k: h["campaign"].get(k) for k in ("id", "name", "status", "verdict", "rounds_done", "rounds_planned", "approved_at")}
        out["todo"] = h["todo"]
        out["recent_actions"] = h["recent"]
        out["tracks"] = [{k: t[k] for k in ("track", "name", "main", "must_total", "must_met", "unimpl")} for t in h["tracks"]]
        if h["campaign"] and h["campaign"].get("verdict") == "complete" and not h["campaign"].get("approved_at"):
            out["attention"].append({"level": "warn", "text": "점검이 끝나 확정을 기다립니다", "go": f"#review/approval/{h['campaign']['id']}"})
        out["warnings"] += [f"홈:{w}" for w in h.get("warnings", [])]

    part("AI 실행", live_part)
    part("AI 서버", server_part)
    part("키", keys_part)
    part("사용량", usage_part)
    part("화면 방문 (page_views_v1.sql 실행 여부 확인)", views_part)
    part("점검", home_part)
    out["attention"].sort(key=lambda a: a["level"] != "bad")
    return out
