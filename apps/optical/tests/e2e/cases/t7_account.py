"""T7 계정 (안경원 웹): 가입·로그인·로그아웃·탈퇴·아이디 찾기·비밀번호 찾기. 기준: done_criteria_v3 2절 T7."""

import re

from _login import shop_login
from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect


@case("T7", items=["T7-02"])
def optical_home(page: Page, base: str):
    page.goto(base + "/#home")
    expect(page).to_have_title(re.compile("EYEON", re.I))
    expect(page.get_by_role("button", name="로그인").first).to_be_visible(timeout=WAIT)
    step(page, "첫 화면")


@case("T7", items=["T7-02", "T7-05"])
def optical_login_screen(page: Page, base: str):
    page.goto(base + "/#home")
    page.get_by_role("button", name="로그인").first.click()
    expect(page.get_by_role("heading", name="로그인")).to_be_visible(timeout=WAIT)
    expect(page.locator("#login input[name=pw]")).to_be_visible()
    expect(page.get_by_text("비밀번호 찾기").first).to_be_visible()
    step(page, "로그인 화면")


@case("T7", items=["T7-01"])
def optical_signup_screen(page: Page, base: str):
    page.goto(base + "/#home")
    page.get_by_role("button", name="회원가입").first.click()
    expect(page.get_by_role("heading", name="회원가입")).to_be_visible(timeout=WAIT)
    step(page, "가입 화면")


@case("T7", items=["T7-02"])
def optical_test_login(page: Page, base: str):
    shop_login(page, base)
    step(page, "로그인 뒤")


@case("T7", items=["T7-04"], ready=False)
def optical_find_id(page: Page, base: str):
    """로그인 화면에 "아이디는 가입한 이메일" 안내 (done_criteria_v3 9절 6). 지금 안경원 웹에는 없음."""


@case("T7", items=["T7-03"], ready=False)
def optical_withdraw(page: Page, base: str):
    """내 매장 [탈퇴하기] → 계정이 지워지고 다시 로그인 안 됨. 지금 안경원 웹에는 화면이 없음."""
