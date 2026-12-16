"""T10 UI 평가용 화면 모음 (안경원 웹): 주요 화면을 세 크기로 찍어 검토 작업에 넘깁니다. 판정은 검토 작업(done_criteria_v3 4절)."""

from e2e_common import VIEWPORTS, WAIT, case, step
from playwright.sync_api import Page, expect

SCREENS = ["home", "items", "brands", "picks", "login", "signup"]


@case("T10", items=["T10-02", "T10-03"])
def ui_shots_optical(page: Page, base: str):
    for size, vp in VIEWPORTS.items():
        page.set_viewport_size(vp)
        for s in SCREENS:
            page.goto(f"{base}/#{s}")
            page.wait_for_load_state("networkidle")
            expect(page.locator("main").first).to_be_visible(timeout=WAIT)
            step(page, f"{size}_{s}", full_page=True)
