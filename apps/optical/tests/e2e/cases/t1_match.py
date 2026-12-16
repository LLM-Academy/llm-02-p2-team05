"""T1 매칭 (안경원 웹: 안경원 → 브랜드·안경 맞춤 추천). 기준: done_criteria_v3 2절 T1.

T1-03의 `brand_match_style_material`은 AI 답 채점이라 하네스(cases/t1_match.json)에 있습니다 (시험 이름은 세 곳에서 겹치지 않아야 함: test_check_frame.py).

예시 안경원(?demo)은 서버 AI를 부르지 않고 정해진 규칙(mall.js RULE)으로 추천하므로, 같은 이름의 하네스 시험(AI 답 채점)과 짝입니다.
"""

from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect

PICKS = """() => {
    const h = [...document.querySelectorAll('h2,h3')].find((x) => x.textContent.trim().startsWith('맞춤 안경'));
    return h ? [...h.closest('section').querySelectorAll('ul.goods > li > a > b')].map((b) => b.textContent.trim()) : [];
}"""


def _picks_for(page: Page, base: str, style: list[str]) -> list[str]:
    page.goto(base + "/?demo#picks")
    expect(page.get_by_role("heading", name="예시 안경원 A에 맞춘 추천")).to_be_visible(timeout=WAIT)
    page.evaluate("(s) => { meta().shop.style = s; location.hash = '#home'; location.hash = '#picks'; }", style)
    page.wait_for_function("(s) => meta().shop.style.join() === s.join()", arg=style, timeout=WAIT)
    page.wait_for_timeout(300)
    return page.evaluate(PICKS)


@case("T1", items=["T1-03"])
def brand_match_style_comfort(page: Page, base: str):
    """매장 기준이 착용감이면 14g 안경(예시 모델 C)이 맞춤 안경의 첫째."""
    got = _picks_for(page, base, ["fit"])
    step(page, "착용감")
    assert got and got[0] == "예시 모델 C", f"착용감인데 14g 안경이 첫째가 아님: {got}"
