"""AI마다 하는 일. 기획: docs/agent/20261211_agent_architecture_v1.md"""

import re

from src.agent import files as docs
from src.agent import llm, rules

FOUND = {"key": rules.PRODUCT, "value": "화면에서 쓰는 값", "quote": "이 값을 찾은 원문 그대로. 사진에서 봤으면 빈칸"}
BRAND_FOUND = {**FOUND, "key": rules.BRAND}
LINE = {"en": "영어 문장", "ko": "같은 뜻의 한국어 문장", "evidence": ["근거가 된 facts의 이름"]}


def read_files(uploads: list[tuple[str, bytes]], note: str) -> dict:
    """제품 AI·브랜드 AI: 파일과 글에서 정보를 찾아 칸을 채웁니다."""
    parts, texts, info = [], [note] if note.strip() else [], []
    for i, (name, data) in enumerate(uploads):
        try:
            kind, text, raw = docs.read(name, data)
        except docs.FileError as e:
            info.append({"name": name, "error": str(e)})
            continue
        info.append({"name": name, "kind": kind})
        if text:
            texts.append(text)
        if raw:
            parts += [{"text": f"파일 {i + 1} ({kind})"}, llm.image_part(raw, "image/jpeg" if kind == "photo" else "application/pdf")]
    source = rules.mask("\n\n".join(texts))
    if not source.strip() and not parts:
        return {"files": info, "products": [], "brand": [], "glasses": []}
    out = llm.ask("read_files", {"text": source}, {
        "products": [{"fields": [FOUND]}], "brand": [BRAND_FOUND],
        "glasses": [{"file": "안경 제품 사진인 파일 번호 (숫자)", "view": ("front", "a45", "side", "zoom", "wear")}],
    }, parts=parts)

    def keep(fields, allowed):
        got = {}
        for f in fields or []:
            key, quote = f.get("key"), str(f.get("quote") or "").strip()
            value = rules.clean_value(key, f.get("value")) if key in allowed else None
            if value is None or key in got:
                continue
            sure = rules.in_source(quote, source)
            if not sure and not parts:  # 글만 올렸는데 원문에 없으면 지어낸 것
                continue
            got[key] = {"key": key, "value": value, "quote": quote if sure else "", "sure": sure}
        return list(got.values())

    products = [p for p in (keep(p.get("fields"), rules.PRODUCT) for p in out["products"][:10]) if p]
    glasses = []
    for g in out["glasses"]:
        n = str(g.get("file", "")).strip()
        if n.isdigit() and 1 <= int(n) <= len(info) and info[int(n) - 1].get("kind") == "photo":
            glasses.append({"file": int(n) - 1, "view": g.get("view")})
    return {"files": info, "products": products, "brand": keep(out["brand"], rules.BRAND), "glasses": glasses}


def summary(facts: dict[str, str]) -> dict:
    """요약 AI: 강점 최대 3개와 근거, 맞는 고객."""
    out = llm.ask("summary", {"facts": facts}, {
        "strengths": [{"name": "강점 이름. 숫자 없이 15자 안쪽", "evidence": ["facts의 이름"]}],
        "customer": "맞는 고객 한 줄. 근거가 없으면 빈칸", "nature": ("패션", "기능", "둘 다"),
        "conflicts": ["서로 어긋나는 점 한 줄"],
    })
    good = []
    for s in out["strengths"]:
        ev = [e for e in s.get("evidence", []) if e in facts]
        if ev and s.get("name") and not rules.bad_line(s["name"], facts):
            good.append({"name": s["name"], "evidence": ev})
    customer = "" if rules.bad_line(out["customer"], facts) else out["customer"]
    return {"strengths": good[:3], "customer": customer, "nature": out["nature"], "conflicts": out["conflicts"][:3]}


def shops(facts: dict[str, str], wants: dict, candidates: list[dict]) -> dict:
    """판매처 추천 AI: 목록 안에서만 최대 3곳."""
    out = llm.ask("shops", {"facts": facts, "wants": wants, "shops": candidates}, {
        "picks": [{"id": "shops의 id", "reason": "이유 한 줄 (40자 안쪽)", "unknown": "아직 모르는 것 한 줄. 없으면 빈칸"}],
    })
    ids, good = {str(c.get("id")) for c in candidates}, {}
    known = {**facts, "wants": str(wants), "shops": str(candidates)}
    for p in out["picks"]:
        if p.get("id") in ids and p["id"] not in good and not rules.bad_line(p.get("reason", ""), known):
            good[p["id"]] = {k: p.get(k, "") for k in ("id", "reason", "unknown")}
    return {"picks": list(good.values())[:3]}


def copy(facts: dict[str, str], shop: dict, now: dict | None = None, note: str = "") -> dict:
    """문구 AI → 코드 검사 → 검수 AI. 걸린 문장은 빼고 이유를 알려 줍니다."""
    out = llm.ask("copy", {"facts": facts, "shop": shop, "now": now, "request": note}, {
        "lead": LINE, "sub": LINE, "points": [LINE], "brand": [LINE],
    }, smart=True)
    dropped = []

    def ok(x) -> dict | None:
        if not isinstance(x, dict) or not x.get("en") or not x.get("ko"):
            return None
        ev = [e for e in x.get("evidence", []) if e in facts]
        why = rules.bad_line(f"{x['en']} {x['ko']}", facts) or ("" if ev else "근거가 없음")
        if why:
            dropped.append({"text": x["ko"], "why": why})
            return None
        return {"en": x["en"][:240], "ko": x["ko"][:240], "evidence": ev}

    result = {"lead": ok(out["lead"]), "sub": ok(out["sub"]),
              "points": [y for x in out["points"][:5] if (y := ok(x))], "brand": [y for x in out["brand"][:3] if (y := ok(x))]}
    lines = [x for x in (result["lead"], result["sub"], *result["points"], *result["brand"]) if x]
    llm.tell("rules", dropped=dropped)
    bad, checked = {}, True
    try:
        found = llm.ask("check", {"facts": facts, "lines": [{"n": i, "en": x["en"], "ko": x["ko"]} for i, x in enumerate(lines)]},
                        {"problems": [{"n": "문장 번호 (숫자)", "why": "이유 한 줄"}]}, smart=True)["problems"]
        for b in found:
            if str(b.get("n", "")).isdigit() and int(b["n"]) < len(lines):
                bad[int(b["n"])] = b.get("why") or "근거를 확인하지 못함"
    except llm.AIError:
        checked = False  # 검수가 안 되면 통과로 치지 않고 화면에 알립니다
    dropped += [{"text": lines[i]["ko"], "why": why} for i, why in bad.items()]
    gone = {id(lines[i]) for i in bad}
    live = lambda x: x is not None and id(x) not in gone
    for k in ("lead", "sub"):
        result[k] = result[k] if live(result[k]) else None
    for k in ("points", "brand"):
        result[k] = [x for x in result[k] if live(x)]
    return {"copy": result, "dropped": dropped, "checked": checked}


def message(facts: dict[str, str], shop: dict) -> dict:
    """영업 문구 AI: 판매처에 보낼 글. 보내기는 대표님이 직접 합니다."""
    out = llm.ask("message", {"facts": facts, "shop": shop}, {"subject": "제목 한 줄", "lines": ["본문 문장 하나"]}, smart=True)
    known = {**facts, "shop": str(shop)}
    lines = [x for x in out["lines"][:10] if x and not rules.bad_line(x, known)]
    subject = out["subject"] if not rules.bad_line(out["subject"], known) else facts.get("이름", "")
    if not lines:
        raise llm.AIError("쓸 수 있는 글이 나오지 않았습니다. 다시 해 주세요.")
    return {"subject": subject, "body": "\n".join(lines)}


LOOK = {
    **{k: f"{k} #rrggbb" for k in ("bg", "tint", "ink", "accent", "dark")},
    "font": ("sans", "serif", "dodum", "batang"), "air": ("tight", "normal", "wide"),
    "hero": ("full", "title", "split"), "feat": ("rows", "cards"), "wear": ("stack", "grid"),
}


def design(facts: dict[str, str], shop: dict, note: str = "", now: dict | None = None,
           slots: dict[str, str] | None = None, photos: dict[str, str] | None = None, photo: bytes | None = None) -> dict:
    """디자인 AI: 상세페이지의 HTML과 CSS, 그리고 카탈로그와 링크에 쓸 색과 글꼴.

    HTML을 쓸 수 없으면 css와 html을 비워 돌려주고, 화면은 색과 글꼴만 바꿉니다."""
    parts = [llm.image_part(docs.small_jpeg(photo, 768), "image/jpeg")] if photo else None
    shape = {"plan": "디자인 계획. 세 문장 안쪽", "css": "CSS", "html": "section으로 이루어진 HTML", **LOOK,
             "why": "이유 한 문장", "missed": "못 들어준 요청과 이유. 없으면 빈칸"}
    out = llm.ask("design", {"facts": facts, "shop": shop, "note": note, "slots": slots or {}, "photos": photos or {}, "now": now or None},
                  shape, parts=parts, good=lambda x: not rules.bad_page(str(x["css"]), str(x["html"])))
    for k, v in LOOK.items():
        if out[k] not in v if isinstance(v, tuple) else not re.fullmatch(r"#[0-9a-fA-F]{6}", str(out[k])):
            raise llm.AIError("디자인을 만들지 못했습니다. 다시 해 주세요.")
    css, html, missed = str(out["css"]), str(out["html"]), str(out["missed"]).strip()[:200]
    if rules.bad_page(css, html):
        css, html, out["why"], missed = "", "", "", "새 배치는 만들지 못해 색과 글꼴만 바꿨습니다. 다시 해 주세요."
    return {"look": {k: out[k] for k in LOOK}, "css": css, "html": html, "why": str(out["why"])[:120], "missed": missed}


TOOLS = ("write_copy", "set_design", "toggle", "set_fact", "ask_owner", "finish")
MAX_STEPS = 5
FACT_NAMES = {"size": "크기", "weight": "무게", "moq": "최소 주문", "lead": "납기"}  # 화면(ai.js)의 facts 이름


def chat(text: str, facts: dict[str, str], shop: dict, page: dict, now: dict | None) -> dict:
    """기획 AI: 대표님 요청을 보고 도구를 하나씩 골라 씁니다. 승인과 보내기는 도구에 없습니다."""
    log, actions, dropped, reply, checked = [], [], [], "", True
    for _ in range(MAX_STEPS):
        step = llm.ask("planner", {"request": text, "facts": facts, "page": page, "copy": now, "done": log}, {
            "tool": TOOLS, "why": "이유 한 줄", "value": "도구에 넣을 값", "key": "set_fact에서 바꿀 칸. 아니면 빈칸",
        }, smart=True)
        tool, value, key = step["tool"], step["value"], step["key"]
        if tool in ("finish", "ask_owner"):
            reply = value
            break
        if any(x["tool"] == tool and x["value"] == value for x in log):  # 같은 일을 되풀이하면 멈춤
            break
        note = "됨"
        said = set(rules.NUMBER.findall(text + " " + facts.get(FACT_NAMES.get(key, ""), "").replace("-", " ")))
        fact = rules.clean_value(key, value) if key in FACT_NAMES else None
        if tool == "write_copy":
            r = copy(facts, shop, now, value)
            now = {k: r["copy"][k] or (now or {}).get(k) for k in r["copy"]}
            checked, dropped = checked and r["checked"], dropped + r["dropped"]
            actions.append({"do": "copy", "copy": now})
        elif tool == "set_design":
            actions.append({"do": "design", "note": (value or text)[:200]})  # 오래 걸려 화면이 이어서 /ai/design을 부릅니다
            note = "화면이 이어서 만드는 중. 다시 부르지 않음"
        elif tool == "toggle" and value in ("big", "minimal", "short"):
            actions.append({"do": "toggle", "value": value, "on": not page.get(value)})
        elif tool == "set_fact" and fact and set(rules.NUMBER.findall(fact)) <= said:  # 대표님이 말한 숫자만
            actions.append({"do": "fact", "key": key, "value": fact})
            facts = {**facts, FACT_NAMES[key]: fact}
        else:
            note = "할 수 없는 일"
        log.append({"tool": tool, "value": value, "why": step["why"], "result": note})
    return {"actions": actions, "log": log, "reply": reply, "dropped": dropped, "checked": checked}
