"""e2e·AI 하네스 결과를 관리자 앱(apps/admin)에 보냅니다.

쓰는 곳: .github/workflows/e2e.yml, ai-harness.yml
  python report_tests.py running             실행 시작을 알림
  python report_tests.py <결과.json>          결과를 보냄 (결과 파일이 없으면 error로 보냄)

환경 변수: RUN_ID(관리자 앱이 만든 실행 id. 없으면 보내지 않음), ADMIN_URL, ADMIN_REPORT_TOKEN, GH_RUN_ID, COMMIT_SHA
보내지 못해도 워크플로를 실패시키지 않습니다 (테스트 결과는 Actions 요약에 남음).
"""

import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")


def body(arg: str) -> dict:
    run = {"run_id": os.environ.get("RUN_ID", ""), "gh_run_id": int(os.environ.get("GH_RUN_ID") or 0) or None,
           "commit_sha": os.environ.get("COMMIT_SHA", "")[:40]}
    if arg == "running":
        return run | {"status": "running"}
    path = Path(arg)
    if not path.exists():
        return run | {"status": "error", "cases": [{"name": "실행", "status": "error", "message": "결과 파일이 없습니다. Actions 로그를 보세요."}]}
    result = json.loads(path.read_text(encoding="utf-8"))
    return run | {"status": result["status"], "cases": result["cases"][:500]}


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("쓰는 법: report_tests.py running | <결과.json>")
    run_id, url, token = os.environ.get("RUN_ID", ""), os.environ.get("ADMIN_URL", "").rstrip("/"), os.environ.get("ADMIN_REPORT_TOKEN", "")
    if not run_id:
        print("RUN_ID가 없어 관리자 앱에 보내지 않습니다 (Actions에서 직접 실행).")
        return
    if not UUID.fullmatch(run_id) or not url.startswith("https://") or not token:
        print("::warning::RUN_ID·ADMIN_URL·ADMIN_REPORT_TOKEN이 맞지 않아 결과를 보내지 않았습니다.")
        return
    req = urllib.request.Request(url + "/api/tests/report", data=json.dumps(body(sys.argv[1])).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "X-Report-Token": token})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            print(f"관리자 앱에 보냄 ({r.status})")
    except (urllib.error.URLError, TimeoutError) as e:
        print(f"::warning::관리자 앱에 결과를 보내지 못했습니다: {getattr(e, 'code', '') or e.__class__.__name__}")


if __name__ == "__main__":
    main()
