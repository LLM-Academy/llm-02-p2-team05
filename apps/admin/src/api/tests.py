"""테스트 실행 메뉴: e2e·AI 하네스를 GitHub Actions에서 돌리고 결과를 봅니다.

흐름: 관리자가 실행 → test_runs에 한 줄(queued) → workflow_dispatch(run_id, target) →
Actions가 끝나면 /api/tests/report로 결과를 보냄(TEST_REPORT_TOKEN) → 화면이 목록·상세를 읽음.
실패 스크린샷은 Supabase에 올리지 않고 그 Actions 실행의 artifact에 둡니다 (실행 상세에 링크).
"""

import re
from datetime import datetime, timezone
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from src import actions, auth, config, github, supabase

router = APIRouter(prefix="/api/tests")
admin = Depends(auth.admin)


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


class Run(BaseModel):
    kind: str = Field(pattern="^(e2e|harness)$")
    target: str = Field(max_length=200)
    note: str = Field(default="", max_length=500)


@router.post("/run")
def run(q: Run, who: dict = admin):
    target = _target_ok(q.kind, q.target)
    actions.record(who, f"test.{q.kind}", target, {})
    [row] = supabase.insert("test_runs", {"kind": q.kind, "target": target, "requested_by": who.get("id"),
                                          "requested_email": (who.get("email") or "")[:200], "note": q.note})
    try:
        github.dispatch(config.WORKFLOWS[q.kind], {"run_id": row["id"], "target": target})
    except HTTPException as e:
        supabase.update("test_runs", {"id": f"eq.{row['id']}"}, {"status": "error", "note": str(e.detail)[:500],
                                                                  "finished_at": datetime.now(timezone.utc).isoformat()})
        raise
    return {"id": row["id"], "status": "queued"}


@router.get("/runs", dependencies=[admin])
def runs(kind: str = Query("", pattern="^(|e2e|harness)$"), limit: int = Query(30, ge=1, le=100)):
    params = {"select": "*", "order": "started_at.desc", "limit": str(limit)}
    if kind:
        params["kind"] = f"eq.{kind}"
    rows = supabase.select("test_runs", params)
    gh = {}
    for k in ([kind] if kind else list(config.WORKFLOWS)):
        for r in github.runs(config.WORKFLOWS[k], 20):
            gh[r["id"]] = r
    for r in rows:
        r["actions"] = gh.get(r.get("gh_run_id"))
    return {"rows": rows, "repo": github.repo()}


@router.get("/runs/{run_id}", dependencies=[admin])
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


@router.get("/compare", dependencies=[admin])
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
    status: str = Field(pattern="^(passed|failed|skipped|error)$")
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


@router.post("/report", dependencies=[Depends(auth.reporter)])
def report(q: Report):
    if not config.UUID.fullmatch(q.run_id.lower()):
        raise HTTPException(400, "실행 id 형식이 아닙니다.")
    if not supabase.select("test_runs", {"select": "id", "id": f"eq.{q.run_id}"}):
        raise HTTPException(404, "없는 실행입니다.")
    values = {"status": q.status, "gh_run_id": q.gh_run_id, "commit_sha": q.commit_sha or None}
    if q.status != "running":
        values |= {"finished_at": datetime.now(timezone.utc).isoformat(),
                   "passed": sum(c.status == "passed" for c in q.cases), "failed": sum(c.status in ("failed", "error") for c in q.cases)}
        supabase.delete("test_cases", {"run_id": f"eq.{q.run_id}"})
        if q.cases:
            supabase.insert("test_cases", [c.model_dump() | {"run_id": q.run_id} for c in q.cases])
    supabase.update("test_runs", {"id": f"eq.{q.run_id}"}, values)
    return {"ok": True}
