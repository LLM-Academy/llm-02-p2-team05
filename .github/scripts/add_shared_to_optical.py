"""안경원 페이지(apps/optical)가 브랜드 웹(apps/web)과 같이 쓰는 파일을 복사합니다.

같은 이미지를 저장소에 두 번 올리지 않으려고, 배포할 때와 내 컴퓨터에서 볼 때 복사합니다.
복사본은 git에 올리지 않습니다 (.gitignore).
"""

import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SHARED = {  # apps/web의 원본 → apps/optical에 놓을 곳
    "assets/logo_eyeon_horizontal.png": "assets/logo_eyeon_horizontal.png",
    "assets/favicon_32.png": "assets/favicon_32.png",
    "assets/favicon_180.png": "assets/favicon_180.png",
    "favicon.ico": "favicon.ico",
    "js/auth_config.js": "js/auth_config.js",  # 로그인 설정. 공개 키는 배포할 때 set_login_key.py가 먼저 채움
    "templates/summary_card_example_v1.json": "data/summary_card_example_v1.json",
}


def main(root: Path = ROOT) -> None:
    for source, target in SHARED.items():
        to = root / "apps/optical" / target
        to.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(root / "apps/web" / source, to)
    print(f"공용 파일 {len(SHARED)}개를 복사했습니다: apps/optical")


if __name__ == "__main__":
    main()
