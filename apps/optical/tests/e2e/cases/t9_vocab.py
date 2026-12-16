"""T9 제품군·이미지 (안경원 웹): 제품·브랜드 목록이 뜨고 분류 필터가 동작. 깨진 이미지는 실행기가 모든 시험에서 모아 images_optical로 판정."""

from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect


@case("T9", items=[])  # 기준 목록에 없는 보조 화면: 사진을 불러오게 하고, 깨진 이미지는 images_optical(T9-03)이 모아 판정
def optical_items(page: Page, base: str):
    page.goto(base + "/#items")
    expect(page.get_by_role("heading", name="제품")).to_be_visible(timeout=WAIT)
    page.wait_for_load_state("networkidle")
    for _ in range(6):  # 아래로 내려 늦게 불러오는 사진까지
        page.mouse.wheel(0, 1600)
        page.wait_for_timeout(300)
    step(page, "제품 목록", full_page=True)


@case("T9", items=[])  # 위와 같음
def optical_brands(page: Page, base: str):
    page.goto(base + "/#brands")
    expect(page.get_by_role("heading", name="브랜드")).to_be_visible(timeout=WAIT)
    page.wait_for_load_state("networkidle")
    step(page, "브랜드 목록", full_page=True)


@case("T9", items=["T9-01"], ready=False)
def optical_filter_brand_product(page: Page, base: str):
    """브랜드 웹이 올린 시험 제품이 용도·색·소재·생산지 필터에 모두 걸림. 분류 값 사전(done_criteria_v3 9절 9)이 들어오면 ready."""
