"""T10 UI 평가용 화면 모음 (브랜드 웹): 예시 화면을 세 크기로 찍어 검토 작업(사용자·디자이너 평가)에 넘깁니다.

판정은 하지 않고 화면만 남깁니다 (평가는 Claude Code 검토 작업, done_criteria_v3 4절). 화면이 안 열리면 실패.
"""

from e2e_common import VIEWPORTS, WAIT, case, step
from playwright.sync_api import Page, expect

# 예시 화면(?screen=)으로 여는 주요 화면 (apps/web/js/studio.js의 demoScreen 목록 중)
SCREENS = ["home", "form", "info", "type", "page", "share", "match", "send", "sent", "pages", "cata", "mall", "biz", "signup"]


@case("T10", items=["T10-02", "T10-03"])
def ui_shots_web(page: Page, base: str):
    for size, vp in VIEWPORTS.items():
        page.set_viewport_size(vp)
        for s in SCREENS:
            page.goto(f"{base}/?screen={s}")
            page.wait_for_load_state("networkidle")
            step(page, f"{size}_{s}", full_page=True)


@case("T10", items=["T10-03"])
def all_screens(page: Page, base: str):
    page.goto(base + "/screens.html")
    expect(page.get_by_role("heading", level=1)).to_contain_text("EyeOn 전체 화면", timeout=WAIT)
