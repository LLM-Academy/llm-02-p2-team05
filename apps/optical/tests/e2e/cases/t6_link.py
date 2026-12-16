"""T6 두 웹 연결 (안경원 웹 쪽): 받은 제안, 샘플 문의 보내기. 기준: done_criteria_v3 2절 T6."""

from e2e_common import case
from playwright.sync_api import Page


@case("T6", items=["T6-03"], ready=False)
def optical_send_ask(page: Page, base: str):
    """받은 제안의 안경에 샘플 문의 → "보낸 문의"에 보임, 같은 안경 두 번은 "이미 문의한 안경입니다". sendAsk가 아직 없음 (data_and_features_v1 6-5-1)."""
