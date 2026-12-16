"""안경원 팀(B1~B7)이 같이 쓰는 보기 목록과 값 정리. 값은 안경원 웹(apps/optical/js/auth.js의 WANT, AGES, PRICES, STYLES)과 같아야 합니다.
tests/test_shop_agents.py가 웹의 목록과 이 목록이 같은지 확인합니다.

AI가 낸 값은 모두 여기를 지나 정해진 칸·값으로만 남습니다 (v7 6절 "출력 검사"). 안경원이 쓴 글은 AI에 보내기 전에 rules.mask(X3)로 가립니다.
"""

import re

from src.agent import rules

TYPES = ("optical", "sun", "blue", "sport")
SHAPES = ("round", "oval", "square", "rect", "cat", "poly", "aviator", "browline")
RIMS = ("full", "half", "rimless")
MATERIALS = ("ti", "ac", "metal", "tr")
COLORS = ("black", "silver", "brown", "gold", "navy")
PRICES = ("low", "mid", "high")
AGES = ("kids", "young", "middle", "senior")
STYLES = ("design", "fit", "material", "price", "few")
SAMPLES = ("free", "any")
LISTS = {"type": TYPES, "shape": SHAPES, "rim": RIMS, "material": MATERIALS, "color": COLORS, "ages": AGES}
CORE = ("type", "shape", "rim", "material", "color")  # 카드를 이루는 칸

# 값의 뜻 (지시문에 보여 줌)
HELP = ("type: optical 안경테, sun 선글라스, blue 블루라이트, sport 스포츠 고글 / shape: round 라운드, oval 오벌, square 스퀘어, rect 직사각, "
        "cat 캣아이, poly 다각, aviator 보잉, browline 하금테 / rim: full 풀림, half 반무테, rimless 무테 / material: ti 티타늄, ac 아세테이트, metal 금속, "
        "tr TR90·울템 / color: black 검정, silver 은색, brown 브라운, gold 금색, navy 네이비 / price: low 10만 원 아래, mid 10만~20만 원, high 20만 원 넘게 / "
        "ages: young 20~30대, middle 40~50대, senior 60대 이상, kids 어린이·학생")

PLACEHOLDER = re.compile(r"\[(?:이메일|전화번호)\]")
PEOPLE = re.compile(r"사람|손님|고객|얼굴|남자|여자|남성|여성|청년|노인|어르신|아이|아기|어린이|직원|점원|사장|모델|착용자|눈매|피부|인상")  # 사진 속 사람은 말하지 않음 (T8-02)
BRAND_TOKEN = re.compile(r"(?<![A-Za-z0-9])[A-Z][A-Za-z0-9&.'-]+")  # 영문 대문자로 시작하는 말: 상표·로고처럼 보여 뺌
DIGITS = re.compile(r"\d+")


def pick(raw, allowed: tuple, limit: int = 6) -> list[str]:
    """보기 목록 안의 값만, 겹침 없이, 순서 그대로."""
    return [x for x in dict.fromkeys(raw if isinstance(raw, list) else []) if isinstance(x, str) and x in allowed][:limit]


def one(raw, allowed: tuple) -> str:
    return raw if isinstance(raw, str) and raw in allowed else ""


def text(raw, limit: int, *, people: bool = False, brands: bool = False) -> str:
    """글 한 줄을 정리합니다. 가린 자리표시·연락처가 든 글은 버립니다. people: 사람을 말한 글은 버림. brands: 상표처럼 보이는 영문 말을 뺌."""
    t = re.sub(r"\s+", " ", str(raw or "")).strip()
    if not t or PLACEHOLDER.search(t) or rules.mask(t) != t:
        return ""
    if people and PEOPLE.search(t):
        return ""
    if brands:
        t = re.sub(r"\s+", " ", BRAND_TOKEN.sub("", t)).strip()
    return t[:limit].strip()


def lines(raw, limit: int, size: int, **kw) -> list[str]:
    out = []
    for x in raw if isinstance(raw, list) else []:
        t = text(x, size, **kw)
        if t and t not in out and not rules.BANNED.search(t):
            out.append(t)
    return out[:limit]


def number(raw, low: int, high: int, source: str) -> int | None:
    """숫자는 안경원이 쓴 글에 그 숫자가 있을 때만 (v7 5-6 "숫자는 글에 숫자가 있을 때만")."""
    m = DIGITS.search(str(raw or "").replace(",", ""))
    if not m:
        return None
    n = int(m[0])
    return n if low <= n <= high and m[0] in DIGITS.findall(source) else None


def spec(raw: dict, source: str, *, overall: bool = False) -> dict:
    """찾는 안경 칸(spec)을 정해진 값으로. 비어 있는 칸은 넣지 않습니다. source는 숫자를 확인할 안경원의 글."""
    raw = raw if isinstance(raw, dict) else {}
    out: dict = {}
    for key, allowed in LISTS.items():
        if v := pick(raw.get(key), allowed):
            out[key] = v
    for key, allowed in (("price", PRICES), ("sample", SAMPLES)):
        if v := one(raw.get(key), allowed):
            out[key] = v
    for key, low, high in (("weight_max", 8, 60), ("moq_max", 1, 10000), ("lead_max", 1, 365)):
        if (n := number(raw.get(key), low, high, source)) is not None:
            out[key] = n
    if overall and (v := lines(raw.get("avoid"), 5, 20, brands=True)):
        out["avoid"] = v
    return out
