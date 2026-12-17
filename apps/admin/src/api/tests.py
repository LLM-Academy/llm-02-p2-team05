"""테스트 실행 메뉴: e2e·AI 하네스를 GitHub Actions에서 돌리고 결과를 봅니다.

흐름: 관리자가 실행 → test_runs에 한 줄(queued) → workflow_dispatch(run_id, target) →
Actions가 끝나면 /api/tests/report로 결과를 보냄(TEST_REPORT_TOKEN) → 화면이 목록·상세를 읽음.
실패 스크린샷은 Supabase에 올리지 않고 그 Actions 실행의 artifact에 둡니다 (실행 상세에 링크).
"""

import re
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from src import actions, auth, checkdata, config, github, supabase

router = APIRouter(prefix="/api/tests")


SAFE_PATH = re.compile(r"[A-Za-z0-9/_.\-]{0,100}")  # 워크플로에 넘기는 값이라 글자를 좁게 받습니다


def _host_ok(host: str) -> bool:
    """E2E_HOSTS의 값이 .으로 시작하면 그 끝으로 끝나는 주소, 아니면 그 주소(와 하위 주소)."""
    for h in config.e2e_hosts():
        if (h.startswith(".") and host.endswith(h)) or host == h or host.endswith("." + h):
            return True
    return False


def _target_ok(kind: str, url: str) -> str:
    """시험할 주소. https만. e2e는 E2E_HOSTS(기본 *.vercel.app)에 맞는 주소, 하네스는 그것과 AI 서버 주소."""
    u = urlparse(url.strip())
    if u.scheme != "https" or not u.hostname or u.username or u.password or u.port:
        raise HTTPException(400, "https 주소만 시험할 수 있습니다.")
    if u.query or u.fragment or u.params or not SAFE_PATH.fullmatch(u.path):
        raise HTTPException(400, "주소에는 영문·숫자와 / _ - . 만 쓸 수 있습니다 (? # 없이).")
    host = u.hostname.lower()
    if not (_host_ok(host) or (kind == "harness" and host == urlparse(config.ai_server()).hostname)):
        raise HTTPException(400, f"시험할 수 없는 주소입니다: {host}. 관리자 앱의 E2E_HOSTS에 넣어야 합니다.")
    return f"https://{host}{u.path.rstrip('/')}"


KINDS = "e2e|e2e_optical|harness|review"
ONLY = re.compile(r"T([1-9]|1[0-9]|20)(,T([1-9]|1[0-9]|20))*")  # 트랙만 돌릴 때 (예: T1,T5). 워크플로에 넘기므로 글자를 좁게 받습니다


class Run(BaseModel):
    kind: str = Field(pattern=f"^({KINDS})$")
    target: str = Field(default="", max_length=200)
    note: str = Field(default="", max_length=500)
    only: str = Field(default="", max_length=60)             # 이 트랙만 (비우면 전부)
    campaign_id: str | None = None                            # 점검에 딸린 실행이면
    round_no: int | None = Field(default=None, ge=1, le=20)
    review_of: str | None = None                              # 검토 작업: 검토할 실행 id
    scope: str | None = Field(default=None, pattern="^(round|final|ui)$")  # 검토 작업만: round(기본)|final(10라운드 뒤 종합)|ui


def start_run(who: dict, q: Run) -> dict:
    """실행 한 줄을 만들고 GitHub Actions를 부릅니다. 부르지 못하면 그 줄을 error로 남기고 오류를 올립니다."""
    if q.only and not ONLY.fullmatch(q.only):
        raise HTTPException(400, "트랙은 T1,T5 처럼 적어 주세요.")
    for v in (q.campaign_id, q.review_of):
        if v and not config.UUID.fullmatch(v.lower()):
            raise HTTPException(400, "id 형식이 아닙니다.")
    if q.scope and q.kind != "review":
        raise HTTPException(400, "scope는 검토 작업(kind=review)에서만 쓸 수 있습니다.")
    if q.kind == "review" and q.scope == "final":
        # 종합 검토: 점검 전체를 보므로 검토할 실행·라운드가 없고 점검 id만 필요합니다
        if not q.campaign_id:
            raise HTTPException(400, "종합 검토에는 campaign_id가 필요합니다.")
        target = "campaign:" + q.campaign_id
        q = q.model_copy(update={"round_no": None})
    elif q.kind == "review":
        if not q.review_of:
            raise HTTPException(400, "검토할 실행을 골라야 합니다.")
        base = supabase.select("test_runs", {"select": "target", "id": f"eq.{q.review_of}"})
        if not base:
            raise HTTPException(404, "검토할 실행이 없습니다.")
        target = base[0]["target"]
    else:
        target = _target_ok("harness" if q.kind == "harness" else "e2e", q.target)
    actions.record(who, f"test.{q.kind}", target, {"only": q.only, "campaign": q.campaign_id, "round": q.round_no})
    row = {"kind": q.kind, "target": target, "requested_by": who.get("id"), "requested_email": (who.get("email") or "")[:200],
           "note": q.note, "only_tracks": q.only or None, "campaign_id": q.campaign_id, "round_no": q.round_no}
    [row] = supabase.insert("test_runs", row)
    inputs = {"run_id": row["id"], "target": target} | ({"only": q.only} if q.only else {}) | ({"review_of": q.review_of} if q.review_of else {}) \
        | ({"scope": q.scope} if q.scope else {}) | ({"campaign_id": q.campaign_id} if q.scope == "final" else {})
    try:
        github.dispatch(config.WORKFLOWS[q.kind], inputs)
    except HTTPException as e:
        supabase.update("test_runs", {"id": f"eq.{row['id']}"}, {"status": "error", "note": str(e.detail)[:500],
                                                                  "finished_at": datetime.now(timezone.utc).isoformat()})
        raise
    return {"id": row["id"], "status": "queued"}


@router.post("/run")
def run(q: Run, who: dict = auth.writer_or("n8n")):
    return start_run(who, q)


@router.get("/runs", dependencies=[auth.member_or("n8n")])
def runs(kind: str = Query("", pattern=f"^(|{KINDS})$"), campaign: str = "", limit: int = Query(30, ge=1, le=100)):
    params = {"select": "*", "order": "started_at.desc", "limit": str(limit)}
    if kind:
        params["kind"] = f"eq.{kind}"
    if campaign:
        if not config.UUID.fullmatch(campaign.lower()):
            raise HTTPException(400, "id 형식이 아닙니다.")
        params["campaign_id"] = f"eq.{campaign}"
    rows = supabase.select("test_runs", params)
    gh = {}
    for k in ([kind] if kind else list(config.WORKFLOWS)):
        for r in github.runs(config.WORKFLOWS[k], 20):
            gh[r["id"]] = r
    for r in rows:
        r["actions"] = gh.get(r.get("gh_run_id"))
    return {"rows": rows, "repo": github.repo()}


@router.get("/runs/{run_id}", dependencies=[auth.member_or("n8n", "review-bot")])
def detail(run_id: str):
    if not config.UUID.fullmatch(run_id.lower()):
        raise HTTPException(400, "실행 id 형식이 아닙니다.")
    rows = supabase.select("test_runs", {"select": "*", "id": f"eq.{run_id}"})
    if not rows:
        raise HTTPException(404, "없는 실행입니다.")
    cases = supabase.select("test_cases", {"select": "*", "run_id": f"eq.{run_id}", "order": "id.asc"})
    run_ = rows[0]
    run_["actions_url"] = f"https://github.com/{github.repo()}/actions/runs/{run_['gh_run_id']}" if run_.get("gh_run_id") else None
    return {"run": run_, "cases": cases}


@router.get("/compare", dependencies=[auth.member])
def compare(a: str, b: str):
    """하네스 두 번의 결과를 항목별로 나란히 (지시문을 고치기 전·후)."""
    left, right = detail(a), detail(b)
    names = list(dict.fromkeys([c["name"] for c in left["cases"]] + [c["name"] for c in right["cases"]]))
    la = {c["name"]: c for c in left["cases"]}
    rb = {c["name"]: c for c in right["cases"]}
    rows = []
    for n in names:
        x, y = la.get(n), rb.get(n)
        sx, sy = (x or {}).get("score"), (y or {}).get("score")
        rows.append({"name": n, "a": (x or {}).get("status"), "b": (y or {}).get("status"), "a_score": sx, "b_score": sy,
                     "diff": round(float(sy) - float(sx), 3) if sx is not None and sy is not None else None})
    return {"a": left["run"], "b": right["run"], "rows": rows}


# GitHub Actions가 결과를 보냄
class Case(BaseModel):
    name: str = Field(max_length=200)
    status: str = Field(pattern="^(passed|failed|skipped|error|unimpl)$")
    ms: int | None = Field(default=None, ge=0)
    message: str = Field(default="", max_length=2000)
    score: float | None = Field(default=None, ge=0, le=1)
    detail: dict = Field(default_factory=dict)


class Report(BaseModel):
    run_id: str
    status: str = Field(pattern="^(running|passed|failed|error)$")
    gh_run_id: int | None = None
    commit_sha: str = Field(default="", max_length=40)
    cases: list[Case] = Field(default_factory=list, max_length=500)


@router.post("/report")
def report(q: Report, who: dict = Depends(auth.reporter)):
    if not config.UUID.fullmatch(q.run_id.lower()):
        raise HTTPException(400, "실행 id 형식이 아닙니다.")
    found = supabase.select("test_runs", {"select": "id,campaign_id,round_no", "id": f"eq.{q.run_id}"})
    if not found:
        raise HTTPException(404, "없는 실행입니다.")
    values = {"status": q.status, "gh_run_id": q.gh_run_id, "commit_sha": q.commit_sha or None}
    if q.status != "running":
        values |= {"finished_at": datetime.now(timezone.utc).isoformat(),
                   "passed": sum(c.status == "passed" for c in q.cases), "failed": sum(c.status in ("failed", "error") for c in q.cases)}  # unimpl은 실패로 세지 않음
        supabase.delete("test_cases", {"run_id": f"eq.{q.run_id}"})
        if q.cases:
            supabase.insert("test_cases", [c.model_dump() | {"run_id": q.run_id} for c in q.cases])
    supabase.update("test_runs", {"id": f"eq.{q.run_id}"}, values)
    if q.status != "running" and found[0].get("campaign_id") and found[0].get("round_no"):
        checkdata.ingest(found[0]["campaign_id"], found[0]["round_no"])  # 점검 표 칸을 채움
    return {"ok": True}


@router.get("/otp")
def otp(email: str, who: dict = auth.robot_only("n8n")):
    """시험 안경원·브랜드 계정의 일회용 인증번호 (n8n 전용, 시험 도메인만). 번호는 응답에만 있고 저장하지 않습니다."""
    email = email.strip().lower()
    if not email.endswith("@" + config.test_domain()):
        raise HTTPException(400, f"시험 도메인(@{config.test_domain()}) 계정만 받을 수 있습니다.")
    actions.record(who, "test.otp", email, {})
    g = supabase.generate_link("magiclink", email)
    return {"email": email, "otp": g.get("email_otp")}


class Expire(BaseModel):
    older_than_min: int = Field(default=90, ge=5, le=1440)    # 이 시간(분)보다 오래 queued·running인 줄
    campaign_id: str | None = None                            # 주면 그 점검의 줄만


@router.post("/expire")
def expire(q: Expire, who: dict = auth.robot_only("n8n")):
    """시간이 지나도 끝나지 않은 실행(queued·running)을 error로 바꿉니다 (n8n 전용). 이미 끝난 줄은 건드리지 않습니다."""
    if q.campaign_id and not config.UUID.fullmatch(q.campaign_id.lower()):
        raise HTTPException(400, "id 형식이 아닙니다.")
    cutoff = (datetime.now(timezone.utc) - timedelta(minutes=q.older_than_min)).isoformat()
    params = {"select": "id", "status": "in.(queued,running)", "started_at": f"lt.{cutoff}", "limit": "500"}
    if q.campaign_id:
        params["campaign_id"] = f"eq.{q.campaign_id}"
    ids = [r["id"] for r in supabase.select("test_runs", params)]
    actions.record(who, "test.expire", q.campaign_id or "all", {"older_than_min": q.older_than_min, "count": len(ids)})
    for i in ids:
        supabase.update("test_runs", {"id": f"eq.{i}", "status": "in.(queued,running)"},
                        {"status": "error", "note": f"시간 초과 ({q.older_than_min}분)", "finished_at": datetime.now(timezone.utc).isoformat()})
    return {"expired": len(ids), "ids": ids}
