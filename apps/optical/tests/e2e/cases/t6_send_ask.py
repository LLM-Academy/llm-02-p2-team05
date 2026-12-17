"""샘플 문의 보내기 sendAsk (안경원 웹 쪽). 설계: docs/agent/20261215_data_and_features_v2.md 6-5-1.
T6-03(받은 제안에서 문의, t6_link.py)의 ready는 T6 창이 올립니다. 이 파일은 그와 별개로 EYEON 라인업 제품에 하는 문의를 봅니다.
시험 계정(TEST_SHOP_EMAIL, TEST_SHOP_PASSWORD, 지어낸 계정)이 없으면 건너뜀. 연락처도 지어낸 값만 씁니다."""

from _login import shop_login
from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect

FAKE_CONTACT = "010-0000-0000"


@case("T6", items=[])
def optical_send_ask_product(page: Page, base: str):
    shop_login(page, base)
    page.goto(base + "/#items")
    page.wait_for_load_state("networkidle")
    page.locator("a[href^='#item/']").first.click()
    page.get_by_role("link", name="샘플 문의").first.click()
    form = page.locator("#ask-form")
    expect(form).to_be_visible(timeout=WAIT)
    # 연락처가 비면 막고 이유를 보임
    form.locator("[name=contact]").fill("")
    form.locator("[type=submit]").click()
    expect(page.locator("#ask-err")).to_contain_text("연락처", timeout=WAIT)
    step(page, "연락처 비움")
    form.locator("[name=contact]").fill(FAKE_CONTACT)
    form.locator("[name=message]").fill("시험용 문의입니다")
    form.locator("[type=submit]").click()
    # 처음이면 "문의를 보냈습니다", 이전 시험에서 이미 보냈으면 "이미 문의한 안경입니다" (23505)
    expect(page.get_by_text("문의를 보냈습니다").or_(page.get_by_text("이미 문의한 안경입니다"))).to_be_visible(timeout=WAIT)
    step(page, "보낸 뒤")
    page.goto(base + "/#my")
    expect(page.get_by_text("보낸 문의").first).to_be_visible(timeout=WAIT)
