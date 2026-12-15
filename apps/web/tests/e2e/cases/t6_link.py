"""T6 두 웹 연결: 브랜드 웹에서 만든 것이 도매몰에 반영 (브랜드 웹 쪽). 안경원 쪽은 apps/optical/tests/e2e/cases/t6_link.py. 기준: done_criteria_v3 2절 T6."""

from e2e_common import case
from playwright.sync_api import Page


@case("T6", items=["T6-03"], ready=False)
def ask_reaches_brand(page: Page, base: str):
    """안경원이 보낸 샘플 문의가 브랜드 "받은 문의"에 보임. 도매몰 sendAsk가 아직 없음 (data_and_features_v1 6-5-1)."""
