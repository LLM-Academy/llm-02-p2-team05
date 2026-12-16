"""P1~P16"""
from build_pptx import *

SEC = {}
for r, v in [((2, 5), (1, "산업·사업 구조")), ((6, 9), (2, "대구 현황")), ((10, 15), (3, "문제 상황")),
             ((16, 18), (4, "가설")), ((19, 22), (5, "서비스 구조")), ((23, 26), (6, "핵심 기능")),
             ((27, 29), (7, "구현·시연")), ((30, 33), (8, "검증·기대효과"))]:
    for n in range(r[0], r[1] + 1):
        SEC[n] = v


TITLES = ['안경 유통, 중심은 안경원', '제조업체 유형별 판매 경로', '수출 방식, 대구는 OEM 중심', '아이웨어 시장 성장, 수입 증가', '대구 제조업체 수출 감소', '대구 수출 3년 연속 감소', '중국산 수입 25% 증가', '자체 브랜드 판매 증가', '기존 방법의 한계', '현장 의견, 세 가지 어려움', '대구 제조업체, 영세 규모', '현장의 목소리', '안경사 추천의 영향', '제조업체·안경원 연결 부재', '가설: 제작 여력·권유 근거 부족', '포지셔닝: 안경 특화 + 판로', '기존 서비스와 차이: 판로까지', '네 가지 기능', '화면 흐름 ①: 브랜드 웹', '화면 흐름 ②: 두 웹 전체', '서비스 구조: 두 웹 + AI 서버', '구성 요소별 담당자', '① 파일 읽기', '② 자료 만들기', '③ AI 매칭', '④ 맞춤 홍보 보내기', '시행착오와 변경', '페르소나', '50초 시연', '가설 검증 ①: 제조업체', '가설 검증 ②: 제조업체 해결·안경원', '가설 검증 ③: 안경원 해결', '한계점과 다음 과제', '기대효과 (측정 전)']


def pg(d, n, title, dark=False):
    s = d.slide(dark=dark)
    num, sec = SEC[n]
    title = (TITLES[d.n - 2] if 2 <= d.n <= len(TITLES) + 1 else title)
    frame(d, s, num, sec, title, d.n, dark=dark)
    return s


def panel(s, x, y, w, h, title, sub=None, fill="mist"):
    box(s, x, y, w, h, fill=C[fill], radius=18)
    label(s, x + 22, y + 12, w - 44, 32, title, size=20, bold=True, color=C["accent"], pad=(0, 0))
    if sub:
        label(s, x + 22, y + 46, w - 44, 26, sub, size=13, color=C["steel"], pad=(0, 0))


def delta(s, x, w, y0, a_year, a_val, b_year, b_val, badge, b_col=None):
    """두 값 비교: 막대 대신 큰 숫자 + 화살표 + 증감 배지."""
    b_col = b_col or C["red"]
    label(s, x, y0, w, 26, a_year, size=15, color=C["steel"], align="c", pad=(0, 0))
    label(s, x, y0 + 24, w, 76, a_val, size=54, bold=True, color="8A94A6", align="c", pad=(0, 0))
    label(s, x, y0 + 106, w, 50, "↓", size=40, bold=True, color=C["steel"], align="c", pad=(0, 0))
    label(s, x, y0 + 160, w, 26, b_year, size=15, color=C["steel"], align="c", pad=(0, 0))
    label(s, x, y0 + 182, w, 76, b_val, size=54, bold=True, color=b_col, align="c", pad=(0, 0))
    tag(s, x + 10, y0 + 268, w - 20, badge, fill=C["red"], size=18, h=44)


def p1(d):
    s = d.slide(dark=True)
    label(s, 90, 210, 900, 160, "EYEON", size=130, bold=True, color="FFFFFF", pad=(0, 0))
    label(s, 94, 380, 1000, 50, "대구 안경 제조업체와 안경원을 잇는 AI 에이전트 서비스", size=30, color="D5DAE5", pad=(0, 0))
    box(s, 94, 460, 120, 4, fill=C["red"])
    label(s, 94, 480, 600, 36, "4SIGHT  ·  2026.12.18", size=22, color="9AA3B2", pad=(0, 0))


def p2(d):
    s = pg(d, 2, "안경 산업 구조")
    cols = [("① 공장\n(OEM)", "납품 단가", "제작비만 수령"), ("② 공장 +\n자체 브랜드", "납품+브랜드 수익", "홍보·설명 부담"),
            ("③ 자체 브랜드\n(기획)", "브랜드 가치", "생산 외주"), ("④ 도매·수입\n유통", "유통 차익", "브랜드 과다"),
            ("⑤ 중계\n도매몰", "수수료", "노출 어려움"), ("⑥ 안경원·\n체인", "판매 차익", "입고 상품 선별")]
    x0, w, gap, y0, h = 72, 168, 25.6, 200, 262
    for i, (nm, earn, hard) in enumerate(cols):
        x = x0 + i * (w + gap)
        focus = i == 1
        c = box(s, x, y0, w, h, fill=C["tint"] if focus else C["mist"], line=C["red"] if focus else None, lw=4 if focus else 1, radius=18)
        n1, n2 = nm.split("\n")
        write(c, [[(n1, dict(size=19, bold=True, color=C["accent"]))], [(n2, dict(size=19, bold=True, color=C["accent"]))],
                  [("", dict(size=6))], [("버는 돈", dict(size=15, color=C["steel"]))], [(earn, dict(size=18, bold=True))],
                  [("", dict(size=6))], [("어려운 점", dict(size=15, color=C["steel"]))], [(hard, dict(size=18, bold=True, color=C["red"]))]],
              anchor="t", pad=(14, 18), spacing=1.2)
        if i < 5:
            arrow(s, x + w + 3, y0 + h / 2, x + w + gap - 3, y0 + h / 2)
    tag(s, x0 + (w + gap) + 20, y0 - 18, 128, "EYEON 대상", fill=C["red"], h=32)
    for j, (big, cap) in enumerate([("617곳", "대구 안경·렌즈 제조업체 (2024)"), ("55%", "전국 안경테 수출 중 대구 비중 (2026.1~10)")]):
        x = 72 + j * 578
        box(s, x, 490, 558, 150, fill=C["mist"], radius=18)
        label(s, x + 28, 504, 230, 120, big, size=72, bold=True, color=C["accent"], pad=(0, 0))
        label(s, x + 268, 504, 270, 120, cap, size=20, color=C["steel"], pad=(0, 0))


def line(s, x1, y1, x2, y2, col="555555", w=2):
    if x1 == x2:
        box(s, x1 - w / 2, min(y1, y2), w, abs(y2 - y1), fill=col)
    else:
        box(s, min(x1, x2), y1 - w / 2, abs(x2 - x1), w, fill=col)


def p3(d):
    s = pg(d, 3, "산업 구조")
    for x, t in [(72, "① 만들기"), (420, "② 유통·영업"), (800, "③ 판매"), (1060, "④ 손님")]:
        label(s, x, 172, 200, 24, t, size=14, bold=True, color=C["steel"], pad=(0, 0))

    def node(x, y, w, h, t, sub, fill="FFFFFF", line_c="888888", dash=False, tc=None, lw=1.5):
        b = box(s, x, y, w, h, fill=fill, line=line_c, lw=lw, radius=12, dash=dash)
        write(b, [[(t, dict(size=18, bold=True, color=tc or C["ink"]))], [(sub, dict(size=13, color=C["steel"]))]], pad=(14, 6), spacing=1.2)
        return b
    node(72, 204, 280, 78, "기획 · 디자인", "도안 → 3D 스캔 → 제품 사진", dash=True)
    node(72, 334, 280, 92, "대구 제조업체", "OEM + 자체 브랜드 · 안경테 수출의 55%")
    node(72, 494, 280, 92, "중국 공장", "더 싸게 · 안경테 수입의 56%")
    arrow(s, 150, 284, 150, 332, color="555555", dash=True, w=2)
    label(s, 158, 296, 60, 22, "맡김", size=12, color=C["steel"], pad=(0, 0))
    arrow(s, 150, 428, 150, 492, color="555555", dash=True, w=2)
    routes = [("자사몰 · 무신사 · 해외 수출", "안경원을 거치지 않는 길"), ("온라인 도매몰", "아이엔샵 · 안경도매몰 · 업체 자체몰"),
              ("도매상 · 수입 유통사", "외상 거래, 수입품은 서울로 63%"), ("영업사원 · 수주회 · 전시회", "실물을 보고 주문")]
    ys = [204, 304, 404, 504]
    for (t, sub), y in zip(routes, ys):
        node(420, y, 340, 80, t, sub)
        arrow(s, 392, y + 40, 418, y + 40, color="555555", w=2)
    line(s, 392, ys[0] + 40, 392, ys[3] + 40)
    line(s, 352, 380, 392, 380)
    line(s, 352, 540, 392, 540)
    # 도매몰·도매상·영업 → 안경원
    for y in ys[1:]:
        line(s, 760, y + 40, 790, y + 40)
    line(s, 790, ys[1] + 40, 790, ys[3] + 40)
    ow = box(s, 826, 340, 196, 150, fill=C["redt"], line=C["red"], lw=2.5, radius=16)
    write(ow, [[("안경원", dict(size=26, bold=True, color=C["red"]))], [("전국 10,940곳", dict(size=15, bold=True))], [("브랜드 15~20개를 골라 들임", dict(size=13, color=C["steel"]))]], align="c", spacing=1.25)
    arrow(s, 790, 424, 824, 424, color="555555", w=2)
    cu = node(1064, 340, 144, 150, "손님", "안경사 추천을\n따라 고름", fill=C["mist"])
    arrow(s, 1024, 415, 1062, 415, color=C["red"], w=3)
    label(s, 1018, 388, 60, 22, "권함", size=13, bold=True, color=C["red"], align="c", pad=(0, 0))
    # 직접 구매 선
    line(s, 760, 244, 1136, 244, col="555555")
    arrow(s, 1136, 244, 1136, 338, color="555555", w=2)
    label(s, 790, 222, 330, 22, "손님이 직접 삼 (늘어나는 길)", size=13, color=C["steel"], align="c", pad=(0, 0))
    cb = box(s, 800, 520, 408, 124, fill="FFFFFF", line=C["line"], lw=1.5, radius=14)
    write(cb, [[("힘은 안경원에 있다", dict(size=17, bold=True, color=C["red"]))], [("들일 브랜드와 권할 안경은 안경원이 정한다.", dict(size=13))],
               [("공장 이름은 손님에게 보이지 않는다.", dict(size=13))]], pad=(18, 10), spacing=1.25)


def p4(d):
    s = pg(d, 4, "판매 경로 (보충)")
    data = [["유형", "만드는 곳", "파는 길"],
            ["순수 OEM 공장", "대구 공장", "타사 브랜드 납품"],
            ["공장 + 자체 브랜드  (EYEON 대상)", "자체 공장", "OEM + 자체 도매몰 + 전시회"],
            ["자체 브랜드 중심", "브랜드 본사", "입점 안경원 직접 선정"],
            ["수입 유통사", "중국·해외 공장", "서울 유통사 수입"],
            ["안경 체인 (자체 상표)", "여러 공장 (주로 대구)", "본사 선정 후 자체 상표 판매"]]
    table(s, 72, 200, [440, 300, 396], [60, 78, 78, 78, 78, 78], data, size=22,
          fills={(2, 0): C["tint"], (2, 1): C["tint"], (2, 2): C["tint"]},
          colors={(2, 0): C["red"]}, bolds={(2, 0): True, (1, 0): True, (3, 0): True, (4, 0): True, (5, 0): True})


def p5(d):
    s = pg(d, 5, "수출 방식")
    rows = [("① OEM", "제작만", [("바이어 디자인", "gray"), ("공장 제작", "steel"), ("바이어 이름 판매", "gray")], "수익 납품 단가 · 공장 이름 비노출"),
            ("② ODM", "디자인+제작", [("자체 디자인", "steel"), ("공장 제작", "steel"), ("바이어 이름 판매", "gray")], "수익 납품 단가 + 디자인 값 · 공장 이름 비노출"),
            ("③ OBM", "자체 브랜드", [("자체 디자인", "steel"), ("공장 제작", "steel"), ("자체 이름 직접 판매", "red")], "수익 브랜드 값 · 판매처 직접 확보 필요")]
    for i, (nm, sub, st, info) in enumerate(rows):
        y = 190 + i * 150
        foc = i >= 1
        box(s, 72, y, 712, 134, fill=C["tint"] if foc else C["mist"], line=C["red"] if foc else None, lw=4, radius=18)
        label(s, 90, y + 14, 160, 70, [[(nm, dict(size=20, bold=True, color=C["accent"]))], [(sub, dict(size=15, color=C["steel"]))]], pad=(0, 0), anchor="t")
        flow(s, 244, y + 14, 530, 62, [(a.replace("\n", " "), "", k) for a, k in st], gap=14, size=14)
        label(s, 250, y + 88, 520, 36, info, size=16, bold=True, color=C["red"] if foc else C["steel"], pad=(0, 0))
    tag(s, 626, 328, 134, "EYEON 대상", fill=C["red"], h=28, size=14)
    tag(s, 626, 478, 134, "EYEON 대상", fill=C["red"], h=28, size=14)
    box(s, 810, 190, 398, 434, fill=C["mist"], radius=18)
    label(s, 832, 200, 360, 30, "대구 제조업체 유형별 수", size=18, bold=True, color=C["accent"], pad=(0, 0))
    label(s, 832, 230, 360, 24, "아이웨어포털 등록 업체 중 판매방식이 적힌 489곳", size=12.5, color=C["steel"], pad=(0, 0))
    donut(s, 822, 252, 220, 230, ["OEM만", "ODM", "자체 브랜드"], [389, 12, 88], [C["steel"], "8A94A6", C["red"]])
    label(s, 822, 340, 220, 60, [[("489곳", dict(size=24, bold=True, color=C["accent"]))]], align="c", pad=(0, 0))
    for i, (nm, v, col) in enumerate([("OEM만", "389곳 (79.6%)", C["steel"]), ("ODM", "12곳 (2.5%)", "8A94A6"), ("자체 브랜드", "88곳 (18.0%)", C["red"])]):
        y = 286 + i * 62
        box(s, 1052, y + 6, 16, 16, fill=col, radius=3)
        label(s, 1076, y - 4, 130, 24, nm, size=15, bold=True, pad=(0, 0))
        label(s, 1076, y + 20, 130, 22, v, size=12.5, color=C["steel"], pad=(0, 0))
    both = box(s, 826, 494, 366, 118, fill=C["redt"], line=C["red"], lw=2, radius=14)
    write(both, [[("EYEON 대상 (ODM + 자체 브랜드)", dict(size=14, bold=True, color=C["red"]))], [("100곳 (20.4%)", dict(size=28, bold=True, color=C["accent"]))],
                 [("OEM와 자체 브랜드 함께 하는 곳 51곳 (10.4%)", dict(size=12, color=C["steel"]))]], align="c", spacing=1.2)


def p6(d):
    s = pg(d, 6, "시장 규모와 수출입")
    panels = [("국내 아이웨어 시장", "단위: 조 원 (2022 → 2025)"), ("블루엘리펀트 매출", "단위: 억 원 (2023 → 2025)"), ("안경테 수출입 증감", "2026.1~10, 전년 동기 대비 (%)")]
    for (t, sub), x in zip(panels, [72, 459, 846]):
        panel(s, x, 190, 362, 440, t, sub)
    bar_chart(s, 80, 270, 220, 340, ["2022", "2025"], [2.7, 4.7], [C["line"], C["accent"]], fmt='0.0', vmin=0, vmax=5.6)
    label(s, 308, 330, 120, 70, "1.7배", size=34, bold=True, color=C["accent"], align="c", pad=(0, 0))
    bar_chart(s, 467, 270, 220, 310, ["2023", "2025"], [58, 507], [C["line"], C["accent"]], fmt='0', vmin=0, vmax=600)
    label(s, 695, 330, 120, 70, "8.7배", size=34, bold=True, color=C["accent"], align="c", pad=(0, 0))
    label(s, 481, 592, 340, 28, "개발·디자인 자체, 생산은 중국 협력사 OEM", size=13, color=C["steel"], pad=(0, 0))
    bar_chart(s, 860, 280, 334, 300, ["수출", "수입"], [-1.0, 14.1], [C["steel"], C["red"]], fmt='+0.0;-0.0', vmin=-6, vmax=19)
    label(s, 868, 592, 330, 30, "수입은 작년 같은 기간보다 14.1% 증가", size=14, color=C["red"], bold=True, pad=(0, 0))


def p7(d):
    s = pg(d, 7, "대구 현황")
    panel(s, 72, 190, 350, 440, "대구 비중", "전국 안경 제조업체 893곳 중 (2024)")
    donut(s, 82, 250, 330, 360, ["대구", "그 외"], [617, 276], [C["accent"], C["line"]])
    label(s, 82, 380, 330, 110, [[("69%", dict(size=50, bold=True, color=C["accent"]))], [("617곳", dict(size=18, color=C["steel"]))]], align="c", pad=(0, 0))
    panel(s, 440, 190, 252, 440, "수출 비중", "대구 / 전국 안경테 (%)")
    delta(s, 440, 252, 272, "2019", "71", "2026.1~10", "55", "▼ 16%p")
    panel(s, 710, 190, 252, 440, "제조업체 수", "대구 안경 제조업체 (곳)")
    delta(s, 710, 252, 272, "2021", "768", "2024", "617", "▼ 19.7%", b_col=C["accent"])
    box(s, 980, 190, 228, 440, fill=C["accent"], radius=18)
    label(s, 996, 205, 200, 30, "안경테 수출액", size=18, bold=True, color="E6EEFC", pad=(0, 0))
    label(s, 990, 290, 214, 110, "▼37%", size=56, bold=True, color="FFFFFF", align="c", pad=(0, 0))
    label(s, 996, 420, 200, 160, [[("1억 1,349만 달러", dict(size=15))], [("(2019)", dict(size=13, color="C9D6F0"))], [("↓", dict(size=22))],
                                   [("7,186만 달러", dict(size=15))], [("(2025)", dict(size=13, color="C9D6F0"))]], size=15, color="FFFFFF", align="c", pad=(0, 0))


def p7b(d):
    s = pg(d, 7, "대구 수출·중국산 수입 추이")
    specs = [("대구 안경테 수출", "단위 만 달러 · 한 해 전체", [5726, 5664, 4599, 4360], "▼24%", "2022 → 2025", '#,##0', 0, 6800),
             ("전국 수출 중 대구 비중", "단위 % · 한 해 전체", [65.3, 66.6, 63.0, 60.7], "▼4.6%p", "2022 → 2025", '0.0', 0, 80),
             ("중국산 안경테 수입", "단위 만 달러 · 한 해 전체", [4233, 4251, 4987, 5121], "▲21%", "2022 → 2025", '#,##0', 0, 6200)]
    for (t, sub, vals, big, rng, fmt, vmin, vmax), x, col in zip(specs, [72, 459, 846], [C["red"], C["red"], C["red"]]):
        panel(s, x, 190, 362, 440, t, sub)
        label(s, x + 22, 262, 230, 70, big, size=40, bold=True, color=col, pad=(0, 0))
        label(s, x + 256, 282, 100, 24, rng, size=12, color=C["steel"], pad=(0, 0))
        bar_chart(s, x + 6, 336, 350, 280, ["2022", "2023", "2024", "2025"], vals, [C["line"], C["line"], C["line"], col], fmt=fmt, label_size=15, vmin=vmin, vmax=vmax)


def p8(d):
    s = pg(d, 8, "중국산 수입 증가")
    xs = [72, 488, 904]
    heads = [("원인", "중국산 수입"), ("결과", "대구 수출"), ("반응", "OEM 비중 (%)")]
    for i, (a_, b_) in enumerate(heads):
        panel(s, xs[i], 190, 304, 440, b_)
        tag(s, xs[i] + 304 - 84, 200, 64, a_, fill=C["red"] if i == 0 else C["accent"], size=14, h=26)
        if i < 2:
            arrow(s, xs[i] + 308, 410, xs[i + 1] - 4, 410, w=3)
    label(s, 94, 240, 270, 80, "▲25.5%", size=56, bold=True, color=C["red"], pad=(0, 0))
    label(s, 94, 322, 270, 28, "전년 동기 대비 · 전체 수입의 56%", size=13, color=C["steel"], pad=(0, 0))
    bar_chart(s, 84, 360, 284, 230, ["2024", "2025", "2026"], [4120, 4143, 5201], [C["line"], C["line"], C["red"]], fmt='#,##0', label_size=14, vmin=0, vmax=6200)
    label(s, 94, 598, 280, 24, "단위 만 달러 · 1~10월", size=12.5, color=C["steel"], pad=(0, 0))
    label(s, 510, 240, 270, 80, "▼10.4%", size=56, bold=True, color=C["red"], pad=(0, 0))
    label(s, 510, 322, 270, 28, "전년 동기 대비 · 대구 수출", size=13, color=C["steel"], pad=(0, 0))
    bar_chart(s, 500, 360, 284, 230, ["2024", "2025", "2026"], [3887, 3678, 3295], [C["line"], C["line"], C["red"]], fmt='#,##0', label_size=14, vmin=0, vmax=4700)
    label(s, 510, 598, 280, 24, "단위 만 달러 · 1~10월", size=12.5, color=C["steel"], pad=(0, 0))
    bar_chart(s, 916, 260, 280, 330, ["앞 조사", "2024 조사"], [90.1, 79.8], [C["line"], C["accent"]], fmt='0.0', vmin=0, vmax=110)
    label(s, 926, 598, 270, 24, "OEM으로 파는 업체 비중 (복수 응답)", size=12.5, color=C["steel"], pad=(0, 0))


def p9(d):
    s = pg(d, 9, "브랜드 이익 구조")
    chain = [("기획·디자인", "", "gray"), ("생산", "", "gray"), ("유통", "영업이익률 12.1%", "steel"), ("판매", "영업이익률 13.8%", "steel"), ("손님", "", "gray")]
    flow(s, 72, 190, 1136, 96, chain, gap=40, size=18)
    label(s, 72, 292, 1136, 26, "이익은 유통·판매 쪽에 남음", size=14, color=C["steel"], pad=(0, 0), align="c")
    darrow(s, 120, 326, 40, 40, fill=C["red"])
    label(s, 168, 328, 200, 36, "그래서", size=22, bold=True, color=C["red"], pad=(0, 0))
    panel(s, 72, 376, 712, 262, "자체 브랜드 판매 비중 증가", "복수 응답")
    gbar(s, 82, 430, 692, 204, ["앞 조사", "2024"], [("OEM", [90.1, 79.8], C["line"]), ("자체 브랜드", [15.7, 20.6], C["accent"])], horizontal=True, fmt='0.0"%"', vmin=0, vmax=118, gap=50)
    c = box(s, 808, 376, 400, 262, fill=C["accent"], radius=18)
    write(c, [[("98개사", dict(size=70, bold=True, color="FFFFFF"))], [("육성 지원 대상", dict(size=18, color="E6EEFC"))]], align="c")


def p10(d):
    s = pg(d, 10, "기존 방법")
    box(s, 72, 186, 380, 452, fill=C["mist"], radius=18)
    tag(s, 90, 198, 190, "① 자료 만들기", size=15, h=34)
    cards1 = [("외주 제작", ["건당 5~50만 원", "3~6일 소요"]),
              ("AI 제작 도구", ["건당 1,700~6,000원", "판로 연결 불가"])]
    for i, (t, ls) in enumerate(cards1):
        c = box(s, 90, 244 + i * 192, 344, 180, fill="FFFFFF", radius=14)
        write(c, [[(t, dict(size=19, bold=True, color=C["accent"]))]] + [[("· " + l, dict(size=16))] for l in ls], anchor="t", pad=(16, 12), spacing=1.2)
    gap = box(s, 462, 330, 150, 200, fill=C["redt"], line=C["red"], lw=2.5, radius=16, dash=True)
    write(gap, [[("끊긴 곳", dict(size=19, bold=True, color=C["red"]))], [("판로 연결 서비스 부재", dict(size=15))]], align="c", pad=(10, 8))
    box(s, 622, 186, 586, 452, fill=C["mist"], radius=18)
    tag(s, 640, 198, 190, "② 팔 곳 찾기", size=15, h=34)
    cards2 = [("일반 도매", ["유통사 몫 10~30%", "개당 단가 하락"]),
              ("온라인 도매몰", ["수수료 비공개", "업체·브랜드 1,100개 이상"]),
              ("전시회·수주회", ["MIDO 1부스 450만 원", "행사 기간 한정"])]
    for i, (t, ls) in enumerate(cards2):
        c = box(s, 640 + i * 186, 244, 176, 376, fill="FFFFFF", radius=14)
        write(c, [[(t, dict(size=19, bold=True, color=C["accent"]))]] + [[("· " + l, dict(size=17))] for l in ls], anchor="t", pad=(12, 14), spacing=1.35)
    arrow(s, 436, 430, 460, 430, w=2.5)
    arrow(s, 614, 430, 638, 430, w=2.5)


def p11(d):
    s = pg(d, 11, "현장 의견")
    for i, (b, c) in enumerate([("957건", "수집한 현장 의견"), ("430가지", "비슷한 말을 묶은 수"), ("208곳", "의견 출처")]):
        x = 72 + i * 384
        box(s, x, 186, 368, 130, fill=C["mist"], radius=18)
        label(s, x + 22, 194, 330, 80, b, size=60, bold=True, color=C["accent"], pad=(0, 0))
        label(s, x + 24, 274, 330, 30, c, size=17, color=C["steel"], pad=(0, 0))
    stacked_bar(s, 72, 326, 1136, 110, "의견 출처", [("안경원·도매 290", 290, "1F3A6E"), ("안경 업체 229", 229, C["accent"]), ("구매자 190", 190, "8A94A6"), ("그 밖 248", 248, "B8BFCC")])
    cards = [("① 만들 여력 부족", "홍보 비용·인력 부족\n제작 부담"), ("② 팔 곳 탐색 어려움", "판매처 확보\n인지도 부족"), ("③ 권유 근거 부족", "안경원이 손님에게\n권할 근거 부족")]
    for i, (t, sub) in enumerate(cards):
        x = 72 + i * 384
        c = box(s, x, 456, 368, 180, fill=C["redt"], radius=18)
        write(c, [[(t, dict(size=22, bold=True, color=C["red"]))]] + [[(l, dict(size=17))] for l in sub.split("\n")], align="c", spacing=1.25)


def p12(d):
    s = pg(d, 12, "대구 제조업체 규모")
    panel(s, 72, 190, 520, 440, "직원 규모별 업체 수", "대구 제조업체 617곳 (2024)")
    donut(s, 82, 250, 340, 370, ["1~4명", "5~9명", "10~19명", "20명 이상"], [536, 45, 27, 9], [C["accent"], "8A94A6", C["line"], "C9CED8"])
    label(s, 82, 380, 340, 100, [[("617곳", dict(size=42, bold=True, color=C["accent"]))], [("직원 10명 미만 94%", dict(size=15, color=C["steel"]))]], align="c", pad=(0, 0))
    for i, (nm, v, col) in enumerate([("1~4명", "536곳 (86.9%)", C["accent"]), ("5~9명", "45곳 (7.3%)", "8A94A6"), ("10~19명", "27곳 (4.4%)", "AEB5C2"), ("20명 이상", "9곳 (1.5%)", "C9CED8")]):
        y = 300 + i * 70
        box(s, 430, y + 8, 18, 18, fill=col, radius=4)
        label(s, 456, y - 6, 130, 28, nm, size=16, bold=True, pad=(0, 0))
        label(s, 456, y + 20, 140, 26, v, size=13, color=C["steel"], pad=(0, 0))
    costs = [("66~70만 원", "촬영 + 상세페이지"), ("4.5~11만 원", "카탈로그 쪽당"), ("210~620만 원", "모델 착용·해외 전시"), ("약 800만 원", "신제품 12종 (가정)")]
    for i, (b, c) in enumerate(costs):
        x = 612 + (i % 2) * 302
        y = 190 + (i // 2) * 226
        foc = i == 3
        box(s, x, y, 290, 214, fill=C["accent"] if foc else C["mist"], radius=18)
        label(s, x + 18, y + 40, 260, 70, b, size=32, bold=True, color="FFFFFF" if foc else C["accent"], pad=(0, 0))
        label(s, x + 20, y + 128, 256, 50, c, size=17, color="E6EEFC" if foc else C["steel"], pad=(0, 0), anchor="t")


def p13(d):
    s = pg(d, 13, "현장의 목소리", dark=True)
    for j, (big, cap) in enumerate([("0%", "안경원 직접 판매 비율"), ("51~70%", "도매상·유통사 경유 비율")]):
        x = 72 + j * 578
        label(s, x, 190, 558, 150, big, size=110, bold=True, color="FFFFFF", pad=(0, 0))
        label(s, x, 340, 558, 40, cap, size=22, color="9AA3B2", pad=(0, 0))
    quotes = [("영업능력 부족 및 단가문제", "대구 안경 업체 대표 1인 (설문)"), ("위탁생산 판매에 의존할 수 없는 상황", "대구 안경 제조업체 대표"),
              ("디자인·생산·마케팅 각 분야에 1~2명뿐이라 이직하면 타격이 큼", "대구 안경 생산업계 관계자")]
    for j, (q, who) in enumerate(quotes):
        x = 72 + j * 384
        box(s, x, 420, 368, 230, fill="23262F", radius=18)
        label(s, x + 20, 430, 60, 60, "“", size=60, bold=True, color=C["red"], pad=(0, 0))
        label(s, x + 24, 490, 324, 110, q, size=21, bold=True, color="FFFFFF", anchor="t", pad=(0, 0))
        label(s, x + 24, 610, 330, 28, who, size=14, color="9AA3B2", pad=(0, 0))


def p14(d):
    s = pg(d, 14, "안경사 추천")
    panel(s, 72, 190, 700, 210, "안경원 한 곳의 입고 브랜드 수", "안경사 300명 설문 (2017)")
    bar_chart(s, 80, 238, 684, 160, ["5~10개", "10~15개", "15~20개", "20개 이상"], [22, 28, 44, 6], [C["line"], C["line"], C["accent"], C["line"]], fmt='0"%"', vmin=0, vmax=56, gap=40)
    panel(s, 72, 416, 700, 222, "손님의 안경테 선택에 가장 큰 영향", "안경원 500곳 설문 (2012, 응답 점수)")
    bar_chart(s, 80, 466, 684, 170, ["안경사 추천", "디자인", "브랜드 인지도"], [260, 190, 20], [C["accent"], C["line"], C["line"]], fmt='0', vmin=0, vmax=380, gap=40)
    c = box(s, 796, 190, 412, 200, fill=C["redt"], radius=18)
    write(c, [[("42%", dict(size=72, bold=True, color=C["red"]))], [("국산 하우스 브랜드는 “개성이 없다” (2017)", dict(size=16))]], align="c")
    q = box(s, 796, 410, 412, 228, fill=C["mist"], radius=18)
    write(q, [[("“국산 브랜드는 영업사원이 방문해야 하나씩 볼 수 있었다”", dict(size=22, bold=True))], [("경기 지역 안경원 원장 (2026)", dict(size=14, color=C["steel"]))]], anchor="m", pad=(22, 14), spacing=1.3)


def p15(d):
    s = pg(d, 15, "문제 상황")
    for x, ttl, items in [(72, "대구 소규모 업체", [("✓", "제조 기술 보유", C["green"]), ("✕", "판매처별 자료 부재", C["red"]), ("✕", "안경원 탐색 수단 부재", C["red"]), ("✕", "발송 후 반응 파악 불가", C["red"])]),
                          (728, "안경원 (전국 약 1만 곳)", [("✓", "권하는 사람 보유", C["green"]), ("✕", "브랜드 탐색 어려움", C["red"]), ("✕", "적합 여부 판단 불가", C["red"]), ("✕", "권할 설명 자료 부족", C["red"])])]:
        box(s, x, 190, 480, 440, fill=C["mist"], radius=18)
        label(s, x + 24, 202, 430, 36, ttl, size=24, bold=True, color=C["accent"], pad=(0, 0))
        for i, (m, t, col) in enumerate(items):
            y = 256 + i * 90
            b = box(s, x + 22, y, 436, 76, fill="FFFFFF", radius=14)
            label(s, x + 36, y + 14, 44, 48, m, size=26, bold=True, color=col, pad=(0, 0))
            label(s, x + 84, y + 8, 360, 60, t, size=19, bold=True, pad=(0, 0))
    c = box(s, 566, 330, 148, 190, fill=C["redt"], line=C["red"], lw=2.5, radius=16, dash=True)
    write(c, [[("연결", dict(size=15, bold=True, color=C["red"]))], [("서비스", dict(size=15, bold=True, color=C["red"]))], [("부재", dict(size=15, bold=True, color=C["red"]))]], align="c")
    arrow(s, 540, 425, 564, 425, color=C["red"], w=2.5)
    arrow(s, 740, 425, 716, 425, color=C["red"], w=2.5)


def p16(d):
    s = pg(d, 16, "우리의 가설")
    for i, (t, body) in enumerate([("제조사 가설", "대구 소형 자체 브랜드 제조사의 안경원용 자료 제작 여력 부족, 판매처 확장 한계"),
                                    ("안경원 가설", "브랜드 과다로 인한 매장 적합 브랜드·권유 이유 탐색의 어려움")]):
        x = 72 + i * 580
        box(s, x, 206, 556, 204, fill=C["redt"], radius=18)
        box(s, x, 206, 8, 204, fill=C["red"])
        label(s, x + 34, 222, 480, 30, t, size=20, bold=True, color=C["red"], pad=(0, 0))
        label(s, x + 34, 264, 490, 140, body, size=26, bold=True, anchor="t", pad=(0, 0))
    darrow(s, 614, 420, 52, 40, fill=C["accent"])
    band = box(s, 72, 476, 1136, 150, fill=C["accent"], radius=18)
    write(band, [[("그래서 우리는", dict(size=20, color="E6EEFC"))], [("자료 대행 제작 + 맞는 곳을 이유와 함께 연결", dict(size=36, bold=True, color="FFFFFF"))]], align="c", spacing=1.3)
