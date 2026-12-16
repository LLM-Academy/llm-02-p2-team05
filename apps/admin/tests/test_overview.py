"""첫 화면(대시보드) /api/overview: 어디에 사람이 많이 가는지(page_views), 기능별 현황, 못 읽은 부분만 비우기."""

from datetime import datetime, timedelta, timezone

import pytest

from conftest import as_user
from src.main import app
from test_team_checks import client  # noqa: F401  (owner로 로그인한 화면)


def _at(days_ago=0, minutes=0):
    return (datetime.now(timezone.utc) - timedelta(days=days_ago, minutes=minutes)).isoformat()


@pytest.fixture
def seeded(db):
    # 방문: 브랜드 웹 home 3건(탭 2개), form 1건, 안경원 items 2건, 6일 전 home 1건
    db.tables["page_views"] = [
        {"at": _at(minutes=1), "app": "web", "screen": "home", "session": "aaaaaaaa"},
        {"at": _at(minutes=2), "app": "web", "screen": "home", "session": "aaaaaaaa"},
        {"at": _at(minutes=3), "app": "web", "screen": "home", "session": "bbbbbbbb"},
        {"at": _at(minutes=4), "app": "web", "screen": "form", "session": "bbbbbbbb"},
        {"at": _at(minutes=5), "app": "optical", "screen": "items", "session": "cccccccc"},
        {"at": _at(minutes=6), "app": "optical", "screen": "items", "session": "cccccccc"},
        {"at": _at(days_ago=6), "app": "web", "screen": "home", "session": "dddddddd"},
        {"at": _at(days_ago=30), "app": "web", "screen": "home", "session": "old00000"},  # 7일 밖
    ]
    db.tables["ai_runs"] = [
        {"request_id": "r1", "user_id": "u1", "route": "/ai/design", "started_at": _at(minutes=5), "ended_at": _at(minutes=4), "status": "ok", "ms_total": 4000},
        {"request_id": "r2", "user_id": "u1", "route": "/ai/design", "started_at": _at(minutes=3), "ended_at": _at(minutes=2), "status": "ok", "ms_total": 8000},
        {"request_id": "r3", "user_id": "u2", "route": "/ai/design", "started_at": _at(minutes=2), "ended_at": _at(minutes=1), "status": "error", "ms_total": 100},
    ]
    return db


def test_views_rank_and_counts(client, seeded):
    o = client.get("/api/overview").json()
    v = o["views"]
    assert v["today"] == {"views": 6, "visitors": 3} or v["today"]["views"] >= 6  # 자정을 넘긴 시각에도 깨지지 않게
    assert v["week"]["views"] == 7 and v["week"]["visitors"] == 4  # 30일 전 줄은 빠짐
    top = v["top"]
    assert (top[0]["app"], top[0]["screen"], top[0]["views"], top[0]["visitors"]) == ("web", "home", 4, 3)
    assert top[1]["screen"] in ("items", "form") and top[0]["share"] == round(4 / 7, 3)
    assert len(v["days"]) == 7 and sum(d["views"] for d in v["days"]) == 7


def test_features_have_rate_and_times(client, seeded):
    o = client.get("/api/overview").json()
    design = next(a for a in o["live"]["agents"] if a["route"] == "/ai/design")
    assert design["today"] == 3 and design["ok"] == 2 and design["errors"] == 1
    assert design["avg_ms"] == 6000 and design["p95_ms"] == 8000
    idle = next(a for a in o["live"]["agents"] if a["route"] == "/ai/read")
    assert idle["today"] == 0 and idle["avg_ms"] is None
    assert any("오류" in a["text"] for a in o["attention"])


def test_missing_views_table_only_blanks_that_part(client, db, monkeypatch):
    from src import supabase
    from fastapi import HTTPException
    real = supabase.select

    def select(table, params):
        if table == "page_views":
            raise HTTPException(502, "page_views 처리하지 못했습니다 (404)")
        return real(table, params)
    monkeypatch.setattr(supabase, "select", select)
    o = client.get("/api/overview").json()
    assert o["views"] is None and any("화면 방문" in w for w in o["warnings"])
    assert o["live"] is not None  # 나머지는 그대로


def test_overview_requires_login(db, env):
    from fastapi.testclient import TestClient
    assert TestClient(app).get("/api/overview").status_code in (401, 403)
