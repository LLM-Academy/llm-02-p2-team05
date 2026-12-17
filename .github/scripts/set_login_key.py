"""Supabase 공개 키를 apps/web/js/auth_config.js에 넣습니다. 웹은 환경 변수를 직접 읽지 못해서 필요합니다.

- 웹 배포: Vercel 빌드가 루트 vercel.json의 buildCommand로 `set_login_key.py -`를 실행합니다 (`-`는 빌드의 환경 변수를 그대로 읽음).
- 안경원 배포: apps/optical/vercel.json의 buildCommand가 같은 방식(`-`)으로 실행합니다. 안경원 Vercel 프로젝트에도 SUPABASE_PUBLISHABLE_KEY가 있어야 합니다.
- 내 컴퓨터: python .github/scripts/set_login_key.py apps/server/.env
"""

import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NAME = "SUPABASE_PUBLISHABLE_KEY"


def read_env(text: str) -> dict[str, str]:
    pairs = (line.split("=", 1) for line in text.splitlines() if "=" in line and not line.lstrip().startswith("#"))
    return {name.strip(): value.strip().strip("\"'") for name, value in pairs}


def main(env_file: Path | None, root: Path = ROOT) -> None:
    """env_file이 None이면 지금 실행 환경의 환경 변수를 읽습니다."""
    if env_file is None:
        env = dict(os.environ)
    else:
        env = read_env(env_file.read_text(encoding="utf-8-sig")) if env_file.exists() else {}
    key = env.get(NAME, "")
    if not key:
        print(f"::warning::{NAME}가 없어 로그인 없이 시안으로 배포합니다. Vercel 환경 변수에 있는지, Sensitive가 꺼져 있는지 확인하세요.")
        return
    # 브라우저에 그대로 보이는 파일이므로 공개 키만 통과시킵니다. 값은 화면에 찍지 않습니다.
    if not re.fullmatch(r"sb_publishable_[A-Za-z0-9_-]+", key):
        sys.exit(f"{NAME}가 공개 키가 아닙니다. sb_publishable_ 로 시작하는 값만 넣으세요.")
    config = root / "apps/web/js/auth_config.js"
    text, count = re.subn(r'(\bkey: )"[^"]*"', rf'\g<1>"{key}"', config.read_text(encoding="utf-8"))
    if count != 1:
        sys.exit("auth_config.js에서 key 자리를 찾지 못했습니다.")
    config.write_text(text, encoding="utf-8", newline="\n")
    print("로그인 키를 넣었습니다: apps/web/js/auth_config.js")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("환경 변수 파일의 위치를 적어 주세요.")
    main(None if sys.argv[1] == "-" else Path(sys.argv[1]))
