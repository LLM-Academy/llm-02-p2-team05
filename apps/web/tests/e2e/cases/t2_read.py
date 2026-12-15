"""T2 파일 올리기 → 글 뽑기 → AI 추천 (브랜드 웹). 기준: done_criteria_v3 2절 T2."""

from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect


@case("T2", items=["T2-06"])
def must_fields(page: Page, base: str):
    page.goto(base + "/?screen=info")
    page.locator('#pform [name="size"]').fill("")
    page.evaluate("() => { delete S.a.size; render(); }")  # 예시 제품에서 필수 하나를 비움
    page.locator('#in-live [data-do="confirm"]').click()
    expect(page.locator("#pform .bf-err")).to_contain_text("필수", timeout=WAIT)
    expect(page.get_by_role("heading", name="세부 정보")).to_be_visible()
    step(page, "필수 칸 안내")
