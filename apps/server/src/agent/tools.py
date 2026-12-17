"""기획 AI가 고르는 도구 묶음 (설계: docs/agent/20261217_ai_design_docs_v2.html, AI-02).

도구는 세 층입니다.
- read  : 알아보기. 읽기만 함 (search_brand, search_refs, get_group, get_facts)
- make  : 만들기·검사. 결과를 돌려줄 뿐 저장하지 않음 (check_copy, check_page, wear_photo)
승인·보내기·삭제 도구는 **없습니다**. 이름에 approve·send·delete가 든 도구는 등록할 수 없습니다.

Toolbox는 한 번 실행(run)마다 하나입니다: 허용 목록 밖 호출 거부 · 같은 도구 같은 인자 두 번 금지 · 도구별 호출 상한 · 단계 기록.
brand_id·로그인 토큰 같은 서버 값은 Toolbox가 쥐고 있고 AI(기획 AI)가 정하는 인자에는 들어 있지 않습니다.
"""

import hashlib
import json
import re
import threading
import time
from collections.abc import Callable
from dataclasses import dataclass, field

from src.agent import rules

LAYERS = ("read", "make")
FORBIDDEN = ("approve", "send", "delete", "publish", "mark_sent")


class ToolError(Exception):
    """허용 목록 밖, 같은 인자 되풀이, 상한 초과. 쉬운 말로 이유만 담습니다."""


@dataclass
class Tool:
    name: str
    layer: str
    desc: str  # 기획 AI에게 보이는 한 줄 설명
    args: dict[str, str]  # 기획 AI가 정하는 인자 {이름: 설명}
    fn: Callable  # fn(box, **args) -> dict
    limit: int = 3  # 한 번 실행에서 부를 수 있는 횟수


TOOLS: dict[str, Tool] = {}


def tool(name: str, layer: str, desc: str, args: dict[str, str] | None = None, limit: int = 3):
    if layer not in LAYERS:
        raise ValueError(f"layer는 {LAYERS} 중 하나")
    if any(w in name for w in FORBIDDEN):
        raise ValueError(f"승인·보내기·삭제 도구는 만들 수 없습니다: {name}")

    def put(fn: Callable) -> Callable:
        if name in TOOLS:
            raise ValueError(f"이미 있는 도구: {name}")
        TOOLS[name] = Tool(name, layer, desc, args or {}, fn, limit)
        return fn

    return put


def catalog_for_planner(allowed: set[str] | None = None) -> list[dict]:
    """기획 AI에게 보일 도구 목록 (이름·설명·인자)."""
    return [{"name": t.name, "layer": t.layer, "desc": t.desc, "args": t.args} for t in TOOLS.values() if allowed is None or t.name in allowed]


@dataclass
class Toolbox:
    """한 번 실행에서 쓰는 도구 상자. 서버 값(ctx)은 여기에만 있습니다."""

    ctx: dict  # brand(dict), products(list[dict]), group(dict), facts(dict), refs_kind, wear(dict) ... 서버가 모은 값
    allowed: set[str] = field(default_factory=lambda: set(TOOLS))
    log: list[dict] = field(default_factory=list)
    _seen: set = field(default_factory=set)
    _count: dict = field(default_factory=dict)
    _lock: threading.Lock = field(default_factory=threading.Lock)  # 병렬 갈래가 같이 부르므로

    def call(self, name: str, args: dict | None = None) -> dict:
        args = dict(args or {})
        if name not in TOOLS or name not in self.allowed:
            raise ToolError(f"쓸 수 없는 도구입니다: {name}")
        t = TOOLS[name]
        key = (name, hashlib.sha256(json.dumps(args, sort_keys=True, default=str, ensure_ascii=False).encode()).hexdigest())
        bad = set(args) - set(t.args)
        if bad:
            raise ToolError(f"{name}에 없는 인자: {', '.join(sorted(bad))}")  # 서버 값(token·brand_id)을 AI가 못 넣게
        with self._lock:
            if key in self._seen:
                raise ToolError(f"같은 도구를 같은 인자로 두 번 부를 수 없습니다: {name}")
            if self._count.get(name, 0) >= t.limit:
                raise ToolError(f"{name} 호출 한도({t.limit}번)를 넘었습니다")
            self._seen.add(key)
            self._count[name] = self._count.get(name, 0) + 1
        began = time.monotonic()
        try:
            out = t.fn(self, **args)
        except ToolError:
            raise
        except Exception as e:  # noqa: BLE001 도구 하나의 오류가 전체를 죽이지 않게
            self.log.append({"tool": name, "ok": False, "error": type(e).__name__, "ms": round((time.monotonic() - began) * 1000)})
            return {"ok": False, "error": type(e).__name__}
        self.log.append({"tool": name, "ok": True, "ms": round((time.monotonic() - began) * 1000)})
        return out


# ---- 알아보기 (read) ---------------------------------------------------------------------

WORD = re.compile(r"[가-힣a-zA-Z0-9]{2,}")


def chunks_of(brand: dict[str, str], products: list[dict]) -> list[dict]:
    """브랜드 칸·제품 값을 조각으로 나눕니다 (출처 이름 붙임). 지금은 요청 안에서만 만들고 저장하지 않습니다 (brand_chunks 저장은 [결정 필요])."""
    out = []
    for k, v in (brand or {}).items():
        text = str(v or "").strip()
        for i in range(0, len(text), 400):
            if text[i:i + 400].strip():
                out.append({"source": f"브랜드:{k}", "text": text[i:i + 400]})
    for p in products or []:
        name = str(p.get("name") or p.get("이름") or "")
        body = ", ".join(f"{k} {v}" for k, v in p.items() if k not in ("name", "이름") and v)
        if body:
            out.append({"source": f"제품:{name}", "text": body[:400]})
    return out


def _score(query: str, text: str) -> int:
    q = set(WORD.findall(query.lower()))
    t = text.lower()
    return sum(1 for w in q if w in t)


@tool("search_brand", "read", "브랜드가 확인한 소개·제품 값에서 질문과 관련된 글 조각을 찾는다 (출처 포함)", {"query": "찾을 내용", "k": "가져올 개수 (1~5)"}, limit=4)
def search_brand(box: Toolbox, query: str = "", k="3") -> dict:
    k = max(1, min(5, int(str(k)) if str(k).isdigit() else 3))
    scored = [(s, c) for c in chunks_of(box.ctx.get("brand") or {}, box.ctx.get("products") or []) if (s := _score(str(query), c["text"])) > 0]
    top = sorted(scored, key=lambda t: -t[0])[:k]
    return {"ok": True, "chunks": [{"source": c["source"], "text": rules.mask(c["text"])} for _, c in top]}


@tool("search_source", "read", "방금 올린 자료의 원문에서 질문과 관련된 줄을 찾는다 (읽다가 빈 칸을 다시 찾을 때)", {"query": "찾을 내용 (예: 무게, 최소 주문)", "k": "가져올 개수 (1~5)"}, limit=4)
def search_source(box: Toolbox, query: str = "", k="3") -> dict:
    k = max(1, min(5, int(str(k)) if str(k).isdigit() else 3))
    lines = [x.strip() for t in box.ctx.get("source") or [] for x in str(t).splitlines() if x.strip()]
    scored = [(s, i) for i, x in enumerate(lines) if (s := _score(str(query), x)) > 0]
    top = sorted(scored, key=lambda t: -t[0])[:k]
    return {"ok": True, "lines": [rules.mask(" ".join(lines[max(0, i - 1):i + 2]))[:300] for _, i in top]}


@tool("view_file", "read", "올린 사진의 한 부분을 크게 본다 (글자가 작거나 흐릿한 곳을 다시 읽을 때). 사진 파일만 됩니다", {"file": "파일 번호 (숫자)", "region": "보고 싶은 영역 x0,y0,x1,y1 (0~100 퍼센트. 예: 0,50,50,100)"}, limit=3)
def view_file(box: Toolbox, file="", region="0,0,100,100") -> dict:
    import io

    from PIL import Image
    raw = (box.ctx.get("images") or {}).get(str(file).strip())
    if not raw:
        return {"ok": False, "error": "그런 사진 파일이 없습니다 (사진만 크게 볼 수 있음)"}
    try:
        x0, y0, x1, y1 = [max(0.0, min(100.0, float(v))) for v in str(region).split(",")[:4]]
        img = Image.open(io.BytesIO(raw)).convert("RGB")
        w, h = img.size
        box_px = (int(w * x0 / 100), int(h * y0 / 100), max(int(w * x1 / 100), int(w * x0 / 100) + 16), max(int(h * y1 / 100), int(h * y0 / 100) + 16))
        crop = img.crop(box_px)
        crop.thumbnail((1400, 1400))
        out = io.BytesIO()
        crop.save(out, "JPEG", quality=88)
    except Exception:  # noqa: BLE001
        return {"ok": False, "error": "영역을 읽지 못했습니다"}
    box.ctx.setdefault("views", []).append(out.getvalue())
    return {"ok": True, "note": f"{len(box.ctx['views'])}번째 확대 그림을 다음 질문에 함께 보냅니다"}


@tool("get_facts", "read", "이 제품들의 확인된 사실 값(이름·소재·무게·최소 주문·납기)을 읽는다", {}, limit=1)
def get_facts(box: Toolbox) -> dict:
    return {"ok": True, "facts": box.ctx.get("facts") or {}, "products": [str(p.get("name") or p.get("이름") or "") for p in box.ctx.get("products") or []]}


@tool("get_group", "read", "매칭된 안경원 그룹의 이름·성향·주 카드·앞세울 제품을 읽는다 (안경원 이름·연락처 없음)", {}, limit=1)
def get_group(box: Toolbox) -> dict:
    return {"ok": True, "group": rules.mask_all(box.ctx.get("group") or {})}


@tool("search_refs", "read", "디자인 참고자료(틀 요약)를 찾는다. 베끼지 않고 분위기·구성 참고로만 쓴다", {"query": "원하는 분위기·구성", "kind": "page 또는 catalog"}, limit=2)
def search_refs(box: Toolbox, query: str = "", kind: str = "page") -> dict:
    from src.agent import tasks  # 순환 import 방지
    out = []
    for key, name in tasks.TEMPLATES.items():
        t = tasks.template(key)
        words = " ".join([name.replace("_", " "), *tasks.TEMPLATE_WORDS.get(key, ())])
        out.append((_score(str(query), words), {"tpl": key, "name": name, "words": list(tasks.TEMPLATE_WORDS.get(key, ()))[:4],
                                                "css_head": t["css"][:700], "html_head": t["html"][:500]}))
    top = sorted(out, key=lambda t: -t[0])[:3]
    return {"ok": True, "refs": [r for _, r in top]}


# ---- 만들기·검사 (make) ------------------------------------------------------------------

@tool("check_copy", "make", "문구가 사실 값에 근거하는지·과장·연락처가 없는지 검사한다 (코드, AI 아님)", {"ko": "검사할 한국어 문장", "en": "영어 문구(선택)"}, limit=6)
def check_copy(box: Toolbox, ko: str = "", en: str = "") -> dict:
    why = rules.bad_line(f"{en} {ko}", box.ctx.get("facts") or {})
    return {"ok": True, "pass": not why, "why": why}


@tool("check_page", "make", "페이지 HTML·CSS에 스크립트·바깥 주소·금지 요소가 없는지 검사한다 (코드, AI 아님)", {"css": "CSS", "html": "HTML"}, limit=4)
def check_page(box: Toolbox, css: str = "", html: str = "") -> dict:
    why = rules.bad_page(str(css), str(html))
    return {"ok": True, "pass": not why, "why": why}


@tool("wear_photo", "make", "AI 모델 착샷을 만든다 (안경 사진이 있을 때만). 모델 1~8, 장면 studio·beige·sky·dark·white·cafe·street·office", {"model": "모델 번호 1~8", "scene": "장면"}, limit=2)
def wear_photo(box: Toolbox, model: str = "1", scene: str = "studio") -> dict:
    from src.agent import wearing
    glasses = box.ctx.get("glasses")
    if not glasses:
        return {"ok": False, "error": "no_photo"}
    model = model if model in {"1", "2", "3", "4", "5", "6", "7", "8"} else "1"
    scene = scene if scene in {"studio", "beige", "sky", "dark", "white", "cafe", "street", "office"} else "studio"
    made = wearing.make(glasses, "wear", model, "front", scene, 7)
    return {"ok": True, "image": made["image"], "check": made["check"]}
