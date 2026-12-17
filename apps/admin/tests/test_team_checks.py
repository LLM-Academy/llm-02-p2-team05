"""관리자 앱 v2: 계정·역할·로봇(AW-01~04, 08), 점검 표(AW-07), 보정·검토 기록·승인(AW-05~06)."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from src import checkdata
from src.main import app

from conftest import ADMIN, OWNER, REVIEWER, VIEWER, as_user

TARGETS = {"web": "https://web-git-x.vercel.app", "optical": "https://optical-git-x.vercel.app", "ai": "https://4sight-eyewear.vercel.app"}
REPORT = {"X-Report-Token": "report-token"}


@pytest.fixture
def robots(monkeypatch):
    monkeypatch.setenv("CHECK_ROBOT_TOKEN", "n8n-token")
    monkeypatch.setenv("REVIEW_BOT_TOKEN", "review-token")


@pytest.fixture
def client(team, db, env, monkeypatch):
    """팀원 표가 있는 상태에서 관리자(owner)로 로그인한 화면. 다른 역할은 as_user(app, "viewer")처럼."""
    from conftest import TOKENS
    from src import supabase
    monkeypatch.setattr(supabase, "user_of", lambda token: {"id": TOKENS.get(token, "zzzzzzzz-0000-0000-0000-000000000000"), "email": f"{token}@example.com"})
    return as_user(app, "owner")


N8N, REVIEW = {"X-Robot-Token": "n8n-token"}, {"X-Robot-Token": "review-token"}


def new_campaign(c, **kw) -> str:
    r = c.post("/api/checks", json={"name": "1차 완료 점검", "web": TARGETS["web"], "optical": TARGETS["optical"], "ai": TARGETS["ai"], **kw})
    assert r.status_code == 200, r.text
    return r.json()["id"]


def report_round(db, cid, round_no, names, status="passed"):
    """한 라운드의 e2e 결과를 Actions처럼 보냄."""
    [row] = db.insert("test_runs", {"kind": "e2e", "target": TARGETS["web"], "campaign_id": cid, "round_no": round_no, "status": "queued"})
    body = {"run_id": row["id"], "status": "passed", "cases": [{"name": n, "status": status if isinstance(status, str) else status[n]} for n in names]}
    assert TestClient(app).post("/api/tests/report", json=body, headers=REPORT).status_code == 200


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
    assert viewer.post("/api/checks", json={"name": "x", "web": TARGETS["web"]}).status_code == 403
    assert reviewer.post("/api/data/cleanup/preview", json={"job": "uploads"}).status_code == 200
    assert reviewer.post("/api/data/cleanup/run", json={"job": "uploads", "expected": 0}).status_code == 403
    assert reviewer.post("/api/data/seed/clear", json={"expected": 0}).status_code == 403
    assert reviewer.post("/api/team/invite", json={"email": "a@b.co"}).status_code == 403
    assert reviewer.post("/api/checks/00000000-0000-0000-0000-000000000000/approve", json={"action": "confirm"}).status_code == 403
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


# ── AW-04 ──
def test_robot_keys_cannot_cross(team, client, robots):
    plain = TestClient(app)
    assert plain.post("/api/reviews", headers=N8N, json={}).status_code == 401            # n8n으로 검토 등록
    assert plain.post("/api/checks", headers=REVIEW, json={"name": "x", "web": TARGETS["web"]}).status_code == 401  # review-bot으로 점검 시작
    assert plain.post("/api/checks", headers=N8N, json={"name": "자동 점검", "web": TARGETS["web"]}).status_code == 200
    for path in ("/api/data/tables", "/api/data/actions", "/api/data/seed", "/api/team", "/api/calls", "/api/status"):
        assert plain.get(path, headers=N8N).status_code == 401 and plain.get(path, headers=REVIEW).status_code == 401
    assert plain.post("/api/data/cleanup/run", headers=N8N, json={"job": "uploads", "expected": 0}).status_code == 401
    assert plain.get("/api/tests/otp?email=a@eyeon.test", headers=REVIEW).status_code == 401
    assert plain.post("/api/checks", headers={"X-Robot-Token": "wrong"}, json={}).status_code == 401
    assert plain.post("/api/tests/report", headers=N8N, json={"run_id": "x", "status": "passed"}).status_code == 401  # 결과 열쇠는 Actions만


def test_same_robot_keys_are_all_refused(team, client, monkeypatch):
    monkeypatch.setenv("CHECK_ROBOT_TOKEN", "report-token")
    assert TestClient(app).get("/api/checks", headers={"X-Robot-Token": "report-token"}).status_code == 503


def test_robot_actions_are_logged_with_kind(team, client, robots):
    TestClient(app).post("/api/checks", headers=N8N, json={"name": "자동 점검", "web": TARGETS["web"]})
    log = team.tables["admin_actions"][-1]
    assert (log["actor_kind"], log["admin_email"], log["admin_id"]) == ("n8n", "n8n", None)


def test_otp_only_for_test_domain(team, client, robots):
    assert TestClient(app).get("/api/tests/otp?email=shop@eyeon.test", headers=N8N).json()["otp"] == "123456"
    assert TestClient(app).get("/api/tests/otp?email=real@gmail.com", headers=N8N).status_code == 400


# ── AW-07: 결과 받기 → 점검 표 ──
def test_report_fills_matrix_with_unimpl_and_tracks(team, client, db):
    cid = new_campaign(client)
    it = {i["id"]: i for i in checkdata.file_items()}
    ready = [i for i in it.values() if i["ready"] and i["case_names"] and i["importance"] == "must"][:3]
    names = [n for i in ready for n in i["case_names"]]
    status = {n: "passed" for n in names} | {ready[1]["case_names"][0]: "failed"}
    report_round(db, cid, 1, names, status)
    m = client.get(f"/api/checks/{cid}/matrix").json()
    cells = {i["id"]: i for t in m["tracks"] for i in t["items"]}
    assert cells[ready[0]["id"]]["cells"]["1"] == "pass" and cells[ready[1]["id"]]["cells"]["1"] == "fail"
    assert cells[ready[1]["id"]]["state"] == "fail" or cells[ready[1]["id"]]["rule"] != "10/10"
    assert m["rounds_done"] == 1 and m["rounds_planned"] == 10
    notready = next(i for i in it.values() if not i["ready"])
    assert cells[notready["id"]]["state"] == "unimpl"


def test_unimpl_cases_are_not_failures(team, client, db):
    cid = new_campaign(client)
    item = next(i for i in checkdata.file_items() if i["ready"] and i["case_names"])
    report_round(db, cid, 1, item["case_names"], "unimpl")
    row = next(r for r in db.tables["check_results"] if r["item_id"] == item["id"])
    assert row["result"] == "unimpl"
    assert db.tables["test_runs"][-1]["failed"] == 0


def test_rule_evaluation():
    ev = checkdata.evaluate
    assert ev("10/10", ["pass"] * 3 + [None] * 7, 10)["state"] == "ok"
    assert ev("10/10", ["pass"] * 10, 10)["state"] == "met"
    assert ev("10/10", ["pass", "fail"] + [None] * 8, 10) | {} == {"state": "fail", "passes": 1, "decided": 2, "flaky": True}
    assert ev(">=9/10", ["pass"] * 8 + ["fail", None], 10)["state"] == "ok"
    assert ev(">=9/10", ["fail", "fail"] + [None] * 8, 10)["state"] == "fail"
    assert ev(">=8/10+no_critical", ["pass"] * 10, 10, critical=1)["state"] == "fail"
    assert ev("once", [None] * 10, 10)["state"] == "pending" and ev("once", ["pass"] + [None] * 9, 10)["state"] == "met"
    assert ev("10/10", ["unimpl"] * 3 + [None] * 7, 10)["state"] == "unimpl"
    assert ev(">=9/10", ["hold"] + ["pass"] * 9, 10)["state"] == "met"


def test_manual_result_only_for_manual_items(team, client, db):
    cid = new_campaign(client)
    m_item = next(i for i in checkdata.file_items() if "M" in i["methods"])
    other = next(i for i in checkdata.file_items() if "M" not in i["methods"])
    assert client.post(f"/api/checks/{cid}/manual", json={"round_no": 1, "item_id": m_item["id"], "result": "pass"}).status_code == 200
    assert client.post(f"/api/checks/{cid}/manual", json={"round_no": 1, "item_id": other["id"], "result": "pass"}).status_code == 400
    assert as_user(app, "viewer").post(f"/api/checks/{cid}/manual", json={"round_no": 1, "item_id": m_item["id"], "result": "pass"}).status_code == 403


def test_round_run_dispatches_each_target(team, client, db):
    cid = new_campaign(client)
    r = client.post(f"/api/checks/{cid}/round", json={}).json()
    assert r["round_no"] == 1 and [x["kind"] for x in r["runs"]] == ["e2e", "e2e_optical", "harness"]
    assert [w for w, _ in db.dispatched] == ["e2e.yml", "e2e_optical.yml", "ai-harness.yml"]
    assert all(row["campaign_id"] == cid and row["round_no"] == 1 for row in db.tables["test_runs"])
    assert client.post(f"/api/checks/{cid}/round", json={}).json()["round_no"] == 2
    assert client.post("/api/checks", json={"name": "x", "web": "https://evil.example.com"}).status_code == 400


def test_check_items_are_mirrored_into_table(team, client, db):
    new_campaign(client)
    assert len(db.tables["check_items"]) == len(checkdata.file_items()) == 50 or len(db.tables["check_items"]) == len(checkdata.file_items())


# ── 검토 기록 ──
def review_body(cid, **kw):
    return {"campaign_id": cid, "round_no": 1, "scope": "round", "model": "claude-opus-5-5", "verdict": "fail", "summary": "요약",
            "findings": [{"item_id": "T3-05", "severity": "critical", "what": "x", "evidence": "y"}], "sheets": [], **kw}


def test_review_bot_registers_review_and_sheet_updates_matrix(team, client, db, robots):
    cid = new_campaign(client)
    item = next(i for i in checkdata.file_items() if i["ready"] and i["case_names"] and i["rule"] == ">=8/10+no_critical")
    sheets = [{"case_name": item["case_names"][0], "item_id": item["id"], "answer": "no", "severity": "critical", "quote_input": "가볍고", "quote_output": "업계 최초 9g"},
              {"case_name": "other_case", "item_id": item["id"], "answer": "yes"}]
    r = TestClient(app).post("/api/reviews", headers=REVIEW, json=review_body(cid, sheets=sheets))
    assert r.status_code == 200 and r.json()["no_evidence"] == 1
    assert db.tables["admin_actions"][-1]["actor_kind"] == "review-bot"
    m = client.get(f"/api/checks/{cid}/matrix").json()
    cell = next(i for t in m["tracks"] for i in t["items"] if i["id"] == item["id"])
    assert cell["cells"]["1"] == "fail" and cell["critical"] == 1 and cell["state"] == "fail"
    rv = client.get(f"/api/reviews?campaign={cid}").json()["rows"][0]
    assert rv["counts"]["critical"] == 1 and rv["counts"]["no_evidence"] == 1 and rv["reviewer"] == "review-bot:claude-opus-5-5"
    assert len(client.get(f"/api/reviews/{rv['id']}/sheet").json()["rows"]) == 2


def test_recheck_overrides_earlier_sheet():
    from src.api.reviews import _from_sheets
    rows = [{"case_name": "c", "item_id": "T1-01", "answer": "no"}, {"case_name": "c", "item_id": "T1-01", "answer": "yes", "recheck": True},
            {"case_name": "d", "item_id": "T1-02", "answer": "hold"}]
    assert _from_sheets(rows) == {"T1-01": "pass", "T1-02": "hold"}


# ── AW-06 ──
@pytest.mark.parametrize("method", ["put", "patch", "delete"])
@pytest.mark.parametrize("path", ["/api/reviews/1", "/api/reviews/1/sheet", "/api/reviews", "/api/ui-reviews", "/api/data/actions"])
def test_reviews_and_actions_cannot_be_edited_or_deleted_via_api(team, client, method, path):
    assert getattr(client, method)(path).status_code in (404, 405)


def test_sql_has_append_only_triggers():
    sql = Path(__file__).resolve().parents[1].joinpath("sql", "admin_v3.sql").read_text(encoding="utf-8")
    for t in ("test_reviews", "review_sheets", "ui_reviews"):
        assert f"create trigger {t}_append_only before update or delete on public.{t}" in sql
    assert "admin_actions_append_only" in Path(__file__).resolve().parents[1].joinpath("sql", "admin_v1.sql").read_text(encoding="utf-8")


# ── AW-05: 보정 ──
def seed_round_one(client, db):
    cid = new_campaign(client)
    names = [n for i in checkdata.file_items() if i["ready"] for n in i["case_names"]]
    names = list(dict.fromkeys(names))
    report_round(db, cid, 1, names)
    return cid


def test_calibration_hides_claude_verdict_until_all_judged(team, client, db, robots):
    cid = seed_round_one(client, db)
    rev = as_user(app, "reviewer")
    body = rev.get(f"/api/calibration/{cid}").json()
    assert body["total"] == 20 and body["done"] == 0 and body["complete"] is False
    assert "claude" not in str(body) and "claude_verdict" not in str(body) and "agree" not in body
    names = [r["case_name"] for r in body["rows"]]
    for n in names[:-1]:
        out = rev.post(f"/api/calibration/{cid}", json={"case_name": n, "verdict": "pass"}).json()
        assert "claude" not in str(out) and not out["complete"]
    assert all(c.get("claude_verdict") is None for c in db.tables["calibrations"])  # 표에도 아직 없음
    assert rev.post(f"/api/calibration/{cid}", json={"case_name": "not_a_sample", "verdict": "pass"}).status_code == 400
    done = rev.post(f"/api/calibration/{cid}", json={"case_name": names[-1], "verdict": "pass"}).json()
    assert done["complete"] and done["done"] == 20 and "agree" in done
    assert all(r["claude"] in ("pass", "fail", "critical", "hold") for r in done["rows"])
    assert as_user(app, "viewer").get(f"/api/calibration/{cid}").status_code == 403


def test_calibration_agreement_counts_review_sheet_verdict(team, client, db, robots):
    cid = seed_round_one(client, db)
    rev = as_user(app, "reviewer")
    rows = rev.get(f"/api/calibration/{cid}").json()["rows"]
    sheets = [{"case_name": r["case_name"], "item_id": r["items"][0], "answer": "yes", "quote_input": "입력", "quote_output": "답"} for r in rows]
    TestClient(app).post("/api/reviews", headers=REVIEW, json=review_body(cid, verdict="pass", sheets=sheets))
    for r in rows:
        out = rev.post(f"/api/calibration/{cid}", json={"case_name": r["case_name"], "verdict": "pass"}).json()
    assert out["agree"] == 20 and out["passed"] is True


# ── 승인 ──
def test_approval_needs_conditions_and_owner(team, client, db, robots):
    cid = seed_round_one(client, db)
    owner = as_user(app, "owner")
    assert owner.get(f"/api/checks/{cid}/approval").json()["ready"] is False
    assert owner.post(f"/api/checks/{cid}/approve", json={"action": "confirm"}).status_code == 409
    assert owner.post(f"/api/checks/{cid}/approve", json={"action": "redo"}).status_code == 400   # 사유 필수
    camp = db.tables["test_campaigns"][0]
    camp["rounds_planned"] = 1                                                                      # 1라운드만 하는 점검으로
    rev = as_user(app, "reviewer")
    for r in rev.get(f"/api/calibration/{cid}").json()["rows"]:
        rev.post(f"/api/calibration/{cid}", json={"case_name": r["case_name"], "verdict": "pass"})
    TestClient(app).post("/api/reviews", headers=REVIEW, json=review_body(cid, round_no=None, scope="final", verdict="pass"))
    a = owner.get(f"/api/checks/{cid}/approval").json()
    assert a["conditions"]["rounds"]["ok"] and a["conditions"]["final_review"]["ok"]
    assert not a["conditions"]["calibration"]["ok"]                                                   # 일치가 18 미만 (Claude 판정은 보류)
    for c in db.tables["calibrations"]:
        c["claude_verdict"] = c["human_verdict"]
    assert owner.get(f"/api/checks/{cid}/approval").json()["ready"] is True
    assert as_user(app, "reviewer").post(f"/api/checks/{cid}/approve", json={"action": "confirm"}).status_code == 403
    r = owner.post(f"/api/checks/{cid}/approve", json={"action": "confirm"})
    assert r.status_code == 200 and camp["verdict"] == "complete" and camp["approved_by"] == OWNER
    assert owner.post(f"/api/checks/{cid}/approve", json={"action": "confirm"}).status_code == 409   # 되돌리기 없음
    assert db.tables["admin_actions"][-1]["action"] == "check.approve"


# ── UI 평가 · 홈 · 열쇠 · 에이전트 ──
def test_ui_reviews_add_and_read(team, client, db, robots):
    cid = new_campaign(client)
    row = {"campaign_id": cid, "round_no": 0, "web": "web", "screen": "홈", "viewport": 1280, "role": "designer", "scores": {"hierarchy": 4, "contrast": 2}}
    assert TestClient(app).post("/api/ui-reviews", headers=REVIEW, json=[row]).json()["added"] == 1
    assert TestClient(app).post("/api/ui-reviews", headers=N8N, json=[row]).status_code == 401
    assert client.post("/api/ui-reviews", json=[row | {"viewport": 999}]).status_code == 400
    assert client.post("/api/ui-reviews", json=[row | {"scores": {"a": 9}}]).status_code == 400
    got = client.get(f"/api/ui-reviews?campaign={cid}").json()["rows"]
    assert got[0]["low_items"] == ["contrast"]


def test_home_without_and_with_campaign(team, client, db):
    h = as_user(app, "viewer").get("/api/home").json()
    assert h["campaign"] is None and len(h["tracks"]) == len(checkdata.tracks()) and h["todo"] == []
    cid = new_campaign(client)
    h = as_user(app, "owner").get("/api/home").json()
    assert h["campaign"]["id"] == cid and h["campaign"]["rounds_done"] == 0
    assert {t["track"] for t in h["tracks"] if t["main"]} == {"T1", "T2", "T3", "T4", "T5"}


def test_home_still_loads_when_reads_fail(team, client, db, monkeypatch):
    """점검 표나 기록을 못 읽어도 홈은 200으로 뜨고, 못 읽은 부분만 warnings에 적힙니다."""
    from src import supabase

    real = supabase.select

    def broken(table, *a, **k):
        if table in ("test_campaigns", "admin_actions"):  # 로그인 확인용 읽기는 그대로 둠
            raise RuntimeError(f"{table} 읽기 실패")
        return real(table, *a, **k)
    monkeypatch.setattr(supabase, "select", broken)
    r = as_user(app, "owner").get("/api/home")
    assert r.status_code == 200
    h = r.json()
    assert h["campaign"] is None and h["recent"] == [] and set(h["warnings"]) == {"점검 목록", "최근 일"}
    assert len(h["tracks"]) == len(checkdata.tracks())  # 기준 칸은 기준 파일에서 와서 그대로 보임


def test_keys_status_shows_only_set_flags(team, client, robots):
    out = as_user(app, "owner").get("/api/team/keys/status")
    text = out.text
    assert "n8n-token" not in text and "review-token" not in text and "report-token" not in text
    assert {k["robot"]: k["set"] for k in out.json()["keys"]} == {"actions": True, "n8n": True, "review-bot": True}
    assert as_user(app, "reviewer").get("/api/team/keys/status").status_code == 403


def test_agent_runs_missing_table_is_not_an_error(team, client, monkeypatch):
    from fastapi import HTTPException

    real = __import__("src.supabase", fromlist=["select"]).select

    def boom(table, params):
        if table == "agent_runs":
            raise HTTPException(502, "Supabase가 agent_runs을(를) 처리하지 못했습니다 (404). SQL을 실행했는지 확인하세요.")
        return real(table, params)
    monkeypatch.setattr("src.supabase.select", boom)
    assert client.get("/api/agent/runs").json() == {"missing": True, "rows": []}


def test_agent_runs_reads_real_columns_and_shows_other_errors(team, client):
    team.tables["agent_runs"] = [{"id": "r1", "user_id": "abcdef12-0000-0000-0000-000000000000", "actor_role": "shop", "agent": "a1", "graph": "g1",
                                  "subject": "s", "suggested_by": "card", "status": "done", "waiting_for": None, "state": {"raw": "NEVER"},
                                  "started_at": "2026-12-16T00:00:00Z"}]
    out = client.get("/api/agent/runs").json()
    assert out["rows"][0]["user"] == "abcdef12" and "user_id" not in out["rows"][0]


# ── AW-08 ──
def test_no_secret_values_in_config_js_or_pages(team, client, robots):
    cfg = client.get("/config.js").text
    for secret in ("secret-value-never-shown", "report-token", "n8n-token", "review-token"):
        assert secret not in cfg
    assert "secret-value-never-shown" not in client.get("/api/status").text


def test_browse_masks_brand_email_and_share_link_secret(client, db):
    """둘러보기에서 브랜드 이메일, 공유 주소의 비밀 번호(id)와 사용자가 만든 글은 가려진다."""
    db.tables["brands"] = [{"id": "b1", "name": "지어낸 브랜드", "email": "maker@example.test", "updated_at": "2026-12-16T00:00:00Z"}]
    db.tables["share_links"] = [{"id": "0123456789abcdef", "kind": "page", "body": "고객이 쓴 글", "created_at": "2026-12-16T00:00:00Z"}]
    brands = client.get("/api/data/table/brands").json()
    links = client.get("/api/data/table/share_links").json()
    assert "maker@example.test" not in str(brands) and brands["rows"][0]["name"] == "지어낸 브랜드"
    assert "0123456789abcdef" not in str(links) and "고객이 쓴 글" not in str(links)
    assert links["rows"][0]["kind"] == "page" and set(links["hidden"]) == {"id", "body"}


# ── n8n 부탁 3가지 (PR #368) ──
N8N_KEY = {"X-Robot-Token": "n8n-token"}


def _review_run(client, cid, **kw):
    return client.post("/api/tests/run", json={"kind": "review", "campaign_id": cid, **kw})


def test_review_run_status_follows_review_verdict(team, client, db, robots):
    cid = new_campaign(client)
    e2e = client.post(f"/api/checks/{cid}/round", json={}).json()["runs"][0]["id"]
    rid = _review_run(client, cid, review_of=e2e, round_no=1).json()["id"]
    assert db.dispatched[-1][1].get("scope") is None  # scope를 안 주면 기존대로
    assert next(r for r in db.tables["test_runs"] if r["id"] == rid)["status"] == "queued"
    TestClient(app).post("/api/reviews", headers=REVIEW, json=review_body(cid, verdict="pass"))
    row = next(r for r in db.tables["test_runs"] if r["id"] == rid)
    assert row["status"] == "passed" and row["finished_at"]
    assert TestClient(app).get(f"/api/tests/runs/{rid}", headers=N8N_KEY).json()["run"]["status"] == "passed"


@pytest.mark.parametrize("verdict, want", [("pass", "passed"), ("fail", "failed"), ("hold", "failed")])
def test_review_run_status_by_run_id(team, client, db, robots, verdict, want):
    cid = new_campaign(client)
    e2e = client.post(f"/api/checks/{cid}/round", json={}).json()["runs"][0]["id"]
    a = _review_run(client, cid, review_of=e2e, round_no=1).json()["id"]
    b = _review_run(client, cid, review_of=e2e, round_no=1).json()["id"]
    TestClient(app).post("/api/reviews", headers=REVIEW, json=review_body(cid, verdict=verdict, run_id=b))
    st = {r["id"]: r["status"] for r in db.tables["test_runs"]}
    assert st[b] == want and st[a] == "queued"
    TestClient(app).post("/api/reviews", headers=REVIEW, json=review_body(cid, verdict="fail", run_id=b))  # 이미 끝난 줄은 그대로
    assert {r["id"]: r["status"] for r in db.tables["test_runs"]}[b] == want


def test_tests_run_accepts_scope_final(team, client, db, robots):
    cid = new_campaign(client)
    r = TestClient(app).post("/api/tests/run", headers=N8N_KEY, json={"kind": "review", "campaign_id": cid, "scope": "final"})
    assert r.status_code == 200
    wf, inputs = db.dispatched[-1]
    assert wf == "test-review.yml" and inputs["scope"] == "final" and inputs["campaign_id"] == cid and inputs["run_id"] == r.json()["id"]
    assert "review_of" not in inputs
    # 종합 검토가 등록되면 그 줄도 끝남
    TestClient(app).post("/api/reviews", headers=REVIEW, json=review_body(cid, scope="final", round_no=None, verdict="pass"))
    assert next(x for x in db.tables["test_runs"] if x["id"] == r.json()["id"])["status"] == "passed"


def test_tests_run_scope_rules(team, client, db, robots):
    cid = new_campaign(client)
    assert _review_run(client, cid, scope="final").status_code == 200
    assert client.post("/api/tests/run", json={"kind": "review", "scope": "final"}).status_code == 400   # campaign_id 없음
    assert client.post("/api/tests/run", json={"kind": "review", "campaign_id": cid, "scope": "bogus"}).status_code == 422
    assert client.post("/api/tests/run", json={"kind": "e2e", "target": TARGETS["web"], "scope": "final"}).status_code == 400
    assert client.post("/api/tests/run", json={"kind": "review", "campaign_id": cid}).status_code == 400  # 기존: review_of 필요


def _old_run(db, status, minutes, cid="c1"):
    from datetime import datetime, timedelta, timezone
    rid = f"run-{len(db.tables.setdefault('test_runs', []))}"
    db.tables["test_runs"].append({"id": rid, "kind": "e2e", "status": status, "campaign_id": cid,
                                   "started_at": (datetime.now(timezone.utc) - timedelta(minutes=minutes)).isoformat()})
    return rid


def test_expire_marks_only_stale_unfinished_runs(team, client, db, robots):
    old_q, old_r = _old_run(db, "queued", 120), _old_run(db, "running", 120)
    fresh, done = _old_run(db, "queued", 10), _old_run(db, "passed", 500)
    r = TestClient(app).post("/api/tests/expire", headers=N8N_KEY, json={"older_than_min": 90})
    assert r.status_code == 200 and sorted(r.json()["ids"]) == sorted([old_q, old_r]) and r.json()["expired"] == 2
    st = {x["id"]: x["status"] for x in db.tables["test_runs"]}
    assert st[old_q] == st[old_r] == "error" and st[fresh] == "queued" and st[done] == "passed"
    assert db.tables["admin_actions"][-1]["action"] == "test.expire" and db.tables["admin_actions"][-1]["actor_kind"] == "n8n"


def test_expire_can_be_limited_to_a_campaign(team, client, db, robots):
    a, b = _old_run(db, "queued", 200, "c1"), _old_run(db, "queued", 200, "00000000-0000-0000-0000-0000000000c2")
    r = TestClient(app).post("/api/tests/expire", headers=N8N_KEY, json={"campaign_id": "00000000-0000-0000-0000-0000000000c2"})
    assert r.json()["ids"] == [b] and {x["id"]: x["status"] for x in db.tables["test_runs"]}[a] == "queued"


def test_expire_only_for_n8n_key(team, client, db, robots):
    assert TestClient(app).post("/api/tests/expire", headers={"X-Robot-Token": "review-token"}, json={}).status_code == 401
    assert TestClient(app).post("/api/tests/expire", headers=REPORT, json={}).status_code == 401
    assert TestClient(app).post("/api/tests/expire", json={}).status_code == 401
    assert as_user(app, "owner").post("/api/tests/expire", json={}).status_code == 403  # 사람은 관리자도 못 부름
    assert TestClient(app).post("/api/tests/expire", headers=N8N_KEY, json={"older_than_min": 1}).status_code == 422


# ── 화면 단추가 부르는 API (A4 점검 끝내기, A5 종합 검토 시작, A6 UI 평가 입력) ──
def test_finish_only_when_running_and_writer(team, client, db):
    cid = new_campaign(client)
    assert as_user(app, "viewer").post(f"/api/checks/{cid}/finish", json={}).status_code == 403
    r = client.post(f"/api/checks/{cid}/finish", json={})
    assert r.status_code == 200 and r.json()["status"] == "done" and r.json()["finished_at"]
    assert db.tables["admin_actions"][-1]["action"] == "check.done"
    before = len(db.tables["admin_actions"])
    assert client.post(f"/api/checks/{cid}/finish", json={}).json()["status"] == "done"   # 이미 끝났으면 그대로 (기록 안 늘림)
    assert len(db.tables["admin_actions"]) == before


def test_final_review_button_makes_approval_condition_fillable(team, client, db, robots):
    cid = new_campaign(client)
    assert client.get(f"/api/checks/{cid}/approval").json()["conditions"]["final_review"]["ok"] is False
    assert as_user(app, "viewer").post("/api/tests/run", json={"kind": "review", "scope": "final", "campaign_id": cid}).status_code == 403
    r = client.post("/api/tests/run", json={"kind": "review", "scope": "final", "campaign_id": cid, "note": "종합 검토"})
    assert r.status_code == 200 and db.dispatched[-1][1]["scope"] == "final"
    # 화면이 진행 상태를 찾는 방법: 종류=review, 점검 id로 거른 실행 목록에서 target이 campaign:<id>
    rows = client.get(f"/api/tests/runs?kind=review&campaign={cid}&limit=30").json()["rows"]
    assert any(x["target"] == f"campaign:{cid}" and x["status"] == "queued" for x in rows)
    TestClient(app).post("/api/reviews", headers=REVIEW, json=review_body(cid, scope="final", round_no=None, verdict="pass"))
    assert client.get(f"/api/checks/{cid}/approval").json()["conditions"]["final_review"]["ok"] is True


def test_ui_review_form_row_from_reviewer(team, client, db):
    cid = new_campaign(client)
    row = {"campaign_id": cid, "round_no": 5, "web": "optical", "screen": "첫 화면", "viewport": 375, "role": "designer",
           "scores": {"위계": 4, "색·대비": 2}, "findings": [{"severity": "warn", "where": "위쪽 단추", "what": "글자가 옅음"}], "task_result": None, "shot_ref": None}
    assert as_user(app, "viewer").post("/api/ui-reviews", json=[row]).status_code == 403
    assert as_user(app, "reviewer").post("/api/ui-reviews", json=[row]).json()["added"] == 1
    got = client.get(f"/api/ui-reviews?campaign={cid}&web=optical").json()["rows"]
    assert got[0]["low_items"] == ["색·대비"] and got[0]["findings"][0]["what"] == "글자가 옅음" and got[0]["reviewer"]
    user_row = row | {"role": "user", "scores": {}, "findings": [], "task_result": "helped"}
    assert client.post("/api/ui-reviews", json=[user_row]).json()["added"] == 1
