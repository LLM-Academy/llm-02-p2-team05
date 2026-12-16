"""환경 변수. 비밀 키는 apps/server/.env에만 둡니다."""

import os
import re
from pathlib import Path

from dotenv import load_dotenv

SERVER_ROOT = Path(__file__).resolve().parents[1]
# 배포 환경처럼 이미 정해진 환경 변수가 있으면 그 값을 씁니다.
if os.getenv("EYEON_ENV_FILE"):  # 다른 폴더의 .env를 쓸 때
    load_dotenv(os.environ["EYEON_ENV_FILE"])
load_dotenv(SERVER_ROOT / ".env")
load_dotenv(SERVER_ROOT.parents[1] / ".env")  # 예전 위치. 옮긴 뒤 지워도 됩니다.

# 고를 수 있는 LLM과, LLM마다 쓰는 모델 (SMART: 글의 질이 중요한 AI, FAST: 나머지)
DEFAULT_MODELS = {
    "gemini": {"SMART": "gemini-4-hydrogen", "FAST": "gemini-3.5-flash-lite"},  # 둘 다 무료 사용이 됩니다.
    "claude": {"SMART": "claude-sonnet-5-5", "FAST": "claude-haiku-5-5"},  # 유료
}
AI_LEVELS = dict.fromkeys(("PLANNER", "COPY", "DESIGN", "REVIEW"), "SMART") | dict.fromkeys(
    ("PRODUCT", "BRAND", "PHOTO_CHECK", "SUMMARY", "CHANNEL", "WEARING_PLAN", "RETAILER", "BRAND_MATCH", "SALES_COPY", "RESEARCH"),
    "FAST",
)


def llm_providers() -> list[str]:
    """지금 켜 둔 LLM. 맨 앞이 기본입니다. LLM_PROVIDERS가 비어 있으면 무료인 Gemini만."""
    names = [n.strip().lower() for n in os.getenv("LLM_PROVIDERS", "").split(",") if n.strip()] or ["gemini"]
    if wrong := [n for n in names if n not in DEFAULT_MODELS]:
        raise ValueError(f"LLM_PROVIDERS에 모르는 이름: {', '.join(wrong)} (쓸 수 있는 이름: {', '.join(DEFAULT_MODELS)})")
    return names


def model_for(ai: str, provider: str | None = None) -> tuple[str, str]:
    """그 AI가 쓸 (LLM, 모델). provider는 사용자가 고른 LLM이고, 안 골랐으면 기본 LLM."""
    on = llm_providers()
    provider = provider or on[0]
    if provider not in on:
        raise ValueError(f"꺼져 있는 LLM: {provider}")
    level, prefix = AI_LEVELS[ai], f"{provider.upper()}_MODEL_"
    return provider, os.getenv(prefix + ai) or os.getenv(prefix + level) or DEFAULT_MODELS[provider][level]


def gemini_keys() -> list[str]:
    """채워 둔 Gemini 키. GEMINI_API_KEY, 그다음 GEMINI_API_KEY_2, _3, ... 순서. 로그에 찍지 마세요."""
    found = {}
    for name, value in os.environ.items():
        match = re.fullmatch(r"GEMINI_API_KEY(?:_(\d+))?", name)
        if match and value.strip():
            found[int(match[1] or 1)] = value
    # 한 칸에 쉼표나 줄바꿈으로 여러 개를 넣어도 따로 나눕니다 (Vercel에서 자주 그렇게 넣음)
    return [k for number in sorted(found) for k in re.split(r"[,\s]+", found[number].strip()) if k]


def cloudflare_pairs() -> list[tuple[str, str]]:
    """착샷(Cloudflare) 계정 쌍. CLOUDFLARE_ACCOUNT_ID와 CLOUDFLARE_API_TOKEN에 쉼표로 여럿 적으면 같은 자리끼리 짝을 맞춥니다.
    값은 로그에 찍지 마세요."""
    ids = [v.strip() for v in os.getenv("CLOUDFLARE_ACCOUNT_ID", "").split(",") if v.strip()]
    tokens = [v.strip() for v in os.getenv("CLOUDFLARE_API_TOKEN", "").split(",") if v.strip()]
    if len(ids) != len(tokens):
        raise ValueError("CLOUDFLARE_ACCOUNT_ID와 CLOUDFLARE_API_TOKEN의 개수가 달라요. 쉼표 개수를 맞춰 주세요.")
    return list(zip(ids, tokens))


# 이 서버를 불러도 되는 웹 주소
WEB_ORIGINS = [
    "https://4sight-eyewear.vercel.app",
    "https://4sight-optical.vercel.app",  # 안경원 도매몰 (브랜드 추천)
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:8798",
    "http://localhost:8797",
]


def missing_keys() -> list[str]:
    """켜 둔 LLM 가운데 비어 있는 키의 이름. 값은 절대 돌려주지 않습니다."""
    on, missing = llm_providers(), []
    if "gemini" in on and not gemini_keys():
        missing.append("GEMINI_API_KEY")
    if "claude" in on and not os.getenv("ANTHROPIC_API_KEY", "").strip():
        missing.append("ANTHROPIC_API_KEY")
    return missing
