"""환경 변수. 비밀 키는 저장소 맨 위 폴더의 .env에만 둡니다."""

import os
from pathlib import Path

from dotenv import load_dotenv

REPO_ROOT = Path(__file__).resolve().parents[3]
# 배포 환경처럼 이미 정해진 환경 변수가 있으면 그 값을 씁니다.
if os.getenv("EYEON_ENV_FILE"):  # 다른 폴더의 .env를 쓸 때
    load_dotenv(os.environ["EYEON_ENV_FILE"])
load_dotenv(REPO_ROOT / "apps" / "server" / ".env")
load_dotenv(REPO_ROOT / ".env")

LLM_KEYS = ("ANTHROPIC_API_KEY", "GEMINI_API_KEY")

# 이 서버를 불러도 되는 웹 주소
WEB_ORIGINS = [
    "https://4sight-eyewear.vercel.app",
    "http://localhost:5173",
    "http://localhost:8798",
    "http://localhost:8797",
]


def missing_keys() -> list[str]:
    """비어 있는 키의 이름. 값은 절대 돌려주지 않습니다."""
    return [name for name in LLM_KEYS if not os.getenv(name)]
