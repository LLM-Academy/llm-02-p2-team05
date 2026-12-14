"""관리자 앱 대시보드 (/api/live, /api/keys): 누가 어느 AI를 돌리는지, 키별 사용량."""

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from src.main import app
from src.api.ai import AGENTS

NOW = datetime.now(timezone.utc)
U1 = "aaaaaaaa-1111-1111-1111-111111111111"
U2 = "bbbbbbbb-2222-2222-2222-222222222222"
U3 = "cccccccc-3333-3333-3333-333333333333"


def ago(**kw) -> str:
    return (NOW - timedelta(**kw)).isoformat()


def run(user, route, started, status="running", ended=None, ms=None, rid=None):
    return {"request_id": rid or f"{user[:4]}-{route}-{started}", "user_id": user, "route": route, "started_at": started,
            "ended_at": ended, "status": status, "ms_total": ms}


def test_live_needs_login(db, env):
    assert TestClient(app).get("/api/live").status_code == 401


def test_live_counts_running_by_user_and_agent(client, db):
    db.tables["ai_runs"] = [
        run(U1, "/ai/design", ago(seconds=20)),
        run(U1, "/ai/chat", ago(seconds=5)),
        run(U2, "/ai/design", ago(seconds=40)),
        run(U2, "/ai/copy", ago(minutes=2), "ok", ago(minutes=1), 60_000),
        run(U3, "/ai/chat", ago(minutes=30), "error", ago(minutes=29), 1000),  # 오래전에 쓴 사람
    ]
    s = client.get("/api/live").json()
    assert s["running"] == 3 and s["running_users"] == 2 and s["active_users"] == 2
    assert s["today"] == 5 and s["users_today"] == 3 and s["errors_today"] == 1
    agents = {a["route"]: a for a in s["agents"]}
    assert agents["/ai/design"]["running"] == 2 and agents["/ai/design"]["today"] == 2
    assert agents["/ai/chat"] == agents["/ai/chat"] | {"running": 1, "today": 2, "errors": 1}
    assert agents["/ai/wear"]["today"] == 0  # 쓰지 않은 기능도 카드로 보임
    first, second = s["users"]
    assert first["user"] == U1[:8] and {x["route"] for x in first["running"]} == {"/ai/design", "/ai/chat"}
    assert second["user"] == U2[:8] and [x["route"] for x in second["running"]] == ["/ai/design"]
    assert all(len(u["user"]) == 8 for u in s["users"])  # 사용자 id 전체는 보이지 않음
    assert s["recent"][0]["route"] == "/ai/chat" and s["recent"][0]["status"] == "running"


def test_run_that_never_ended_is_lost_not_running(client, db):
    db.tables["ai_runs"] = [run(U1, "/ai/design", ago(minutes=10))]  # 서버 최대 실행 시간을 넘김
    s = client.get("/api/live").json()
    design = next(a for a in s["agents"] if a["route"] == "/ai/design")
    assert s["running"] == 0 and design["lost"] == 1 and design["running"] == 0
    assert s["recent"][0]["status"] == "lost"


def test_run_started_before_midnight_still_shows_while_running(client, db):
    kst_midnight = datetime.combine(datetime.now(timezone(timedelta(hours=9))).date(), datetime.min.time(),
                                    timezone(timedelta(hours=9)))
    before = (kst_midnight - timedelta(seconds=1)).astimezone(timezone.utc)
    if (NOW - before).total_seconds() >= 330:  # 자정 바로 뒤에만 의미 있는 경우
        db.tables["ai_runs"] = [run(U1, "/ai/wear", before.isoformat())]
        assert client.get("/api/live").json()["running"] == 0
    else:
        db.tables["ai_runs"] = [run(U1, "/ai/wear", before.isoformat())]
        assert client.get("/api/live").json()["running"] == 1


def test_live_with_no_runs(client, db):
    s = client.get("/api/live").json()
    assert s["running"] == 0 and s["users"] == [] and s["recent"] == [] and len(s["agents"]) == len(AGENTS)


def test_cleanup_also_removes_old_runs(client, db):
    db.tables["ai_calls"] = [{"at": ago(days=40)}]
    db.tables["ai_runs"] = [run(U1, "/ai/chat", ago(days=40), "ok"), run(U1, "/ai/chat", ago(days=1), "ok")]
    assert client.post("/api/data/cleanup/preview", json={"job": "ai_calls"}).json()["count"] == 2
    assert client.post("/api/data/cleanup/run", json={"job": "ai_calls", "expected": 2}).json()["done"] == 2
    assert len(db.tables["ai_runs"]) == 1


def test_ai_runs_can_be_browsed(client, db):
    db.tables["ai_runs"] = [run(U1, "/ai/chat", ago(minutes=1), "ok")]
    names = [t["name"] for t in client.get("/api/data/tables").json()["tables"]]
    assert "ai_runs" in names


# 키: AI 키별 오늘 사용량과 한도
class Status:
    def __init__(self, n):
        self.status_code, self.n = 200, n

    def json(self):
        return {"text": True, "image": True, "text_keys": self.n}


def call(provider, model, status, slot, at=None):
    return {"at": at or ago(minutes=1), "provider": provider, "model": model, "status": status, "key_slot": slot}


def test_keys_count_each_key_and_model_against_the_limit(client, db, monkeypatch):
    monkeypatch.setattr("src.api.ai.httpx.get", lambda *a, **k: Status(3))
    monkeypatch.setenv("GEMINI_RPD", "gemini-3.5-flash-lite=10, gemini-3.8-flash=5")
    db.tables["ai_calls"] = [
        *[call("gemini", "gemini-3.5-flash-lite", "ok", 1) for _ in range(4)],
        call("gemini", "gemini-3.8-flash", "rate_limit", 1, ago(seconds=5)),
        call("gemini", "gemini-3.8-flash", "ok", 2),
        call("cloudflare", "@cf/flux", "ok", 1),
    ]
    s = client.get("/api/keys").json()
    keys = {(k["provider"], k["slot"]): k for k in s["keys"]}
    assert set(keys) == {("gemini", 1), ("gemini", 2), ("gemini", 3), ("cloudflare", 1)}  # 안 쓴 3번 키도 보임
    one = keys[("gemini", 1)]
    assert (one["calls"], one["ok"], one["limited"], one["state"]) == (5, 4, 1, "limited")
    assert one["name"] == "GEMINI_API_KEY" and keys[("gemini", 2)]["name"] == "GEMINI_API_KEY_2"
    lite = next(m for m in one["models"] if m["model"] == "gemini-3.5-flash-lite")
    assert (lite["calls"], lite["limit"], lite["left"]) == (4, 10, 6)
    assert keys[("gemini", 2)]["state"] == "ok" and keys[("gemini", 3)]["state"] == "unknown"
    # 한도를 적은 모델은 호출이 없어도 0 / 한도로 보임 (3번 키, 2번 키의 flash-lite)
    three = {m["model"]: m for m in keys[("gemini", 3)]["models"]}
    assert (three["gemini-3.8-flash"]["calls"], three["gemini-3.8-flash"]["limit"], three["gemini-3.8-flash"]["left"]) == (0, 5, 5)
    assert [m["model"] for m in keys[("gemini", 2)]["models"]] == ["gemini-3.8-flash", "gemini-3.5-flash-lite"]  # 쓴 것 먼저
    assert [k["provider"] for k in s["keys"]] == ["gemini"] * 3 + ["cloudflare"]
    flux = keys[("cloudflare", 1)]["models"][0]
    assert flux["model"] == "(그림)" and flux["calls"] == 1 and flux["limit"] == 68 and flux["left"] == 67  # 그림은 모델 구분 없이 장수로
    assert s["limits_set"] == ["gemini-3.5-flash-lite", "gemini-3.8-flash"]


def test_keys_without_limits_or_server(client, db, monkeypatch):
    import httpx
    monkeypatch.setattr("src.api.ai.httpx.get", lambda *a, **k: (_ for _ in ()).throw(httpx.ConnectError("x")))
    monkeypatch.delenv("GEMINI_RPD", raising=False)
    db.tables["ai_calls"] = [call("gemini", "gemini-3.5-flash-lite", "ok", None)]  # v2 SQL 전 기록
    s = client.get("/api/keys").json()
    assert s["server_keys"] is None and s["no_slot"] == 1 and s["limits_set"] == []
    one = next(k for k in s["keys"] if k["provider"] == "gemini")
    assert one["slot"] == 1 and one["models"][0]["limit"] is None and one["models"][0]["left"] is None
    cf = next(k for k in s["keys"] if k["provider"] == "cloudflare")["models"]
    assert cf == [{"model": "(그림)", "calls": 0, "limited": 0, "limit": 68, "left": 68}]  # 호출 없어도 그림 한도는 보임


def test_yesterdays_calls_are_not_counted(client, db, monkeypatch):
    monkeypatch.setattr("src.api.ai.httpx.get", lambda *a, **k: Status(1))
    db.tables["ai_calls"] = [call("gemini", "m", "ok", 1, ago(days=2))]
    s = client.get("/api/keys").json()
    assert all(k["calls"] == 0 for k in s["keys"])


def test_pacific_time_follows_daylight_saving():
    from src.api.ai import _pacific
    utc = timezone.utc
    assert _pacific(datetime(2026, 12, 14, 20, tzinfo=utc)).utcoffset(None) == timedelta(hours=-8)
    assert _pacific(datetime(2026, 7, 1, 12, tzinfo=utc)).utcoffset(None) == timedelta(hours=-7)
    assert _pacific(datetime(2026, 3, 8, 9, 59, tzinfo=utc)).utcoffset(None) == timedelta(hours=-8)
    assert _pacific(datetime(2026, 3, 8, 10, 1, tzinfo=utc)).utcoffset(None) == timedelta(hours=-7)
    assert _pacific(datetime(2026, 11, 1, 9, 1, tzinfo=utc)).utcoffset(None) == timedelta(hours=-8)
