"""검토 메뉴: Claude 검토 기록(덧붙이기만), 검토표, 보정(사람 판정 vs Claude 판정), 승인, UI 평가, AI 실행 단계.

검토·검토표·UI 평가는 등록만 있고 고치기·지우기 API가 없습니다 (표에는 같은 막기 트리거가 있음, admin_v3.sql).
"""

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from src import actions, auth, checkdata, config, supabase
from src.api.checks import CALIB_N, campaign

router = APIRouter(prefix="/api")
AGREE_NEED = 18  # 20개 중 일치해야 하는 수


# ── 검토 등록 (review-bot) ────────────────────────────────────────────────
class Sheet(BaseModel):
    case_name: str = Field(max_length=200)
    item_id: str = Field(pattern=r"^T([1-9]|1[0-9]|20)-[0-9]{2}$")
    answer: str = Field(pattern="^(yes|no|hold)$")
    quote_input: str | None = Field(default=None, max_length=200)
    quote_output: str | None = Field(default=None, max_length=200)
    severity: str | None = Field(default=None, pattern="^(critical|warn|note)$")
    note: str | None = Field(default=None, max_length=300)
    recheck: bool = False


class Review(BaseModel):
    campaign_id: str
    round_no: int | None = Field(default=None, ge=1, le=20)
    scope: str = Field(pattern="^(round|final|recheck|ui)$")
    model: str = Field(max_length=80)
    prompt_hash: str | None = Field(default=None, max_length=64)
    verdict: str = Field(pattern="^(pass|fail|hold)$")
    summary: str = Field(default="", max_length=1000)
    findings: list[dict] = Field(default_factory=list, max_length=200)
    gh_run_id: int | None = None
    run_id: str | None = None                                 # 이 검토를 맡은 test_runs 줄 (없으면 점검·라운드로 찾음)
    sheets: list[Sheet] = Field(default_factory=list, max_length=2000)


def _from_sheets(sheets: list[dict]) -> dict[str, str]:
    """검토표 → 기준별 칸. 같은 시험·기준은 재검토 줄이 앞선 줄을 대신하고, 기준 안에서는 아니오 > 보류 > 예."""
    last: dict[tuple, dict] = {}
    for s in sheets:
        k = (s["case_name"], s["item_id"])
        if k not in last or s.get("recheck"):
            last[k] = s
    per: dict[str, set] = {}
    for s in last.values():
        per.setdefault(s["item_id"], set()).add(s["answer"])
    return {i: "fail" if "no" in a else "hold" if "hold" in a else "pass" for i, a in per.items()}


def _finish_review_run(cid: str, q: Review) -> None:
    """검토가 등록되면 그 검토 실행 줄(kind=review)을 끝냅니다: pass→passed, fail→failed, hold→failed.
    줄은 run_id로, 없으면 같은 점검·라운드의 가장 오래된 queued 검토 줄로 찾습니다. n8n이 끝을 알아채는 데 씁니다."""
    rows = supabase.select("test_runs", {"select": "id,round_no,status", "kind": "eq.review", "campaign_id": f"eq.{cid}", "order": "started_at.asc", "limit": "200"})
    if q.run_id:
        pick = [r for r in rows if r["id"] == q.run_id]
    else:
        want = None if q.scope == "final" else q.round_no
        pick = [r for r in rows if r["status"] in ("queued", "running") and r.get("round_no") == want][:1]
    if not pick or pick[0]["status"] not in ("queued", "running"):
        return
    supabase.update("test_runs", {"id": f"eq.{pick[0]['id']}"}, {"status": "passed" if q.verdict == "pass" else "failed",
                                                                 "finished_at": datetime.now(timezone.utc).isoformat()})


@router.post("/reviews")
def add_review(q: Review, who: dict = auth.robot_only("review-bot")):
    c = campaign(q.campaign_id)
    if q.scope in ("round", "recheck", "ui") and not q.round_no and q.scope != "ui":
        raise HTTPException(400, "라운드 검토에는 round_no가 필요합니다.")
    actions.record(who, "review.add", f"{c['name']} {q.scope} r{q.round_no or '-'}", {"verdict": q.verdict, "sheets": len(q.sheets)})
    [rev] = supabase.insert("test_reviews", {
        "campaign_id": c["id"], "round_no": q.round_no, "reviewer": f"review-bot:{q.model}", "scope": q.scope, "prompt_hash": q.prompt_hash,
        "verdict": q.verdict, "summary": q.summary, "findings": q.findings, "gh_run_id": q.gh_run_id})
    if q.sheets:
        supabase.insert("review_sheets", [s.model_dump() | {"review_id": rev["id"]} for s in q.sheets])
    if q.scope in ("round", "recheck") and q.round_no:
        # 이 라운드의 모든 검토표를 모아 칸을 다시 계산
        revs = supabase.select("test_reviews", {"select": "id", "campaign_id": f"eq.{c['id']}", "round_no": f"eq.{q.round_no}", "order": "id.asc", "limit": "50"})
        ids = ",".join(str(r["id"]) for r in revs)
        rows = supabase.select("review_sheets", {"select": "*", "review_id": f"in.({ids})", "order": "id.asc", "limit": "10000"})
        cells = _from_sheets(rows)
        if cells:
            supabase.upsert("check_results", [{"campaign_id": c["id"], "round_no": q.round_no, "item_id": i, "result": r, "source": "review"}
                                              for i, r in cells.items()], "campaign_id,round_no,item_id,source")
    if q.scope == "final":
        supabase.update("test_campaigns", {"id": f"eq.{c['id']}"}, {"verdict": "complete" if q.verdict == "pass" else "incomplete"})
    if q.scope != "recheck":
        _finish_review_run(c["id"], q)
    weak = sum(1 for s in q.sheets if s.answer == "yes" and not (s.quote_input or s.quote_output))
    return {"id": rev["id"], "no_evidence": weak}


@router.get("/reviews")
def reviews(campaign: str, who: dict = auth.member):
    campaign_ = campaign_id(campaign)
    rows = supabase.select("test_reviews", {"select": "*", "campaign_id": f"eq.{campaign_}", "order": "id.desc", "limit": "200"})
    ids = ",".join(str(r["id"]) for r in rows)
    sheets = supabase.select("review_sheets", {"select": "review_id,answer,severity,quote_input,quote_output", "review_id": f"in.({ids})", "limit": "10000"}) if ids else []
    for r in rows:
        mine = [s for s in sheets if s["review_id"] == r["id"]]
        f = r.get("findings") or []
        r["counts"] = {"critical": sum(x.get("severity") == "critical" for x in f), "warn": sum(x.get("severity") == "warn" for x in f),
                       "note": sum(x.get("severity") == "note" for x in f), "hold": sum(s["answer"] == "hold" for s in mine),
                       "sheets": len(mine), "no_evidence": sum(s["answer"] == "yes" and not (s.get("quote_input") or s.get("quote_output")) for s in mine)}
    return {"rows": rows}


def campaign_id(v: str) -> str:
    return campaign(v)["id"]


@router.get("/reviews/{review_id}/sheet")
def sheet(review_id: int, who: dict = auth.member):
    rows = supabase.select("review_sheets", {"select": "*", "review_id": f"eq.{review_id}", "order": "id.asc", "limit": "5000"})
    for r in rows:
        r["no_evidence"] = r["answer"] == "yes" and not (r.get("quote_input") or r.get("quote_output"))
    return {"rows": rows}


# ── 보정: 사람 판정과 Claude 판정 맞춰 보기 ──────────────────────────────────
def _samples(cid: str) -> list[dict]:
    """1라운드 시험 중 트랙마다 2개, 실패 우선, 모자라면 다른 시험으로 CALIB_N개까지."""
    runs = supabase.select("test_runs", {"select": "id", "campaign_id": f"eq.{cid}", "round_no": "eq.1", "limit": "20"})
    if not runs:
        return []
    cases = supabase.select("test_cases", {"select": "id,name,status,message,detail", "run_id": f"in.({','.join(r['id'] for r in runs)})",
                                           "order": "id.asc", "limit": "5000"})
    items = checkdata.ensure_items()
    track_of = {}
    for it in items:
        for n in it["case_names"]:
            track_of.setdefault(n, (it["track"], []))[1].append(it["id"])
    cases = [c for c in cases if c["name"] in track_of and c["status"] != "unimpl"]
    cases.sort(key=lambda c: (c["status"] not in ("failed", "error"), c["id"]))
    picked, per_track = [], {}
    for c in cases:
        t = track_of[c["name"]][0]
        if per_track.get(t, 0) < 2 and len(picked) < CALIB_N:
            per_track[t] = per_track.get(t, 0) + 1
            picked.append(c)
    for c in cases:
        if len(picked) >= CALIB_N:
            break
        if c not in picked:
            picked.append(c)
    picked.sort(key=lambda c: (int(track_of[c["name"]][0][1:]), c["name"]))
    return [c | {"track": track_of[c["name"]][0], "items": track_of[c["name"]][1]} for c in picked]


def _claude_verdict(case_name: str, sheets: list[dict]) -> str:
    mine = [s for s in sheets if s["case_name"] == case_name]
    if any(s["answer"] == "no" and s.get("severity") == "critical" for s in mine):
        return "critical"
    if any(s["answer"] == "no" for s in mine):
        return "fail"
    if any(s["answer"] == "hold" for s in mine) or not mine:
        return "hold"
    return "pass"


def _round1_sheets(cid: str) -> list[dict]:
    revs = supabase.select("test_reviews", {"select": "id", "campaign_id": f"eq.{cid}", "round_no": "eq.1", "limit": "50"})
    if not revs:
        return []
    return supabase.select("review_sheets", {"select": "*", "review_id": f"in.({','.join(str(r['id']) for r in revs)})", "order": "id.asc", "limit": "10000"})


def _clip(v) -> str | None:
    return None if v is None else str(v)[:200]


@router.get("/calibration/{cid}")
def calibration(cid: str, who: dict = auth.writer):
    c = campaign(cid)
    samples = _samples(c["id"])
    mine = {r["case_name"]: r for r in supabase.select("calibrations", {"select": "*", "campaign_id": f"eq.{c['id']}", "human_id": f"eq.{who.get('id')}", "limit": "100"})}
    sheets = _round1_sheets(c["id"])
    complete = bool(samples) and len(mine) >= len(samples) and all(s["name"] in mine for s in samples)
    rows = []
    for s in samples:
        m = mine.get(s["name"])
        qs = next((x for x in sheets if x["case_name"] == s["name"] and (x.get("quote_input") or x.get("quote_output"))), {})
        d = s.get("detail") or {}
        row = {"case_name": s["name"], "track": s["track"], "items": s["items"], "status": s["status"], "message": _clip(s.get("message")),
               "input": _clip(qs.get("quote_input") or d.get("input")), "output": _clip(qs.get("quote_output") or d.get("output")),
               "mine": m["human_verdict"] if m else None, "note": m.get("note") if m else None}
        if complete:  # 다 넣은 뒤에만 Claude 판정을 줌 (AW-05)
            row["claude"] = m.get("claude_verdict") or _claude_verdict(s["name"], sheets)
        rows.append(row)
    out = {"campaign": {"id": c["id"], "name": c["name"]}, "total": len(samples), "done": len(mine), "complete": complete, "need": AGREE_NEED, "rows": rows}
    if complete:
        agree = sum(1 for r in rows if r["claude"] == r["mine"])
        out["agree"] = agree
        out["passed"] = agree >= AGREE_NEED and len(samples) >= CALIB_N
    return out


class Judge(BaseModel):
    case_name: str = Field(max_length=200)
    verdict: str = Field(pattern="^(pass|fail|critical)$")
    note: str = Field(default="", max_length=300)


@router.post("/calibration/{cid}")
def judge(cid: str, q: Judge, who: dict = auth.writer):
    c = campaign(cid)
    samples = _samples(c["id"])
    if q.case_name not in {s["name"] for s in samples}:
        raise HTTPException(400, "보정에 쓰는 시험이 아닙니다.")
    if not who.get("id"):
        raise HTTPException(400, "사람 이름으로만 판정을 남길 수 있습니다.")
    actions.record(who, "calib.judge", q.case_name, {"campaign": c["name"]})
    supabase.upsert("calibrations", {"campaign_id": c["id"], "case_name": q.case_name, "human_id": who["id"], "human_verdict": q.verdict,
                                     "note": q.note or None}, "campaign_id,case_name,human_id")
    mine = supabase.select("calibrations", {"select": "case_name", "campaign_id": f"eq.{c['id']}", "human_id": f"eq.{who['id']}", "limit": "100"})
    if {m["case_name"] for m in mine} >= {s["name"] for s in samples}:  # 다 넣음 → 이제 Claude 판정을 채움
        sheets = _round1_sheets(c["id"])
        for s in samples:
            supabase.update("calibrations", {"campaign_id": f"eq.{c['id']}", "case_name": f"eq.{s['name']}", "human_id": f"eq.{who['id']}"},
                            {"claude_verdict": _claude_verdict(s["name"], sheets)})
    return calibration(c["id"], who)


# ── 승인 ──────────────────────────────────────────────────────────────────
def _conditions(c: dict) -> dict:
    m = checkdata.campaign_matrix(c)
    final = supabase.select("test_reviews", {"select": "id,verdict,summary,created_at", "campaign_id": f"eq.{c['id']}", "scope": "eq.final", "order": "id.desc", "limit": "1"})
    cal = supabase.select("calibrations", {"select": "human_id,human_verdict,claude_verdict", "campaign_id": f"eq.{c['id']}", "limit": "1000"})
    by_human: dict[str, list] = {}
    for r in cal:
        by_human.setdefault(str(r["human_id"]), []).append(r)
    best = max((sum(1 for r in rs if r.get("claude_verdict") and r["claude_verdict"] == r["human_verdict"]) for rs in by_human.values()
                if len(rs) >= CALIB_N and all(r.get("claude_verdict") for r in rs)), default=None)
    return {
        "rounds": {"ok": m["rounds_done"] >= c["rounds_planned"], "text": f"{m['rounds_done']}/{c['rounds_planned']} 라운드 끝남"},
        "final_review": {"ok": bool(final), "text": "종합 검토 있음" if final else "종합 검토 없음"},
        "calibration": {"ok": best is not None and best >= AGREE_NEED, "text": f"보정 일치 {best}/{CALIB_N}" if best is not None else "보정을 아직 끝내지 않음"},
        "_matrix": m, "_final": final[0] if final else None}


@router.get("/checks/{cid}/approval")
def approval(cid: str, who: dict = auth.member):
    c = campaign(cid)
    cond = _conditions(c)
    m, final = cond.pop("_matrix"), cond.pop("_final")
    unmet = [{"id": i["id"], "title": i["title"], "track": t["track"]} for t in m["tracks"] for i in t["items"] if i["state"] == "fail"]
    unimpl = [{"id": i["id"], "title": i["title"]} for t in m["tracks"] for i in t["items"] if i["state"] == "unimpl"]
    return {"campaign": {k: c.get(k) for k in ("id", "name", "status", "verdict", "approved_at", "approved_by", "note")},
            "conditions": cond, "ready": all(v["ok"] for v in cond.values()), "final": final,
            "tracks": [{"track": t["track"], "name": t["name"], "must_met": t["must_met"], "must_total": t["must_total"]} for t in m["tracks"]],
            "unmet": unmet, "unimpl": unimpl, "can_decide": who.get("role") == "owner"}


class Decision(BaseModel):
    action: str = Field(pattern="^(confirm|redo)$")
    reason: str = Field(default="", max_length=300)


@router.post("/checks/{cid}/approve")
def approve(cid: str, q: Decision, who: dict = auth.owner):
    c = campaign(cid)
    if c.get("approved_at"):
        raise HTTPException(409, "이미 확정한 점검입니다. 새 점검으로 다시 합니다.")
    if q.action == "redo":
        if not q.reason.strip():
            raise HTTPException(400, "다시 점검하는 사유를 적어 주세요.")
        actions.record(who, "check.redo", c["name"], {"reason": q.reason[:200]})
        supabase.update("test_campaigns", {"id": f"eq.{cid}"}, {"status": "stopped", "verdict": "incomplete", "note": f"다시 점검: {q.reason}"[:500]})
        return {"ok": True, "verdict": "incomplete"}
    cond = _conditions(c)
    bad = [v["text"] for k, v in cond.items() if not k.startswith("_") and not v["ok"]]
    if bad:
        raise HTTPException(409, "확정 조건이 모자랍니다: " + ", ".join(bad))
    actions.record(who, "check.approve", c["name"], {})
    now = datetime.now(timezone.utc).isoformat()
    supabase.update("test_campaigns", {"id": f"eq.{cid}"}, {"status": "done", "verdict": "complete", "approved_by": who.get("id"), "approved_at": now,
                                                          "finished_at": c.get("finished_at") or now})
    return {"ok": True, "verdict": "complete", "approved_at": now}


# ── UI 평가 ───────────────────────────────────────────────────────────────
class UiRow(BaseModel):
    campaign_id: str
    round_no: int = Field(ge=0, le=20)
    web: str = Field(pattern="^(web|optical)$")
    screen: str = Field(max_length=40)
    viewport: int
    role: str = Field(pattern="^(user|designer)$")
    scores: dict = Field(default_factory=dict)
    task_result: str | None = Field(default=None, pattern="^(pass|helped|fail|na)$")
    findings: list[dict] = Field(default_factory=list, max_length=50)
    shot_ref: str | None = Field(default=None, max_length=300)
    reviewer: str = Field(default="", max_length=100)


@router.post("/ui-reviews")
def add_ui(rows: list[UiRow], who: dict = auth.writer_or("review-bot")):
    if not rows or len(rows) > 200:
        raise HTTPException(400, "한 번에 1~200줄을 보냅니다.")
    out = []
    for r in rows:
        if r.viewport not in (1280, 768, 375):
            raise HTTPException(400, "화면 크기는 1280·768·375입니다.")
        if any(not isinstance(v, int) or not 1 <= v <= 5 for v in r.scores.values()):
            raise HTTPException(400, "점수는 1~5 정수입니다.")
        campaign(r.campaign_id)
        out.append(r.model_dump() | {"low_items": sorted(k for k, v in r.scores.items() if v <= 2),
                                     "reviewer": r.reviewer or (who.get("email") or "")[:100]})
    actions.record(who, "ui.add", "", {"rows": len(out)})
    supabase.insert("ui_reviews", out)
    return {"added": len(out)}


@router.get("/ui-reviews")
def ui_reviews(campaign: str, web: str = Query("web", pattern="^(web|optical)$"), who: dict = auth.member):
    rows = supabase.select("ui_reviews", {"select": "*", "campaign_id": f"eq.{campaign_id(campaign)}", "web": f"eq.{web}", "order": "at.asc", "limit": "5000"})
    return {"rows": rows}


# ── AI 실행 단계 (agent_runs·agent_steps: v7 9절 표. 칸 이름은 운영 DB 칸 목록으로 확인, 2026-12-16) ──
# agent_runs.state(진행 상태 원문)는 읽지 않습니다. 단계는 요약만 남기므로 원문이 없습니다.
@router.get("/agent/runs")
def agent_runs(who: dict = auth.member, limit: int = Query(50, ge=1, le=200)):
    try:
        rows = supabase.select("agent_runs", {"select": "id,user_id,actor_role,agent,graph,subject,suggested_by,status,waiting_for,started_at,updated_at",
                                              "order": "started_at.desc", "limit": str(limit)})
    except HTTPException as e:
        if "(404)" in str(e.detail):  # 표가 없을 때만 "없음". 칸 이름 오류 같은 다른 문제는 화면에 이유를 보임
            return {"missing": True, "rows": []}
        raise
    for r in rows:
        r["user"] = str(r.pop("user_id", "") or "")[:8]
    return {"missing": False, "rows": rows}


@router.get("/agent/runs/{run_id}/steps")
def agent_steps(run_id: str, who: dict = auth.member):
    if not config.UUID.fullmatch(run_id.lower()):
        raise HTTPException(400, "id 형식이 아닙니다.")
    return {"rows": supabase.select("agent_steps", {"select": "n,actor_role,kind,agent,tool,input_summary,output_summary,ms,model,tokens_in,tokens_out,human_action,ok,error,at",
                                                    "run_id": f"eq.{run_id}", "order": "n.asc", "limit": "500"})}
