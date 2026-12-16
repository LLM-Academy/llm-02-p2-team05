"""AI가 지킬 것을 코드로 막습니다: 값의 모양, 근거, 숫자, 과장 표현."""

import re
from datetime import date

# 화면(apps/web/js/studio.js의 Q)과 같은 값
CHOICES = {
    "type": ("optical", "sun", "blue", "sport"),
    "shape": ("round", "oval", "square", "rect", "cat", "poly", "aviator", "browline", "other"),
    "rim": ("full", "half", "rimless"),
    "lenses": ("no", "yes"),
    "price": ("low", "mid", "high"),
    "sample": ("paid", "free"),
}
MULTI = {"colors": ("black", "silver", "brown", "gold", "navy"), "pride": ("light", "flex"),
         "target": ("young", "middle", "senior", "kids"), "strengths": ("design", "fit", "material", "price", "few")}
RANGES = {"weight": (3, 80), "moq": (1, 10000), "lead": (1, 365), "year": (1940, None)}  # None = 올해 + 1 (done_criteria_v3 9절 17, 코드에 해를 박지 않음)
PROFILE = ("history", "philosophy", "factory", "process", "quality")  # 브랜드 상세 소개 (apps/web/js/brand_profile.js). 여러 줄 글
TEXT = {"name": 40, "material": 60, "site": 30, "motto": 60, "story": 200, **{k: 700 for k in PROFILE}}
PRODUCT = ("name", "type", "shape", "rim", "size", "material", "weight", "lenses", "colors", "pride", "price", "moq", "lead", "sample")
BRAND = ("site", "motto", "target", "story", "strengths", "year", *PROFILE)

BANNED = re.compile(
    r"최고|최초|1위|유일|완벽|절대|무조건|100\s?%|보장|치료|시력\s?회복|저자극|알레르기|부러지지"
    r"|\bbest\b|\bworld.?s\b|no\.?\s?1\b|\bperfect|guarantee|unbreakable|hypoallergenic|\bfinest\b", re.I)
NUMBER = re.compile(r"\d+(?:\.\d+)?")


def clean_value(key: str, raw):
    """화면이 알아듣는 값으로 바꿉니다. 못 쓰는 값이면 None."""
    text = str(raw or "").strip()
    if not text:
        return None
    if key in PROFILE:  # 줄 단위로 읽으므로 줄바꿈은 남깁니다
        return "\n".join(x.strip() for x in text.splitlines() if x.strip())[: TEXT[key]] or None
    if key in CHOICES:
        return text if text in CHOICES[key] else None
    if key in MULTI:
        return list(dict.fromkeys(v for v in re.split(r"[,\s]+", text) if v in MULTI[key])) or None
    if key == "size":
        n = [int(x) for x in re.findall(r"\d+", text)]
        ok = len(n) == 3 and 35 <= n[0] <= 65 and 10 <= n[1] <= 30 and 110 <= n[2] <= 165
        return "-".join(map(str, n)) if ok else None
    if key in RANGES:
        m = NUMBER.search(text.replace(",", ""))
        low, high = RANGES[key]
        high = date.today().year + 1 if high is None else high
        return m[0] if m and low <= float(m[0]) <= high else None
    return text[: TEXT[key]] if key in TEXT else None


def _flat(t: str) -> str:
    return re.sub(r"\s+", "", t).lower()


def in_source(quote: str, source: str) -> bool:
    """AI가 댄 문장이 원래 글에 정말 있는지."""
    return len(_flat(quote)) >= 2 and _flat(quote) in _flat(source)


def bad_line(text: str, facts: dict[str, str]) -> str:
    """쓰면 안 되는 문장이면 이유, 괜찮으면 빈 글."""
    if m := BANNED.search(text):
        return f"과장될 수 있는 표현: {m[0]}"
    known = {float(n) for v in facts.values() for n in NUMBER.findall(v)}
    wrong = [n for n in NUMBER.findall(text) if float(n) not in known]
    return f"정보에 없는 숫자: {', '.join(wrong)}" if wrong else ""


# 디자인 AI가 쓴 HTML. 화면(apps/web/js/free.js)이 아는 것만 남기고 한 번 더 거릅니다.
BAD_HTML = re.compile(r"<\s*/?\s*(?:script|style|iframe|object|embed|link|meta|base|form|input)\b|\son\w+\s*=|javascript:", re.I)
BAD_CSS = re.compile(r"@import|@font-face|url\s*\(|image-set|expression\s*\(|\\|<", re.I)


def bad_page(css: str, html: str) -> str:
    """쓸 수 없는 HTML이면 이유, 괜찮으면 빈 글."""
    if not 200 <= len(css) <= 20_000 or not 200 <= len(html) <= 12_000:
        return "길이가 맞지 않음"
    if BAD_HTML.search(html) or BAD_CSS.search(css):
        return "쓸 수 없는 코드"
    if css.count("{") != css.count("}") or len(re.findall(r"<section\b", html)) < 3 or "data-slot" not in html or "data-photo" not in html:
        return "덜 만들어짐"
    return ""


EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]*\w")


def mask(text: str) -> str:
    """AI에 보내기 전에 이메일과 전화번호를 가립니다."""
    text = EMAIL.sub("[이메일]", text)
    return re.sub(r"(?<!\d)(?:\+82[-\s]?|0)\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)", "[전화번호]", text)


def mask_all(obj):
    """글자뿐 아니라 사전·목록 안의 글자까지 모두 가립니다 (AI 입력을 조립한 뒤 마지막에 한 번). 사전의 키는 그대로."""
    if isinstance(obj, str):
        return mask(obj)
    if isinstance(obj, dict):
        return {k: mask_all(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [mask_all(v) for v in obj]
    return obj


class Problem:
    """check_rules가 찾은 어긋남. code는 기계가 읽는 이름, where는 칸 이름, detail은 사람이 읽는 설명."""

    __slots__ = ("code", "where", "detail")

    def __init__(self, code: str, where: str, detail: str = ""):
        self.code, self.where, self.detail = code, where, detail

    def __repr__(self) -> str:
        return f"Problem({self.code}, {self.where}, {self.detail!r})"

    def __eq__(self, other) -> bool:
        return isinstance(other, Problem) and (self.code, self.where, self.detail) == (other.code, other.where, other.detail)

    def text(self) -> str:
        return f"{self.where}: {self.detail or self.code}"


# 디자인 HTML의 구역 표기 (v7 6-3 (a): AI가 HTML을 쓰되 구역을 data-block으로 표시해 편집기가 구역 단위로 다룸)
BLOCK_KEY = re.compile(r"^[a-z][a-z0-9_]{0,20}$")
SECTION_TAG = re.compile(r"<\s*(/?)\s*section\b[^>]*>", re.I)
BLOCK_ATTR = re.compile(r"""\sdata-block\s*=\s*(?:"([^"]*)"|'([^']*)')""", re.I)


def top_sections(html: str) -> list[re.Match]:
    """HTML에서 가장 바깥 section의 여는 태그들 (안에 든 section은 뺌)."""
    out, depth = [], 0
    for m in SECTION_TAG.finditer(html):
        if m.group(1):
            depth = max(0, depth - 1)
        else:
            if depth == 0:
                out.append(m)
            depth += 1
    return out


def bad_blocks(html: str) -> str:
    """가장 바깥 section마다 겹치지 않는 data-block이 있는지. 어긋나면 이유, 괜찮으면 빈 글."""
    seen = set()
    for m in top_sections(html):
        a = BLOCK_ATTR.search(m.group(0))
        key = (a.group(1) or a.group(2) or "") if a else ""
        if not BLOCK_KEY.fullmatch(key):
            return "구역 표기(data-block)가 없거나 모양이 맞지 않음"
        if key in seen:
            return f"구역 표기가 겹침: {key}"
        seen.add(key)
    return ""


def check_rules(out: dict, *, max_chars: dict[str, int] | None = None, facts: dict[str, str] | None = None,
                allowed: dict[str, set | list | tuple] | None = None, html: tuple[str, ...] = (),
                no_contact: tuple[str, ...] | None = None, text_keys: tuple[str, ...] | None = None, blocks: tuple[str, ...] = ()) -> list[Problem]:
    """에이전트 출력(사전)을 코드로 검사합니다 (X1). 어긋난 것이 없으면 빈 목록.

    max_chars   칸 이름 -> 글자 수 상한 (글 칸만)
    facts       있으면 text_keys 칸의 문장을 bad_line으로 검사: 금칙어, 정보에 없는 숫자
    allowed     칸 이름 -> 허용하는 값 (목록에 실제로 있는 제품·색·id인지). 칸이 목록이면 원소마다 봄
    html        HTML을 담은 칸 이름 (스크립트·바깥 주소 등을 막음)
    no_contact  이메일·전화가 있으면 안 되는 칸. None이면 글 칸 전체
    text_keys   facts·no_contact 검사 대상 칸. None이면 max_chars의 칸 + 출력의 모든 글 칸
    blocks      HTML을 담은 칸 이름. 가장 바깥 section마다 겹치지 않는 data-block이 있어야 함 (v7 6-3)
    뼈대입니다: 에이전트마다 필요한 검사를 인자로 고르고, 새 검사는 이 함수 안에 더합니다.
    """
    problems: list[Problem] = []
    texts = {k: v for k, v in out.items() if isinstance(v, str)}
    for key, limit in (max_chars or {}).items():
        if isinstance(out.get(key), str) and len(out[key]) > limit:
            problems.append(Problem("too_long", key, f"{len(out[key])}자 (최대 {limit}자)"))
    targets = {k: v for k, v in texts.items() if text_keys is None or k in text_keys}
    if facts is not None:
        for key, value in targets.items():
            if key in html:
                continue
            if why := bad_line(value, facts):
                problems.append(Problem("bad_line", key, why))
    for key in (no_contact if no_contact is not None else tuple(targets)):
        value = out.get(key)
        if isinstance(value, str) and mask(value) != value:
            problems.append(Problem("contact", key, "이메일이나 전화번호가 들어 있음"))
    for key, ok in (allowed or {}).items():
        value = out.get(key)
        for item in value if isinstance(value, (list, tuple)) else ([] if value is None else [value]):
            if item not in list(ok):  # 목록으로 바꿔 비교 (사전 같은 해시 못 하는 값도 안전)
                problems.append(Problem("not_in_list", key, f"목록에 없는 값: {item}"))
    for key in html:
        if isinstance(out.get(key), str) and BAD_HTML.search(out[key]):
            problems.append(Problem("bad_html", key, "쓸 수 없는 코드"))
    for key in blocks:
        if isinstance(out.get(key), str) and (why := bad_blocks(out[key])):
            problems.append(Problem("bad_blocks", key, why))
    return problems
