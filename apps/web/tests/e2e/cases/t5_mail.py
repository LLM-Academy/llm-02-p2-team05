"""T5 홍보 메일: 판매처 고르기 → 메일 글 → 임시보관함·메일 창·도매몰 제안 (브랜드 웹). 기준: done_criteria_v3 2절 T5."""

from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect


@case("T5", items=["T5-01"])
def send_flow(page: Page, base: str):
    """예시 화면에서 제품 고르기부터 보내기까지. 예시라 실제로 보내지 않습니다."""
    page.goto(base + "/?screen=send")
    page.locator("[data-sf-good]:enabled").first.check(timeout=WAIT)
    page.locator("[data-sf-good]:enabled").nth(1).check()
    step(page, "제품 고름")
    page.get_by_role("button", name="판매처 고르기").last.click()
    page.locator("[data-sf-shop]:enabled").first.check()
    step(page, "판매처 고름")
    page.get_by_role("button", name="보낼 글 보기").click()
    expect(page.get_by_role("heading", name="보낼 메일 확인")).to_be_visible(timeout=WAIT)
    expect(page.locator("#sf-mail")).not_to_be_empty()  # 판매처마다 준비한 메일 본문
    step(page, "메일 확인")
    page.get_by_role("button", name="보내기 전 확인").click()
    page.locator('[data-sf="send"]').click()
    page.get_by_role("button", name="보낸 기록 보기").click()
    expect(page.get_by_role("heading", name="보낸 기록")).to_be_visible(timeout=WAIT)
    expect(page.locator(".sf-last li")).to_have_count(2)
    step(page, "보낸 기록")
