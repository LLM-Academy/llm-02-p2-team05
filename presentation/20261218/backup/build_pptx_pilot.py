"""파일럿 4쪽: P2 구조 도식, P6 차트, P13 큰 숫자·인용, P25 AI 매칭 흐름."""
from build_pptx import *

d = Deck()

# ---------------- P2 안경 산업 구조 ----------------
s = d.slide()
frame(d, s, 1, "산업 구조", "안경 산업 구조", 2)
cols = [
    ("① 공장\n(OEM)", "납품 단가", "제작비만 수령", "mist"),
    ("② 공장 +\n자체 브랜드", "납품+브랜드 수익", "홍보·설명 부담", "tint"),
    ("③ 자체 브랜드\n(기획)", "브랜드 가치", "생산 외주", "mist"),
    ("④ 도매·수입\n유통", "유통 차익", "브랜드 과다", "mist"),
    ("⑤ 중계\n도매몰", "수수료", "노출 어려움", "mist"),
    ("⑥ 안경원·\n체인", "판매 차익", "입고 상품 선별", "mist"),
]
x0, w, gap, y0, h = 72, 168, 25.6, 200, 262
for i, (nm, earn, hard, f) in enumerate(cols):
    x = x0 + i * (w + gap)
    focus = i == 1
    c = box(s, x, y0, w, h, fill=C[f], line=C["red"] if focus else None, lw=4 if focus else 1, radius=18)
    n1, n2 = nm.split("\n")
    write(c, [[(n1, dict(size=19, bold=True, color=C["accent"]))], [(n2, dict(size=19, bold=True, color=C["accent"]))],
              [("", dict(size=6))],
              [("버는 돈", dict(size=15, color=C["steel"]))], [(earn, dict(size=18, bold=True))],
              [("", dict(size=6))],
              [("어려운 점", dict(size=15, color=C["steel"]))], [(hard, dict(size=18, bold=True, color=C["red"]))]],
          anchor="t", pad=(14, 18), spacing=1.2)
    if i < 5:
        arrow(s, x + w + 3, y0 + h / 2, x + w + gap - 3, y0 + h / 2)
tag = box(s, x0 + (w + gap) * 1 + 20, y0 - 18, 128, 32, fill=C["red"], radius=16)
write(tag, "EYEON 대상", size=15, bold=True, color="FFFFFF", align="c", pad=(0, 0))
for j, (big, cap) in enumerate([("617곳", "대구 안경·렌즈 제조업체 (2024)"), ("55%", "전국 안경테 수출 중 대구 비중 (2026.1~10)")]):
    x = 72 + j * 578
    cd = box(s, x, 490, 558, 150, fill=C["mist"], radius=18)
    label(s, x + 28, 504, 230, 120, big, size=72, bold=True, color=C["accent"], pad=(0, 0))
    label(s, x + 268, 504, 270, 120, cap, size=20, color=C["steel"], pad=(0, 0))

# ---------------- P6 시장 규모와 수출입 ----------------
s = d.slide()
frame(d, s, 2, "대구 현황", "시장 규모와 수출입", 6)
panels = [("국내 아이웨어 시장", "단위: 조 원 (2022 → 2025)"), ("블루엘리펀트 매출", "단위: 억 원 (2023 → 2025)"), ("안경테 수출입 증감", "2026.1~10, 전년 동기 대비 (%)")]
xs = [72, 459, 846]
pw = 362
for (t, sub), x in zip(panels, xs):
    box(s, x, 190, pw, 440, fill=C["mist"], radius=18)
    label(s, x + 22, 202, pw - 44, 34, t, size=20, bold=True, color=C["accent"], pad=(0, 0))
    label(s, x + 22, 236, pw - 44, 28, sub, size=14, color=C["steel"], pad=(0, 0))
bar_chart(s, 72 + 8, 270, 220, 340, ["2022", "2025"], [2.7, 4.7], [C["line"], C["accent"]], fmt='0.0', vmin=0, vmax=5.6)
label(s, 72 + 236, 330, 120, 70, "1.7배", size=34, bold=True, color=C["accent"], align="c", pad=(0, 0))
bar_chart(s, 459 + 8, 270, 220, 310, ["2023", "2025"], [58, 507], [C["line"], C["accent"]], fmt='0', vmin=0, vmax=600)
label(s, 459 + 236, 330, 120, 70, "8.7배", size=34, bold=True, color=C["accent"], align="c", pad=(0, 0))
label(s, 459 + 22, 592, 320, 28, "개발·디자인 자체, 생산은 중국 협력사 OEM", size=13, color=C["steel"], pad=(0, 0))
bar_chart(s, 846 + 14, 280, 334, 300, ["수출", "수입"], [-1.0, 14.1], [C["steel"], C["red"]], fmt='+0.0;-0.0', vmin=-6, vmax=19)
label(s, 846 + 22, 592, 320, 30, "수입은 작년 같은 기간보다 14.1% 증가", size=14, color=C["red"], bold=True, pad=(0, 0))

# ---------------- P13 현장의 목소리 ----------------
s = d.slide(dark=True)
frame(d, s, 3, "문제 상황", "현장의 목소리", 13, dark=True)
for j, (big, cap) in enumerate([("0%", "안경원 직접 판매 비율"), ("51~70%", "도매상·유통사 경유 비율")]):
    x = 72 + j * 578
    label(s, x, 190, 558, 150, big, size=110, bold=True, color="FFFFFF", pad=(0, 0))
    label(s, x, 340, 558, 40, cap, size=22, color="9AA3B2", pad=(0, 0))
quotes = [("영업능력 부족 및 단가문제", "대구 안경 업체 대표 1인 (설문)"),
          ("위탁생산 판매에 의존할 수 없는 상황", "대구 안경 제조업체 대표"),
          ("디자인·생산·마케팅 각 분야에 1~2명뿐이라 이직하면 타격이 큼", "대구 안경 생산업계 관계자")]
for j, (q, who) in enumerate(quotes):
    x = 72 + j * 384
    c = box(s, x, 420, 368, 230, fill="23262F", radius=18)
    label(s, x + 20, 430, 60, 60, "“", size=60, bold=True, color=C["red"], pad=(0, 0))
    label(s, x + 24, 490, 324, 110, q, size=21, bold=True, color="FFFFFF", anchor="t", pad=(0, 0))
    label(s, x + 24, 610, 330, 28, who, size=14, color="9AA3B2", pad=(0, 0))

# ---------------- P25 핵심 기능 ③ AI 매칭 ----------------
s = d.slide()
frame(d, s, 4, "핵심 기능", "핵심 기능 ③ AI 매칭", 25)
steps = [("입력", "매장 프로필\n제품·공통 틀", "gray", C["steel"]),
         ("AI 맞춤 판단", "항목별 맞음\n+ 이유", "bluet", C["blue"]),
         ("코드 검사", "숫자 한도\n이유 속 값 대조", "greent", C["green"]),
         ("코드 가산점", "문의 이력\n최대 +10", "greent", C["green"]),
         ("결과", "점수 + 이유", "redt", C["red"])]
bw, gp = 196, 39
for i, (t, sub, f, col) in enumerate(steps):
    x = 72 + i * (bw + gp)
    c = box(s, x, 190, bw, 130, fill=C[f], radius=18)
    write(c, [[(t, dict(size=20, bold=True, color=col))], [(sub.split("\n")[0], dict(size=16))], [(sub.split("\n")[1] if "\n" in sub else "", dict(size=16))]],
          align="c", spacing=1.25)
    if i < 4:
        arrow(s, x + bw + 4, 255, x + bw + gp - 4, 255)
label(s, 72, 345, 1136, 30, "점수 구간", size=18, bold=True, color=C["accent"], pad=(0, 0))
for j, (rng, nm, col, wd) in enumerate([("80~100", "맞음", C["green"], 520), ("50~70", "일부 맞음", "C99A2E", 330), ("0~40", "어긋남", C["red"], 266)]):
    x = 72 + [0, 530, 942][j]
    c = box(s, x, 380, wd, 70, fill=col, radius=14)
    write(c, [[(rng, dict(size=26, bold=True, color="FFFFFF")), ("   " + nm, dict(size=18, color="FFFFFF"))]], align="c", pad=(8, 4))
rc = box(s, 72, 480, 1136, 150, fill=C["tint"], radius=18)
label(s, 100, 492, 300, 30, "이유 예시", size=16, bold=True, color=C["accent"], pad=(0, 0))
label(s, 100, 526, 1080, 90, "“‘가벼운 테’를 찾는 곳인데, 이 안경은 14g이다.”", size=32, bold=True, color=C["ink"], anchor="t", pad=(0, 0))
label(s, 100, 590, 600, 28, "점수만이 아니라 이유를 함께 제시 · 손님 권유에도 사용", size=15, color=C["steel"], pad=(0, 0))

d.save("20261216_ppt_pilot_v1.pptx")
print("saved")
