"""AI가 지킬 것을 코드로 막습니다: 값의 모양, 근거, 숫자, 과장 표현."""

import re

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
RANGES = {"weight": (3, 80), "moq": (1, 10000), "lead": (1, 365), "year": (1940, 2026)}
TEXT = {"name": 40, "material": 60, "site": 30, "motto": 60, "story": 200}
PRODUCT = ("name", "type", "shape", "rim", "size", "material", "weight", "lenses", "colors", "pride", "price", "moq", "lead", "sample")
BRAND = ("site", "motto", "target", "story", "strengths", "year")

BANNED = re.compile(
    r"최고|최초|1위|유일|완벽|절대|무조건|100\s?%|보장|치료|시력\s?회복|저자극|알레르기|부러지지"
    r"|\bbest\b|\bworld.?s\b|no\.?\s?1\b|\bperfect|guarantee|unbreakable|hypoallergenic|\bfinest\b", re.I)
NUMBER = re.compile(r"\d+(?:\.\d+)?")


def clean_value(key: str, raw):
    """화면이 알아듣는 값으로 바꿉니다. 못 쓰는 값이면 None."""
    text = str(raw or "").strip()
    if not text:
        return None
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
