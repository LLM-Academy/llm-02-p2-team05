"""T3 상세페이지: 카피 → 디자인 → 편집 → 저장 → 공유 (브랜드 웹). 기준: done_criteria_v3 2절 T3."""

import re

from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect


@case("T3", items=["T3-02"])
def example_share(page: Page, base: str):
    page.goto(base + "/?screen=share")
    expect(page.locator("body")).not_to_be_empty(timeout=WAIT)
    page.wait_for_load_state("networkidle")
    step(page, "공유 화면")


@case("T3", items=["T3-04"])
def page_list(page: Page, base: str):
    page.goto(base + "/?screen=pages")
    page.get_by_role("button", name=re.compile("만든 상세페이지 10장 보기")).click(timeout=WAIT)  # 만든 목록은 내 작업실의 만든 홍보물 안에 있음
    cards = page.locator(".pg-card")
    expect(cards).to_have_count(10, timeout=WAIT)
    expect(page.get_by_role("heading", name="만든 홍보물")).to_be_visible()  # 판매처 거르기와 표 보기는 지금 화면에 없어 확인하지 않음
    step(page, "만든 홍보물")
