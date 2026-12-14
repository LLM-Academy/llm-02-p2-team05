"""GitHub Actions 실행과 실행 목록. GITHUB_TOKEN은 이 저장소의 Actions 실행(actions:write)만 되는 토큰을 씁니다."""

import httpx
from fastapi import HTTPException

from src import config

API = "https://api.github.com"


def repo() -> str:
    return config.env("GITHUB_REPO", "LLM-Academy/llm-02-p2-team05")


def _headers() -> dict:
    token = config.env("GITHUB_TOKEN")
    if not token:
        raise HTTPException(503, "관리자 앱에 GITHUB_TOKEN이 없어 테스트를 실행할 수 없습니다.")
    return {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"}


def dispatch(workflow: str, inputs: dict) -> None:
    """workflow_dispatch로 실행합니다. 워크플로 파일이 GITHUB_WORKFLOW_REF(기본 dev) 브랜치에 있어야 합니다."""
    ref = config.env("GITHUB_WORKFLOW_REF", "dev")
    try:
        r = httpx.post(f"{API}/repos/{repo()}/actions/workflows/{workflow}/dispatches", headers=_headers(),
                       json={"ref": ref, "inputs": inputs}, timeout=20)
    except httpx.HTTPError:
        raise HTTPException(503, "GitHub에 연결하지 못했습니다.") from None
    if r.status_code != 204:
        raise HTTPException(502, f"GitHub가 {workflow} 실행을 받지 않았습니다 ({r.status_code}). 워크플로 파일과 토큰 권한을 확인하세요.")


def runs(workflow: str, n: int = 10) -> list[dict]:
    """최근 실행. 읽지 못하면 빈 목록 (화면이 멈추지 않게)."""
    try:
        r = httpx.get(f"{API}/repos/{repo()}/actions/workflows/{workflow}/runs", headers=_headers(), params={"per_page": n}, timeout=20)
    except (httpx.HTTPError, HTTPException):
        return []
    if r.status_code != 200:
        return []
    return [{"id": x["id"], "status": x.get("conclusion") or x.get("status"), "ref": (x.get("head_sha") or "")[:7],
             "branch": x.get("head_branch"), "url": x.get("html_url"), "started_at": x.get("run_started_at") or x.get("created_at"),
             "finished_at": x.get("updated_at"), "event": x.get("event")} for x in r.json().get("workflow_runs", [])]
