"""report_tests.py(.github/scripts)가 관리자 앱에 보내는 몸의 모양. 실제로 보내지 않고 body()만 확인합니다."""

import importlib.util
import json
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[3] / ".github" / "scripts" / "report_tests.py"
spec = importlib.util.spec_from_file_location("report_tests", SCRIPT)
rt = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rt)

DETAIL_KEYS = {"track", "items", "shots", "broken_images", "page_errors", "output_ref"}


def write(tmp_path, cases, status="passed"):
    f = tmp_path / "r.json"
    f.write_text(json.dumps({"status": status, "web": "web", "cases": cases}, ensure_ascii=False), encoding="utf-8")
    return str(f)


def test_detail_and_unimpl_pass_through(tmp_path, monkeypatch):
    monkeypatch.setenv("RUN_ID", "r1")
    monkeypatch.setenv("GH_RUN_ID", "123")
    monkeypatch.setenv("COMMIT_SHA", "a" * 40)
    detail = {"track": "T5", "items": ["T5-01"], "shots": ["send_flow/01_제품_고름.png"], "broken_images": ["404 https://x/a.png"],
              "page_errors": ["boom"], "output_ref": None, "checks": [{"name": "k", "ok": True}]}
    b = rt.body(write(tmp_path, [
        {"name": "send_flow", "status": "passed", "ms": 812, "message": "", "detail": detail},
        {"name": "ask_reaches_brand", "status": "unimpl", "ms": 0, "message": "기능이 아직 없어 돌리지 않음", "detail": {"track": "T6", "items": ["T6-03"]}},
    ]))
    assert b["status"] == "passed" and b["run_id"] == "r1" and b["gh_run_id"] == 123 and len(b["commit_sha"]) == 40
    a, u = b["cases"]
    assert a["detail"] == detail and a["score"] is None and a["ms"] == 812
    assert u["status"] == "unimpl" and u["detail"]["items"] == ["T6-03"] and DETAIL_KEYS <= set(u["detail"])
    assert u["detail"]["shots"] == [] and u["detail"]["output_ref"] is None


def test_harness_score_and_output_ref_kept(tmp_path):
    b = rt.body(write(tmp_path, [{"name": "copy_basic", "status": "failed", "ms": 9, "message": "x", "score": 0.8,
                                  "detail": {"track": "T3", "items": ["T3-05"], "output_ref": "copy_basic"}}], "failed"))
    c = b["cases"][0]
    assert b["status"] == "failed" and c["score"] == 0.8 and c["detail"]["output_ref"] == "copy_basic"


def test_unknown_status_becomes_error_and_missing_detail_is_filled(tmp_path):
    c = rt.body(write(tmp_path, [{"name": "x", "status": "weird"}]))["cases"][0]
    assert c["status"] == "error" and c["detail"] == rt.DETAIL and c["ms"] == 0 and c["message"] == ""


def test_missing_result_file_is_error():
    b = rt.body("없는파일.json")
    assert b["status"] == "error" and b["cases"][0]["status"] == "error" and DETAIL_KEYS <= set(b["cases"][0]["detail"])


def test_running_has_no_cases(monkeypatch):
    monkeypatch.setenv("RUN_ID", "r1")
    assert rt.body("running")["status"] == "running" and "cases" not in rt.body("running")
