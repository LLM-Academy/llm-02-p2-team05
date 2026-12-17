"""관리자 앱 설정. 비밀 값은 apps/admin/.env(내 컴퓨터)나 Vercel 관리자 프로젝트의 환경 변수에만 둡니다."""

import os
import re
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")

# 이 키들은 화면에 이름과 ○/× 만 보여 줍니다. 값은 절대 돌려주지 않습니다.
KEYS = ("SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY", "ADMIN_USER_IDS", "GITHUB_TOKEN", "TEST_REPORT_TOKEN",
        "CHECK_ROBOT_TOKEN", "REVIEW_BOT_TOKEN")
ROBOT_KEYS = {"actions": "TEST_REPORT_TOKEN", "n8n": "CHECK_ROBOT_TOKEN", "review-bot": "REVIEW_BOT_TOKEN"}  # 로봇 이름 → 열쇠 이름
ROLES = ("owner", "reviewer", "viewer")  # 관리자 · 검토자 · 보기
ROLE_LABEL = {"owner": "관리자", "reviewer": "검토자", "viewer": "보기"}

# 무료로 쓰지만, 유료로 쓸 때의 값 (100만 토큰당 입력 / 출력 달러, apps/server/.env.example, 2026-12-11 확인)
PRICES = {
    "gemini-4-hydrogen": (1.50, 7.50), "gemini-3.8-flash": (0.75, 3.75), "gemini-3.6-flash": (0.75, 3.75),
    "gemini-3.5-flash": (0.75, 3.75),  # [확인 필요] .env.example에 값이 없어 3.6-flash와 같게 둠
    "gemini-3.5-flash-lite": (0.30, 2.50), "gemini-3.1-flash-lite": (0.25, 1.50),
    "gemini-4-carbon": (4.00, 20.00), "gemini-4-neon": (3.00, 15.00),
    "claude-opus-5-5": (4, 20), "claude-sonnet-5-5": (2, 10), "claude-fable-5-2": (8, 40),
}

# 사용 횟수 한도 (apps/server/sql/ai_server_v1.sql의 use_ai()와 같아야 함) [결정 필요]
PER_USER, PER_ALL = 300, 500  # 2026-12-17 test 모드 1인 한도 100 → 300 (Supabase ai_limits에 직접 바꿈)

TABLES = {  # 둘러볼 표: 사용자 id가 들어 있는 칸, 정렬할 칸
    "shops": (("id",), "updated_at"),
    "proposals": (("maker_id", "shop_id"), "sent_at"),
    "inquiries": (("maker_id", "shop_id"), "created_at"),
    "ai_usage": (("user_id",), "day"),
    "ai_calls": (("user_id",), "at"),
    "ai_runs": (("user_id",), "started_at"),
    "page_views": ((), "at"),
    "admin_actions": (("admin_id",), "at"),
    "test_runs": (("requested_by",), "started_at"),
    "test_cases": ((), "id"),
    "members": (("user_id",), "created_at"),
    "brands": (("id",), "updated_at"),
    "products": ((), "created_at"),
    "pages": ((), "created_at"),
    "share_links": ((), "created_at"),
    "admin_members": (("user_id",), "added_at"),
}
HIDDEN = {  # 둘러보기에서 가리는 칸 (연락처, 공유 주소의 비밀 번호, 고객이 쓴 글)
    "inquiries": ("contact",),
    "members": ("phone", "person"),
    "admin_members": ("email",),
    "brands": ("email",),
    "share_links": ("id", "body"),  # id가 곧 공유 주소의 비밀 번호, body는 사용자가 만든 글
}

WORKFLOWS = {"e2e": "e2e.yml", "e2e_optical": "e2e_optical.yml", "harness": "ai-harness.yml", "review": "test-review.yml"}
CHECK_ITEMS_FILE = ROOT / "sql" / "check_items_v1.json"  # 점검 기준 원본
UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")


def env(name: str, default: str = "") -> str:
    return os.getenv(name, default).strip()


def admin_ids() -> set[str]:
    """비상 열쇠: 팀원 표(admin_members)가 비었거나 읽을 수 없을 때만 관리자로 통하는 사용자 id. 쉼표로 적습니다."""
    return {x.strip().lower() for x in env("ADMIN_USER_IDS").split(",") if UUID.fullmatch(x.strip().lower())}


def login_off() -> bool:
    """내 컴퓨터에서만 로그인 없이 볼 수 있습니다. Vercel에서는 꺼도 확인합니다."""
    return env("ADMIN_LOGIN") == "off" and not os.getenv("VERCEL")


def ai_server() -> str:
    return env("AI_SERVER_URL", "https://4sight-eyewear.vercel.app").rstrip("/")


def daily_limits() -> dict[str, int]:
    """AI 키(=Google 프로젝트) 하나의 모델별 하루 무료 횟수. AI Studio "Rate Limit" 화면에서 보고 넣습니다 [확인 필요].

    GEMINI_RPD=gemini-3.5-flash-lite=1000,gemini-3.8-flash=250 처럼 씁니다. 비우면 화면에 "한도 모름"으로 나옵니다.
    cloudflare 줄은 하루 그림 장수 (10,000뉴런, flux-2-klein-4b에 사진 2장이면 약 68장: apps/server/.env.example).
    """
    out = {}
    for part in env("GEMINI_RPD", "").split(","):
        name, _, n = part.strip().rpartition("=")
        if name and n.strip().isdigit():
            out[name.strip()] = int(n)
    if "cloudflare" not in out:
        try:
            out["cloudflare"] = int(env("CLOUDFLARE_DAILY_IMAGES", "68"))
        except ValueError:
            out["cloudflare"] = 68
    return out


def test_domain() -> str:
    """시험 계정의 메일 주소 끝 (D8 [결정 필요])."""
    return env("TEST_EMAIL_DOMAIN", "eyeon.test").lstrip("@").lower()


def keep_days() -> int:
    """AI 호출 기록을 두는 날 수 (D3 [결정 필요])."""
    try:
        return max(1, int(env("AI_CALLS_KEEP_DAYS", "30")))
    except ValueError:
        return 30


def e2e_hosts() -> tuple[str, ...]:
    """e2e가 열어도 되는 주소의 끝. 미리보기는 *.vercel.app."""
    return tuple(h.strip().lower() for h in env("E2E_HOSTS", ".vercel.app").split(",") if h.strip())
