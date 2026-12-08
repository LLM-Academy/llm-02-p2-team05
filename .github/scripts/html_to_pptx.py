#!/usr/bin/env python3
"""HTML 발표 자료를 PPT(.pptx)로 내보냅니다.

- HTML을 브라우저(Chromium)로 열고, <section class="slide">마다 1280x720(16:9) 화면을 찍어
  한 장씩 PPT 슬라이드에 넣습니다. 디자인은 그대로 보이지만 PPT에서 글자를 고칠 수는 없습니다.
  고칠 때는 HTML을 고치고 다시 내보냅니다.
- 결과는 HTML과 같은 폴더에 같은 이름의 .pptx로 만듭니다 (같은 내용 다른 형식은 같은 폴더).
- .slide가 하나도 없으면 페이지 전체를 1280px 너비로 찍어 720px 높이씩 잘라 넣습니다.

사용:
    python .github/scripts/html_to_pptx.py presentation/20261215/20261215_pitch_v3.html [--out 경로.pptx]
준비 (처음 1회):
    pip install python-pptx playwright
    playwright install chromium
"""
import argparse
import io
import os
import sys
import tempfile

W, H = 1280, 720
SELECTOR = "section.slide, .slide"

# 화면을 찍기 전에 슬라이드를 한 장씩 1280x720 화면 크기로 보이게 맞춥니다.
# 슬라이드 쇼 스크립트가 다른 슬라이드를 숨겨 두었더라도 모두 보이게 합니다.
PREPARE_CSS = f"""
html, body {{ margin:0 !important; padding:0 !important; }}
{SELECTOR} {{
  display:block !important; visibility:visible !important; opacity:1 !important;
  position:relative !important; transform:none !important;
  width:{W}px !important; height:{H}px !important; overflow:hidden !important;
  box-sizing:border-box !important; page-break-after:always;
}}
"""


def main():
    ap = argparse.ArgumentParser(description="HTML 발표 자료를 PPT로 내보냅니다.")
    ap.add_argument("html", help="내보낼 HTML 파일")
    ap.add_argument("--out", help="만들 .pptx 경로 (기본: HTML과 같은 폴더, 같은 이름)")
    args = ap.parse_args()

    src = os.path.abspath(args.html)
    if not os.path.isfile(src):
        sys.exit(f"파일이 없습니다: {args.html}")
    out = os.path.abspath(args.out) if args.out else os.path.splitext(src)[0] + ".pptx"
    if os.sep + "backup" + os.sep in src:
        print("경고: backup/ 안의 과정 파일입니다. PPT는 최종본에서만 내보내는 것이 규칙입니다.")

    try:
        from playwright.sync_api import sync_playwright
        from pptx import Presentation
        from pptx.util import Emu
    except ImportError:
        sys.exit("필요한 패키지가 없습니다: pip install python-pptx playwright && playwright install chromium")

    shots = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": W, "height": H}, device_scale_factor=2)
        page.goto("file:///" + src.replace(os.sep, "/").lstrip("/"))
        page.wait_for_load_state("networkidle")
        page.evaluate("document.fonts && document.fonts.ready")
        slides = page.query_selector_all(SELECTOR)
        # 중첩된 .slide(바깥 .slide 안의 .slide)는 바깥 것만 씁니다.
        slides = [s for s in slides if not s.evaluate(
            f"e => !!(e.parentElement && e.parentElement.closest('{SELECTOR}'))")]
        if slides:
            page.add_style_tag(content=PREPARE_CSS)
            page.wait_for_timeout(300)
            for s in slides:
                s.scroll_into_view_if_needed()
                shots.append(s.screenshot(type="png", animations="disabled"))
            print(f".slide {len(shots)}장을 찾았습니다.")
        else:
            total = page.evaluate("document.documentElement.scrollHeight")
            n = max(1, -(-total // H))
            for i in range(n):
                shots.append(page.screenshot(type="png", clip={"x": 0, "y": i * H, "width": W, "height": H},
                                             full_page=True, animations="disabled"))
            print(f'<section class="slide">가 없어 페이지 전체를 {n}장으로 잘랐습니다. 슬라이드 규칙을 지켜 주세요.')
        browser.close()

    prs = Presentation()
    prs.slide_width, prs.slide_height = Emu(12192000), Emu(6858000)  # 16:9 (13.333 x 7.5 in)
    blank = prs.slide_layouts[6]
    for png in shots:
        slide = prs.slides.add_slide(blank)
        slide.shapes.add_picture(io.BytesIO(png), 0, 0, width=prs.slide_width, height=prs.slide_height)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    # 저장 도중 실패해도 기존 파일이 깨지지 않게 임시 파일에 쓴 뒤 바꿉니다.
    fd, tmp = tempfile.mkstemp(suffix=".pptx", dir=os.path.dirname(out))
    os.close(fd)
    prs.save(tmp)
    os.replace(tmp, out)
    try:
        shown = os.path.relpath(out)
    except ValueError:  # Windows에서 드라이브가 다르면 상대경로를 만들 수 없음
        shown = out
    print(f"슬라이드 {len(shots)}장 -> {shown}")


if __name__ == "__main__":
    main()
