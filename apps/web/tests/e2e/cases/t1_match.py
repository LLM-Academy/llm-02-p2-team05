"""T1 매칭 (브랜드 웹: 브랜드 → 안경원 순위). 기준: done_criteria_v3 2절 T1, 목록 apps/admin/sql/check_items_v1.json.

지어낸 안경 1개와 안경원 A·B·C(apps/server/tests/fixtures/shops_abc.json)를 예시 화면(?screen=match)에 넣고 AI 없이 돌립니다.
T1-08~12(안경원 그룹핑 운영)는 기능이 생기기 전까지 ready=False (docs/agent/20261216_shop_grouping_ops_v1.md 5절).
"""

import json

from e2e_common import WAIT, case, fixture, step
from playwright.sync_api import Page, expect

# 안경원이 고를 수 있는 값 (apps/web/js/match.js shopAttrs). 고를 수 있는 칸이 아닌 숫자는 가장 가까운 아래 값으로 맞춥니다
LIMITS = {"weight": [14, 18, 22], "moq": [30, 50, 100], "lead": [30, 60, 90]}


def _snap(attrs: dict) -> dict:
    out = {k: v for k, v in attrs.items() if k not in LIMITS}
    for k, steps in LIMITS.items():
        below = [s for s in steps if k in attrs and s <= attrs[k]]
        if below:
            out[k] = str(max(below))  # 아래 값이 없으면 칸을 비움 (그 조건을 안 고른 것으로)
    return out


def _data():
    d = json.loads(fixture("shops_abc.json").read_text(encoding="utf-8"))
    shops = [{"id": s["id"], "name": s["name"], "area": "가상 동네", "ages": s["ages"], "price": s["price"], "styles": [], "intro": "",
              "want": _snap(s["want"]), "stock": s["stock"]} for s in d["shops"]]
    return d, shops


def _open_match(page: Page, base: str, shops: list, product: dict, target: list):
    """예시 화면을 열고 안경원 목록과 안경 값을 지어낸 것으로 바꾼 뒤 매칭 화면을 그림."""
    page.goto(base + "/?screen=match")
    page.wait_for_function("typeof MK !== 'undefined' && typeof S !== 'undefined' && typeof render === 'function'", timeout=WAIT)
    page.evaluate("""([shops, product, target]) => {
        MK = { state: "ok", at: Infinity, shops, sent: [], asks: [] };
        Object.assign(S.a, product);
        DB.brand.target = target;
        look("match");
    }""", [shops, product, target])


def _rows(page: Page) -> list[tuple[str, bool]]:
    """화면에 나온 순서대로 (안경원 이름, '맞음'이면 True)."""
    return page.evaluate("""() => [...document.querySelectorAll('.mt-row')].map((r) => [r.querySelector('.mt-name strong').textContent, !r.classList.contains('off')])""")


@case("T1", items=["T1-01"])
def match_order_abc(page: Page, base: str):
    """안경원 A·B·C: 순서 A > B > C, C는 '맞음'이 아님 (AI 끔, 결정적)."""
    d, shops = _data()
    _open_match(page, base, shops, d["product"], d["brand_target"])
    expect(page.locator(".mt-row")).to_have_count(3, timeout=WAIT)  # 들어오면 알아서 찾음 (단추를 누르지 않음)
    step(page, "매칭 결과")
    rows = _rows(page)
    names = [n for n, _ in rows]
    assert names == [s["name"] for s in shops], f"순서가 A > B > C가 아님: {names}"
    fit = dict(rows)
    assert fit[shops[0]["name"]] and fit[shops[1]["name"]], f"A·B가 '맞음'이 아님: {rows}"
    assert not fit[shops[2]["name"]], f"C가 '맞음'으로 나옴: {rows}"


@case("T1", items=["T1-07"])
def match_stale_refind(page: Page, base: str):
    """매칭한 뒤 안경원 목록이 바뀌면 알아서 다시 찾음 (예전 '다시 매칭해 주세요' 안내는 없어짐). 바뀌지 않으면 다시 찾지 않음."""
    d, shops = _data()
    _open_match(page, base, shops, d["product"], d["brand_target"])
    expect(page.locator(".mt-row")).to_have_count(3, timeout=WAIT)
    expect(page.get_by_text("다시 매칭해 주세요")).to_have_count(0)
    at = page.evaluate("DB.match[matchAt].at")
    step(page, "처음 찾은 결과")
    page.evaluate("() => render()")
    assert page.evaluate("DB.match[matchAt].at") == at, "바뀐 것이 없는데 다시 찾음"
    extra = dict(shops[0], id="D", name="가상 안경원 D")
    page.evaluate("(x) => { MK = { ...MK, shops: [...MK.shops, x] }; render(); }", extra)
    expect(page.locator(".mt-row")).to_have_count(4, timeout=WAIT)  # 목록이 바뀐 것을 알고 다시 찾음
    step(page, "안경원 목록이 바뀌어 다시 찾음")
    page.evaluate("() => { MK = { ...MK, shops: MK.shops.slice(0, 3) }; render(); }")
    expect(page.locator(".mt-row")).to_have_count(3, timeout=WAIT)  # 되돌리면 되돌린 목록으로 다시 찾음


@case("T1", items=["T1-01"])
def match_view_parts(page: Page, base: str):
    """새 매칭 화면: 위쪽 띠(제목·다시 찾기·찾은 때), 순위 줄, ⓘ 작은 창이 Esc로 닫히고 포커스가 돌아옴. AI 점수가 없으면 막대가 없음."""
    d, shops = _data()
    _open_match(page, base, shops, d["product"], d["brand_target"])
    expect(page.locator(".mt-row")).to_have_count(3, timeout=WAIT)
    expect(page.locator(".mt-hero h2")).to_contain_text("이 안경원들부터 제안해 보세요")
    expect(page.locator(".mt-hero-r small")).to_contain_text("에 찾음")
    expect(page.get_by_role("button", name="↻ 다시 찾기")).to_be_enabled()
    assert page.locator(".mt-meter b").count() == 0, "AI 점수가 없는데 막대 숫자가 나옴"
    first = page.locator(".mt-row").first
    first.locator(".mt-i").click()
    expect(page.locator(".mt-why")).to_have_count(1)
    step(page, "ⓘ 작은 창")
    page.keyboard.press("Escape")
    expect(page.locator(".mt-why")).to_have_count(0)
    assert page.evaluate("document.activeElement?.classList.contains('mt-i')"), "닫은 뒤 ⓘ로 포커스가 돌아오지 않음"
    first.locator(".mt-i").click()
    page.locator(".mt-hero h2").click()  # 바깥을 누르면 닫힘
    expect(page.locator(".mt-why")).to_have_count(0)


# 안경원 그룹핑 운영 (docs/agent/20261216_shop_grouping_ops_v1.md 5절). 기능이 없어 돌리지 않고 미구현으로 남깁니다.
# T1-08 group_incremental_add, T1-09 group_regroup_stable은 하네스(cases/t1_match.json)에 있습니다.
@case("T1", items=["T1-10"], ready=False)
def group_history_snapshot(page: Page, base: str): ...


@case("T1", items=["T1-11"], ready=False)
def group_change_marks_unsent(page: Page, base: str): ...


@case("T1", items=["T1-12"], ready=False)
def group_discard_no_change(page: Page, base: str): ...
