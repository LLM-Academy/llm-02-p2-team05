"""T1·T3 새 에이전트 길: 매칭(/ai/match) → 상세페이지(기획안 + data-block 디자인) → 카탈로그가 옛 /ai/kind, /ai/shops 없이 이어짐.

AI 서버는 가짜로 가로챕니다(지어낸 답, 실제 AI 호출 없음). 불러진 /ai/ 경로를 모아 옛 길이 안 불렸는지 확인합니다.
기준: done_criteria_v3 T1-01(안경원 순서), T3-04(만든 상세페이지가 목록에 남음). 바뀐 길: 옛 /ai/shops → /ai/match, /ai/kind 없음, 옛 틀 → 기획안(A5)+구역(data-block, A7).
"""

import json

from e2e_common import WAIT, case, fixture, step
from playwright.sync_api import Page, expect

CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "authorization,content-type,accept", "access-control-allow-methods": "GET,POST,OPTIONS"}
UUIDS = ["00000000-0000-4000-8000-0000000000a1", "00000000-0000-4000-8000-0000000000b2", "00000000-0000-4000-8000-0000000000c3"]
LOOK = {"bg": "#ffffff", "tint": "#f4f2ed", "ink": "#111111", "accent": "#c2a163", "dark": "#111111", "font": "serif", "air": "normal", "hero": "full", "feat": "rows", "wear": "stack"}
HTML = '<section data-block="hero"><h1>지어낸 안경 소개</h1></section><section data-block="specs"><h2>사양</h2></section>'


def _shops() -> tuple[dict, list]:
    """지어낸 안경 1개와 안경원 A·B·C (apps/server/tests/fixtures/shops_abc.json). 안경원 번호는 uuid로 바꿔 서버 매칭 길을 탐."""
    d = json.loads(fixture("shops_abc.json").read_text(encoding="utf-8"))
    shops = [{"id": UUIDS[n], "name": s["name"], "area": "가상 동네", "ages": s["ages"], "price": s["price"], "styles": [], "intro": "", "want": {}, "stock": s["stock"]}
             for n, s in enumerate(d["shops"])]
    return d, shops


class Fake:
    """/ai/* 가짜 서버. 불러진 경로와 몸을 모읍니다."""

    def __init__(self, page: Page):
        self.calls: list[tuple[str, dict]] = []
        page.route("**/ai/**", self.handle)

    def handle(self, route):
        req = route.request
        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        path = req.url.split("/ai/", 1)[1].split("?")[0]
        try:
            body = json.loads(req.post_data or "{}")
        except ValueError:
            body = {}
        self.calls.append((path, body))
        out = {"status": {"text": True, "image": True},
               "match": {"shops": [{"id": i, "judged": True, "final": 90 - n * 20, "fit_base": 80, "interest": 0, "best_want_id": None, "reason": "지어낸 이유"}
                                    for n, i in enumerate(body.get("shop_ids", []))]},
               "promo_plan": {"source": "ai", "out": {"brief": {"message": "지어낸 한 줄", "sections": ["hero", "specs"]}}},
               "copy": {"copy": {"lead": {"ko": "지어낸 제목", "en": "Made-up title"}, "sub": None, "points": [], "brand": []}, "dropped": [], "checked": True},
               "design": {"look": LOOK, "css": "", "html": HTML, "blocks": ["hero", "specs"], "why": "지어낸 이유", "missed": "", "tpl": "a", "dropped": [], "checked": True},
               }.get(path, {})
        route.fulfill(content_type="application/json", headers=CORS, body=json.dumps(out, ensure_ascii=False))

    def paths(self) -> list[str]:
        return [p for p, _ in self.calls]


@case("T3", items=["T3-04"])
def agent_path_match_page_catalog(page: Page, base: str):
    """지어낸 안경 하나로 매칭 → 상세페이지 → 카탈로그. 유형 고르기·옛 /ai/shops·/ai/kind 없이 끝까지."""
    fake = Fake(page)
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    d, shops = _shops()
    page.goto(base + "/?screen=match")
    page.wait_for_function("typeof MK !== 'undefined' && typeof S !== 'undefined' && typeof render === 'function'", timeout=WAIT)
    page.evaluate("""([shops, product, target]) => {
        MK = { state: "ok", at: Infinity, shops, sent: [], asks: [] };
        Object.assign(S.a, product);
        DB.brand.target = target;
        look("match");
    }""", [shops, d["product"], d["brand_target"]])
    page.evaluate("() => { AI.text = true; AI.image = true; demo = false; sb = { auth: { getSession: async () => ({ data: { session: null } }) } }; render(); }")
    # 1. 매칭: 서버 /ai/match 점수만 씀
    # 위에서 AI를 켜고 다시 그렸으므로 알아서 /ai/match로 다시 찾음 (AI 없이 찾은 결과였기 때문)
    expect(page.locator(".mt-row")).to_have_count(3, timeout=WAIT)
    expect(page.locator(".mt-meter").first).to_have_attribute("aria-label", "맞는 정도 90점", timeout=WAIT)
    step(page, "매칭 결과 (/ai/match 점수)")
    assert "match" in fake.paths(), f"/ai/match를 부르지 않음: {fake.paths()}"
    assert "shops" not in fake.paths(), "옛 /ai/shops를 불렀음"
    # 2. 상세페이지: 유형을 고르지 않고 바로 만들어짐 (기획안 → 디자인에 구역)
    page.evaluate("() => { Object.assign(S, { kind: '', look: null, copy: null, vers: {} }); S.okInfo = infoKey(S); S.skip = ORDER.filter(isOpen); view = null; go('type'); }")
    page.wait_for_function("S.kind === 'optician' && !!S.look?.html", timeout=WAIT)
    page.wait_for_function("!AI.busy.design && !AI.busy.copy", timeout=WAIT)
    step(page, "상세페이지")
    assert page.evaluate("S.step") == "page", "유형 고르기 화면에 머무름"
    assert page.get_by_text("유형 고르기").count() == 0, "유형 고르기 화면이 남아 있음"
    design = [b for p, b in fake.calls if p == "design"]
    assert design and design[0].get("brief", {}).get("sections") == ["hero", "specs"], f"디자인 요청에 기획안(brief)이 없음: {design[:1]}"
    assert 'data-block="hero"' in page.evaluate("S.look.html"), "구역(data-block)이 있는 디자인이 아님"
    # 3. 카탈로그
    page.evaluate("() => look('cata')")
    page.wait_for_function("view === 'cata' && catItems().length >= 1", timeout=WAIT)
    step(page, "카탈로그")
    assert not {"kind", "shops"} & set(fake.paths()), f"옛 길을 불렀음: {fake.paths()}"
    assert not errors, f"화면 오류: {errors}"
