"""점검 메뉴와 홈: 10회 점검 만들기·읽기·중지, 한 라운드 실행, 기준 × 라운드 표, 수동 결과, 홈(완료 현황)."""

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from src import actions, auth, checkdata, config, supabase
from src.api import tests as tests_api

router = APIRouter(prefix="/api")


def _id(v: str) -> str:
    if not config.UUID.fullmatch(v.lower()):
        raise HTTPException(400, "id 형식이 아닙니다.")
    return v


def campaign(cid: str) -> dict:
    rows = supabase.select("test_campaigns", {"select": "*", "id": f"eq.{_id(cid)}"})
    if not rows:
        raise HTTPException(404, "없는 점검입니다.")
    return rows[0]


class NewCampaign(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    web: str = Field(default="", max_length=200)
    optical: str = Field(default="", max_length=200)
    ai: str = Field(default="", max_length=200)
    rounds: int = Field(default=10, ge=1, le=20)
    commit_sha: str = Field(default="", max_length=40)
    note: str = Field(default="", max_length=500)


@router.post("/checks")
def create(q: NewCampaign, who: dict = auth.writer_or("n8n")):
    targets = {}
    for key, kind, url in (("web", "e2e", q.web), ("optical", "e2e", q.optical), ("ai", "harness", q.ai)):
        if url.strip():
            targets[key] = tests_api._target_ok(kind, url)
    if not targets:
        raise HTTPException(400, "시험할 주소가 하나도 없습니다.")
    checkdata.ensure_items()
    actions.record(who, "check.start", q.name, {"rounds": q.rounds})
    [row] = supabase.insert("test_campaigns", {
        "name": q.name.strip(), "criteria_version": checkdata.VERSION, "rounds_planned": q.rounds, "targets": targets,
        "commit_sha": q.commit_sha or None, "started_by": (who.get("email") or "")[:200], "note": q.note or None})
    return row


@router.get("/checks")
def listing(who: dict = auth.member_or("n8n"), limit: int = Query(30, ge=1, le=100)):
    rows = supabase.select("test_campaigns", {"select": "*", "order": "started_at.desc", "limit": str(limit)})
    for r in rows:
        done = {x["round_no"] for x in supabase.select("check_results", {"select": "round_no", "campaign_id": f"eq.{r['id']}", "limit": "5000"})}
        r["rounds_done"] = len(done)
    return {"rows": rows}


@router.get("/checks/items")
def items(who: dict = auth.member):
    """기준 목록 (원본 sql/check_items_v1.json)."""
    return {"version": checkdata.VERSION, "tracks": checkdata.tracks(), "main_tracks": checkdata.main_tracks(), "items": checkdata.file_items()}


@router.get("/checks/{cid}")
def one(cid: str, who: dict = auth.member_or("n8n", "review-bot")):
    c = campaign(cid)
    runs = supabase.select("test_runs", {"select": "*", "campaign_id": f"eq.{cid}", "order": "started_at.asc", "limit": "100"})
    return {"campaign": c, "runs": runs}


@router.get("/checks/{cid}/matrix")
def matrix(cid: str, who: dict = auth.member_or("n8n")):
    return checkdata.campaign_matrix(campaign(cid))


class Round(BaseModel):
    round_no: int | None = Field(default=None, ge=1, le=20)
    kinds: list[str] = Field(default_factory=list, max_length=3)
    only: str = Field(default="", max_length=60)


@router.post("/checks/{cid}/round")
def run_round(cid: str, q: Round, who: dict = auth.writer_or("n8n")):
    """한 라운드: 주소가 있는 종류(e2e·안경원 e2e·하네스)를 모두 돌립니다."""
    c = campaign(cid)
    if c["status"] != "running":
        raise HTTPException(409, "끝났거나 중지된 점검입니다.")
    used = {r["round_no"] for r in supabase.select("test_runs", {"select": "round_no", "campaign_id": f"eq.{cid}", "limit": "200"}) if r.get("round_no")}
    n = q.round_no or (max(used) + 1 if used else 1)
    if n > c["rounds_planned"]:
        raise HTTPException(409, "정한 라운드를 모두 돌렸습니다.")
    t = c["targets"]
    plan = [(k, t[key]) for k, key in (("e2e", "web"), ("e2e_optical", "optical"), ("harness", "ai")) if key in t and (not q.kinds or k in q.kinds)]
    out = []
    for kind, target in plan:
        try:
            out.append({"kind": kind, **tests_api.start_run(who, tests_api.Run(kind=kind, target=target, only=q.only, campaign_id=cid, round_no=n,
                                                                            note=f"{c['name']} 라운드 {n}"))})
        except HTTPException as e:
            out.append({"kind": kind, "error": e.detail})
    return {"round_no": n, "runs": out}


def _end(cid: str, status: str, who: dict, note: str = "") -> dict:
    c = campaign(cid)
    if c["status"] != "running":
        return c
    actions.record(who, f"check.{status}", c["name"], {"note": note[:200]})
    supabase.update("test_campaigns", {"id": f"eq.{cid}"}, {"status": status, "finished_at": datetime.now(timezone.utc).isoformat()})
    return campaign(cid)


@router.post("/checks/{cid}/stop")
def stop(cid: str, who: dict = auth.writer_or("n8n")):
    return _end(cid, "stopped", who)


@router.post("/checks/{cid}/finish")
def finish(cid: str, who: dict = auth.writer_or("n8n")):
    """라운드를 모두 돌렸을 때 끝냄. 결론(verdict)은 종합 검토가 정하고, 사람이 확정합니다."""
    return _end(cid, "done", who)


class Manual(BaseModel):
    round_no: int = Field(ge=1, le=20)
    item_id: str = Field(pattern=r"^T([1-9]|1[0-9]|20)-[0-9]{2}$")
    result: str = Field(pattern="^(pass|fail|skip)$")
    note: str = Field(default="", max_length=300)


@router.post("/checks/{cid}/manual")
def manual(cid: str, q: Manual, who: dict = auth.writer):
    c = campaign(cid)
    if q.round_no > c["rounds_planned"]:
        raise HTTPException(400, "정한 라운드를 넘었습니다.")
    item = next((i for i in checkdata.ensure_items(c["criteria_version"]) if i["id"] == q.item_id), None)
    if not item or "M" not in item["methods"]:
        raise HTTPException(400, "손으로 결과를 넣는 기준이 아닙니다 (방법에 M이 없음).")
    actions.record(who, "check.manual", f"{q.item_id} r{q.round_no}", {"result": q.result})
    supabase.upsert("check_results", {"campaign_id": cid, "round_no": q.round_no, "item_id": q.item_id, "result": q.result, "source": "manual",
                                      "entered_by": who.get("id"), "note": q.note or None}, "campaign_id,round_no,item_id,source")
    return {"ok": True}


@router.get("/checks/{cid}/round/{n}")
def round_bundle(cid: str, n: int, who: dict = auth.member_or("n8n", "review-bot")):
    """검토·n8n이 읽는 라운드 묶음: 그 라운드의 실행, 시험 결과, 기준 칸. AI 답 원문은 없음 (artifact에만)."""
    c = campaign(cid)
    runs = supabase.select("test_runs", {"select": "*", "campaign_id": f"eq.{cid}", "round_no": f"eq.{n}", "order": "started_at.asc", "limit": "20"})
    cases = []
    if runs:
        ids = ",".join(r["id"] for r in runs)
        cases = supabase.select("test_cases", {"select": "*", "run_id": f"in.({ids})", "order": "id.asc", "limit": "5000"})
    results = supabase.select("check_results", {"select": "*", "campaign_id": f"eq.{cid}", "round_no": f"eq.{n}", "limit": "1000"})
    return {"campaign": c, "round_no": n, "runs": runs, "cases": cases, "results": results}


@router.get("/home")
def home(who: dict = auth.member):
    """홈 첫 화면. 한 부분을 못 읽어도 나머지는 그대로 돌려줍니다 (못 읽은 부분은 warnings에 적음).

    점검 표나 기준 파일을 못 읽어도 홈은 항상 뜹니다."""
    log = logging.getLogger("uvicorn.error")
    out = {"campaign": None, "tracks": [], "todo": [], "recent": [], "role": who.get("role"), "warnings": []}

    def part(name: str, fn):
        try:
            fn()
        except Exception:  # 읽기 실패는 로그에 남기고 그 부분만 비웁니다
            log.exception("관리자 홈: %s을(를) 읽지 못했습니다", name)
            out["warnings"].append(name)

    def tracks_empty():
        try:
            names = checkdata.tracks()
            main = checkdata.main_tracks()
        except Exception:
            return  # 기준 파일도 못 읽으면 칸 없이 둠
        out["tracks"] = [{"track": t, "name": n, "main": t in main, "must_total": 0, "must_met": 0, "unimpl": 0, "cells": [], "unmet": []} for t, n in names.items()]

    cur = None

    def campaign_part():
        nonlocal cur
        rows = supabase.select("test_campaigns", {"select": "*", "order": "started_at.desc", "limit": "5"})
        cur = next((r for r in rows if r["status"] == "running"), rows[0] if rows else None)
        if cur:
            out["campaign"] = {k: cur.get(k) for k in ("id", "name", "status", "verdict", "commit_sha", "started_by", "started_at", "rounds_planned", "approved_at")}

    def matrix_part():
        m = checkdata.campaign_matrix(cur)
        out["campaign"]["rounds_done"] = m["rounds_done"]
        out["tracks"] = [{k: t[k] for k in ("track", "name", "main", "must_total", "must_met", "unimpl")}
                         | {"cells": [i["state"] for i in t["items"]],
                            "unmet": [{"id": i["id"], "title": i["title"]} for i in t["items"] if i["state"] == "fail"][:3]} for t in m["tracks"]]
        if who.get("role") in ("owner", "reviewer"):
            manual_left = sum(1 for t in m["tracks"] for i in t["items"] if "M" in i["methods"] and i["ready"]
                              and not any(v for v in i["cells"].values()))
            if manual_left:
                out["todo"].append({"text": f"수동 확인 {manual_left}개", "go": f"#checks/matrix/{cur['id']}"})
            have = supabase.select("calibrations", {"select": "id", "campaign_id": f"eq.{cur['id']}", "human_id": f"eq.{who.get('id')}", "limit": "30"})
            if m["rounds_done"] >= 1 and len(have) < CALIB_N:
                out["todo"].append({"text": f"보정 판정 {CALIB_N - len(have)}개 남음", "go": f"#review/calibration/{cur['id']}"})

    part("점검 목록", campaign_part)
    if cur:
        out["campaign"]["rounds_done"] = 0
        part("점검 표", matrix_part)
        if not out["tracks"]:
            tracks_empty()
        if who.get("role") == "owner" and cur["status"] == "done" and not cur.get("approved_at"):
            out["todo"].append({"text": "승인 대기", "go": f"#review/approval/{cur['id']}"})
    else:
        tracks_empty()
    part("최근 일", lambda: out.__setitem__("recent", supabase.select("admin_actions", {"select": "at,admin_email,actor_kind,action,target", "order": "at.desc", "limit": "5"})))
    return out


CALIB_N = 20
