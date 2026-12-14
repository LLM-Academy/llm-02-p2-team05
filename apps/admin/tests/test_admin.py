"""관리자 앱: 관리자 확인, AI 기록, 데이터 관리, 테스트 실행."""

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from src.api.ai import today
from src.main import app

from conftest import ADMIN

NOW = datetime.now(timezone.utc)


def ago(**kw) -> str:
    return (NOW - timedelta(**kw)).isoformat()


# 관리자 확인
@pytest.mark.parametrize("path", ["/api/status", "/api/calls", "/api/data/tables", "/api/tests/runs"])
def test_every_api_needs_login(db, env, path):
    assert TestClient(app).get(path).status_code == 401


def test_logged_in_but_not_admin_is_refused(client):
    r = client.get("/api/status", headers={"Authorization": "Bearer someone"})
    assert r.status_code == 403


def test_login_off_only_on_my_computer(db, env, monkeypatch):
    monkeypatch.setenv("ADMIN_LOGIN", "off")
    monkeypatch.setattr("src.api.ai.httpx.get", lambda *a, **k: (_ for _ in ()).throw(__import__("httpx").ConnectError("x")))
    assert TestClient(app).get("/api/status").status_code == 200
    monkeypatch.setenv("VERCEL", "1")
    assert TestClient(app).get("/api/status").status_code == 401


def test_page_and_config_have_no_secret(client):
    page = client.get("/")
    assert page.status_code == 200 and "EyeOn 관리자" in page.text
    assert "frame-ancestors 'none'" in page.headers["content-security-policy"]
    cfg = client.get("/config.js").text
    assert "public" in cfg and "secret-value-never-shown" not in cfg


# AI 기록
def test_status_shows_key_names_not_values(client, db, monkeypatch):
    class R:
        status_code = 200
        def json(self):
            return {"text": True, "image": False}
    monkeypatch.setattr("src.api.ai.httpx.get", lambda *a, **k: R())
    db.tables["ai_calls"] = [{"at": ago(minutes=1), "prompt": "copy", "provider": "gemini", "model": "gemini-3.6-flash", "status": "ok"}]
    s = client.get("/api/status").json()
    assert s["keys"]["SUPABASE_SECRET_KEY"] is True and s["keys"]["GITHUB_TOKEN"] is False
    assert s["server"]["up"] and s["answered_models"] == {"copy": "gemini-3.6-flash"}
    assert "secret-value-never-shown" not in str(s)


def test_calls_filter_and_short_user(client, db):
    db.tables["ai_calls"] = [
        {"request_id": "r1", "at": ago(minutes=2), "route": "/ai/copy", "status": "ok", "user_id": ADMIN, "model": "m"},
        {"request_id": "r2", "at": ago(minutes=1), "route": "/ai/chat", "status": "busy", "user_id": ADMIN, "model": "m"},
        {"request_id": "r3", "at": ago(days=3), "route": "/ai/copy", "status": "ok", "user_id": ADMIN, "model": "m"},
    ]
    rows = client.get("/api/calls?route=/ai/copy").json()["rows"]
    assert [r["request_id"] for r in rows] == ["r1"] and rows[0]["user"] == ADMIN[:8] and "user_id" not in rows[0]
    assert client.get("/api/calls?status=nope").status_code == 400


def test_usage_marks_people_near_the_limit(client, db):
    db.tables["ai_usage"] = [{"day": today(), "user_id": ADMIN, "calls": 85}, {"day": today(), "user_id": "x" * 36, "calls": 3}]
    u = client.get("/api/usage").json()
    assert u["all_today"] == 88 and u["users_today"] == 2 and u["top"][0]["near"] and not u["top"][1]["near"]


def test_quality_rates_and_cost(client, db):
    db.tables["ai_calls"] = [
        {"request_id": "a", "at": ago(hours=1), "prompt": "copy", "provider": "gemini", "model": "gemini-3.8-flash", "status": "busy", "ms_total": 900},
        {"request_id": "a", "at": ago(hours=1), "prompt": "copy", "provider": "gemini", "model": "gemini-3.6-flash", "status": "ok", "ms_total": 1000,
         "tokens_in": 1_000_000, "tokens_out": 0, "prompt_hash": "abc"},
        {"request_id": "b", "at": ago(hours=1), "prompt": "copy", "provider": "gemini", "model": "gemini-3.6-flash", "status": "bad_shape", "ms_total": 50},
        {"request_id": "b", "at": ago(hours=1), "prompt": "copy", "provider": "gemini", "model": "gemini-3.6-flash", "status": "ok", "ms_total": 3000},
    ]
    [p] = client.get("/api/quality").json()["prompts"]
    assert (p["calls"], p["requests"], p["ok_rate"], p["retry_rate"], p["fallback_rate"]) == (4, 2, 0.5, 0.25, 0.5)
    assert p["cost_usd"] == 0.75 and p["versions"] == ["abc"] and p["p50_ms"] == 1000


# 데이터 관리
def test_table_browse_hides_contact_and_refuses_unknown(client, db):
    db.tables["inquiries"] = [{"id": "1", "contact": "010-1234-5678", "created_at": ago(minutes=1)}]
    rows = client.get("/api/data/table/inquiries").json()["rows"]
    assert "010" not in str(rows)
    assert client.get("/api/data/table/pg_user").status_code == 404


def test_cleanup_is_two_steps_and_logged_first(client, db):
    db.tables["ai_calls"] = [{"at": ago(days=40)}, {"at": ago(days=31)}, {"at": ago(days=1)}]
    assert client.post("/api/data/cleanup/preview", json={"job": "ai_calls"}).json()["count"] == 2
    assert client.post("/api/data/cleanup/run", json={"job": "ai_calls"}).status_code == 409  # 숫자 없이
    assert client.post("/api/data/cleanup/run", json={"job": "ai_calls", "expected": 5}).status_code == 409
    assert client.post("/api/data/cleanup/run", json={"job": "ai_calls", "expected": 2}).json()["done"] == 2
    assert len(db.tables["ai_calls"]) == 1
    [log] = db.tables["admin_actions"]
    assert log["action"] == "cleanup.ai_calls" and log["detail"] == {"count": 2} and log["admin_id"] == ADMIN


def test_cleanup_uploads_only_old_files(client, db):
    db.files = {ADMIN: [{"id": "f1", "name": "old.pdf", "created_at": ago(hours=3)}, {"id": "f2", "name": "new.pdf", "created_at": ago(minutes=5)}]}
    n = client.post("/api/data/cleanup/preview", json={"job": "uploads"}).json()["count"]
    client.post("/api/data/cleanup/run", json={"job": "uploads", "expected": n})
    assert db.removed == [f"{ADMIN}/old.pdf"]


def test_seed_makes_fake_accounts_and_clear_removes_only_them(client, db):
    db.users.append({"id": "real", "email": "real@gmail.com"})
    made = client.post("/api/data/seed", json={"brands": 1, "shops": 2}).json()["made"]
    assert len(made) == 3 and all(m.endswith("@eyeon.test") for m in made)
    shop = db.tables["shops"][0]
    assert shop["name"].startswith("시험 안경원")
    roles = sorted(u["user_metadata"]["role"] for u in db.users if u["id"] != "real")
    assert roles == ["maker", "shop", "shop"]
    assert client.post("/api/data/seed/clear", json={"expected": 1}).status_code == 409
    assert client.post("/api/data/seed/clear", json={"expected": 3}).json()["done"] == 3
    assert [u["email"] for u in db.users] == ["real@gmail.com"] and db.tables["shops"] == []
    assert [a["action"] for a in db.tables["admin_actions"]] == ["seed.create", "seed.clear"]


def test_audit_log_failure_stops_the_action(client, db, monkeypatch):
    db.tables["ai_calls"] = [{"at": ago(days=40)}]
    from fastapi import HTTPException

    def broken(table, rows):
        raise HTTPException(502, "x")
    monkeypatch.setattr("src.supabase.insert", broken)
    assert client.post("/api/data/cleanup/run", json={"job": "ai_calls", "expected": 1}).status_code == 502
    assert len(db.tables["ai_calls"]) == 1


# 테스트 실행
@pytest.mark.parametrize("target, ok", [
    ("https://4sight-eyewear-git-feat-x.vercel.app", True),
    ("http://4sight-eyewear.vercel.app", False),
    ("https://evil.example.com", False),
    ("https://vercel.app.evil.com", False),
    ("https://user:pw@4sight-eyewear.vercel.app", False),
    ("https://4sight-eyewear.vercel.app/path?x=$(id)", False),
    ("https://4sight-eyewear.vercel.app/a$(id)", False),
    ("https://4sight-eyewear.vercel.app/#x", False),
    ("https://4sight-eyewear.vercel.app/screens.html", True),
])
def test_run_only_allowed_targets(client, db, target, ok):
    r = client.post("/api/tests/run", json={"kind": "e2e", "target": target})
    assert (r.status_code == 200) is ok
    assert bool(db.dispatched) is ok


def test_run_report_and_detail(client, db):
    run_id = client.post("/api/tests/run", json={"kind": "harness", "target": "https://4sight-eyewear.vercel.app", "note": "전"}).json()["id"]
    wf, inputs = db.dispatched[0]
    assert wf == "ai-harness.yml" and inputs["run_id"] == run_id
    body = {"run_id": run_id, "status": "failed", "gh_run_id": 42, "cases": [
        {"name": "copy_basic", "status": "passed", "score": 0.9}, {"name": "copy_no_numbers", "status": "failed", "message": "없는 숫자"}]}
    assert TestClient(app).post("/api/tests/report", json=body).status_code == 401
    assert TestClient(app).post("/api/tests/report", json=body, headers={"X-Report-Token": "wrong"}).status_code == 401
    assert TestClient(app).post("/api/tests/report", json=body, headers={"X-Report-Token": "report-token"}).status_code == 200
    d = client.get(f"/api/tests/runs/{run_id}").json()
    assert (d["run"]["status"], d["run"]["passed"], d["run"]["failed"]) == ("failed", 1, 1)
    assert d["run"]["actions_url"].endswith("/actions/runs/42") and len(d["cases"]) == 2


def test_compare_two_harness_runs(client, db):
    ids = []
    for scores in ((0.5, 0.9), (0.8, 0.6)):
        rid = client.post("/api/tests/run", json={"kind": "harness", "target": "https://4sight-eyewear.vercel.app"}).json()["id"]
        TestClient(app).post("/api/tests/report", headers={"X-Report-Token": "report-token"}, json={"run_id": rid, "status": "passed", "cases": [
            {"name": "a", "status": "passed", "score": scores[0]}, {"name": "b", "status": "passed", "score": scores[1]}]})
        ids.append(rid)
    rows = client.get(f"/api/tests/compare?a={ids[0]}&b={ids[1]}").json()["rows"]
    assert [(r["name"], r["diff"]) for r in rows] == [("a", 0.3), ("b", -0.3)]


def test_fake_db_keeps_insert_order_like_identity(db):
    db.insert("test_cases", [{"name": n} for n in "abcdefghij"])
    assert [r["name"] for r in db.select("test_cases", {"order": "id.asc"})] == list("abcdefghij")


# ── 브랜드 웹 안 /admin 아래에 붙였을 때 (배포 모양) ──

def test_under_admin_prefix_serves_pages_and_api(client):
    from src.main import under
    c = TestClient(under("/admin"), follow_redirects=False)
    assert c.get("/admin").headers["location"] == "/admin/"
    page = c.get("/admin/")
    assert page.status_code == 200 and 'src="admin.js"' in page.text and 'src="/' not in page.text.replace('src="https://', "")
    assert c.get("/admin/admin.js").status_code == 200
    cfg = c.get("/admin/config.js")
    assert cfg.headers["cache-control"] == "no-store" and "ADMIN_CONFIG" in cfg.text
    assert c.get("/admin/api/status").status_code == 401  # 로그인 없이
    assert c.get("/admin/api/status", headers={"Authorization": "Bearer admin"}).status_code == 200
    assert c.get("/admin/api/status", headers={"Authorization": "Bearer admin"}).headers["cache-control"] == "no-store"
    assert c.get("/ai/summary").status_code == 404  # 관리자 앱은 /admin 밖을 받지 않음
