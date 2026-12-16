"""관리자 앱 v2: 계정·역할·초대(AW-01~03, 08)."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from src.main import app

from conftest import ADMIN, OWNER, REVIEWER, VIEWER, as_user

TARGETS = {"web": "https://web-git-x.vercel.app", "optical": "https://optical-git-x.vercel.app", "ai": "https://4sight-eyewear.vercel.app"}


@pytest.fixture
def client(team, db, env, monkeypatch):
    """팀원 표가 있는 상태에서 관리자(owner)로 로그인한 화면. 다른 역할은 as_user(app, "viewer")처럼."""
    from conftest import TOKENS
    from src import supabase
    monkeypatch.setattr(supabase, "user_of", lambda token: {"id": TOKENS.get(token, "zzzzzzzz-0000-0000-0000-000000000000"), "email": f"{token}@example.com"})
    return as_user(app, "owner")




# ── AW-01 ──
def test_not_in_team_table_is_refused_but_emergency_key_works_only_when_table_empty(team, env, monkeypatch):
    monkeypatch.setattr("src.supabase.user_of", lambda t: {"id": {"a": ADMIN, "o": OWNER}.get(t, "z"), "email": "x@example.com"})
    c = lambda t: as_user(app, t)
    assert c("a").get("/api/me").status_code == 403           # ADMIN_USER_IDS에 있어도 팀원 표가 있으면 표를 따름
    assert c("o").get("/api/me").json()["role"] == "owner"
    team.tables["admin_members"] = []
    me = c("a").get("/api/me").json()                          # 표가 비었을 때만 비상 열쇠
    assert me["role"] == "owner" and me["emergency"] is True
    assert c("z").get("/api/me").status_code == 403


def test_removed_and_invited_members_cannot_use_api(team, env, monkeypatch):
    team.tables["admin_members"][2]["status"] = "removed"
    team.tables["admin_members"][1]["status"] = "invited"
    monkeypatch.setattr("src.supabase.user_of", lambda t: {"id": {"v": VIEWER, "r": REVIEWER}[t], "email": "x@example.com"})
    assert as_user(app, "v").get("/api/calls").status_code == 403
    assert as_user(app, "r").get("/api/calls").status_code == 403


# ── AW-02 ──
def test_roles_limit_what_can_be_done(team, client, monkeypatch):
    viewer, reviewer, owner = (as_user(app, t) for t in ("viewer", "reviewer", "owner"))
    assert viewer.get("/api/calls").status_code == 200
    assert viewer.post("/api/tests/run", json={"kind": "e2e", "target": TARGETS["web"]}).status_code == 403
    assert viewer.post("/api/data/cleanup/preview", json={"job": "uploads"}).status_code == 403
    assert viewer.post("/api/data/seed", json={"brands": 1, "shops": 1}).status_code == 403
    assert reviewer.post("/api/data/cleanup/preview", json={"job": "uploads"}).status_code == 200
    assert reviewer.post("/api/data/cleanup/run", json={"job": "uploads", "expected": 0}).status_code == 403
    assert reviewer.post("/api/data/seed/clear", json={"expected": 0}).status_code == 403
    assert reviewer.post("/api/team/invite", json={"email": "a@b.co"}).status_code == 403
    assert reviewer.post("/api/tests/run", json={"kind": "e2e", "target": TARGETS["web"]}).status_code == 200
    assert owner.get("/api/team").json()["can_manage"] is True
    assert len(viewer.get("/api/team").json()["rows"]) == 1   # 자기 줄만


def test_actions_log_keeps_actor_kind_and_role(team, monkeypatch):
    monkeypatch.setattr("src.supabase.user_of", lambda t: {"id": REVIEWER, "email": "reviewer@example.com"})
    as_user(app, "r").post("/api/tests/run", json={"kind": "e2e", "target": TARGETS["web"]})
    log = team.tables["admin_actions"][-1]
    assert (log["actor_kind"], log["role"], log["admin_id"]) == ("person", "reviewer", REVIEWER)


# ── AW-03 ──
def test_invite_returns_link_once_and_stores_nothing_secret(team, client, monkeypatch):
    owner = as_user(app, "owner")
    r = owner.post("/api/team/invite", json={"email": "New@Example.com", "role": "viewer"})
    assert r.status_code == 200 and "SECRET-LINK" in r.json()["link"]
    row = next(m for m in team.tables["admin_members"] if m["email"] == "new@example.com")
    assert row["status"] == "invited" and row["role"] == "viewer"
    assert "SECRET-LINK" not in str(team.tables)                  # 링크는 어디에도 저장하지 않음
    assert "SECRET-LINK" not in str(owner.get("/api/team").json())
    assert owner.post("/api/team/invite", json={"email": "new@example.com"}).status_code == 409
    assert owner.post("/api/team/invite", json={"email": "not-an-email"}).status_code == 400


def test_cannot_remove_or_demote_last_owner(team, client):
    owner = as_user(app, "owner")
    assert owner.post(f"/api/team/{OWNER}", json={"status": "removed"}).status_code == 409
    assert owner.post(f"/api/team/{OWNER}", json={"role": "viewer"}).status_code == 409
    assert owner.post(f"/api/team/{REVIEWER}", json={"role": "owner"}).status_code == 200
    assert owner.post(f"/api/team/{OWNER}", json={"role": "viewer"}).status_code == 200   # 이제 다른 관리자가 있음
    assert owner.post(f"/api/team/{VIEWER}", json={"status": "removed"}).status_code == 403  # 강등된 사람은 못 함


def test_add_existing_account_and_rename(team, client, db):
    db.users.append({"id": ADMIN, "email": "old@example.com"})
    owner = as_user(app, "owner")
    assert owner.post("/api/team/add-existing", json={"email": "old@example.com", "role": "reviewer"}).status_code == 200
    assert owner.post("/api/team/add-existing", json={"email": "none@example.com"}).status_code == 404
    assert as_user(app, "viewer").post("/api/team/me", json={"display_name": "보기 사람"}).status_code == 200
    assert next(m for m in team.tables["admin_members"] if m["user_id"] == VIEWER)["display_name"] == "보기 사람"


def test_activate_after_setting_password(team, client):
    team.tables["admin_members"][2]["status"] = "invited"
    assert as_user(app, "viewer").get("/api/me").status_code == 403
    assert as_user(app, "viewer").post("/api/me/activate").status_code == 200
    assert as_user(app, "viewer").get("/api/me").status_code == 200


# ── AW-08 ──
def test_no_secret_values_in_config_js_or_pages(team, client):
    cfg = client.get("/config.js").text
    for secret in ("secret-value-never-shown", "report-token"):
        assert secret not in cfg
    assert "secret-value-never-shown" not in client.get("/api/status").text
