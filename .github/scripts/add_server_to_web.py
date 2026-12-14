"""AI 서버(apps/server)와 관리자 앱(apps/admin)을 웹(apps/web) 안의 api/ 폴더로 복사합니다.
Vercel이 웹·AI 서버·관리자 앱을 한 프로젝트, 한 주소로 올립니다.

배포할 때 deploy-vercel.yml이 실행합니다. 복사본은 git에 올리지 않습니다.
- api/index.py 하나가 /ai/... 와 /health 를 모두 받습니다.
- api/admin.py 가 /admin/... (관리자 화면과 /admin/api/...)를 받습니다. 두 함수는 서로의 코드를 묶지 않습니다.
- api/_server/, api/_admin/ 은 이름이 _로 시작해서 주소가 생기지 않습니다.
- 환경 변수는 프로젝트 하나에 함께 들어가므로, AI 서버 코드는 관리자용 비밀 키 이름을 읽지 않습니다
  (apps/server/tests/test_secrets.py가 확인).
"""

import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INDEX = '''import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "_server"))

from src.main import app  # noqa: E402, F401
'''
ADMIN = '''import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "_admin"))

from src.main import under  # noqa: E402

app = under("/admin")
'''
CONFIG = {
    "$schema": "https://openapi.vercel.sh/vercel.json",
    "functions": {
        "api/index.py": {"maxDuration": 300, "excludeFiles": "{assets,css,js,templates,api/_admin}/**"},
        "api/admin.py": {"maxDuration": 60, "excludeFiles": "{assets,css,js,templates,api/_server}/**"},
    },
    "rewrites": [
        {"source": "/ai/(.*)", "destination": "/api/index"},
        {"source": "/health", "destination": "/api/index"},
        {"source": "/admin", "destination": "/api/admin"},
        {"source": "/admin/(.*)", "destination": "/api/admin"},
    ],
}


def main(root: Path = ROOT) -> None:
    server, admin, web = root / "apps/server", root / "apps/admin", root / "apps/web"
    api = web / "api"
    if api.exists() or (web / "vercel.json").exists():
        raise SystemExit("apps/web에 api/ 또는 vercel.json이 이미 있습니다. 덮어쓰지 않고 멈춥니다.")
    skip = shutil.ignore_patterns("__pycache__", "*.pyc")
    shutil.copytree(server / "src", api / "_server/src", ignore=skip)
    shutil.copytree(web / "assets/models", api / "_server/models")  # 착샷 모델 사진
    for name in ("requirements.txt", ".python-version"):
        shutil.copy(server / name, api / name)
    shutil.copytree(admin / "src", api / "_admin/src", ignore=skip)
    shutil.copytree(admin / "web", api / "_admin/web")  # 관리자 화면 (함수가 직접 냄)
    (api / "index.py").write_text(INDEX, encoding="utf-8")
    (api / "admin.py").write_text(ADMIN, encoding="utf-8")
    (web / "vercel.json").write_text(json.dumps(CONFIG, indent=2), encoding="utf-8")
    print("AI 서버와 관리자 앱을 웹에 합쳤습니다: apps/web/api")


if __name__ == "__main__":
    main()
