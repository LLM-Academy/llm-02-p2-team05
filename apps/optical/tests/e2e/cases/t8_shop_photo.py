"""T8 매장 사진 → 매장 정보 (안경원 웹). 기능(v7 B1 shop_look)이 생기기 전에는 T8-03 "준비 중 안내"만 봅니다."""

from _login import shop_login
from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect


@case("T8", items=["T8-03"])
def optical_shop_photo_notice(page: Page, base: str):
    """꺼진 기능을 "AI가 채워 드립니다"라고 안내하지 않음 (done_criteria_v3 9절 21)."""
    shop_login(page, base)
    page.goto(base + "/#my")
    expect(page.get_by_role("heading").first).to_be_visible(timeout=WAIT)
    step(page, "내 매장")
    expect(page.get_by_text("AI가 매장 정보를 채워 드립니다")).to_have_count(0)


@case("T8", items=["T8-01", "T8-02"], ready=False)
def optical_shop_photo_fill(page: Page, base: str):
    """매장 사진 6장까지 → 분위기·진열 칸 초안 → 안경원이 확인해야 저장."""
