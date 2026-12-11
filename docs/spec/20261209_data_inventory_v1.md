# 홍보물 에이전트 데이터 목록 · DB 구조 v1

- 작성일: 2026-12-09
- 하는 일: 웹페이지와 에이전트를 만들 때 **필요한 데이터·자료**와, 그것을 담을 **DB 구조(제안)** 를 한 곳에 모읍니다.
- 기준 설계: [에이전트 구조 설계 v1](20261209_agent_architecture_v1.md)의 3층 구조(① 기초: 브랜드·제품 → ② 재료: 룩북·카피북·정보 그래픽 → ③ 결과물: 상세페이지·인스타·카탈로그·홈페이지). `docs/spec-io-flow` 브랜치의 **미커밋 작업본**(2026-12-09 16:45 판)을 읽었습니다. 작업본은 아직 바뀌는 중이라 근거는 줄 번호 대신 **절 번호**(예: `arch 4-2`)로 적었습니다.
- 빼 둔 것: 수출 통계·시장동향·규정 원문 같은 **조사 자료**는 기획(`docs/research/data/`)의 근거 자료이고, 웹·에이전트가 실행 중에 읽는 데이터가 아니라서 이 목록에 넣지 않았습니다. 규정에서 나온 규칙(금칙어·원산지 문구·고시 항목)만 A-19에 넣었습니다.
- 새로 정한 것은 없습니다. 문서에 없지만 필요해 보이는 것과 2절 DB 구조 전체는 **제안**입니다.
- 표기: `[결정 필요]` 팀이 정할 것, `[확인 필요]` 아직 확인하지 않은 것
- 지금 상태는 grade마다 묻는 것이 다릅니다.
  - **업체 제공**: 그 값을 **받는 칸·화면**이 웹에 있나. 실제 값은 업체가 쓸 때 들어오고, 저장소에는 시연용 값(A-24)만 둡니다. `받는 곳 있음` / `일부만` / `없음`
  - **팀 작성·팀 설정**: 팀이 만들 **파일**이 있나. `있음` / `시안 값만`(웹 시안의 고정 값) / `문서에만` / `없음`
  - **AI 생성·코드 생성**: 그것을 **만드는 코드**가 있나. `시안에서 흉내만`(웹 시안이 고정 값으로 비슷하게 보여 줌) / `문서에만` / `없음`
- 번호: 이 문서의 데이터 번호는 `A-01`처럼 **A**로 시작합니다. 기획 근거 자료 목록 [메타데이터](../research/data/20261209_metadata_v1.csv)의 `D01`~`D40`과 겹치지 않게 하려는 것입니다. 데이터 목록의 기준 원본은 메타데이터와 같은 칸으로 적은 [20261209_data_inventory_v1.csv](20261209_data_inventory_v1.csv)이고, 1절 표와 HTML은 이 CSV에서 만듭니다.
- 예시 값은 모두 지어낸 값입니다 (시연용 업체 "무영광학" `MUYEONG`). 실제 업체 데이터·키·개인정보는 적지 않았습니다.
- 근거 파일 이름은 줄였습니다: `arch` = 에이전트 구조 설계 v1(작업본), `data_spec` = docs/plan/backup/20261209_data_spec_v1.md, `vision.csv` = docs/plan/20261209_products_vision_v1.csv, `page_structure` = docs/plan/page_structure.md, `demo_data` = apps/web/templates/demo_data.js, `detail_page` = apps/web/templates/detail_page.js, `studio`·`screens`·`drawing` = apps/web/js/ 아래 같은 이름.

## 요약

1. 데이터는 **49종**입니다. 누가 만든 값인가로 나누면 업체 제공 14, 팀 작성 9, 팀 설정 1, AI 생성 11, 코드 생성 14.
2. 지금 상태: 업체 제공 값의 받는 곳은 일부만 10, 없음 3, 받는 곳 있음 1 / 팀이 만들 파일은 시안 값만 5, 문서에만 3, 없음 1, 있음 1 / AI·코드가 만드는 것은 시안에서 흉내만 12, 문서에만 10, 없음 3.
3. 업체 제공 값은 구조 설계 4-1·4-2절에 맞춰 **"정해진 칸 → 자료·사진 → 대화로 채우는 것"** 순서로 나눴습니다. 필수는 브랜드 이름, 모델명, 정면 사진 셋뿐이고 나머지는 고른 틀이 쓸 때만 묻습니다.
4. 웹 시안에 **받는 곳이 없는** 업체 값: 브랜드 자료(로고·공방 사진·소개 글, A-03), 브랜드 디자인(A-05), 판매자 계정(A-12). **칸이 빠진** 것: 판매 채널·주 고객·가격대(A-02), 배송·교환·도매가(A-06), 가격(A-07), 색상별·힌지 사진(A-08), 부위별 소재·고시(A-09).
5. DB는 표 15개 + Storage 버킷 4개로 묶어 봤습니다 (2절, 제안).

---

## 1. 데이터 목록

- 기준 원본은 [20261209_data_inventory_v1.csv](20261209_data_inventory_v1.csv)입니다. 칸은 팀 [메타데이터](../research/data/20261209_metadata_v1.csv)와 같고, 아래 표는 CSV에서 만든 것입니다.
- 묶음은 메타데이터의 `grade`처럼 **누가 만든 값인가**로 나눴습니다. 등급은 이 문서에서 정한 것이고 팀 확인 전입니다 `[결정 필요]`.
- 칸 뜻: 만드는 곳 = `creator`, 공개 범위 = `license`, 권리자 = `rights_holder`, 저장 위치 = `identifier`(계획 경로나 2절 DB 표, 아직 없음), 쓰는 단계 = `relation`(구조 설계의 노드·도구 이름).

### 1-1. 업체 제공 (14종)

업체가 칸·사진·대화·확인으로 넣는 값과, 그 값을 정리한 카드

| 번호 | 이름 | 내용 | 형식 | 만드는 곳 | 쓰는 단계 | 저장 위치 | 공개 범위 | 권리자 | 지금 상태 | 근거 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A-01 | 결과물 주문 | 만들 결과물 종류, 고른 틀(디자인), 고른 제품 (상세·인스타 1개, 카탈로그·홈페이지 여러 개) | { kind, template, products[] } | 업체 (① 디자인, ② 제품 고르기) | prepare, 결과물 에이전트 load_template | 표 outputs | 비공개 | 업체 | 일부만 (홈페이지 디자인 3종(DESIGNS)만 고름. 결과물 종류·여러 제품 고르기 없음) | arch 2, arch 7, studio:25 |
| A-02 | 브랜드 기본 정보 | 정해진 칸: 브랜드 이름(필수), 시작 연도, 연락 메일, 판매 채널, 주 고객, 가격대 (아는 것만) | 칸별 값 | 업체 | brand_form → check_brand | 표 brand_cards | 연락 메일은 공개하기로 한 것만 | 업체 | 일부만 (브랜드 질문 BQ: 영문 이름·한 문장·이야기·강점·한마디·연도·메일. 판매 채널·주 고객·가격대 칸 없음) | arch 4-1, screens:122-130, studio:103-107 |
| A-03 | 브랜드 자료 | 로고, 공방·공정 사진, 기존 소개 글(붙여 넣기). AI가 이야기·연도·강점 후보와 로고 색을 읽음 | 이미지 + 텍스트 | 업체 (생성 이미지 금지) | brand_form → read_materials | Storage brand/ + 표 brand_cards | 비공개 (업체 저작권). 올릴 때 EXIF 지움 | 업체 | 없음 (로고·공방 사진·소개 글을 올리는 곳 없음) | arch 4-1, demo_data:48-49 |
| A-04 | 브랜드 대화 답 | 점검에서 걸린 것에 대한 답: 어긋남(예: 시작 연도), 근거가 필요한 말, 시작 이야기·대표 한마디·다른 점, 룩 분위기 근거(좋아하는 사진·분위기 단어) | 질문·답 목록 | 업체 (한 번에 하나씩 답함) | brand_talk → check_brand, brand_strategy | 표 brand_cards (칸마다 출처 "대화 답") + 대화 기록 A-42 | 비공개 (대화) | 업체 | 일부만 (BQ의 이야기·한마디 고정 질문만. 어긋남 되묻기·룩 분위기 질문 없음) | arch 4-1, screens:122-130, studio:19-23 |
| A-05 | 브랜드 디자인 | 색·글꼴·로고. 처음 고른 틀에서 정하고 모든 결과물의 틀 미리보기에 입힘. 로고가 없으면 글자 로고, 색은 로고·사진에서 후보 | 칸별 값 | 업체 (+ read_materials가 후보 제안) | load_template, 모든 결과물 render | 표 brands.design | 비공개 | 업체 | 없음 (색·글꼴·로고를 고르는 칸 없음 (홈페이지 디자인 고르기만)) | arch 3, arch 4-1 |
| A-06 | 거래·판매 기본값 | 브랜드에서 한 번 받는 기본값: 배송·교환·A/S(retail), MOQ·납기·샘플·도매가 공개 여부(trade_terms, 비면 "Ask us"). 제품 카드가 이어받음 | 칸별 값 | 업체 | check_brand·check_card, 상세 notice·카탈로그 거래 조건 | 표 brand_cards → product_cards | 비공개 (도매가는 기본 숨김) | 업체 | 일부만 (최소 주문·납기·샘플만 (Q.moq·lead·sample). 배송·교환·A/S·도매가 칸 없음) | arch 4-1, arch 4-2, page_structure:104-112, studio:47-49 |
| A-07 | 제품 기본 정보 | 정해진 칸: 모델명(필수), 사이즈, 소재, 색상, 가격 (아는 것만) | 칸별 값 | 업체 | product_form → check_card | 표 product_cards | 비공개 (업체 사실) | 업체 | 일부만 (제품 질문 Q: 이름·크기·소재·무게·색상. 가격 칸 없음, 크기는 숫자 3개) | arch 4-2, studio:33-51 |
| A-08 | 제품 사진 | 정면(필수). 점검이 더 요청하는 것: 측면, 힌지 근접, 색상마다 정면, 다리 안쪽 각인 | 이미지 (JPG·PNG) | 업체 | product_form → read_photos, 룩북 합성 A, fill_slots | Storage photos/ + 표 photos | 비공개 (업체 저작권). 올릴 때 EXIF 지움 | 업체 | 일부만 (정면 1장 + 측면·상세 3장까지. 색상별 정면·힌지 근접처럼 이름 붙여 받는 칸 없음) | arch 4-2, arch 4-3, studio:497-507 |
| A-09 | 제품 대화 답 | 점검에서 걸린 것에 대한 답: 어긋남(입력 색 3개인데 사진은 검정만), 틀이 쓰는 빈 칸(부위별 소재·무게·공정·원산지·고시), 근거가 필요한 말, 이 제품만의 이야기·착용감 | 질문·답 목록 | 업체 (한 번에 하나씩 답함) | product_talk → check_card, product_points | 표 product_cards (칸마다 출처 "대화 답") + 대화 기록 A-42 | 비공개 (대화) | 업체 | 일부만 (Q의 고정 질문(공정·자랑할 점·원산지) + 과장 표현 되묻기 2개(FOLLOW). 부위별 소재·고시 칸 없음) | arch 4-2, studio:33-56 |
| A-10 | 고르기·확인·승인 | 브랜드 카드·전략 확정, 소재 카드 확정, 룩북 컨셉·컷 고르기, 결과물 승인, "반영할까요?"에 예/아니오 | 확인 기록 (무엇을·언제) | 업체 | confirm_brand, confirm_card, 룩북 고르기, review, publish, apply | 각 표의 확인·승인 칸 | 비공개 | 업체 | 일부만 (제품 정보 확인·페이지 승인 버튼, 착용 컷 설정. 브랜드 확정·룩북 컷 고르기·반영할까요? 없음) | arch 4-1, arch 4-2, arch 5, studio:92-97 |
| A-11 | 피드백 원문 | 미리보기를 보고 말로 한 수정 요청. 어느 결과물에서 받든 피드백 해석이 먼저 읽음 | 텍스트 | 업체 | feedback → A-34 | 표 change_log.original_text | 비공개 (대화) | 업체 | 받는 곳 있음 (미리보기에서 말로 고치기 (보기 4개 EDITS + 직접 쓰기)) | arch 5, studio:64, studio:309 |
| A-12 | 판매자 계정 | 로그인, 내 제품·결과물 목록의 주인 | 계정 레코드 | 판매자 가입 | 모든 API | 표 sellers | 개인정보 (계정) | 판매자 본인 | 없음 (로그인 없음. 브라우저 localStorage에만 저장) | arch 11 |
| A-13 | 브랜드 카드 | 브랜드 사실 한 벌. 칸마다 출처(판매자 입력·자료에서 읽음·대화 답·제품 카드)와 점검 결과. 버전 brand_vN | JSON | brand_form~save_brand | brand_strategy, check_card(거래 기본값), 결과물 브랜드 블록 | 표 brand_cards | 연락처는 공개하기로 한 것만 | 업체 (에이전트가 정리) | 일부만 (브랜드 정보 화면에서 모아 보고 고침. 칸마다 출처·점검 없음) | arch 4-1 |
| A-14 | 소재 카드 | 제품 사실 한 벌: model·materials(부위별)·colors·photos·frame_type·size_grade·size_mm(5개)·weight_g·origin(unknown 허용)·craft·retail·notice·trade_terms, 칸마다 source·check. 버전 card_vN | JSON | product_form~save_card. 사실 피드백은 card_vN+1 | 모든 재료·결과물, 검수 | 표 product_cards | 비공개 (업체 사실) | 업체 (에이전트가 정리) | 일부만 (제품 정보 확인 화면에서 모아 봄. 칸마다 출처·점검 없음) | arch 4-2, arch 5, demo_data:10-37 |

### 1-2. 팀 작성 (9종)

팀이 구현 전에 만들어 두는 틀·규칙표·스키마·프롬프트

| 번호 | 이름 | 내용 | 형식 | 만드는 곳 | 쓰는 단계 | 저장 위치 | 공개 범위 | 권리자 | 지금 상태 | 근거 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A-15 | 틀 규칙표 | 결과물마다 2~3개. 블록 목록(id·type·slot·grade·count·max_chars·needs·required)과 needs_brand. 무엇을 묻고 사진이 몇 장 필요한지 정함. 점검 기준의 출처 | YAML | 팀 | prepare, load_template, check_brand·check_card, check_page | agent/rules/templates/ | 공개 | 팀 | 시안 값만 (화면만: 홈페이지 3종·카탈로그 목업 3종. 규칙표 파일 없음, 상세·인스타 틀은 새로 만듦) | arch 3, arch 8 |
| A-16 | 블록·정보 그래픽 정의 | 블록 종류(문구·사진·그래픽), 그래픽 8종(치수 도면·부위별 소재·무게·사이즈 가이드·색상 칩·공정·사양 표·고시)마다 필요한 카드 값 | YAML + SVG 그리는 코드 | 팀 | draw_graphics, graphics, check_card | agent/rules/blocks.yaml, render/graphics/ | 공개 | 팀 | 시안 값만 (drawing.js 선 그림·치수 표시) | arch 3, arch 8, drawing:9 |
| A-17 | 렌더 틀 (HTML) | 홈페이지 쇼룸·도록·컬러, 카탈로그 A 갤러리·B 블루프린트·C 아틀리에. 상세·인스타 틀은 새로 만듦 | Jinja2 HTML | 팀 | render | render/templates/ | 공개 | 팀 | 시안 값만 (상세 틀 v0, 카탈로그 목업 3개, 웹 디자인 3종) | arch 3, arch 4-6 |
| A-18 | 질문 목록 | 브랜드·제품의 정해진 칸과 보기, 대화 질문 순서 규칙(어긋남 → 여러 결과물을 막는 칸 → 한 틀만 쓰는 것 → 이야기) | 규칙표 | 팀 | brand_form·brand_talk, product_form·product_talk | agent/rules/ | 공개 | 팀 | 시안 값만 (웹 고정 값 Q·BQ) | arch 4-1, arch 4-2, arch 8, studio:33-56, screens:122-130 |
| A-19 | 점검 기준 | 입력 점검 범위(예: 렌즈 폭 40~60 mm, 임시), 근거가 필요한 표현 목록, 금칙어(최상급·근거 없는 인증·의료 효과), 원산지 문구 규칙, 상품정보 고시 항목 | 규칙표 | 팀 (규정·법령 조사가 근거) | check_brand, check_card, check_page | agent/rules/ | 공개 | 팀 | 시안 값만 (금칙어 BANNED 9개, 되묻기 2개, 원산지 미확인이면 숨기는 코드) | arch 4-2, arch 4-6, arch 8, page_structure:183-209, detail_page:21, studio:53-56 |
| A-20 | 사진 읽기 항목·사진 태그 | 사진에서 읽을 것(각인 숫자·테 모양·색상·품질)과 태그 front·side·three_quarter·hinge·bridge·temple_tip·color:<색> | YAML | 팀 (기획의 제품 속성 표 15개가 바탕) | read_photos, fill_slots | agent/rules/photo_tags.yaml | 공개 | 팀 | 문서에만 (실행용 파일 없음. 기획 표 vision.csv만 있음) | arch 4-2, arch 8, vision.csv:1-16, 메타데이터 D40 |
| A-21 | 룩북 촬영 목록·등급 기준·컨셉 | 컷 목록(정면·색상별 정면·45도·측면·클로즈업·상반신 룩·브랜드 룩), 정확·분위기 등급 기준, 컨셉(예: 미니멀·셔츠·자연광) | YAML | 팀 | 룩북 에이전트, check_card(원본 사진이 있는지) | agent/rules/lookbook.yaml | 공개 | 팀 | 문서에만 | arch 4-3, arch 8 |
| A-22 | 스키마 | 브랜드 카드·BrandStrategy·소재 카드·카피북·변경 목록·취향 규칙·사진 읽기 결과·검수 결과. 카드는 칸마다 source·check | Pydantic 모델 | 팀 | 모든 노드의 구조 출력 | agent/schemas/ | 공개 (값 없음) | 팀 | 문서에만 (칸 이름만) | arch 4-1, arch 4-2, arch 8, data_spec:53-82 |
| A-23 | 노드별 프롬프트 | AI 노드마다 지시문 | 텍스트 파일 | 팀 | AI 노드 전부 (read_materials, brand_talk, read_photos, fill_copy, feedback 등) | apps/server/src/agent/prompts/ | 공개 | 팀 | 없음 | CLAUDE.md 폴더 구조 기준 |

### 1-3. 팀 설정 (1종)

시연용으로 지어낸 값

| 번호 | 이름 | 내용 | 형식 | 만드는 곳 | 쓰는 단계 | 저장 위치 | 공개 범위 | 권리자 | 지금 상태 | 근거 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A-24 | 시연용 지어낸 업체 데이터 | 무영광학 MUYEONG 제품 4개(EXAMPLES)와 M-07 한 벌, 카탈로그 목업 데이터 | JS 객체 | 팀 | 틀 시험, 시연 | apps/web/js/studio.js, apps/web/templates/demo_data.js, apps/web/templates/mockups/data.js | 지어낸 값 (메일은 example.com) | 팀 | 있음 | arch 8, studio:58-63, demo_data:1-98, 메타데이터 D38 |

### 1-4. AI 생성 (11종)

AI가 읽거나 쓰거나 그린 것. 판매자가 확인·승인해야 씀

| 번호 | 이름 | 내용 | 형식 | 만드는 곳 | 쓰는 단계 | 저장 위치 | 공개 범위 | 권리자 | 지금 상태 | 근거 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A-25 | 가상 모델 3명 + 눈 좌표 | 안경을 쓰지 않은 정면 가상 인물 3명과 두 눈 좌표 (합성 A의 바탕) | 이미지 + JSON | FLUX.1 [schnell] 1회 + MediaPipe | 룩북 합성 A | imaging/models/ | 실제 인물 사진 금지. AI 생성 표시 [확인 필요] | 팀 (FLUX로 생성, 약관 [확인 필요]) | 시안에서 흉내만 (Unsplash 마네킹 사진 3장과 손으로 잰 눈 좌표) | arch 4-3, arch 7, arch 8, drawing:12-18 |
| A-26 | 룩 기준 사진 | 모델마다 얼굴 기준 사진 (생성 B가 같은 얼굴을 유지하는 데 씀) | 이미지 | 팀 + 이미지 생성 | 룩북 생성 B | imaging/models/ | 실제 인물 금지 | 팀 | 없음 | arch 4-3, arch 8 |
| A-27 | 사진에서 읽은 값 | 각인 숫자(예: 지어낸 값 48□21-145), 테 모양, 색상, 사진 태그, 사진 품질. 판매자가 확인해야 사실로 씀 | JSON | read_photos (이미지 읽는 AI) | check_card(사진 ↔ 입력 대조), fill_slots, 룩북 | 표 photos.reads | 비공개 | 업체 (에이전트가 정리) | 문서에만 | arch 4-2 |
| A-28 | 브랜드 자료에서 읽은 값 | 소개 글의 이야기·연도·강점 후보, 로고 색, 사진 태그(공방·공정·룩), 등록된 제품 카드의 공통점 | JSON | read_materials (AI) | check_brand, 브랜드 디자인 후보 | 표 brand_cards (칸마다 출처 "자료에서 읽음") | 비공개 | 업체 (에이전트가 정리) | 문서에만 | arch 4-1 |
| A-29 | 브랜드 전략 | identity·audiences·key_messages[3](메시지마다 근거 칸)·tone·look·channel_plan·avoid·gaps. 칸이 적으면 임시, 채워지면 정식 strategy_vN | JSON (BrandStrategy) | brand_strategy → check_grounds → confirm_brand | 카피북, 룩북 컨셉, check_card, 결과물 강조점, 검수(avoid) | 표 brand_strategies | 비공개 | 업체 (에이전트가 정리) | 문서에만 | arch 2, arch 4-1 |
| A-30 | 제품 포인트·더 받을 것 | 브랜드 메시지와 이은 포인트 2~3개(points), 받으면 결과물이 좋아지는 사진·숫자·이야기 목록(gaps, 그 결과물을 만들 때 하나씩 물음) | JSON | product_points (AI) | 카피북, 상세 포인트 블록, prepare | 표 product_cards 안 | 비공개 | 업체 (에이전트가 정리) | 문서에만 | arch 4-2 |
| A-31 | 카피북 | 상품마다 한 벌: 제품 한 줄·포인트 문장·만듦새 문장 KO/EN, 문장마다 근거. 결과물 문구의 출발점 | JSON | 카피북 (AI 한 번) | fill_copy, write_caption, product_page, write_missing | 표 copybooks | 비공개 | 업체 (에이전트가 정리) | 문서에만 | arch 4-4 |
| A-32 | 룩북 생성 컷 B | 45도·측면·클로즈업·상반신 룩·브랜드 룩. 검사 통과하면 정확, 아니면 분위기. 판매자가 고른 것만 | PNG 여러 장 + 등급·승인 | 룩북 에이전트 (컨셉 제안 → 만들기 → 검사 → 고르기) | 상세 맨 위, 인스타, 카탈로그 표지, 홈페이지 | Storage lookbook/ + 표 lookbook_cuts | "AI 생성" 표시 문구 [결정 필요] | 업체 (에이전트가 정리) | 없음 | arch 4-3, arch 9 |
| A-33 | 결과물 블록 (렌더 입력) | 틀의 블록마다 채운 문구·사진·그래픽 | JSON | 결과물 에이전트 | render, 검수, v1·v2 비교 | 표 output_versions.blocks | 비공개 (승인 전) | 업체 (에이전트가 정리) | 시안에서 흉내만 (window.EYEON_DEMO, 웹 pageText) | arch 4-5, studio:380-402 |
| A-34 | 변경 목록·수정 기록 | { 대상(블록·슬라이드·쪽), 바꿀 것, 이유, 원문 } + 범위 ①~⑥. 승인하면 덧붙임 | 표 | feedback (AI) | 다시 만들기, v1·v2 비교, publish | 표 change_log (덧붙이기만) | 비공개 (요청 원문) | 업체 (에이전트가 정리) | 시안에서 흉내만 (S.history[] { what, text }, 되돌리기 10개) | arch 5, studio:308-309 |
| A-35 | 취향 규칙 | 범위 ④ 피드백(예: "'초경량' 말고 '가볍다'")을 저장. 모든 결과물에 적용 | 목록 | feedback | check_page, 인스타 check | 표 preference_rules | 비공개 | 업체 (에이전트가 정리) | 문서에만 | arch 4-6, arch 5 |

### 1-5. 코드 생성 (14종)

코드가 규칙·카드 값으로 만든 것 (점검·검수는 AI가 일부 도움)

| 번호 | 이름 | 내용 | 형식 | 만드는 곳 | 쓰는 단계 | 저장 위치 | 공개 범위 | 권리자 | 지금 상태 | 근거 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A-36 | 점검 결과·준비 상태 | 칸마다 ok·mismatch·missing·needs_ground, 결과물·틀마다 "준비됨 / 2개 더 필요". 대화 질문 순서와 ① 디자인 고르기 화면이 씀 | JSON | check_brand, check_card (코드 + AI) | brand_talk·product_talk, 틀 고르기 화면, 제품 목록 "확인할 것 2개" | 표 brand_cards.readiness·product_cards.readiness | 비공개 | 업체 (에이전트가 정리) | 문서에만 | arch 4-1, arch 4-2 |
| A-37 | 룩북 합성 컷 A | 정면·색상마다 정면. 가상 모델 눈 위치에 실물 안경 사진을 코드로 얹음. 등급 "정확" | PNG + 합성 좌표 | 룩북 에이전트 (코드 합성) | 상세 착용·색상, 카탈로그 제품 쪽 | Storage lookbook/ + 표 lookbook_cuts | AI 생성 모델 표시 [확인 필요] | 업체 (에이전트가 정리) | 시안에서 흉내만 (마네킹 사진 위 합성, 컷 3개까지) | arch 4-3, studio:206 |
| A-38 | 정보 그래픽 | 치수 도면·부위별 소재·무게·사이즈 가이드·색상 칩·공정·사양 표·고시. 카드 값으로 코드가 그림 (AI 안 씀) | SVG | draw_graphics / graphics | 상세·카탈로그·홈페이지의 그래픽 블록 | 매번 그릴지 저장할지 [결정 필요] | 비공개 (승인 전) | 업체 (에이전트가 정리) | 시안에서 흉내만 (drawing.js) | arch 3, arch 4-6 |
| A-39 | 재료 준비 결과 | 고른 틀이 쓰는 칸·사진·블록 중 빈 것. ③ 빠진 정보·④ 사진 단계의 질문을 정함 | JSON | prepare (코드) | 브랜드·제품 에이전트, 룩북 | checkpointer (그래프 상태) | 비공개 | 업체 (에이전트가 정리) | 문서에만 | arch 2, arch 4-6, arch 7 |
| A-40 | 검수 결과 | 상세 check_facts(걸린 블록만 2번까지), 인스타 check, 카탈로그 check_english + 공통 check_page | JSON { status, issues[], retries } | 코드 + AI | 다시 만들기, review | 표 reviews | 비공개 | 업체 (에이전트가 정리) | 시안에서 흉내만 (웹 checks(), 저장 안 함) | arch 4-5, arch 4-6, studio:369-377 |
| A-41 | 결과물 기록 | 상태 없음·만드는 중·승인됨(사용한 재료 버전)·반영할까요? | 레코드 | 코드 (save_card·save_brand·publish) | 첫 화면 결과물 목록, apply | 표 outputs | 비공개 | 업체 (에이전트가 정리) | 문서에만 (웹은 제품마다 okPage만) | arch 5, arch 7 |
| A-42 | 대화·그래프 상태 | 에이전트마다 그래프 하나. 질문과 답, 멈춘 자리. 며칠 뒤 답해도 이어감 | checkpointer 레코드 | LangGraph | 모든 에이전트 (interrupt 후 재개) | Postgres (LangGraph checkpointer 표) | 비공개 (대화 포함) | 업체 (대화 포함) | 시안에서 흉내만 (브라우저 localStorage eyewear-studio-v2) | arch 1, arch 5, studio:5 |
| A-43 | 실행 기록 | 노드별 입력 요약·출력·걸린 시간·비용 | 덧붙이는 로그 | 서버 | 운영·디버깅 | 서버 로그 [결정 필요]. git에 올리지 않음 | 비공개 (판매자 대화가 섞임) | 운영 팀 (판매자 대화가 섞임) | 없음 | CLAUDE.md 폴더 구조 기준 |
| A-44 | 상세페이지 | 소비자·한국어 긴 JPG. 블록: 문구·사진(착용 자리는 정확 등급만)·정보 그래픽·고시 | 긴 JPG | 상세페이지 에이전트 (블록 채우기형) | review → publish | Storage outputs/ + 표 output_versions.files | 승인 뒤 공개 | 업체 | 시안에서 흉내만 (틀 v0와 웹 pageHTML()은 바이어·영어. 대상 [결정 필요]) | arch 4-5, arch 11 |
| A-45 | 마켓 입력용 글자 | 상세페이지와 함께 내는 복사용 글자 | 텍스트 | 상세페이지 에이전트 (카드 값) | publish (복사) | 표 output_versions.files | 승인 뒤 공개 | 업체 | 문서에만 | arch 4-5 |
| A-46 | 카탈로그 PDF | 바이어·영어, 여러 제품, A4. 제품 한 장(라인시트) 따로 뽑기 [결정 필요] | PDF | 카탈로그 에이전트 (조립 + 반복형) | publish (링크·QR) | Storage outputs/ | 승인 뒤 공개 (도매가 기본 숨김) | 업체 | 시안에서 흉내만 (웹 moreHTML() 제품 하나 4쪽, 목업 3개) | arch 4-5, screens:165-176 |
| A-47 | 인스타 게시물 | PNG 4~5장 + 캡션. 분위기 등급 컷까지 씀 | PNG + 텍스트 | 인스타 에이전트 (배치형) | publish (판매자가 직접 올림) | Storage outputs/ | 승인 뒤 공개 | 업체 | 시안에서 흉내만 (웹 moreHTML()의 글과 첫 컷) | arch 4-5, screens:167 |
| A-48 | 공유 링크·QR | 카탈로그 공유 링크 /p/{slug}와 QR | URL + QR 이미지 | publish | 업체가 메일·부스에 씀 | 표 share_links | 링크 아는 사람. 공개 범위 [결정 필요] | 업체 | 시안에서 흉내만 (값을 주소 #b= 뒤에 그대로 담음. 이메일 포함) | arch 4-6, arch 7, screens:185-189 |
| A-49 | 브랜드 홈페이지 | 바이어·영어, 승인한 제품 전체. 재료가 바뀌면 그 블록만 다시 | HTML (/s/{slug}) | 홈페이지 에이전트 (증분 갱신형) | 바이어 열람 | 표 outputs + share_links | 승인 뒤 공개 | 업체 | 시안에서 흉내만 (웹 "내 홈페이지" 화면, #s= 링크) | arch 4-5, arch 7, screens:79-83 |

---

## 2. DB 구조 (제안)

구조 설계에는 "Supabase (Postgres·Storage)"(`[결정 필요]`)와 버전 이름(`brand_vN`·`strategy_vN`·`card_vN`)·결과물 상태 값까지만 있고, 표 구조는 없습니다. 아래는 1절의 저장 위치를 표로 묶어 본 **제안**입니다. 표 이름·칸 이름·나누는 방법 모두 `[결정 필요]`입니다.

![DB 구조 제안: 판매자 아래 브랜드(브랜드 카드·브랜드 전략·취향 규칙), 제품(소재 카드·사진·카피북·룩북 컷), 결과물(결과물 버전·검수·변경 기록·공유 링크), 아래에 Storage 버킷, 저장소 파일, LangGraph 표](images/data_inventory_db_v1.svg)

| 표 | 담는 데이터 | 주요 칸 (제안) | 근거 |
| --- | --- | --- | --- |
| `sellers` | A-12 | `id`, 로그인 연결 `[결정 필요]`, `created_at` | arch 11 |
| `brands` | A-05 | `id`, `seller_id`, `design` (색·글꼴·로고 경로) | arch 3 |
| `brand_cards` | A-13 (A-02·A-03·A-04·A-06, A-28, A-36) | `id`, `brand_id`, `version` (`brand_vN`), `fields` (칸마다 값·출처·점검), `readiness` (결과물·틀별 준비 상태), `confirmed_at` | arch 4-1 |
| `brand_strategies` | A-29 | `id`, `brand_id`, `version` (`strategy_vN`), `brand_card_version`, `provisional` (임시 여부), `body` (identity … gaps), `confirmed_at` | arch 4-1 |
| `preference_rules` | A-35 | `id`, `seller_id`, `rule`, `from_change_id` | arch 5 |
| `products` | 제품 목록 | `id`, `seller_id`, `model`, `created_at` | arch 2 |
| `product_cards` | A-14·A-30 (A-06·A-07·A-09, A-36) | `id`, `product_id`, `version` (`card_vN`), `body` (칸마다 값·출처·점검, `points`·`gaps`), `readiness`, `confirmed_at` | arch 4-2 |
| `photos` | A-08, A-27 | `id`, `product_id`, `file_path`, `tags`, `reads` (각인·테 모양·색·품질), `is_hero` | arch 4-2 |
| `copybooks` | A-31 | `id`, `product_id`, `version`, `card_version`, `strategy_version`, `sentences` (KO·EN·근거) | arch 4-4 |
| `lookbook_cuts` | A-37, A-32 | `id`, `product_id`, `method` (A·B), `slot`, `color`, `grade` (정확·분위기), `concept`, `file_path`, `approved_at` | arch 4-3 |
| `outputs` | A-01, A-41 | `id`, `seller_id`, `kind`, `template`, `product_ids`, `status`, `material_versions`, `thread_id` | arch 5, arch 7 |
| `output_versions` | A-33, A-44~A-47 파일 | `id`, `output_id`, `version` (v1·v2), `blocks`, `files`, `approved_at` | arch 4-5, arch 5 |
| `reviews` | A-40 | `id`, `output_version_id`, `status`, `issues`, `retries` | arch 4-5 |
| `change_log` | A-34 (A-11 원문) | `id`, `output_id`, `target`, `scope` (①~⑥), `change`, `reason`, `original_text`, `created_at`. 덧붙이기만 | arch 5 |
| `share_links` | A-48, A-49 | `id`, `output_version_id`, `slug`, `kind` (`p`·`s`), `qr_path`, `published_at` | arch 7 |

- **Storage 버킷** (제안): `photos/` (A-08, EXIF 지운 뒤), `brand/` (A-03 로고·공방 사진), `lookbook/` (A-37·A-32), `outputs/` (A-44~A-47).
- **저장소 파일** (git, DB에 넣지 않음): 틀·블록·질문·점검 기준·사진 태그·룩북 목록(A-15~A-21), 스키마(A-22), 가상 모델·룩 기준 사진(A-25·A-26), 프롬프트(A-23).
- **LangGraph checkpointer 표**: 대화·멈춘 자리·빠진 것 목록(A-39·A-42). LangGraph가 직접 만들고 관리합니다. 표 구성은 쓰는 버전에서 `[확인 필요]`.
- **저장하지 않음 (제안)**: 실행 기록(A-43)은 서버 로그에만 두고 git에 올리지 않음. 정보 그래픽(A-38)은 카드 값으로 매번 그릴지 `[결정 필요]`.
- 확인·승인(A-10)은 따로 표를 두지 않고 각 표의 `confirmed_at`·`approved_at`에 남깁니다. 누가 확인했는지(역할)까지 남길지 `[결정 필요]`.
- 결과물이 여러 제품을 쓰므로(카탈로그·홈페이지) `outputs.product_ids`는 목록입니다. 따로 연결 표로 둘지 `[결정 필요]`.
- 개인정보: `sellers`, `brand_cards`의 연락처, `change_log.original_text`, checkpointer 표에는 실제 판매자 내용이 들어갑니다. 판매자 본인만 읽게 하는 행 단위 접근 제한이 필요합니다 `[결정 필요]`.
