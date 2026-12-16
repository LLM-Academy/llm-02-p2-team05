"""AI 서버(apps/server)를 웹(apps/web) 안의 api/ 폴더로 복사합니다. Vercel이 웹과 AI 서버를 한 프로젝트, 한 주소로 올립니다.

배포할 때 deploy-vercel.yml이 실행합니다. 복사본은 git에 올리지 않습니다.
- api/index.py 하나가 /ai/... 와 /health 를 모두 받습니다.
- api/_server/ 는 이름이 _로 시작해서 주소가 생기지 않습니다.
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
CONFIG = {
    "$schema": "https://openapi.vercel.sh/vercel.json",
    "functions": {"api/index.py": {"maxDuration": 300, "excludeFiles": "{assets,css,js,templates,tests}/**"}},
    "rewrites": [{"source": "/ai/(.*)", "destination": "/api/index"}, {"source": "/health", "destination": "/api/index"}],
}


def main(root: Path = ROOT) -> None:
    server, web = root / "apps/server", root / "apps/web"
    api = web / "api"
    if api.exists():
        raise SystemExit("apps/web에 api/가 이미 있습니다. 덮어쓰지 않고 멈춥니다.")
    skip = shutil.ignore_patterns("__pycache__", "*.pyc")
    shutil.copytree(server / "src", api / "_server/src", ignore=skip)
    shutil.copytree(web / "assets/models", api / "_server/models")  # 착샷 모델 사진
    for name in ("requirements.txt", ".python-version"):
        shutil.copy(server / name, api / name)
    (api / "index.py").write_text(INDEX, encoding="utf-8")
    # git에 올라간 vercel.json(예: ignoreCommand)이 있으면 그 설정은 두고 functions·rewrites만 덮어씁니다.
    path = web / "vercel.json"
    config = {**json.loads(path.read_text(encoding="utf-8")), **CONFIG} if path.exists() else CONFIG
    path.write_text(json.dumps(config, indent=2), encoding="utf-8")
    print("AI 서버를 웹에 합쳤습니다: apps/web/api")


if __name__ == "__main__":
    main()
