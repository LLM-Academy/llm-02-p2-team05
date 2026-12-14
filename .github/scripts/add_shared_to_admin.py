"""관리자 앱(apps/admin)이 브랜드 웹(apps/web)과 같이 쓰는 파비콘을 복사합니다.

Vercel 프로젝트 목록의 아이콘과 브라우저 탭 아이콘이 EyeOn 로고로 나오게 합니다.
같은 이미지를 저장소에 두 번 올리지 않으려고, 배포할 때와 내 컴퓨터에서 볼 때 복사합니다.
복사본은 git에 올리지 않습니다 (.gitignore). 안경원 웹의 add_shared_to_optical.py와 같은 방식입니다.
"""

import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SHARED = {  # apps/web의 원본 → apps/admin/web에 놓을 곳 (화면 파일은 / 아래로 나감)
    "favicon.ico": "favicon.ico",
    "assets/favicon_32.png": "assets/favicon_32.png",
    "assets/favicon_180.png": "assets/favicon_180.png",
}


def main(root: Path = ROOT) -> None:
    for source, target in SHARED.items():
        to = root / "apps/admin/web" / target
        to.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(root / "apps/web" / source, to)
    print(f"공용 파일 {len(SHARED)}개를 복사했습니다: apps/admin/web")


if __name__ == "__main__":
    main()
