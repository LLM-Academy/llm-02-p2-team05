"""Vercel이 AI 서버를 찾는 자리. 서버 코드는 apps/server/에 있고 여기서는 불러 오기만 합니다."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "apps" / "server"))

from src.main import app  # noqa: E402, F401
