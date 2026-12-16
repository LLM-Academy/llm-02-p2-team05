"""전체 33쪽 PPTX 생성 → 20261216_ppt_deck_v1.pptx  (대본은 슬라이드 노트에 삽입)"""
import re
import sys
from deck_b import *

SCRIPT_MD = "20261216_ppt_content_script_v7.md"


def load_scripts(path):
    t = open(path, encoding="utf-8").read()
    out = {}
    for m in re.finditer(r"(?ms)^## P(\d+)\..*?(?=^## P|^# Reference)", t):
        n = int(m.group(1))
        sm = re.search(r"\*\*대본\*\*\n(.*?)(?=\n\*\*검수|\n---|\Z)", m.group(0), re.S)
        if sm:
            out[n] = sm.group(1).strip()
    return out


NOTE_7B = "대구 안경테 수출은 2022년 5,726만 달러에서 2025년 4,360만 달러로 24% 줄었고, 전국 수출 중 대구 비중도 65.3%에서 60.7%로 낮아졌습니다. 같은 기간 중국산 안경테 수입은 4,233만 달러에서 5,121만 달러로 21% 늘었습니다. 중국산 수입이 원인이라는 공식 분석은 없고, 두 흐름을 함께 놓고 본 것입니다."
d = Deck()
from functools import partial
pages = [(1, p1), (3, p3), (4, p4), (5, p5), (6, p6), (7, p7), (7, p7b), (8, p8), (9, p9), (10, p10), (11, p11), (12, p12),
         (13, p13), (14, p14), (15, p15), (16, p16), (17, p17), (18, p18), (19, p19),
         (20, partial(p20, step=1)), (20, partial(p20, step=2)),
         (21, p21), (22, p22), (23, p23), (24, p24), (25, p25), (26, p26), (27, p27), (28, p28), (29, p29),
         (30, partial(p30, step=1)), (30, partial(p30, step=2)), (30, partial(p30, step=3)),
         (31, p31), (32, p32), (33, p33)]
import build_pptx
build_pptx.TOTAL = len(pages)
scripts = load_scripts(SCRIPT_MD)
parts30 = scripts.get(30, "").split("(해결 공개)")
for k, (n, fn) in enumerate(pages):
    fn(d)
    sl = d.prs.slides[len(d.prs.slides) - 1]
    txt = scripts.get(n)
    if n == 30:
        idx = [i for i, (nn, _) in enumerate(pages) if nn == 30].index(k - [i for i, (nn, _) in enumerate(pages) if nn == 30][0] + [i for i, (nn, _) in enumerate(pages) if nn == 30][0]) if False else None
        step = sum(1 for i in range(k + 1) if pages[i][0] == 30) - 1
        txt = parts30[step].strip() if step < len(parts30) else ""
    elif n == 20:
        step = sum(1 for i in range(k + 1) if pages[i][0] == 20)
        txt = scripts.get(20, "") if step == 1 else "(앞 쪽에 이어 안경원 웹 화면 흐름을 설명)"
    if fn is p7b:
        txt = NOTE_7B
    if txt:
        sl.notes_slide.notes_text_frame.text = txt
d.save("20261216_ppt_deck_v7.pptx")
print("saved", len(d.prs.slides), "slides")
