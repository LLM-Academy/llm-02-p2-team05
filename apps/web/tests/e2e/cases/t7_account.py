"""T7 계정: 가입·로그인·로그아웃·탈퇴·아이디 찾기·비밀번호 찾기 (브랜드 웹). 기준: done_criteria_v3 2절 T7."""

import os
import re

from _account import (check_pw_rule, fill_mail, need_account, need_reset_account, need_shop, new_email, new_password, optical_base,
                      otp_for, shop_login)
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


@case("T7", items=["T7-01"])
def signup_with_otp(page: Page, base: str):
    """새 @eyeon.test 이메일로 가입: 인증하기 → 인증번호(관리자 앱 /api/tests/otp) → 인증완료 → 비밀번호·약관 → 가입하기.
    [확인 필요: generate_link로 받은 번호가 가입 메일의 번호와 같은 방식으로 맞는지]"""
    email, pw = new_email(), new_password()
    otp_for("probe@eyeon.test")  # 번호를 받을 수 없으면 화면을 건드리기 전에 건너뜀 (실제 메일을 보내지 않게)
    page.goto(base + "/")
    page.get_by_role("button", name="회원가입").first.click()
    fill_mail(page, email)
    page.locator("[data-do=mail-send]").first.click()
    expect(page.locator("input[name=mailCode]")).to_be_enabled(timeout=WAIT)
    page.locator("input[name=mailCode]").fill(otp_for(email))
    page.locator("[data-do=mail-check]").click()
    expect(page.get_by_role("button", name="인증완료")).to_be_visible(timeout=WAIT)
    page.locator("input[name=pw]").fill(pw)
    page.locator("input[name=pw2]").fill(pw)
    page.locator("[data-all]").check()
    step(page, "가입 전")
    page.locator("#sform button[type=submit]").click()
    expect(page.get_by_role("heading", name="브랜드 회원가입")).to_be_hidden(timeout=WAIT)
    expect(page.locator(".auth .error[role=alert]")).to_have_count(0)
    step(page, "가입 뒤")


@case("T7", items=["T7-02"])
def logout_both(page: Page, base: str):
    """두 웹: 시험 계정으로 로그인 → [로그아웃] → 다시 로그인 단추가 보임. 브랜드 웹은 계정 관리, 안경원 웹은 내 매장의 로그아웃.
    시험 이름이 하나라 이 파일에서 안경원 웹까지 봄 (E2E_OPTICAL_TARGET, TEST_SHOP_*)."""
    email, pw = need_account()
    shop_email, shop_pw = need_shop()
    obase = optical_base()
    page.goto(base + "/")
    page.get_by_role("button", name="로그인").first.click()
    fill_mail(page, email)
    page.locator("input[name=pw]").fill(pw)
    page.locator("#sform button[type=submit]").click()
    expect(page.get_by_role("heading", name="로그인")).to_be_hidden(timeout=WAIT)
    page.get_by_role("button", name="계정 관리").first.click()
    step(page, "계정 관리")
    page.locator("[data-do=logout]").first.click()
    expect(page.get_by_role("button", name="로그인").first).to_be_visible(timeout=WAIT)
    step(page, "로그아웃 뒤")
    shop = page.context.new_page()
    shop_login(shop, obase, shop_email, shop_pw)
    shop.goto(obase + "/#my")
    shop.locator("[data-do=logout]").first.click()
    expect(shop.get_by_role("button", name="로그인").first).to_be_visible(timeout=WAIT)
    step(shop, "안경원 로그아웃 뒤")


@case("T7", items=["T7-03"], ready=False)
def withdraw_account(page: Page, base: str):
    """계정 관리 [탈퇴하기] → 확인 문구 → 계정과 내 데이터가 지워지고 다시 로그인 안 됨.
    구현됨: 화면 (screens.js `.withdraw-btn`, `#withdrawform`), 처리 (auth.js `withdrawAccount`), DB (apps/server/sql/withdraw_v1.sql).
    아직 꺼 둠: 실제로 계정을 지우므로 전용 시험 계정(새 @eyeon.test 가입 뒤 탈퇴)으로만 켭니다. 켜면 ready를 지우고 여기를 채움."""


@case("T7", items=["T7-04"])
def find_id_notice(page: Page, base: str):
    """로그인 화면 → [아이디·비밀번호 찾기] → "아이디는 가입할 때 쓴 이메일" 안내와 비밀번호 인증번호 받기 (9절 6: 아이디를 조회해 알려 주지 않음)."""
    page.goto(base + "/")
    page.get_by_role("button", name="로그인").first.click()
    page.get_by_role("button", name="아이디·비밀번호 찾기").click()
    expect(page.get_by_role("heading", name="아이디·비밀번호 찾기")).to_be_visible(timeout=WAIT)
    expect(page.get_by_text("아이디는 가입할 때 쓴 이메일입니다").first).to_be_visible()
    expect(page.get_by_role("button", name="인증번호 받기")).to_be_visible()
    step(page, "아이디 찾기 안내")


@case("T7", items=["T7-05"])
def password_reset_web(page: Page, base: str):
    """찾기 → 인증번호(/api/tests/otp) → 새 비밀번호 → 바뀜 → 로그아웃 → 새 비밀번호로 로그인. 시험 전용 계정(TEST_RESET_EMAIL)만 씀.
    링크로 와도(PASSWORD_RECOVERY)는 브라우저 시험으로 만들 수 없어 [미검증] (apps/web/js/auth.js onAuthStateChange에 처리 있음)."""
    email, pw = need_reset_account(), new_password()
    otp_for(email)  # 번호를 받을 수 없으면 건너뜀
    page.goto(base + "/")
    page.get_by_role("button", name="로그인").first.click()
    page.get_by_role("button", name="아이디·비밀번호 찾기").click()
    fill_mail(page, email)
    page.get_by_role("button", name="인증번호 받기").click()
    expect(page.locator("input[name=code]")).to_be_visible(timeout=WAIT)
    page.locator("input[name=code]").fill(otp_for(email))
    page.locator("#sform button[type=submit]").click()
    expect(page.get_by_role("heading", name="새 비밀번호 정하기")).to_be_visible(timeout=WAIT)
    page.locator("input[name=pw]").fill(pw)
    page.locator("input[name=pw2]").fill(pw)
    page.locator("#sform button[type=submit]").click()
    expect(page.get_by_role("heading", name="비밀번호를 바꿨습니다")).to_be_visible(timeout=WAIT)
    step(page, "바꿈")
    page.get_by_role("button", name="계정 관리").first.click()
    page.locator("[data-do=logout]").first.click()
    page.get_by_role("button", name="로그인").first.click()
    fill_mail(page, email)
    page.locator("input[name=pw]").fill(pw)
    page.locator("#sform button[type=submit]").click()
    expect(page.get_by_role("heading", name="로그인")).to_be_hidden(timeout=WAIT)
    step(page, "새 비밀번호로 로그인")


@case("T7", items=["T7-06"])
def password_rule_same(page: Page, base: str):
    """두 웹의 가입 화면 비밀번호 칸 경고가 같은 표(_account.PW_CASES)와 같음 = 규칙이 같음. 안경원 웹은 E2E_OPTICAL_TARGET으로 봄."""
    obase = optical_base()
    page.goto(base + "/")
    page.get_by_role("button", name="회원가입").first.click()
    expect(page.locator("#sform .pw-msg")).to_be_attached(timeout=WAIT)
    check_pw_rule(page, "#sform")
    step(page, "비밀번호 규칙")
    shop = page.context.new_page()
    shop.goto(obase + "/#join")
    expect(shop.locator("#join-form .pw-msg")).to_be_attached(timeout=WAIT)
    check_pw_rule(shop, "#join-form")
    step(shop, "안경원 비밀번호 규칙")
