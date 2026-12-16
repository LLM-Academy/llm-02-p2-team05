"""e2e: 배포된 브랜드 웹(미리보기·운영)을 실제 브라우저(Playwright, Chromium)로 열어 화면 흐름을 확인합니다.

시험은 트랙별 파일 cases/t<번호>_<이름>.py에 있고, 실행기는 .github/scripts/e2e_common.py (안경원 웹과 같이 씀).
실행 (저장소 맨 위에서):
  pip install -r apps/web/tests/e2e/requirements.txt && python -m playwright install --with-deps chromium
  python apps/web/tests/e2e/run_e2e.py --target https://4sight-eyewear.vercel.app --out e2e.json --shots e2e-shots
  python apps/web/tests/e2e/run_e2e.py --target ... --only T5        # 트랙 하나만
  python apps/web/tests/e2e/run_e2e.py --target ... --list           # 시험 목록
로그인 시험은 TEST_ACCOUNT_EMAIL, TEST_ACCOUNT_PASSWORD(관리자 앱 "시험 데이터"로 만든 계정)가 있을 때만 하고, 없으면 skipped.
화면은 통과·실패 모두 --shots 폴더에 시험별로 남깁니다 (Actions artifact로 올림).
결과 파일: {"status": "passed|failed", "web": "web", "cases": [{name, status, ms, message, detail}]}
"""

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[3] / ".github" / "scripts"))  # e2e_common

import e2e_common  # noqa: E402

if __name__ == "__main__":
    e2e_common.main("web", HERE / "cases")
