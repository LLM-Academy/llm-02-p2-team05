"""e2e: 배포된 브랜드 웹(미리보기·운영)을 실제 브라우저(Playwright, Chromium)로 열어 화면 흐름을 확인합니다.

실행 (저장소 맨 위에서):
  pip install -r apps/web/tests/e2e/requirements.txt && python -m playwright install --with-deps chromium
  python apps/web/tests/e2e/run_e2e.py --target https://4sight-eyewear.vercel.app --out e2e.json --shots e2e-shots
로그인 시험은 TEST_ACCOUNT_EMAIL, TEST_ACCOUNT_PASSWORD(관리자 앱 "시험 데이터"로 만든 계정)가 있을 때만 하고, 없으면 skipped.
실패한 시험은 화면을 찍어 --shots 폴더에 남깁니다 (Actions artifact로 올림).
결과 파일: {"status": "passed|failed|error", "cases": [{name, status, ms, message}]}
"""

import argparse
import json
import os
import re
import time
from pathlib import Path

from playwright.sync_api import Page, expect, sync_playwright

WAIT = 15_000  # ms


def home(page: Page, base: str):
    page.goto(base + "/")
    expect(page).to_have_title(re.compile("EYEON|EyeOn", re.I))
    expect(page.get_by_role("button", name="로그인").first).to_be_visible(timeout=WAIT)


def login_screen(page: Page, base: str):
    page.goto(base + "/")
    page.get_by_role("button", name="로그인").first.click()
    expect(page.get_by_role("heading", name="로그인")).to_be_visible(timeout=WAIT)
    expect(page.locator("input[name=pw]")).to_be_visible()


def signup_screen(page: Page, base: str):
    page.goto(base + "/")
    page.get_by_role("button", name="회원가입").first.click()
    expect(page.get_by_role("heading", name="회원가입")).to_be_visible(timeout=WAIT)
    expect(page.locator("input[name=shopName]")).to_have_count(0)  # 가입 화면에는 브랜드 정보 칸이 없음 (브랜드 정보는 가입 뒤에 적음)
    expect(page.locator("input[name=role]")).to_have_count(0)  # 브랜드만 가입 (안경원은 안경원 웹에서)


def all_screens(page: Page, base: str):
    page.goto(base + "/screens.html")
    expect(page.get_by_role("heading", level=1)).to_contain_text("EyeOn 전체 화면", timeout=WAIT)


def example_share(page: Page, base: str):
    page.goto(base + "/?screen=share")
    expect(page.locator("body")).not_to_be_empty(timeout=WAIT)
    page.wait_for_load_state("networkidle")


def page_list(page: Page, base: str):
    page.goto(base + "/?screen=pages")
    page.get_by_role("button", name=re.compile("만든 상세페이지 10장 보기")).click(timeout=WAIT)  # 만든 목록은 내 작업실의 만든 홍보물 안에 있음
    cards = page.locator(".pg-card")
    expect(cards).to_have_count(10, timeout=WAIT)
    expect(page.get_by_role("heading", name="만든 홍보물")).to_be_visible()  # 판매처 거르기와 표 보기는 지금 화면에 없어 확인하지 않음


def must_fields(page: Page, base: str):
    page.goto(base + "/?screen=info")
    page.locator('#pform [name="size"]').fill("")
    page.evaluate("() => { delete S.a.size; render(); }")  # 예시 제품에서 필수 하나를 비움
    page.locator('#in-live [data-do="confirm"]').click()
    expect(page.locator("#pform .bf-err")).to_contain_text("필수", timeout=WAIT)
    expect(page.get_by_role("heading", name="세부 정보")).to_be_visible()


def send_flow(page: Page, base: str):
    """예시 화면에서 제품 고르기부터 보내기까지. 예시라 실제로 보내지 않습니다."""
    page.goto(base + "/?screen=send")
    page.locator("[data-sf-good]:enabled").first.check(timeout=WAIT)
    page.locator("[data-sf-good]:enabled").nth(1).check()
    page.get_by_role("button", name="판매처 고르기").last.click()
    page.locator("[data-sf-shop]:enabled").first.check()
    page.get_by_role("button", name="보낼 글 보기").click()
    expect(page.get_by_role("heading", name="보낼 메일 확인")).to_be_visible(timeout=WAIT)
    expect(page.locator("#sf-mail")).not_to_be_empty()  # 판매처마다 준비한 메일 본문
    page.get_by_role("button", name="보내기 전 확인").click()
    page.locator('[data-sf="send"]').click()
    page.get_by_role("button", name="보낸 기록 보기").click()
    expect(page.get_by_role("heading", name="보낸 기록")).to_be_visible(timeout=WAIT)
    expect(page.locator(".sf-last li")).to_have_count(2)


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


class Skip(Exception):
    pass


CASES = [home, login_screen, signup_screen, all_screens, example_share, page_list, must_fields, send_flow, test_account_login]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--target", required=True)
    ap.add_argument("--out", default="e2e.json")
    ap.add_argument("--shots", default="e2e-shots")
    a = ap.parse_args()
    base, shots = a.target.rstrip("/"), Path(a.shots)
    shots.mkdir(parents=True, exist_ok=True)
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("E2E_CHROME") or None)  # 내 컴퓨터에 이미 있는 브라우저를 쓸 때
        for case in CASES:
            ctx = browser.new_context(viewport={"width": 1280, "height": 800}, locale="ko-KR")
            page = ctx.new_page()
            errors: list[str] = []
            page.on("pageerror", lambda e: errors.append(str(e)[:200]))  # 화면 스크립트가 멈춘 오류
            began = time.monotonic()
            try:
                case(page, base)
                if errors:
                    raise AssertionError("화면 스크립트 오류: " + " | ".join(errors[:3]))
                r = {"status": "passed"}
            except Skip as e:
                r = {"status": "skipped", "message": str(e)}
            except Exception as e:  # noqa: BLE001 어떤 실패든 결과로 남김
                page.screenshot(path=str(shots / f"{case.__name__}.png"), full_page=True)
                r = {"status": "failed", "message": str(e).splitlines()[0][:2000] if str(e) else e.__class__.__name__}
            r |= {"name": case.__name__, "ms": int((time.monotonic() - began) * 1000)}
            results.append(r)
            print(f"{r['status']:7} {case.__name__} {r.get('message', '')}")
            ctx.close()
        browser.close()
    status = "failed" if any(r["status"] == "failed" for r in results) else "passed"
    Path(a.out).write_text(json.dumps({"status": status, "cases": results}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"결과: {status} ({a.out})")


if __name__ == "__main__":
    main()
