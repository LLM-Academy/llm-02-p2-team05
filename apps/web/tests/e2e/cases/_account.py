"""T7 계정 시험 도우미 (브랜드 웹). 안경원 웹은 apps/optical/tests/e2e/cases/_account.py에 같은 모양으로 있음.

- 인증번호: 관리자 앱 GET /api/tests/otp?email= (n8n 로봇 토큰, @eyeon.test만). 주소·토큰이 없으면 Skip.
- 시험 이메일은 지어낸 @eyeon.test 주소만 씁니다.
"""

import json
import os
import secrets
import urllib.request

from e2e_common import WAIT, Skip
from playwright.sync_api import Page, expect

RULE_LEN = "비밀번호를 8~20자로 정해 주세요."
RULE_MIX = "비밀번호에 영문, 숫자, 특수문자를 모두 넣어 주세요."
# (입력, 칸 아래에 떠야 하는 경고). 두 웹이 같은 표를 씀 → 규칙이 같음 (done_criteria_v3 9절 7)
PW_CASES = [("Ab1!", RULE_LEN), ("Abcdefg1!" + "x" * 12, RULE_LEN), ("abcdefgh1", RULE_MIX), ("abcdefg!", RULE_MIX),
            ("12345678!", RULE_MIX), ("Abcdef1!x", "")]


def new_email() -> str:
    return f"t7{secrets.token_hex(4)}@eyeon.test"


def new_password() -> str:
    return "Ab1!" + secrets.token_hex(4)


def otp_for(email: str) -> str:
    base, token = os.environ.get("TEST_OTP_URL", "").rstrip("/"), os.environ.get("TEST_OTP_TOKEN", "")
    if not (base and token):
        raise Skip("TEST_OTP_URL·TEST_OTP_TOKEN(관리자 앱 /api/tests/otp)이 없어 건너뜀")
    req = urllib.request.Request(f"{base}/api/tests/otp?email={email}", headers={"X-Robot-Token": token})
    with urllib.request.urlopen(req, timeout=20) as r:  # noqa: S310 관리자 앱 주소는 우리가 정한 값
        return str(json.load(r)["otp"])


def fill_mail(page: Page, email: str) -> None:
    user, _, domain = email.partition("@")
    page.locator("input[name=emailId]").fill(user)
    page.locator("select[name=emailDomain]").select_option("own")
    page.locator("input[name=emailOwn]").fill(domain)


def need_account() -> tuple[str, str]:
    email, pw = os.environ.get("TEST_ACCOUNT_EMAIL", ""), os.environ.get("TEST_ACCOUNT_PASSWORD", "")
    if not (email and pw):
        raise Skip("TEST_ACCOUNT_EMAIL·TEST_ACCOUNT_PASSWORD가 없어 건너뜀")
    return email, pw


def need_reset_account() -> str:
    email = os.environ.get("TEST_RESET_EMAIL", "")
    if not email.endswith("@eyeon.test"):
        raise Skip("TEST_RESET_EMAIL(@eyeon.test 시험 계정)이 없어 건너뜀. 비밀번호가 바뀌는 시험이라 다른 시험 계정과 따로 둠")
    return email


def check_pw_rule(page: Page, form: str) -> None:
    """가입 화면의 비밀번호 칸에 값을 넣고 칸 아래 경고가 PW_CASES와 같은지 봄."""
    box = page.locator(f"{form} .pw-msg")
    for pw, want in PW_CASES:
        page.locator(f"{form} input[name=pw]").fill(pw)
        if want:
            expect(box).to_have_text(want, timeout=WAIT)
        else:
            expect(box).to_have_text("", timeout=WAIT)


def optical_base() -> str:
    """안경원 웹 주소. 한 시험 이름(logout_both, password_rule_same)이 두 웹을 함께 보므로 E2E_OPTICAL_TARGET이 있어야 함 (없으면 Skip)."""
    base = os.environ.get("E2E_OPTICAL_TARGET", "").rstrip("/")
    if not base:
        raise Skip("E2E_OPTICAL_TARGET(안경원 웹 주소)이 없어 건너뜀. 이 시험은 두 웹을 함께 확인함")
    return base


def need_shop() -> tuple[str, str]:
    email, pw = os.environ.get("TEST_SHOP_EMAIL", ""), os.environ.get("TEST_SHOP_PASSWORD", "")
    if not (email and pw):
        raise Skip("TEST_SHOP_EMAIL·TEST_SHOP_PASSWORD가 없어 건너뜀")
    return email, pw


def shop_login(page: Page, base: str, email: str, pw: str) -> None:
    page.goto(base + "/#login")
    fill_mail(page, email)
    page.locator("#login input[name=pw]").fill(pw)
    page.locator("#login button[type=submit]").click()
    expect(page.locator("#login")).to_have_count(0, timeout=WAIT)
