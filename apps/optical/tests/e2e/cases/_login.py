"""안경원 시험 계정으로 로그인 (여러 트랙이 씀). 계정이 없으면 Skip."""

import os

from e2e_common import WAIT, Skip
from playwright.sync_api import Page, expect


def shop_login(page: Page, base: str) -> None:
    email, pw = os.environ.get("TEST_SHOP_EMAIL", ""), os.environ.get("TEST_SHOP_PASSWORD", "")
    if not (email and pw):
        raise Skip("TEST_SHOP_EMAIL·TEST_SHOP_PASSWORD가 없어 건너뜀")
    page.goto(base + "/#login")
    page.locator("#login input[name=email]").fill(email)
    page.locator("#login input[name=pw]").fill(pw)
    page.locator("#login button[type=submit]").click()
    expect(page.locator("#login")).to_have_count(0, timeout=WAIT)  # 로그인하면 로그인 폼이 사라짐 [확인 필요: 첫 화면]
