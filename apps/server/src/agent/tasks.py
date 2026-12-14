"""AI마다 하는 일. 기획: docs/agent/20261211_agent_architecture_v1.md"""

import re
from pathlib import Path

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


MAX_STRENGTHS, MAX_MUST = 8, 6  # 근거가 있는 강점은 모두 (화면이 넘치지 않게 8개까지)


def _evidence(x: dict, facts: dict[str, str]) -> list[str]:
    return [e for e in x.get("evidence") or [] if e in facts]


def summary(facts: dict[str, str]) -> dict:
    """요약 AI: 근거가 있는 강점을 모두 찾고, 그 강점에 맞춰 지금 홍보물에 꼭 넣을 내용을 고릅니다."""
    out = llm.ask("summary", {"facts": facts}, {
        "strengths": [{"name": "강점 이름. 숫자 없이 15자 안쪽", "evidence": ["facts의 이름"]}],
        "must": [{"name": "꼭 넣을 내용. 15자 안쪽", "why": "넣어야 하는 이유 한 줄 (40자 안쪽)", "evidence": ["facts의 이름"]}],
        "customer": "맞는 고객 한 줄. 근거가 없으면 빈칸", "nature": ("패션", "기능", "둘 다"),
        "conflicts": ["서로 어긋나는 점 한 줄"],
    })
    good, names = [], set()
    for s in out["strengths"]:
        ev, name = _evidence(s, facts), str(s.get("name") or "").strip()[:30]
        if ev and name and name not in names and not rules.bad_line(name, facts):
            good.append({"name": name, "evidence": ev})
            names.add(name)
    must = []
    for m in out["must"]:
        ev, name, why = _evidence(m, facts), str(m.get("name") or "").strip()[:30], str(m.get("why") or "").strip()[:80]
        if ev and name and not rules.bad_line(f"{name} {why}", facts):
            must.append({"name": name, "why": why, "evidence": ev})
    customer = "" if rules.bad_line(out["customer"], facts) else out["customer"]
    return {"strengths": good[:MAX_STRENGTHS], "must": must[:MAX_MUST], "customer": customer,
            "nature": out["nature"], "conflicts": out["conflicts"][:3]}


KINDS = {"optician": "안경 전문", "fashion": "패션몰", "general": "종합몰"}  # 화면(screens.js의 KINDS)과 같은 키


def kind(facts: dict[str, str], strengths: list[dict], nature: str = "") -> dict:
    """유형(카테고리) 추천 AI: 안경 전문 / 패션몰 / 종합몰 가운데 하나를 추천합니다. 고르는 것은 대표님입니다.

    기획: docs/agent/20261210_agent_plan_v3.md 4절 "입점 유형과 제품, 두 가지를 봅니다"."""
    out = llm.ask("kind", {"facts": facts, "strengths": strengths, "nature": nature}, {
        "pick": tuple(KINDS), "why": "이 유형을 추천하는 이유 한 줄 (50자 안쪽)", "evidence": ["facts의 이름"],
        "others": [{"kind": tuple(KINDS), "fit": "이 유형에도 맞는 점이나 안 맞는 점 한 줄 (40자 안쪽)"}],
    })
    why = str(out["why"]).strip()[:100]
    if rules.bad_line(why, facts):
        why = ""
    others = [{"kind": o["kind"], "fit": str(o.get("fit") or "")[:80]} for o in out["others"]
              if o.get("kind") in KINDS and o["kind"] != out["pick"] and not rules.bad_line(str(o.get("fit") or ""), facts)]
    return {"pick": out["pick"], "why": why, "evidence": _evidence(out, facts), "others": others[:2]}


MAX_SHOPS = 10  # 판매처 추천은 맞는 곳을 모두 (화면이 넘치지 않게 10곳까지)


def shops(facts: dict[str, str], wants: dict, candidates: list[dict]) -> dict:
    """판매처 추천 AI: 목록 안에서만, 맞는 곳을 모두 맞는 순서로."""
    out = llm.ask("shops", {"facts": facts, "wants": wants, "shops": candidates}, {
        "picks": [{"id": "shops의 id", "fit": ("잘 맞음", "맞음"), "reason": "이유 한 줄 (40자 안쪽)", "unknown": "아직 모르는 것 한 줄. 없으면 빈칸"}],
    })
    ids, good = {str(c.get("id")) for c in candidates}, {}
    known = {**facts, "wants": str(wants), "shops": str(candidates)}
    for p in out["picks"]:
        if p.get("id") in ids and p["id"] not in good and not rules.bad_line(f"{p.get('reason', '')} {p.get('unknown', '')}", known):
            good[p["id"]] = {"id": p["id"], "fit": p.get("fit") if p.get("fit") in ("잘 맞음", "맞음") else "맞음",
                             **{k: str(p.get(k) or "")[:80] for k in ("reason", "unknown")}}
    return {"picks": list(good.values())[:MAX_SHOPS]}


def live(facts: dict[str, str], changed: list[str]) -> dict:
    """입력 검사 AI: 브랜드·제품 정보를 적는 동안 맞는지 보고, 더 적을 것과 쓸 만한 문구를 알려 줍니다.

    빨리 답해야 해서 작은 모델만 씁니다. 숫자 범위 같은 정해진 검사는 화면이 먼저 하고, 여기서는 값끼리 맞는지를 봅니다."""
    if not facts:
        return {"problems": [], "tips": [], "lines": []}
    out = llm.ask("live", {"facts": facts, "changed": changed}, {
        "problems": [{"name": "문제가 있는 facts의 이름", "why": "무엇이 이상한지 한 줄 (40자 안쪽)"}],
        "tips": [{"name": "더 적으면 좋은 칸 이름", "why": "적으면 무엇이 좋아지는지 한 줄 (40자 안쪽)"}],
        "lines": [{"ko": "홍보물에 쓸 만한 한국어 문장 하나", "evidence": ["facts의 이름"]}],
    })
    problems = [{"name": p["name"], "why": str(p.get("why") or "")[:80]} for p in out["problems"]
                if p.get("name") in facts and p.get("why")][:3]
    tips = [{"name": str(t.get("name") or "")[:20], "why": str(t.get("why") or "")[:80]} for t in out["tips"]
            if t.get("name") and t.get("why") and t["name"] not in facts and not rules.bad_line(str(t["why"]), facts)][:3]
    lines = []
    for x in out["lines"]:
        ev, ko = _evidence(x, facts), str(x.get("ko") or "").strip()[:120]
        if ev and ko and not rules.bad_line(ko, facts):
            lines.append({"ko": ko, "evidence": ev})
    return {"problems": problems, "tips": tips, "lines": lines[:3]}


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


# 디자인 틀: 팀이 만든 상세페이지 시안 3종(apps/web/templates/mockups)과 카탈로그 틀 5종(apps/web/templates/catalog)을
# 디자인 AI의 규칙대로 다시 쓴 예시 (designs/). 서버는 apps/server만 배포되어 apps/web의 파일을 읽을 수 없습니다.
DESIGNS = Path(__file__).parent / "designs"
TEMPLATES = {"a": "a_gallery", "b": "b_blueprint", "c": "c_atelier", "d": "d_swiss_mono",
             "e": "e_cobalt_pop", "f": "f_night_spec", "g": "g_wear_story", "h": "h_terra_index"}
# 대표님 요청(note)에 이 말이 있으면 그 틀을 고릅니다. 앞의 틀부터 봅니다.
TEMPLATE_WORDS = {
    "a": ("잡지", "갤러리", "흑백"), "b": ("설계도", "사양서", "네이비", "타일"), "c": ("공방", "숲", "자연스럽", "초록"),
    "d": ("스위스", "모노", "미니멀", "칸으로"), "e": ("팝", "코발트", "발랄", "핑크", "경쾌"),
    "f": ("고급", "어둡", "나이트", "블랙", "금색"), "g": ("착용 사진", "착샷", "베이지", "올리브"),
    "h": ("테라코타", "인덱스", "한눈에", "주황"),
}
TPL_MARK = re.compile(r"\btpl-([a-h])\b")


def template(key: str) -> dict:
    """틀 파일을 불러와 디자인 AI에게 보일 모양(css, html)으로 나눕니다."""
    text = re.sub(r"<!--.*?-->", "", (DESIGNS / f"{TEMPLATES[key]}.html").read_text(encoding="utf-8"), flags=re.S)
    css, html = re.fullmatch(r"\s*<style>(.*?)</style>(.*)", text, flags=re.S).groups()
    return {"tpl": key, "name": TEMPLATES[key], "css": css.strip(), "html": html.strip()}


def named_template(note: str) -> str | None:
    """note가 틀을 직접 말했는지. "틀 F", "F안", "나이트 스펙처럼" 같은 말."""
    if m := re.search(r"(?:틀|시안)\s*([a-hA-H])(?![a-zA-Z])|(?<![a-zA-Z])([a-hA-H])\s*(?:틀|안)(?!경)", note):
        return (m.group(1) or m.group(2)).lower()
    return next((k for k, words in TEMPLATE_WORDS.items() if any(w in note for w in words)), None)


def pick_template(facts: dict[str, str], shop: dict, note: str, now: dict | None, parts: list | None) -> str:
    """고를 틀. note가 말한 틀 → (note가 일부만 고치면) 지금 틀 → AI가 사진과 판매처를 보고 고른 틀(지금과 다른 것)."""
    if key := named_template(note):
        return key
    old = (m.group(1) if (m := TPL_MARK.search(str((now or {}).get("html", "")))) else None)
    if old and note.strip():
        return old
    try:
        key = llm.ask("design_pick", {"facts": facts, "shop": shop, "note": note, "avoid": old},
                      {"tpl": tuple(TEMPLATES), "why": "고른 이유 한 줄"}, parts=parts)["tpl"]
    except llm.AIError:
        key = None
    if key not in TEMPLATES or key == old:
        keys = list(TEMPLATES)
        key = keys[(keys.index(old) + 1) % len(keys)] if old else "a"
    return key


def mark_template(html: str, key: str) -> str:
    """첫 section의 class에 tpl-<틀>을 붙여, 다음에 고칠 때 어느 틀이었는지 압니다."""
    html = re.sub(r"\btpl-[a-h]\b\s?", "", html)
    if not (m := re.search(r"<section\b[^>]*>", html)):
        return html
    tag = m.group(0)
    new = re.sub(r'class="', f'class="tpl-{key} ', tag, count=1) if 'class="' in tag else f'<section class="tpl-{key}"{tag[8:]}'
    return html[:m.start()] + new + html[m.end():]


def design(facts: dict[str, str], shop: dict, note: str = "", now: dict | None = None,
           slots: dict[str, str] | None = None, photos: dict[str, str] | None = None, photo: bytes | None = None) -> dict:
    """디자인 AI: 상세페이지의 HTML과 CSS, 그리고 카탈로그와 링크에 쓸 색과 글꼴.

    틀을 하나 골라 그 틀 파일(ref)을 함께 보내고, AI는 그 틀을 이 제품에 맞게 고쳐 씁니다.
    HTML을 쓸 수 없으면 css와 html을 비워 돌려주고, 화면은 색과 글꼴만 바꿉니다."""
    parts = [llm.image_part(docs.small_jpeg(photo, 768), "image/jpeg")] if photo else None
    key = pick_template(facts, shop, note, now, parts)
    llm.tell("template", tpl=key)
    shape = {"plan": "디자인 계획. 세 문장 안쪽", "css": "CSS", "html": "section으로 이루어진 HTML", **LOOK,
             "why": "이유 한 문장", "missed": "못 들어준 요청과 이유. 없으면 빈칸"}
    out = llm.ask("design", {"facts": facts, "shop": shop, "note": note, "slots": slots or {}, "photos": photos or {},
                             "now": now or None, "ref": template(key)},
                  shape, parts=parts, good=lambda x: not rules.bad_page(str(x["css"]), str(x["html"])))
    for k, v in LOOK.items():
        if out[k] not in v if isinstance(v, tuple) else not re.fullmatch(r"#[0-9a-fA-F]{6}", str(out[k])):
            raise llm.AIError("디자인을 만들지 못했습니다. 다시 해 주세요.")
    css, html, missed = str(out["css"]), str(out["html"]), str(out["missed"]).strip()[:200]
    if rules.bad_page(css, html):
        css, html, out["why"], missed = "", "", "", "새 배치는 만들지 못해 색과 글꼴만 바꿨습니다. 다시 해 주세요."
    return {"look": {k: out[k] for k in LOOK}, "css": css, "html": mark_template(html, key) if html else "",
            "why": str(out["why"])[:120], "missed": missed, "tpl": key}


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
