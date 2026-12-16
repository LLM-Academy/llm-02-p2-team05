"""P17~P33"""
from deck_a import *

NAVY = "1F3A6E"
NAVYT = "DCE4F2"
ASSET = "../assets/"


def p17(d):
    s = pg(d, 17, "포지셔닝")
    x0, y0, w, h = 170, 180, 1038, 440
    quads = [(0, 0, "범용 · 판로까지", "mist"), (1, 0, "안경 특화 · 판로까지", "tint"), (0, 1, "범용 · 제작만", "mist"), (1, 1, "안경 특화 · 제작만", "mist")]
    for qx, qy, nm, f in quads:
        box(s, x0 + qx * w / 2 + 3, y0 + qy * h / 2 + 3, w / 2 - 6, h / 2 - 6, fill=C[f], radius=14)
        label(s, x0 + qx * w / 2 + 16, y0 + qy * h / 2 + 10, 300, 26, nm, size=14, bold=True, color="9AA3B2", pad=(0, 0))
    label(s, 60, 190, 104, 30, "판로까지", size=16, bold=True, color=C["accent"], align="r", pad=(0, 0))
    label(s, 60, 585, 104, 30, "제작만", size=16, bold=True, color=C["accent"], align="r", pad=(0, 0))
    label(s, x0, 626, 200, 28, "범용", size=16, bold=True, color=C["accent"], pad=(0, 0))
    label(s, x0 + w - 200, 626, 200, 28, "안경 특화", size=16, bold=True, color=C["accent"], align="r", pad=(0, 0))
    items = [("AI 상세페이지 도구", 0.15, 0.2), ("AI 광고 소재 도구", 0.26, 0.32), ("외주 제작", 0.36, 0.09), ("안경 착용 사진 서비스", 0.8, 0.25),
             ("가상 착용 서비스", 0.7, 0.36), ("안경 도매몰", 0.68, 0.64), ("해외 도매 플랫폼", 0.2, 0.74)]
    for nm, fx, fy in items:
        b = box(s, x0 + fx * w - 110, y0 + (1 - fy) * h - 18, 220, 36, fill="FFFFFF", line=C["steel"], lw=1.5, radius=18)
        write(b, nm, size=14, bold=True, color=C["steel"], align="c", pad=(4, 0))
    e = box(s, x0 + 0.88 * w - 80, y0 + (1 - 0.9) * h - 24, 160, 48, fill=C["red"], radius=24)
    write(e, "EYEON", size=22, bold=True, color="FFFFFF", align="c", pad=(4, 0))
    label(s, 786, 650, 422, 24, "위치는 팀 판단 (점수 아님)", size=12.5, color=C["steel"], align="r", pad=(0, 0))


def p18(d):
    s = pg(d, 18, "기존 서비스와 차이")
    label(s, 72, 178, 300, 26, "기존 서비스", size=16, bold=True, color=C["steel"], pad=(0, 0))
    for i, (t, sub) in enumerate([("안경 도매 업체", "완성된 이미지를 나눠 줌"), ("AI 상세페이지 제작", "상품 사진으로 만들어 줌"), ("AI 착용 사진", "착용 이미지 직접 제작")]):
        c = box(s, 72 + i * 384, 206, 368, 100, fill=C["gray"], radius=16)
        write(c, [[(t, dict(size=20, bold=True, color=C["steel"]))], [(sub, dict(size=16, color=C["steel"]))]], align="c")
    label(s, 72, 322, 400, 26, "EYEON의 차별점", size=16, bold=True, color=C["accent"], pad=(0, 0))
    feats = [("01", "맞춤 추천", "정보 기반 선별"), ("02", "판매처별 상세페이지", "1회 입력, 판매처별 생성"),
             ("03", "제조사 자체 브랜드 판매", "자체 브랜드 판로 제공"), ("04", "샘플 문의로 수요 확인", "문의가 쌓여 관심 즉시 확인")]
    for i, (n, t, sub) in enumerate(feats):
        x = 72 + i * 288
        last = i == 3
        c = box(s, x, 352, 272, 288, fill=C["accent"] if not last else "2F3A50", radius=18)
        write(c, [[(n, dict(size=40, bold=True, color="C9D6F0"))], [(t, dict(size=20, bold=True, color="FFFFFF"))], [("", dict(size=6))], [(sub, dict(size=14, color="E6EEFC"))]], anchor="t", pad=(18, 20), spacing=1.2)


def p19(d):
    s = pg(d, 19, "네 가지 기능")
    data = [["브랜드 웹  (제조업체)", "기능", "안경원 웹  (안경원)"],
            ["업로드하면 제품 칸 자동 입력", "① 파일 읽기", "말로 입력하면 찾는 안경 정리"],
            ["상세페이지·카탈로그 작성", "② 자료 만들기", "제품 상세 확인"],
            ["맞는 안경원 추천 (이유 포함)", "③ AI 매칭", "맞는 브랜드 추천 (이유 포함)"],
            ["안경원별 글·카탈로그 발송", "④ 맞춤 홍보 보내기", "받은 제안 확인, 샘플 문의"]]
    table(s, 72, 196, [440, 256, 440], [58, 92, 92, 92, 92], data, size=20, hdr_fills={0: C["accent"], 1: "8A94A6", 2: NAVY},
          fills={(3, 0): C["tint"], (3, 1): C["tint"], (3, 2): C["tint"], (1, 1): C["gray"], (2, 1): C["gray"], (4, 1): C["gray"]},
          bolds={(1, 1): True, (2, 1): True, (3, 1): True, (4, 1): True}, aligns={1: "c"}, colors={(3, 1): C["red"]})


def p20(d, step=2):
    s = pg(d, 20, "화면 구성 (보충)")
    name = "screen_flow_v6_step1.png" if step == 1 else "screen_flow_v6_full.png"
    s.shapes.add_picture(ASSET + name, px(108), px(176), height=px(496))


def struct(d, s, owners):
    o = owners or {}
    for x, nm in [(250, "브랜드 사장님"), (810, "안경원 사장님")]:
        e = box(s, x, 178, 220, 46, fill=C["gray"], radius=23)
        write(e, nm, size=17, bold=True, color=C["steel"], align="c", pad=(4, 0))
        arrow(s, x + 110, 226, x + 110, 252, w=2)
    for x, nm, sub, col in [(190, "브랜드 웹", "제품 정보 · 자료 만들기\n안경원에 제안", C["accent"]), (750, "안경원 웹", "매장 정보 · 맞는 브랜드\n샘플 문의", NAVY)]:
        b = box(s, x, 246, 340, 124, fill=col, radius=16)
        write(b, [[(nm, dict(size=18, bold=True, color="FFFFFF"))]] + [[(l, dict(size=14, color="E6EEFC"))] for l in sub.split("\n")] + ([[(o.get(nm, ""), dict(size=14, bold=True, color="FFE8A3"))]] if o else []), align="c")
    arrow(s, 534, 309, 746, 309, w=2.5)
    arrow(s, 746, 309, 534, 309, w=2.5)
    label(s, 540, 276, 200, 26, "계정에 맞는 웹으로", size=13, color=C["steel"], align="c", pad=(0, 0))
    box(s, 190, 408, 760, 240, fill=None, line=C["steel"], lw=2, radius=18, dash=True)
    tag(s, 210, 396, 240, "두 웹이 함께 쓰는 곳", size=16, h=30)
    arrow(s, 360, 366, 360, 408, w=2)
    arrow(s, 840, 366, 840, 408, w=2)
    for i, (nm, sub, key) in enumerate([("AI 서버", "읽기 · 만들기\n잇기 · 검수", "AI 서버"), ("Admin", "AI 사용 기록\n품질 확인 · 데이터 관리", "Admin"), ("Supabase", "제품 · 매장\n제안 · 문의 저장", "Supabase")]):
        b = box(s, 214 + i * 242, 444, 226, 180, fill=C["bluet"] if i == 0 else C["mist"], radius=14)
        write(b, [[(nm, dict(size=18, bold=True, color=C["blue"] if i == 0 else C["accent"]))]] + [[(l, dict(size=14))] for l in sub.split("\n")] + ([[(o.get(key, ""), dict(size=14, bold=True, color=C["red"]))]] if o else []), align="c", spacing=1.2)
    ex = box(s, 990, 444, 218, 180, fill=C["gray"], radius=14)
    write(ex, [[("외부 AI", dict(size=18, bold=True, color=C["steel"]))], [("Gemini", dict(size=16))], [("Cloudflare", dict(size=16))]], align="c")
    arrow(s, 954, 534, 988, 534, w=2.5)


def p21(d):
    s = pg(d, 21, "서비스 구조")
    struct(d, s, None)


def p22(d):
    s = pg(d, 22, "구성 요소별 담당")
    struct(d, s, {"브랜드 웹": "담당: [확인 필요]", "안경원 웹": "담당: [확인 필요]", "AI 서버": "담당: 소정", "Admin": "담당: [확인 필요]", "Supabase": "담당: [확인 필요]"})


def feature(d, n, title, steps, brand, optical, rows_label=("기능", "이점", "사용자 역할"), flows=None):
    s = pg(d, n, title)
    if flows:
        y = 182
        for lab, st in flows:
            label(s, 72, y, 300, 22, lab, size=14, bold=True, color=C["steel"], pad=(0, 0))
            flow(s, 72, y + 24, 1136, 50, st, gap=20, size=15)
            y += 86
        cy, ch = 182 + 86 * len(flows) + 4, 640 - (182 + 86 * len(flows) + 4)
    else:
        flow(s, 72, 188, 1136, 96, steps, gap=34, size=19)
        cy, ch = 306, 334
    for x, nm, rows, col, colt in [(72, "브랜드 웹", brand, C["accent"], C["tint"]), (648, "안경원 웹", optical, NAVY, NAVYT)]:
        box(s, x, cy, 560, ch, fill=C["mist"], radius=18)
        hd = box(s, x, cy, 560, 40, fill=col, radius=18)
        write(hd, nm, size=19, bold=True, color="FFFFFF", pad=(18, 0))
        rh = (ch - 52) / len(rows)
        for i, (k, v, red) in enumerate(rows):
            yy = cy + 50 + i * rh
            tag(s, x + 16, yy + 8, 128, k, fill=colt, color=col, size=14, h=28)
            label(s, x + 156, yy + 2, 388, rh - 4, v, size=(17 if flows else 19), bold=red, color=C["red"] if red else C["ink"], pad=(0, 4), anchor="t")
    return s


def p23(d):
    steps = [("입력", "PDF·사진·글", "gray"), ("AI 읽기", "칸 채우기", "blue"), ("코드 검사", "원문 대조", "green"), ("AI 검수", "어긋남 표시", "blue"), ("사람 확인", "확인 후 저장", "red")]
    feature(d, 23, "핵심 기능 ① 파일 읽기", steps,
            [("기능", "파일·사진에서 소재·크기·무게·강점 읽기", False),
             ("이점", "다시 입력할 필요 없음", False),
             ("사용자 역할", "직접 입력 → 확인만", True)],
            [("기능", "소개·사진·말로 입력하면 취급 품목·스타일 정리", False),
             ("이점", "1회 입력 후 계속 활용", False),
             ("사용자 역할", "소개 작성 → 확인만", True)])


def p24(d):
    flows = [("상세페이지 (제품마다)", [("공통 틀", "", "gray"), ("AI 글 + 검수", "", "blue"), ("AI 디자인", "", "blue"), ("코드 HTML 검사", "", "green"), ("사람 미리보기·승인", "", "red")]),
             ("카탈로그 (안경원 그룹마다)", [("매칭 결과", "", "gray"), ("AI 안경원 묶기", "", "blue"), ("사람 그룹 승인", "", "red"), ("AI 그룹별 카탈로그", "", "blue"), ("AI 맞춤 문구", "", "blue"), ("사람 승인 후 발송", "", "red")])]
    feature(d, 24, "핵심 기능 ② 자료 만들기", None,
            [("기능", "글·사진 배치, 없는 숫자 제거", False),
             ("이점", "촬영·외주 반복 제거, 말로 수정", False),
             ("사용자 역할", "말로 수정 후 승인", True)],
            [("기능", "상세페이지·카탈로그 확인", False),
             ("이점", "영업사원 방문 없이 확인", False),
             ("사용자 역할", "화면에서 바로 확인", True)], flows=flows)


def p25(d):
    s = pg(d, 25, "핵심 기능 ③ AI 매칭")
    steps = [("입력", "매장 프로필\n제품 정보", "gray"), ("AI 맞춤 판단", "항목별 맞음\n+ 이유", "blue"), ("코드 검사", "숫자 대조", "green"),
             ("코드 가산점", "문의 이력\n최대 +10", "green"), ("결과", "점수 + 이유", "red")]
    flow(s, 72, 186, 1136, 120, steps, gap=40, size=20)
    label(s, 72, 322, 400, 28, "점수 구간", size=17, bold=True, color=C["accent"], pad=(0, 0))
    for j, (rng, nm, col, wd, x) in enumerate([("80~100", "맞음", C["green"], 520, 72), ("50~70", "일부 맞음", "C99A2E", 330, 602), ("0~40", "어긋남", C["red"], 266, 942)]):
        b = box(s, x, 352, wd, 64, fill=col, radius=14)
        write(b, [[(rng, dict(size=26, bold=True, color="FFFFFF")), ("   " + nm, dict(size=18, color="FFFFFF"))]], align="c", pad=(8, 4))
    box(s, 72, 436, 1136, 200, fill=C["tint"], radius=18)
    label(s, 100, 448, 300, 28, "이유 예시", size=16, bold=True, color=C["accent"], pad=(0, 0))
    label(s, 100, 482, 1080, 60, "“‘가벼운 테’를 찾는 곳인데, 이 안경은 14g이다.”", size=32, bold=True, pad=(0, 0))
    for i, (t, v) in enumerate([("브랜드 웹", "맞는 안경원을 점수·이유로 제시"), ("안경원 웹", "맞는 브랜드를 점수·이유로 제시")]):
        x = 100 + i * 560
        tag(s, x, 556, 130, t, fill=C["accent"] if i == 0 else NAVY, size=14, h=28)
        label(s, x + 142, 550, 400, 70, v, size=14, pad=(0, 0), anchor="t")


def p26(d):
    steps = [("입력", "안경원이 찾는 안경", "gray"), ("AI 글·카탈로그", "안경원별 맞춤", "blue"), ("AI 검수", "없는 숫자·과장 거르기", "blue"), ("사람 승인", "승인해야 발송", "red"), ("코드 발송", "문의 기록·한곳 집계", "green")]
    feature(d, 26, "핵심 기능 ④ 맞춤 홍보 보내기", steps,
            [("기능", "안경원별 맞춤 글·카탈로그 작성", False),
             ("이점", "글 재작성 불필요, 문의 한곳 집계", False),
             ("사용자 역할", "읽고 승인", True)],
            [("기능", "받은 제안 확인, 바로 문의", False),
             ("이점", "맞춘 글과 이유로 판단 쉬움", False),
             ("사용자 역할", "받은 제안 확인 후 문의", True)])


def p27(d):
    s = pg(d, 27, "시행착오 (보충)")
    data = [["처음 생각", "막힌 점", "바꾼 것"],
            ["수출용 카탈로그", "국내 판매처가 막힘", "국내 안경원 연결"],
            ["선택형 상세페이지", "선택 항목 증가", "안경 전문 1종으로 축소"],
            ["규칙 기반 매칭", "요구가 다양함", "AI 점수 + 코드 확인"],
            ["AI 글 그대로 사용", "없는 숫자 생성", "코드 확인·검수 추가"]]
    table(s, 72, 196, [340, 380, 416], [58, 88, 88, 88, 88], data, size=21, hdr_fills={0: "8A94A6", 1: C["red"], 2: C["green"]},
          fills={(r, 1): C["redt"] for r in range(1, 5)} | {(r, 2): C["greent"] for r in range(1, 5)} | {(r, 0): C["gray"] for r in range(1, 5)})
    label(s, 72, 632, 800, 26, "초안: 실제 시행착오 내용으로 교체 필요", size=13, bold=True, color=C["red"], pad=(0, 0))


def p28(d):
    s = pg(d, 28, "페르소나")
    people = [(72, "박정호", "54세 (가상 인물)", C["accent"], C["tint"], "브랜드 웹",
               [("역할", "대구 안경 제조업체 대표"), ("규모", "직원 4명(제안), 거래 안경원 40곳"), ("현황", "OEM 85% : 자체 브랜드 15%"), ("막힘", "홍보 시간 부족")],
               "안경은 자신 있는데, 누구한테 뭘 보내야 할지 모르겠어요"),
              (648, "이은정", "51세 (가상 인물)", NAVY, NAVYT, "안경원 웹",
               [("역할", "동네 안경원 원장"), ("규모", "직원 1명, 주 손님 60대 이상"), ("현황", "브랜드 15~20개, 중저가"), ("막힘", "새 브랜드 적합 판단 어려움")],
               "브랜드는 많은데, 우리 손님한테 뭐가 맞는지 모르겠어요")]
    for x, nm, age, col, colt, web, rows, quote in people:
        box(s, x, 186, 560, 330, fill=C["mist"], radius=18)
        hd = box(s, x, 186, 560, 56, fill=col, radius=18)
        write(hd, [[(nm + "  ", dict(size=24, bold=True, color="FFFFFF")), (age + "  ·  " + web, dict(size=15, color="E6EEFC"))]], pad=(20, 0))
        for i, (k, v) in enumerate(rows):
            y = 256 + i * 64
            tag(s, x + 18, y + 10, 70, k, fill=colt, color=col, size=14, h=28)
            label(s, x + 100, y + 2, 446, 60, v, size=17, bold=True, pad=(0, 4), anchor="t")
        q = box(s, x, 536, 560, 102, fill="FFFFFF", line=col, lw=2, radius=18)
        write(q, "“" + quote + "”", size=19, bold=True, color=col, align="c", pad=(20, 8))


def p29(d):
    s = pg(d, 29, "시연")
    steps = [("0~8초", "카탈로그 업로드", "제품 칸 자동 입력", "박정호", C["accent"], C["tint"]), ("8~20초", "상세페이지", "말로 수정·승인", "박정호", C["accent"], C["tint"]),
             ("20~33초", "안경원 매칭", "이유 확인·선택", "박정호", C["accent"], C["tint"]), ("33~38초", "안경원별 글", "확인·발송", "박정호", C["accent"], C["tint"]),
             ("38~50초", "받은 제안", "이유 확인·샘플 문의", "이은정", NAVY, NAVYT)]
    bw, gp = 200, 34
    for i, (t, a, b, who, col, colt) in enumerate(steps):
        x = 72 + i * (bw + gp)
        box(s, x, 200, bw, 250, fill=colt, radius=18)
        tag(s, x + 16, 214, 130, t, fill=col, size=14, h=28)
        label(s, x + 16, 262, bw - 28, 150, [[(a, dict(size=19, bold=True, color=col))], [(b, dict(size=15))], [("", dict(size=10))], [(who, dict(size=14, bold=True, color=C["steel"]))]], pad=(0, 0), anchor="t", spacing=1.25)
        if i < 4:
            arrow(s, x + bw + 4, 325, x + bw + gp - 4, 325)
    c = box(s, 72, 484, 1136, 150, fill=C["mist"], radius=18)
    write(c, [[("예시 안경", dict(size=15, bold=True, color=C["steel"]))], [("무영 M-07  ·  14g  ·  가상 브랜드", dict(size=30, bold=True, color=C["accent"]))],
              [("모든 데이터는 시연용 가상 데이터", dict(size=15, color=C["steel"]))]], align="c", spacing=1.3)


def p30(d, step=3):
    s = pg(d, 30, "가설 검증")
    rows = [("제조업체", "자료 제작 여력 부족\n판매처 확장 한계", "① 파일 읽기\n② 자료 제작\n③ 안경원 추천",
             "1회 업로드 + 승인", "시연 확인 · 정확도 미측정"),
            ("안경원", "브랜드 과다\n권유 근거 부족", "매장 정보 1회 입력\n점수와 이유 제시",
             "이유 확인 후 입고\n같은 이유로 권유", "방향 일치 · 직접 확인 전")]
    show_rows = 1 if step == 1 else 2
    for r, (nm, h, resp, sol, chips) in enumerate(rows):
        if r >= show_rows:
            break
        y = 186 + r * 230
        tag(s, 66, y + 80, 112, nm, fill=C["accent"], size=14, h=34)
        reveal = (r == 0 and step >= 2) or (r == 1 and step >= 3)
        cards = [(190, 270, "가설", h, C["redt"], C["red"]), (498, 300, "대응", resp, C["bluet"], C["blue"])]
        if reveal:
            cards.append((836, 372, "해결", sol, C["greent"], C["green"]))
        for x, w, ttl, body, f, col in cards:
            c = box(s, x, y, w, 214, fill=f, radius=16, line=col if ttl == "해결" else None, lw=2, dash=(ttl == "해결"))
            write(c, [[(ttl, dict(size=17, bold=True, color=col))]] + [[(l, dict(size=20 if ttl != "해결" else 18, bold=True))] for l in body.split("\n")], anchor="t", pad=(18, 14), spacing=1.3)
        arrow(s, 462, y + 107, 494, y + 107, w=2.5)
        if reveal:
            arrow(s, 800, y + 107, 832, y + 107, w=2.5)
            label(s, 852, y + 150, 330, 40, chips, size=13, color=C["steel"], pad=(0, 0))


def p31(d):
    s = pg(d, 31, "한계점")
    data = [["한계점", "다음 과제"],
            ["① 실제 데이터 없음 (가상 데이터)", "안경원 10,940곳 목록 수집"],
            ["② 소비자 접점 없음 (SNS·온라인몰)", "SNS·온라인몰 확장 검토"],
            ["③ 검증 부족 (업체 1곳, 안경원 미확인)", "추가 인터뷰·설문"],
            ["④ 정확도·단축 시간 미측정", "실제 카탈로그로 측정"],
            ["⑤ 실제 발송·운영 미확인", "발송 시험"]]
    table(s, 72, 190, [560, 576], [54, 88, 88, 74, 74, 74], data, size=19, hdr_fills={0: C["red"], 1: C["green"]},
          fills={(r, 0): (C["redt"] if r <= 2 else "FFFFFF") for r in range(1, 6)} | {(r, 1): (C["greent"] if r <= 2 else "F3F6FB") for r in range(1, 6)},
          bolds={(1, 0): True, (2, 0): True})


def p32(d):
    s = pg(d, 32, "기대효과")
    cols = [(72, "제조업체", C["accent"], C["tint"], [("판매처별 따로 편집", "1회 업로드 + 승인"), ("영업사원 단일 경로", "이유와 함께 추천"), ("반응 알 수 없음", "문의 한곳에 누적")]),
            (648, "안경원", NAVY, NAVYT, [("여러 곳 순회", "매장 정보 1회 입력"), ("권유 근거를 직접 찾음", "추천 이유 = 권유 근거"), ("샘플 요청 번거로움", "연락처만으로 문의")])]
    for x, nm, col, colt, rows in cols:
        box(s, x, 186, 560, 414, fill=C["mist"], radius=18)
        hd = box(s, x, 186, 560, 50, fill=col, radius=18)
        write(hd, nm, size=21, bold=True, color="FFFFFF", pad=(20, 0))
        label(s, x + 20, 244, 220, 24, "지금", size=14, bold=True, color=C["steel"], pad=(0, 0))
        label(s, x + 300, 244, 220, 24, "EYEON 사용 시", size=14, bold=True, color=col, pad=(0, 0))
        for i, (a, b) in enumerate(rows):
            y = 274 + i * 106
            l = box(s, x + 16, y, 232, 92, fill="FFFFFF", radius=14)
            write(l, a, size=16, color=C["steel"], align="c", pad=(10, 6))
            arrow(s, x + 252, y + 46, x + 292, y + 46, color=col, w=3)
            r = box(s, x + 296, y, 250, 92, fill=colt, radius=14)
            write(r, b, size=18, bold=True, color=col, align="c", pad=(10, 6))
    label(s, 72, 614, 1136, 30, "모두 기대 효과이며 측정 전", size=15, bold=True, color=C["red"], pad=(0, 0), align="c")


def p33(d):
    s = d.slide(dark=True)
    tx = s.shapes.add_textbox(px(120), px(170), px(1040), px(300))
    write(tx, [[("좋은 안경은 만들지만 팔 곳이 막막한 ", dict(size=36, bold=True, color="FFFFFF")), ("대구 브랜드", dict(size=36, bold=True, color="8FB3FF")),
                 ("에게,", dict(size=36, bold=True, color="FFFFFF"))],
                [("맞는 ", dict(size=36, bold=True, color="FFFFFF")), ("판매처", dict(size=36, bold=True, color="8FB3FF")), ("와 ", dict(size=36, bold=True, color="FFFFFF")),
                 ("소개 자료", dict(size=36, bold=True, color="8FB3FF")), ("를 만들어 주는", dict(size=36, bold=True, color="FFFFFF"))],
                [("AI 서비스", dict(size=36, bold=True, color="FFFFFF"))]], align="c", spacing=1.35)
    for i, (t, col) in enumerate([("AI: 읽기·생성", C["blue"]), ("코드: 검증", C["green"]), ("사람: 승인", C["red"])]):
        tag(s, 340 + i * 220, 540, 200, t, fill=col, size=20, h=46)
    label(s, 72, 660, 600, 24, "EYEON  ·  4SIGHT", size=13, color="9AA3B2", pad=(0, 0))
