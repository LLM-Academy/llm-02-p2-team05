"""fixtures/drawings/brand_NN.svg 를 PDF로 바꿉니다 (Playwright의 Chromium 사용, 한 도면 = 한 페이지).

먼저 make_fixtures.py 로 SVG를 만든 뒤 저장소 맨 위에서:
  python apps/web/tests/e2e/make_pdfs.py
"""

import re
from pathlib import Path

from playwright.sync_api import sync_playwright

DRAW = Path(__file__).parent / "fixtures" / "drawings"


def main():
    svgs = sorted(DRAW.glob("brand_*.svg"))
    if not svgs:
        raise SystemExit("SVG가 없습니다. make_fixtures.py 를 먼저 실행하세요.")
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        for f in svgs:
            svg = f.read_text(encoding="utf-8")
            w, h = map(float, re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg).groups())
            page.set_content(f"<style>@page{{margin:0}}html,body{{margin:0}}svg{{display:block;width:{w}px;height:{h}px}}</style>{svg}")
            out = f.with_suffix(".pdf")
            page.pdf(path=str(out), width=f"{w}px", height=f"{h}px", print_background=True, page_ranges="1")
            print(out.name, f"{out.stat().st_size // 1024}KB", f"{w:.0f}x{h:.0f}px")
        browser.close()


if __name__ == "__main__":
    main()
