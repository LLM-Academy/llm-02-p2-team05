<div align="center">

# 👓 EyeOn 아이온

**안경 브랜드가 제품에 맞는 안경원을 찾고, 제안에 쓸 상세페이지와 카탈로그를 만드는 AI 에이전트 서비스**

[![contributors](https://img.shields.io/github/contributors/LLM-Academy/llm-02-p2-team05?style=flat-square)](https://github.com/LLM-Academy/llm-02-p2-team05/graphs/contributors)
[![pull requests](https://img.shields.io/github/issues-pr/LLM-Academy/llm-02-p2-team05?style=flat-square)](https://github.com/LLM-Academy/llm-02-p2-team05/pulls)
[![last commit](https://img.shields.io/github/last-commit/LLM-Academy/llm-02-p2-team05/dev?style=flat-square&label=last%20commit%20(dev))](https://github.com/LLM-Academy/llm-02-p2-team05/commits/dev)

[아이웨어 웹](https://4sight-eyewear.vercel.app/) · [라인업 웹](https://4sight-optical.vercel.app/) · [관리자 웹](https://4sight-admin.vercel.app/) · [시연 영상](#시연-영상) · [작업물 모음](https://llm-academy.github.io/llm-02-p2-team05/) · [개발 로그](logs/dev_log.md)

</div>

## 좋은 안경을 만들어도, 팔 곳을 찾기 어렵습니다

- 🏭 전국 안경 제조업체의 **69%가 대구**에 있고, 그중 **87%는 직원 1~4명**입니다. 현장에서는 "디자인·생산·마케팅에 한두 명뿐"이라고 말합니다.
- 💸 신제품 하나를 촬영하고 상세페이지를 외주로 맡기면 **66~70만 원**, 12종이면 **약 800만 원**이 듭니다.
- 🏪 안경원은 전국 **10,940곳**, 한 곳이 브랜드를 **15~20개**씩 들입니다. "브랜드를 접할 길이 영업사원뿐"이라 무엇을 왜 권할지 비교하기 어렵습니다.

<sub>숫자와 출처는 [기획 배경](#기획-배경)에 있습니다.</sub>

## EyeOn은 이렇게 풉니다

> **파일 한 번 올리면, AI 에이전트가 맞는 안경원을 찾고 그 안경원에 보낼 자료까지 만듭니다.**

- **에이전트 4개** · 파일 읽기 → 자료 제작(상세페이지·카탈로그·착용샷) → 양방향 매칭(이유와 함께) → 영업(제안 글·문의)
- **믿을 수 있게** · AI가 쓰고, 코드와 검수 에이전트가 자료에 없는 숫자·과장을 거르고, 사람이 승인합니다
- **웹 3개** · 제조사용 [아이웨어 웹](https://4sight-eyewear.vercel.app/), 안경원용 [라인업 웹](https://4sight-optical.vercel.app/), 팀이 AI 실행을 점검하는 [관리자 웹](https://4sight-admin.vercel.app/)
- **팀·기간** · LLM Academy 2기 프로젝트 2 · 5팀 4SIGHT · 2026-12-07 ~ 2026-12-18

<div align="center">

<img src="docs/images/readme_shot_web_v1.jpg" alt="EyeOn 아이웨어 웹 첫 화면: 검은 배경에 안경 사진과 '좋은 안경을 만드는 일에 집중하세요. 판매처를 찾는 일은 EyeOn이 합니다.'" width="820">

</div>

## 시연 영상

시연 제품 **무영 M-07 둥근 메탈** 하나로 브랜드와 안경원이 번갈아 쓰는 모습입니다. 그림을 누르면 영상(mp4)이 열립니다.

| ① 브랜드: 파일 읽기 → 카탈로그 | ② 브랜드: AI 매칭 → 상세페이지 | ③ 안경원: AI 추천 → 문의 → 견적 |
| :---: | :---: | :---: |
| [<img src="docs/images/readme_demo_part1_v1.gif" alt="영상 1부 미리보기: 소개서에서 AI가 찾은 정보 가운데 고른 것만 채우고 저장" width="300">](docs/images/readme_demo_part1_v1.mp4) | [<img src="docs/images/readme_demo_part2_v1.gif" alt="영상 2부 미리보기: 안경원 매칭 목록에서 '이래서 잘 맞아요' 이유 창을 봄" width="300">](docs/images/readme_demo_part2_v1.mp4) | [<img src="docs/images/readme_demo_part3_v1.gif" alt="영상 3부 미리보기: 라인업 웹에서 찾던 안경 추천을 한눈에 비교" width="300">](docs/images/readme_demo_part3_v1.mp4) |
| ▶ 1분 10초 | ▶ 1분 25초 | ▶ 1분 22초 |

## 기획 배경

**대상** 주문 제작(OEM)을 하다가 자기 브랜드를 시작한 대구의 작은 안경 제조사, 그리고 그 안경을 들여 손님에게 권하는 동네 안경원

### 현장에서 확인한 문제

| | 숫자로 본 현황 | 현장의 말 |
| --- | --- | --- |
| **제조사** | 전국 안경 제조업체 893곳 중 617곳(69%)이 대구, 그중 87%가 직원 1~4명. 자체 브랜드를 파는 업체는 2년 사이 15.7% → 20.6% | "디자인·생산·마케팅에 한두 명뿐이라 이직하면 타격이 크다" |
| **홍보 자료** | 제품 하나 촬영 + 상세페이지 외주 66~70만 원, 신제품 12종이면 약 800만 원 | "새 안경이 나올 때마다 스튜디오를 잡고 찍기는 부담스럽다" |
| **안경원** | 전국 10,940곳, 한 곳이 브랜드 15~20개를 들임 | "브랜드를 접할 경로가 영업사원뿐이라 비교가 어렵다" |

온라인·기사에서 현장 의견 957건을 모아 430가지로 묶었고, 세 가지 어려움이 나왔습니다: **자료를 만들 여력이 없고, 맞는 판매처를 찾기 어렵고, 안경원은 권할 근거가 부족합니다.**

<sub>출처: KOSIS 전국사업체조사(2021~2024), 매일신문(2025.03.11, 한국안광학산업진흥원 통계 인용), 크몽 판매자 공개가(2026.12 조사), 행정안전부 안경업 인허가(2025.11), 한국안경신문 안경사 설문(2017.11.10), 세계일보(2025.01.23), 안경원라이프(2026.10), 팀 VOC 모음(2026.12.10). 발표 자료 출처 쪽에서 옮김</sub>

### EyeOn이 하는 일

| 가설 | EyeOn의 답 |
| --- | --- |
| 제조사는 안경원용 홍보물을 만들 여력이 없고, 판매처를 넓히기 어렵다 | **파일 한 번 올리기**로 정보를 채우고, 에이전트가 **판매처별 카탈로그·상세페이지**를 만든다 |
| 안경원은 브랜드가 너무 많아 맞는 것과 권할 근거를 찾기 어렵다 | **양방향 AI 매칭**이 매장 조건에 맞는 브랜드·안경을 **이유와 함께** 추천하고, 샘플 문의까지 잇는다 |

**AI는 쓰고, 코드는 검증하고, 사람이 승인합니다.** 자료에 없는 숫자나 "세계 최고" 같은 과장은 코드와 검수 에이전트가 걸러 내고, 에이전트에는 승인·발송·삭제 권한이 없습니다.

## 주요 기능

| 기능 | 누가 쓰는지 | 이용자가 확인하는 결과 |
| --- | --- | --- |
| 📎 **브랜드·제품 정보 등록** | 제조사 | 소개서·사양서·사진에서 읽어 낸 브랜드·제품 카드. 근거 문장과 함께 보고 고른 것만 저장 |
| 🤝 **안경원 매칭** | 제조사 | 제품과 안경원의 고객층·가격대·취급 조건을 비교한 추천 순위와 이유(맞은 항목·다른 항목), 비슷한 안경원 그룹 |
| 🖼️ **홍보물 제작** | 제조사 | 제품별 상세페이지, 안경원 그룹용 카탈로그(PDF·PNG), AI 착용 사진. 채팅창에서 말로 고치기 |
| 🎯 **맞춤 라인업** | 안경원 | 매장 조건과 찾는 안경(말·사진)에 맞는 브랜드·안경 추천과 이유, 후보 한눈에 비교 |
| 💬 **제안·문의** | 제조사·안경원 | 안경원마다 다른 제안 글, 샘플 문의 초안, 대화방의 견적서 카드, 홍보 결과·판매 현황 |
| 🛠️ **서비스 점검** | 관리자 | AI 호출·단계별 실행 기록, E2E·AI 하네스 결과와 검토 현황 |

### 화면

시연 영상에서 뽑은 화면입니다.

| 1. 파일로 정보 채우기 | 2. AI 안경원 매칭 | 3. 카탈로그 |
| :---: | :---: | :---: |
| <img src="docs/images/readme_feat_info.jpg" alt="브랜드 정보 화면: 소개서에서 AI가 찾은 항목에 체크하고 '고른 것 채우기'를 누름" width="270"> | <img src="docs/images/readme_feat_match.jpg" alt="안경원 매칭 화면: 안경원 목록 위에 '이래서 잘 맞아요' 창이 떠서 맞은 항목과 다른 항목을 보여 줌" width="270"> | <img src="docs/images/readme_feat_catalog.jpg" alt="인쇄용 카탈로그 표지: 검은 바탕에 무영 브랜드 이름과 안경 사진" width="270"> |
| **4. 말로 고치기** | **5. 안경원의 AI 추천** | **6. 견적서** |
| <img src="docs/images/readme_feat_edit.jpg" alt="상세페이지 편집 화면: 무영 M-07 첫 화면 글이 '말한 대로 바뀌었어요'" width="270"> | <img src="docs/images/readme_feat_shopai.jpg" alt="라인업 웹 한눈에 비교 화면: 후보 안경 세 개의 매칭 기준, 소재, 무게, 크기, 최소 주문, 납기를 표로 비교" width="270"> | <img src="docs/images/readme_feat_quote.jpg" alt="문의 대화방 화면: 견적서(수량 30장, 단가 45,000원, 총액 1,350,000원)가 카드로 올라감" width="270"> |

| 라인업 웹 첫 화면 | 관리자 웹 AI 대시보드 |
| :---: | :---: |
| <img src="docs/images/readme_shot_optical_v1.jpg" alt="라인업 웹 첫 화면: 내 매장에 맞는 안경(AI 추천), 새로 들어온 안경, 매장에 들일 안경 세 카드와 검색창" width="400"> | <img src="docs/images/readme_shot_admin_ai_v1.jpg" alt="관리자 웹 AI 대시보드: 접속자별 실행 중인 AI와 에이전트별 오늘 호출 카드" width="400"> |

<sub>관리자 웹 화면은 테스트용 가짜 데이터로 띄운 것이라 숫자는 예시입니다.</sub>

## 서비스 이용 방법

아래는 시연 영상과 같은 가상 제품 **무영 M-07 둥근 메탈(G01)** 기준입니다. 아이웨어 웹과 라인업 웹은 각각 **본인 이메일로 가입**합니다 (인증번호 확인, 두 웹은 따로 가입). 로그인 없이 화면만 보려면 [아이웨어 웹 화면 모음](https://4sight-eyewear.vercel.app/screens.html)을 엽니다.

<img src="docs/images/readme_user_flow_v1.png" alt="유저 플로우: 아이웨어 웹은 브랜드 등록, 제품 정보, AI 매칭, 카탈로그, 안경원 그룹, 홍보하기와 상세페이지, 라인업 등록, 내 작업실로 이어지고, 라인업 웹은 회원가입, 브랜드 제품 보기, 브랜드관, 매장 등록, 맞춤 추천, 샘플 문의, 내 매장으로 이어짐. 두 웹은 바로 노출, 문의 도착, 제안 도착으로 연결되고 단계마다 읽기·매칭·제작·영업 에이전트가 붙음" width="900">

### 시연 데이터

| 항목 | 입력값 |
| --- | --- |
| 브랜드 / 제품 | 무영 / 무영 M-07 둥근 메탈 (G01) |
| 소재 / 무게 / 렌즈 폭 | 티타늄 / 20g (렌즈 제외) / 46mm |
| 브릿지 / 다리 길이 | 18mm / 140mm |
| 색상 / 최소 주문 수량 / 납기 | 3색 / 30장 / 28영업일 |
| 샘플 | 유료 10,000원 |

모두 체험용으로 지어낸 값입니다. [시연 데이터 설명](docs/research/data/20261211_demo_data_v3.md) · [공장·제품 CSV](docs/research/data/20261211_demo_factories_v2.csv) · [안경원 CSV](docs/research/data/20261211_demo_optical_shops_v1.csv) · [판매처 CSV](docs/research/data/20261211_demo_retailers_v2.csv)

파일 읽기를 직접 해 보려면 [예시 자료 묶음(zip, 0.5MB)](docs/persona/20261218_demo_data_pack_v1.zip)을 받아 올립니다. 가상 브랜드 Dalion의 회사 소개서·제품 소개서·단가표와 가상 안경원(망원 옵티컬)의 매장 소개서·매입 장부가 들어 있고, 제품 사진은 [apps/web/assets/products/dalion/](apps/web/assets/products/dalion/)에 있습니다.

### 아이웨어 웹에서 제안 준비하기 (제조사)

1. **제품 등록** · `내 브랜드 → 브랜드 정보 / 제품 정보`에서 위 값을 적거나 사양서를 올립니다. AI가 찾은 값 가운데 맞는 것만 골라 브랜드 카드와 제품 카드에 저장합니다.
2. **안경원 매칭** · `AI 매칭 → 안경원 매칭`에서 M-07을 고릅니다. 안경원별 순위와 ⓘ의 맞은 항목·다른 항목을 보고, `그룹`에서 비슷한 안경원 묶음을 승인합니다.
3. **홍보물 제작** · `홍보물 만들기 → 카탈로그 / 상세페이지 / 착용샷`에서 만들고, 채팅창에 "더 고급스럽게"처럼 말해 고칩니다.
4. **제안 보내기** · `홍보하기`에서 받을 안경원과 보낼 글을 확인해 보냅니다. `라인업 등록`으로 라인업 웹 브랜드관에 제품을 올립니다.

### 라인업 웹에서 제안과 문의 흐름 보기 (안경원)

1. **내 매장** · 고객층, 가격대, 지금 들이는 안경, 찾는 안경을 적습니다. 찾는 안경은 말이나 사진으로 넣으면 카드가 됩니다.
2. **AI 추천** · 매장에 맞는 브랜드·안경을 이유와 함께 보고, 후보를 한눈에 비교합니다.
3. **샘플 문의** · 제품 상세에서 AI가 쓴 문의 초안을 고쳐 보냅니다. 브랜드가 보낸 제안도 라인업 웹으로 받습니다.
4. **견적** · 브랜드가 대화방에 올린 견적서 카드(단가·총액·납기)를 확인합니다. 아이웨어 웹에는 문의 도착, 홍보 결과, 판매 현황이 쌓입니다.

### 관리자 웹에서 실행 기록과 품질 점검 보기

관리자 웹은 팀의 운영·검증 도구라 팀원으로 등록된 계정만 들어갑니다 ([관리자 웹 기능과 권한](apps/admin/README.md)). 관리자 웹에는 따로 넣는 시연 데이터가 없습니다. 위 두 웹에서 M-07로 한 읽기·매칭·제작·영업이 그대로 실행 기록으로 쌓이고, 관리자 웹은 그것을 봅니다.

- 계정 없이 화면만 보려면 내 컴퓨터에서 `ADMIN_LOGIN=off`로 켭니다 ([로컬에서 실행하기](#로컬에서-실행하기)). 비밀 키가 없으면 데이터 칸은 비어 있습니다.
- 점검(E2E·AI 하네스)에 쓰는 계정은 `데이터 → 시험 계정`에서 지어낸 계정(`@eyeon.test`)으로 만들고, 한 번에 지웁니다.


1. **홈** · 아이웨어 웹과 라인업 웹의 AI 요청·오류·방문 현황
2. **AI → 실행 단계** · 에이전트 실행 하나를 열어 단계별 도구 호출·결과·걸린 시간
3. **점검 → 실행 결과 / 비교** · 두 웹의 E2E 테스트와 AI 하네스 채점 결과, 지시문을 고치기 전·후 비교

## AI 에이전트 워크플로

EyeOn은 Gemini·Claude 같은 기존 모델을 쓰고, 팀은 **어떤 에이전트가 어떤 도구로 무엇을 만들고, 코드와 사람이 어디서 막는지**를 설계했습니다. 웹 화면의 버튼 하나가 에이전트 하나를 부릅니다.

<img src="docs/images/readme_agents_v1.png" alt="AI 에이전트 기능 4개: 웹 화면 버튼에서 파일 읽기(항목 입력과 강점 제안), 자료 제작(상세페이지와 카탈로그), AI 매칭(안경원 점수와 이유), 영업(문의 초안과 문의 정리)으로 나뉨" width="900">

### 에이전트 4개

| ① 파일 읽기 | ② 자료 제작 |
| :---: | :---: |
| <img src="docs/images/readme_agent_read_v1.png" alt="파일 읽기 에이전트: 업로드한 PDF·사진·엑셀·글을 읽기 에이전트와 추천 에이전트가 읽고, 필요하면 원문 찾기·사진 탐색·브랜드 값 찾기·사실 조회 도구를 부름. 인용 대조, 검수 에이전트, 사람 확인을 거쳐 저장" width="440"> | <img src="docs/images/readme_agent_make_v1.png" alt="자료 제작 에이전트: 그룹·제품·브랜드 정보로 기획 에이전트가 방향을 정하고 문구·디자인·착용샷 에이전트가 만든 뒤 조립, 비평 에이전트, 사람 승인을 거쳐 카탈로그와 상세페이지가 됨" width="440"> |
| 올린 파일에서 제품 정보를 채우고 강점을 제안합니다. 원본에 없는 값은 코드가 지우고, 사람이 확인해야 저장됩니다. | 기획 에이전트가 방향을 정하면 문구·디자인·착용샷을 동시에 만듭니다. 비평 점수가 낮으면 그 부분만 다시 만들고, 사람이 승인해야 씁니다. |
| **③ 양방향 AI 매칭** | **④ 영업** |
| <img src="docs/images/readme_agent_match_v1.png" alt="양방향 AI 매칭 에이전트: 아이웨어 웹의 제품·거래 조건과 라인업 웹의 희망 안경·문의 이력을 매칭 에이전트, 점수 계산, 검수 에이전트가 처리해 양쪽에 추천과 이유를 줌. 점수 규칙은 조건 위반 최대 40점 감점, 피하고 싶은 것 최대 20점 감점, 우선순위 가중치, 문의 이력 최대 15점 가산" width="440"> | <img src="docs/images/readme_agent_sales_v1.png" alt="영업 에이전트: 아이웨어 웹에서는 홍보 문구 에이전트, 코드 검사, 승인 후 발송. 홍보가 안경원에 닿으면 라인업 웹에서 문의 글 에이전트, 코드 검사, 사람 수정 후 발송" width="440"> |
| 제품과 안경원을 양쪽 방향으로 추천합니다. AI가 맞는 정도와 이유를 쓰고, 조건 위반 상한·가중치·문의 가산은 코드가 계산합니다. | 안경원마다 다른 홍보 문구와 샘플 문의 글을 씁니다. 에이전트에는 발송 권한이 없고, 보내는 것은 사람입니다. |

### 모든 에이전트가 거치는 통제

<img src="docs/images/readme_agent_flow_v1.svg" alt="공통 통제 흐름: 입력, 입력 검사, 에이전트, 코드 검증, 검수 에이전트, 사람. 검증에 걸리면 한 번 다시 시키고 그래도 안 되면 규칙으로 만든 기본값으로 대신함" width="900">

### 시연 제품 M-07이 거치는 순서

| 단계 | 입력 | 팀이 설계한 처리 | 결과 |
| --- | --- | --- | --- |
| ① 파일 읽기 | M-07 사양서, 정면 사진, 회사 소개서 | 읽기 에이전트가 원본을 직접 읽어 칸마다 값과 원문 인용을 냄. 빈 칸은 도구(원문 찾기·사진 크게 보기·브랜드 값)로 되짚음. 인용이 원문에 없으면 코드가 지우고, 검수 에이전트가 한 번 더 확인 | 브랜드 카드, 제품 카드, 강점·추천 대상 제안 |
| ③ 양방향 매칭 | 제품 카드, 안경원의 매장 조건과 찾는 안경 카드, 문의 이력 | 매칭 에이전트(AI)가 찾는 안경 카드마다 맞는 정도(0~100)와 이유·원문 인용을 씀. 점수 규칙은 코드가 적용: 카드 조건(무게·최소 주문·납기·종류)을 어기면 40점 상한, 피하고 싶은 것에 걸리면 20점 상한, 카드 우선순위 ×1.0·0.85·0.7, 같은 제품 문의 이력 +최대 15 (최종 100점 상한). 근거 없는 이유는 검사에서 빠지고 검수 에이전트가 이유를 확인. AI가 안 되면 규칙 점수로 대신 | 추천 안경원과 이유(두 웹이 같은 최종 점수를 읽음), 안경원 그룹(사람 승인) |
| ② 자료 제작 | 제품·브랜드 카드, 승인한 안경원 그룹 | 기획 에이전트가 도구(그룹 조회·자료 검색)로 방향을 정하고, 문구·디자인·착용샷 에이전트가 동시에 만듦. 비평 에이전트가 점수를 매겨 70점 미만이면 그 부분만 한 번 다시. 말로 고치기는 기획 AI가 도구를 하나씩 골라 최대 5번 | 상세페이지, 그룹용 카탈로그, 착용 사진 |
| ④ 영업 | 홍보물, 받을 안경원, 안경원의 문의 | 안경원마다 다른 제안 글, 샘플 문의 초안, 받은 문의 요약·우선순위. 연락처·없는 제품·과장은 코드가 막음 | 사람이 확인하고 보내는 제안·문의 |

아이웨어 웹의 매칭 목록은 ① 조건이 맞거나 문의한 곳 → ② 위 최종 점수 → ③ 안경·조건·안경원을 잇는 그래프의 **Personalized PageRank** 순으로 줄 세웁니다. PageRank는 점수가 같거나 AI 점수가 아직 없을 때의 보조 순서이고, 샘플 문의가 쌓이면 연결선이 늘어 순서에 반영됩니다.

| 모델 | 맡는 일 |
| --- | --- |
| Gemini | 파일 읽기, 요약, 매칭 이유, 문구, 검수 (큰 모델이 20초 안에 답하지 않으면 작은 모델로) |
| Claude | 상세페이지·카탈로그 제작의 기획·문구·디자인·비평 (키가 있을 때) |
| Cloudflare Workers AI (FLUX.2 klein) | 착용 사진 그림 |

[에이전트 설계 v7](docs/agent/20261215_agent_master_v7.md) · [안경원 매칭 설계](docs/agent/20261215_shop_match_v1.md) · [AI 주소 목록](apps/server/README.md)

## 서비스 구조

<img src="docs/images/readme_service_structure_v1.png" alt="서비스 구조: 제조사 대표는 아이웨어 웹, 안경원 원장은 라인업 웹을 쓰고, 두 웹이 AI 에이전트 서버(파일 읽기, 자료 제작, AI 매칭, 영업)와 운영 콘솔, 통합 데이터베이스를 씀. AI 서버는 멀티모달 LLM과 이미지 생성 모델을 부름" width="900">

- **아이웨어 웹과 라인업 웹**은 제품·매장·제안·문의 데이터를 Supabase로 함께 쓰고, AI가 필요하면 공용 AI 에이전트 서버(`/ai/*`)를 부릅니다. 통합 데이터베이스는 Supabase입니다.
- **AI 에이전트 서버**(`apps/server`, FastAPI)는 아이웨어 웹과 같은 Vercel 프로젝트로 배포합니다(`api/index.py`). 멀티모달 LLM은 Gemini·Claude, 이미지 생성 모델은 Cloudflare Workers AI이고, 키는 서버 환경 변수에만 둡니다.
- **관리자 웹**(운영 콘솔)은 따로 배포해서, 관리자 웹이 고장 나도 사용자 웹은 그대로 돕니다. 팀원이 실행 기록을 보고 GitHub Actions로 점검을 돌립니다.

## 기술 스택

| 영역 | 기술 | 프로젝트에서 맡은 역할 |
| --- | --- | --- |
| 웹 화면 | ![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) ![three.js](https://img.shields.io/badge/three.js-000000?style=flat-square&logo=threedotjs&logoColor=white) | 브랜드·안경원·관리자 화면 (프레임워크 없음), 제품 정보로 그린 3D 예시 안경 |
| API·에이전트 | ![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white) | AI 요청, 도구 실행, 코드 검증과 검수, 실행 기록 |
| 텍스트·문서 AI | ![Gemini](https://img.shields.io/badge/Gemini-8E75B2?style=flat-square&logo=googlegemini&logoColor=white) ![Claude](https://img.shields.io/badge/Claude-D97757?style=flat-square&logo=claude&logoColor=white) | Gemini는 읽기·매칭·문구·검수, Claude는 상세페이지·카탈로그 제작 |
| 이미지 생성 | ![Cloudflare](https://img.shields.io/badge/Cloudflare%20Workers%20AI-F38020?style=flat-square&logo=cloudflare&logoColor=white) | FLUX.2 klein으로 안경 착용 사진 |
| 매칭 | 매칭 에이전트 · 점수 규칙 · Personalized PageRank | AI가 맞는 정도와 이유, 코드가 상한·가중치·문의 가산, 그래프 순위는 보조 순서 |
| 인증·데이터·파일 | ![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white) | 로그인, 제품·매장·제안·문의·실행 기록, 사진과 올린 파일 |
| 배포·공유 | ![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white) ![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222?style=flat-square&logo=githubpages&logoColor=white) | 세 웹과 AI 서버 배포, 기획·조사·발표 자료 공개 |
| 점검 | ![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white) ![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white) ![pytest](https://img.shields.io/badge/pytest-0A9EDC?style=flat-square&logo=pytest&logoColor=white) | 브라우저 E2E, 서버 테스트, AI 하네스 채점 |
| 협업 | ![Slack](https://img.shields.io/badge/Slack-4A154B?style=flat-square&logo=slack&logoColor=white) ![Claude Code](https://img.shields.io/badge/Claude%20Code-D97757?style=flat-square&logo=claude&logoColor=white) | PR 알림, 개발 로그 자동 기록, 코드 작업 |

## 폴더 구조

```
llm-02-p2-team05/
├─ apps/
│  ├─ web/          아이웨어 웹(제조사): 화면 동작(js/), 상세페이지·카탈로그 틀(templates/), 이미지(assets/)
│  ├─ optical/      라인업 웹(안경원): 매장 정보, 맞춤 추천, 라인업, 제안·문의
│  ├─ admin/        관리자 웹: 화면(web/), 관리 API(src/), 관리 데이터 정의(sql/)
│  └─ server/       AI 에이전트 서버: AI 주소(src/api/), 에이전트(src/agent/), DB 정의·시연 데이터(sql/), 테스트(tests/)
├─ api/             Vercel이 AI 서버(FastAPI)를 불러오는 입구
├─ docs/            기획(plan/), 조사(research/), 에이전트 설계(agent/), README 그림(images/), 예시 자료(persona/)
├─ presentation/    발표 자료 (발표일 폴더)
├─ logs/            개발 로그(자동 기록), 작업 대화 기록(conversations/)
├─ archive/         폐기·보류한 문서
├─ .claude/         Claude Code 스킬·설정
└─ .github/         Actions(배포, E2E·AI 하네스, dev→main 자동 승격, Slack 알림), PR 양식
```

에이전트 코드는 `apps/server/src/agent/`에 모여 있습니다: `prompts/` 지시문, `designs/` 디자인 틀, `tools.py` 도구, `rules.py` 코드 검증, `review.py` 검수, `match.py` 매칭 점수, `llm.py` 모델 호출.

| 폴더 | 안내 |
| --- | --- |
| `apps/` | [apps/README.md](apps/README.md) (앱 4개, 한 번에 켜기, 환경 변수 위치) |
| `apps/web/` | [apps/web/README.md](apps/web/README.md) (아이웨어 웹 기능·로컬 실행·환경 변수) |
| `apps/optical/` | [apps/optical/README.md](apps/optical/README.md) (라인업 웹 기능·로컬 실행·환경 변수) |
| `apps/admin/` | [apps/admin/README.md](apps/admin/README.md) (관리자 웹 기능·로컬 실행·환경 변수 전체·처음 설정) |
| `apps/server/` | [apps/server/README.md](apps/server/README.md) (에이전트·로컬 실행·환경 변수·배포) |
| `apps/web/templates/` | [apps/web/templates/README.md](apps/web/templates/README.md) (상세페이지·카탈로그 틀) |
| `api/` | [api/README.md](api/README.md) |
| `docs/` | [docs/README.md](docs/README.md) (먼저 볼 기획·에이전트·명세 문서) |
| `presentation/` | [presentation/README.md](presentation/README.md) |
| `logs/` | [logs/README.md](logs/README.md) |
| `archive/` | [archive/README.md](archive/README.md) |

## 로컬에서 실행하기

필요한 것: Python 3.12 (배포와 같은 버전). 아이웨어 웹·라인업 웹은 빌드 없이 파일 그대로 열고, AI 서버와 관리자 웹은 FastAPI로 켭니다. 아래 명령은 모두 저장소 맨 위에서 PowerShell로 실행합니다.

**1) 처음 한 번: 설치와 설정**

```powershell
cd apps/server
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements-dev.txt
copy .env.example .env
cd ../..
```

`apps/server/.env`에 키를 넣습니다. 비어 있어도 서버는 켜지고, 빠진 키 이름을 알려 줍니다.

| 이름 | 쓰는 곳 |
| --- | --- |
| `GEMINI_API_KEY` | 글 AI 전부 (필수) |
| `ANTHROPIC_API_KEY` | 상세페이지·카탈로그 제작 (없으면 Gemini가 대신) |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | 착용 사진 (없으면 착용 사진만 꺼짐) |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | 로그인과 데이터 저장 |
| `AI_LOGIN=off` | 내 컴퓨터에서 로그인 없이 AI 시험 (배포본에서는 무시) |

로그인까지 쓰려면 공개 키를 웹에 넣습니다. 이때 바뀌는 `apps/web/js/auth_config.js`는 커밋하지 않습니다.

```powershell
python .github/scripts/set_login_key.py apps/server/.env
python .github/scripts/add_shared_to_optical.py
```

**2) 실행** (창 세 개에서 하나씩)

```powershell
cd apps/server; .venv\Scripts\python -m uvicorn src.main:app --reload
```

```powershell
python -m http.server 5173 --directory apps/web
```

```powershell
python -m http.server 5174 --directory apps/optical
```

| 화면 | 주소 | 비고 |
| --- | --- | --- |
| 아이웨어 웹 | http://localhost:5173 | AI는 `localhost:8000`을 부름 (다른 번호면 주소 끝에 `?ai=8001`) |
| 라인업 웹 | http://localhost:5174 | 아이웨어 웹의 라인업 미리보기도 이 주소를 씀 |
| AI 서버 API 목록 | http://localhost:8000/docs | `/health`, `/ai/*` |
| 관리자 웹 | http://localhost:8810 | 설치·실행은 [apps/admin/README.md](apps/admin/README.md#로컬에서-실행). 화면만 보려면 `.env`에 `ADMIN_LOGIN=off` |

**3) 테스트**

```powershell
cd apps/server; .venv\Scripts\python -m pytest -q
```

실제 AI는 부르지 않습니다. 배포본에 돌리는 브라우저 E2E와 AI 하네스는 GitHub Actions(`e2e.yml`, `e2e_optical.yml`, `ai-harness.yml`)에서 돌고 결과는 관리자 웹에서 봅니다.

## 설계 판단과 검증

### 시행착오

| 처음 방향 | 문제 | 바꾼 것 |
| --- | --- | --- |
| 수출용 카탈로그 | 국내 거래처를 확보하지 못함 | 국내 안경원 연결 |
| 안경원마다 상세페이지 | 안경원이 1만 곳 | 제품마다 상세페이지 1개, 카탈로그는 안경원 그룹마다 |
| 규칙만으로 매칭 | 매장마다 요구가 다양함 | 매칭 에이전트 + 코드 규칙 검증 |
| 생성한 글을 그대로 사용 | 근거 없는 숫자가 나옴 | 원문 인용 대조와 검수 에이전트 추가 |

### 확인한 것

- **매칭** · 처음에는 규칙만으로 매칭했지만 매장마다 요구가 달라, AI가 카드별로 판단하고 코드가 상한·가중치를 거는 방식으로 바꿨습니다. AI 점수가 같거나 없을 때의 순서는 비중을 손으로 정하지 않는 그래프 순위(Personalized PageRank)로 정합니다. 상한·가중치 값은 아직 가설이고, 실제 문의·거래 기록으로 추천 품질을 검증하는 것은 다음 과제입니다.
- **서버 시험** · `apps/server`의 시험 547개가 가짜 AI·가짜 DB로 모두 통과합니다 (2026-12-18, `dev` 기준). 홍보물 병렬 제작, 일부 실패 시 동작, 다시 만들기 상한을 포함합니다 ([구현 확인표](docs/research/20261217_implementation_check_v1.md)).
- **AI 품질** · 지어낸 입력을 배포된 AI 서버에 보내 서버와 같은 규칙으로 채점하는 AI 하네스를 GitHub Actions에서 돌리고, 결과를 관리자 웹에서 지시문 고치기 전·후로 비교합니다.

### 한계와 다음 과제

- 데이터가 모두 가상입니다 → 안경원 10,940곳 실제 데이터 수집
- 소비자와 만나는 접점이 없습니다 → SNS·온라인몰 확장 검토

## 팀원 역할과 기여

| 팀원 | 역할 | 주요 기여 | 대표 작업 |
| --- | --- | --- | --- |
| 민지 ([pmj1124](https://github.com/pmj1124)) | 조장 · UI/UX | 아이웨어 웹 화면 흐름(제품 입력·미리보기, 안경원 그룹·매칭, 홍보물 제작·저장), 경쟁사·페르소나 조사, 시연 영상 제작 | [안경원 그룹 화면 #363](https://github.com/LLM-Academy/llm-02-p2-team05/pull/363) · [여러 제품 등록 #410](https://github.com/LLM-Academy/llm-02-p2-team05/pull/410) · [카탈로그 저장 #413](https://github.com/LLM-Academy/llm-02-p2-team05/pull/413) |
| 소형 ([lovechoi527](https://github.com/lovechoi527)) | 기획 · 검수 기준 | 서비스 명세와 기획 문서, 시장 근거·출처 검증, 요약 지시문·검수 기준과 시연 데이터, 발표 자료, 아이웨어 웹 화면 다듬기 | [서비스 명세·상세페이지 구성 #15](https://github.com/LLM-Academy/llm-02-p2-team05/pull/15) · [요약 지시문·시연 데이터 #161](https://github.com/LLM-Academy/llm-02-p2-team05/pull/161) · [보내기 화면 #382](https://github.com/LLM-Academy/llm-02-p2-team05/pull/382) |
| 소정 ([so-jung0729](https://github.com/so-jung0729)) | AI 에이전트 · 백엔드 · 배포 | AI 서버와 에이전트(기획 에이전트·도구 호출, 홍보물 제작, 모델 연동), 관리자 웹과 실행 기록·테스트 자동화, 협업 흐름·배포 자동화, VOC 조사 | [기획 에이전트·도구 호출 #471](https://github.com/LLM-Academy/llm-02-p2-team05/pull/471) · [관리자 웹 #203](https://github.com/LLM-Academy/llm-02-p2-team05/pull/203) · [E2E·AI 하네스 #206](https://github.com/LLM-Academy/llm-02-p2-team05/pull/206) |
| 성지 ([seongjihan-19](https://github.com/seongjihan-19)) | 화면 제작 · 데이터 | 라인업 웹 화면(제품 상세·비교·추천), 시연 데이터와 가상 브랜드 자료, 상세페이지 틀과 매칭 기준, 안경 산업 밸류체인 조사 | [안경 산업 밸류체인 #18](https://github.com/LLM-Academy/llm-02-p2-team05/pull/18) · [안경원 제품 비교 #463](https://github.com/LLM-Academy/llm-02-p2-team05/pull/463) · [브랜드·제품 등록 화면 #487](https://github.com/LLM-Academy/llm-02-p2-team05/pull/487) |

[팀 역할 분담 문서](docs/plan/20261209_team_plan_v1.md) · [PR별 개발 로그](logs/dev_log.md)
