"""T7 계정: 가입·로그인·로그아웃·탈퇴·아이디 찾기·비밀번호 찾기 (브랜드 웹). 기준: done_criteria_v3 2절 T7."""

import os
import re

from e2e_common import WAIT, Skip, case, step
from playwright.sync_api import Page, expect


@case("T7", items=["T7-02"])
def home(page: Page, base: str):
    page.goto(base + "/")
    expect(page).to_have_title(re.compile("EYEON|EyeOn", re.I))
    expect(page.get_by_role("button", name="로그인").first).to_be_visible(timeout=WAIT)


@case("T7", items=["T7-02"])
def login_screen(page: Page, base: str):
    page.goto(base + "/")
    page.get_by_role("button", name="로그인").first.click()
    expect(page.get_by_role("heading", name="로그인")).to_be_visible(timeout=WAIT)
    expect(page.locator("input[name=pw]")).to_be_visible()
    step(page, "로그인 화면")


@case("T7", items=["T7-01"])
def signup_screen(page: Page, base: str):
    page.goto(base + "/")
    page.get_by_role("button", name="회원가입").first.click()
    expect(page.get_by_role("heading", name="회원가입")).to_be_visible(timeout=WAIT)
    expect(page.locator("input[name=shopName]")).to_have_count(0)  # 가입 화면에는 브랜드 정보 칸이 없음 (브랜드 정보는 가입 뒤에 적음)
    expect(page.locator("input[name=role]")).to_have_count(0)  # 브랜드만 가입 (안경원은 안경원 웹에서)
    step(page, "가입 화면")


@case("T7", items=["T7-02"])
def test_account_login(page: Page, base: str):
    email, pw = os.environ.get("TEST_ACCOUNT_EMAIL", ""), os.environ.get("TEST_ACCOUNT_PASSWORD", "")
    if not (email and pw):
        raise Skip("TEST_ACCOUNT_EMAIL·TEST_ACCOUNT_PASSWORD가 없어 건너뜀")
    user, _, domain = email.partition("@")
    page.goto(base + "/")
    page.get_by_role("button", name="로그인").first.click()
    page.locator("input[name=emailId]").fill(user)
    page.locator("select[name=emailDomain]").select_option("own")
    page.locator("input[name=emailOwn]").fill(domain)
    page.locator("input[name=pw]").fill(pw)
    page.locator("#sform button[type=submit]").click()
    # 로그인하면 로그인 화면을 떠납니다. 오류 문구가 뜨면 실패. [확인 필요: 로그인 뒤 첫 화면이 바뀌면 이 확인도 고침]
    expect(page.get_by_role("heading", name="로그인")).to_be_hidden(timeout=WAIT)
    expect(page.locator(".auth .error[role=alert]")).to_have_count(0)
    step(page, "로그인 뒤")


@case("T7", items=["T7-03"], ready=False)
def withdraw_account(page: Page, base: str):
    """계정 관리 [탈퇴하기] → 확인 문구 → 계정과 내 데이터가 지워지고 다시 로그인 안 됨. 지금 버튼에 처리 코드가 없음 (screens.js:1088)."""
