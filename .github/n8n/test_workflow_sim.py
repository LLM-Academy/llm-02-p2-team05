"""n8n 워크플로 JSON 시험: 구조 검사 + 가짜 관리자 API로 시뮬레이터(simulate_workflow.mjs)를 돌려 10라운드·막힘 처리를 확인.
실행: python -m pytest .github/n8n -q   (Node가 없으면 시뮬레이션 시험은 건너뜀. 진짜 n8n 실행은 아님)
"""
import json
import os
import shutil
import socket
import subprocess
import sys
import time
from pathlib import Path

import pytest

HERE = Path(__file__).parent
WF = HERE / "eyeon_check_rounds_v1.json"
NODE = shutil.which("node")


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture
def fake(request):
    port = _free_port()
    env = os.environ | {"FAKE_FAIL_ROUNDS": getattr(request, "param", "")}
    p = subprocess.Popen([sys.executable, str(HERE / "fake_admin_api.py"), str(port)], env=env)
    for _ in range(50):
        try:
            socket.create_connection(("127.0.0.1", port), 0.2).close()
            break
        except OSError:
            time.sleep(0.1)
    yield port
    p.terminate()


def _simulate(port: int, rounds: int = 10) -> dict:
    cmd = [NODE, str(HERE / "simulate_workflow.mjs"), str(WF), "--wait-seconds=0.02", f"--default=admin_url=http://127.0.0.1:{port}",
           "--default=web=https://w.vercel.app", "--default=optical=https://o.vercel.app", "--default=ai=https://a.vercel.app", f"--set=rounds={rounds}"]
    out = subprocess.run(cmd, env=os.environ | {"USE_WEBHOOK": "1"}, capture_output=True, text=True, encoding="utf-8", timeout=120)
    assert out.returncode == 0, out.stderr
    return json.loads(out.stdout)["summary"]


def _state(port: int) -> dict:
    import urllib.request
    return json.load(urllib.request.urlopen(f"http://127.0.0.1:{port}/fake/state"))


def test_workflow_structure_and_no_secret():
    wf = json.loads(WF.read_text(encoding="utf-8"))
    names = {n["name"] for n in wf["nodes"]}
    assert len(names) == len(wf["nodes"])
    for src, c in wf["connections"].items():
        assert src in names
        for outs in c["main"]:
            for t in outs:
                assert t["node"] in names, f"{src} → {t['node']}"
    # 열쇠는 Credential 이름만. 워크플로 파일 안에 값이 없어야 함
    creds = {json.dumps(n["credentials"], ensure_ascii=False) for n in wf["nodes"] if "credentials" in n}
    assert all("CHECK_ROBOT_TOKEN" in c for c in creds)
    text = WF.read_text(encoding="utf-8")
    assert "X-Robot-Token" not in text and "ghp_" not in text and "sk-" not in text
    # 부르는 경로는 허용된 것뿐 (done_criteria_v2 6-4): /api/data, /api/tests/otp 같은 것은 없음
    # 웹훅 본문(누구나 보낼 수 있음)으로 열쇠가 가는 주소를 바꿀 수 없어야 함
    assert not any(k in text for k in ("body?.admin_url", "body?.web", "body?.optical", "body?.ai"))
    for bad in ("/api/data", "/api/tests/otp", "/api/reviews", "/api/team", "/api/ai"):
        assert bad not in text


@pytest.mark.skipif(not NODE, reason="node 없음")
def test_ten_rounds_run_without_a_person(fake):
    s = _simulate(fake)
    assert s["status"] == "done" and len(s["lines"]) == 11 and all("통과" in x for x in s["lines"][:10])
    st = _state(fake)
    assert [r["scope"] for r in st["reviews"]].count("round") == 10      # 라운드마다 검토 작업 1번
    assert [r["scope"] for r in st["reviews"]].count("final") == 1       # 10라운드 뒤 종합 검토 1번 (scope=final, campaign_id)
    assert st["reviews"][-1]["scope"] == "final" and st["reviews"][-1]["of"] is None
    assert len(st["runs"]) == 41                          # 라운드마다 3 + 검토 1, 종합 1
    assert st["expire"] == []                             # 제때 끝났으면 expire를 부르지 않음
    assert s["lines"][-1] == "종합 검토: passed"
    assert [c["status"] for c in st["campaigns"].values()] == ["done"]


@pytest.mark.skipif(not NODE, reason="node 없음")
@pytest.mark.parametrize("fake", ["2,3"], indirect=True)
def test_two_blocked_rounds_do_not_stop(fake):
    s = _simulate(fake)
    assert s["status"] == "done" and len(s["lines"]) == 11     # 라운드 10 + 종합 검토
    assert [("막힘" in x) for x in s["lines"]][:4] == [False, True, True, False]


@pytest.mark.skipif(not NODE, reason="node 없음")
@pytest.mark.parametrize("fake", ["2,3,4"], indirect=True)
def test_three_blocked_rounds_in_a_row_stop(fake):
    s = _simulate(fake)
    assert "3번 연속" in s["stopped"] and len(s["lines"]) == 4
    assert [c["status"] for c in _state(fake)["campaigns"].values()] == ["stopped"]


@pytest.mark.skipif(not NODE, reason="node 없음")
def test_webhook_body_cannot_redirect_the_token(fake):
    """웹훅 본문의 admin_url은 무시되고 설정 노드의 주소로만 열쇠가 감 (SSRF·열쇠 유출 방지)."""
    cmd = [NODE, str(HERE / "simulate_workflow.mjs"), str(WF), "--wait-seconds=0.02", f"--default=admin_url=http://127.0.0.1:{fake}",
           "--default=web=https://w.vercel.app", "--default=optical=https://o.vercel.app", "--default=ai=https://a.vercel.app",
           "--set=admin_url=http://127.0.0.1:1", "--set=rounds=99"]
    out = subprocess.run(cmd, env=os.environ | {"USE_WEBHOOK": "1"}, capture_output=True, text=True, encoding="utf-8", timeout=120)
    assert out.returncode == 0, out.stderr
    assert len(json.loads(out.stdout)["summary"]["lines"]) == 11      # rounds=99는 10으로 제한 (+종합 검토 줄)


@pytest.mark.skipif(not NODE, reason="node 없음")
@pytest.mark.parametrize("fake", [""], indirect=True)
def test_review_never_ends_calls_expire(fake, monkeypatch):
    """검토가 끝나지 않으면 대기 시간이 지난 뒤 POST /api/tests/expire(older_than_min, campaign_id)로 정리하고 다음으로 감."""
    port_env = os.environ | {"USE_WEBHOOK": "1"}
    stuck = subprocess.Popen([sys.executable, str(HERE / "fake_admin_api.py"), str(fake + 1)], env=port_env | {"FAKE_REVIEW_STUCK": "1"})
    try:
        for _ in range(50):
            try:
                socket.create_connection(("127.0.0.1", fake + 1), 0.2).close()
                break
            except OSError:
                time.sleep(0.1)
        cmd = [NODE, str(HERE / "simulate_workflow.mjs"), str(WF), "--wait-seconds=0.02", f"--default=admin_url=http://127.0.0.1:{fake + 1}",
               "--default=web=https://w.vercel.app", "--default=optical=https://o.vercel.app", "--default=ai=https://a.vercel.app",
               "--default=review_wait_min=0.0003", "--set=rounds=2"]
        out = subprocess.run(cmd, env=port_env, capture_output=True, text=True, encoding="utf-8", timeout=120)
        assert out.returncode == 0, out.stderr
        s = json.loads(out.stdout)["summary"]
        assert s["status"] == "done" and len(s["lines"]) == 3          # 라운드 2 + 종합
        assert "error로 정리함" in s["lines"][0] and "error로 정리함" in s["lines"][2]
        ex = _state(fake + 1)["expire"]
        assert len(ex) == 3 and all(e["older_than_min"] >= 5 and e["campaign_id"] for e in ex)   # 라운드 검토 2 + 종합 1
    finally:
        stuck.terminate()
