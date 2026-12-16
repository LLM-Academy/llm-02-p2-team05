"""T7 계정 (안경원 웹): 가입·로그인·로그아웃·탈퇴·아이디 찾기·비밀번호 찾기. 기준: done_criteria_v3 2절 T7."""

import re

from _account import check_pw_rule, fill_mail, need_account, need_reset_account, new_email, new_password, otp_for, shop_login
from e2e_common import WAIT, case, step
from playwright.sync_api import Page, expect


@case("T7", items=["T7-02"])
def optical_home(page: Page, base: str):
    page.goto(base + "/#home")
    expect(page).to_have_title(re.compile("EYEON", re.I))
    expect(page.get_by_role("button", name="로그인").first).to_be_visible(timeout=WAIT)
    step(page, "첫 화면")


@case("T7", items=["T7-02"])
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


@case("T7", items=["T7-01"])
def optical_signup_with_otp(page: Page, base: str):
    """새 @eyeon.test 이메일로 안경원 가입: 인증하기 → 인증번호(관리자 앱 /api/tests/otp) → 인증완료 → 비밀번호·약관 → 가입하기."""
    email, pw = new_email(), new_password()
    otp_for("probe@eyeon.test")  # 번호를 받을 수 없으면 화면을 건드리기 전에 건너뜀 (실제 메일을 보내지 않게)
    page.goto(base + "/#join")
    expect(page.get_by_role("heading", name="회원가입")).to_be_visible(timeout=WAIT)
    fill_mail(page, email)
    page.locator("[data-do=mail-send]").first.click()
    expect(page.locator("input[name=mailCode]")).to_be_enabled(timeout=WAIT)
    page.locator("input[name=mailCode]").fill(otp_for(email))
    page.locator("[data-do=mail-check]").click()
    expect(page.get_by_role("button", name="인증완료")).to_be_visible(timeout=WAIT)
    page.locator("#join-form input[name=pw]").fill(pw)
    page.locator("#join-form input[name=pw2]").fill(pw)
    page.locator("#join-form [data-all]").check()
    step(page, "가입 전")
    page.locator("#join-form button[type=submit]").click()
    expect(page.locator("#join-form")).to_have_count(0, timeout=WAIT)
    step(page, "가입 뒤")


@case("T7", items=["T7-02"])
def optical_test_login(page: Page, base: str):
    email, pw = need_account()
    shop_login(page, base, email, pw)
    step(page, "로그인 뒤")


@case("T7", items=["T7-02"])
def logout_both(page: Page, base: str):
    """(안경원 웹 쪽) 시험 계정으로 로그인 → 내 매장 [로그아웃] → 다시 로그인 단추가 보임. 브랜드 웹 쪽은 web 시험 파일의 같은 이름."""
    email, pw = need_account()
    shop_login(page, base, email, pw)
    page.goto(base + "/#my")
    step(page, "내 매장")
    page.locator("[data-do=logout]").first.click()
    expect(page.get_by_role("button", name="로그인").first).to_be_visible(timeout=WAIT)
    step(page, "로그아웃 뒤")


@case("T7", items=["T7-04"])
def optical_find_id(page: Page, base: str):
    """로그인 화면 → [아이디·비밀번호 찾기] → "아이디는 가입할 때 쓴 이메일" 안내와 인증번호 받기 (done_criteria_v3 9절 6)."""
    page.goto(base + "/#login")
    page.get_by_role("button", name="아이디·비밀번호 찾기").click()
    expect(page.get_by_role("heading", name="아이디·비밀번호 찾기")).to_be_visible(timeout=WAIT)
    expect(page.get_by_text("아이디는 가입할 때 쓴 이메일입니다").first).to_be_visible()
    expect(page.get_by_role("button", name="인증번호 받기")).to_be_visible()
    step(page, "아이디 찾기 안내")


@case("T7", items=["T7-03"], ready=False)
def optical_withdraw(page: Page, base: str):
    """내 매장 [탈퇴하기] → 계정이 지워지고 다시 로그인 안 됨. 지금 안경원 웹에는 화면이 없음. done_criteria_v3 9절 5."""


@case("T7", items=["T7-05"])
def password_reset_optical(page: Page, base: str):
    """찾기 → 인증번호(/api/tests/otp) → 새 비밀번호 → 바뀜 → 로그아웃 → 새 비밀번호로 로그인. 시험 전용 계정(TEST_RESET_EMAIL)만 씀.
    링크로 와도(PASSWORD_RECOVERY)는 브라우저 시험으로 만들 수 없어 [미검증] (auth.js onAuthStateChange에서 새 비밀번호 화면으로 보냄)."""
    email, pw = need_reset_account(), new_password()
    otp_for(email)  # 번호를 받을 수 없으면 건너뜀
    page.goto(base + "/#login")
    page.get_by_role("button", name="아이디·비밀번호 찾기").click()
    fill_mail(page, email)
    page.get_by_role("button", name="인증번호 받기").click()
    expect(page.locator("input[name=code]")).to_be_visible(timeout=WAIT)
    page.locator("input[name=code]").fill(otp_for(email))
    page.locator("#code button[type=submit]").click()
    expect(page.get_by_role("heading", name="새 비밀번호 정하기")).to_be_visible(timeout=WAIT)
    page.locator("#newpw input[name=pw]").fill(pw)
    page.locator("#newpw input[name=pw2]").fill(pw)
    page.locator("#newpw button[type=submit]").click()
    expect(page.locator("#newpw")).to_have_count(0, timeout=WAIT)  # 바꾸면 내 매장으로 감
    step(page, "바꿈")
    page.locator("[data-do=logout]").first.click()
    shop_login(page, base, email, pw)
    step(page, "새 비밀번호로 로그인")


@case("T7", items=["T7-06"])
def password_rule_same(page: Page, base: str):
    """(안경원 웹 쪽) 가입 화면 비밀번호 칸의 경고가 표(_account.PW_CASES)와 같음. 브랜드 웹 쪽은 web 시험 파일의 같은 이름이 같은 표로 확인."""
    page.goto(base + "/#join")
    expect(page.locator("#join-form .pw-msg")).to_be_attached(timeout=WAIT)
    check_pw_rule(page, "#join-form")
    step(page, "비밀번호 규칙")
