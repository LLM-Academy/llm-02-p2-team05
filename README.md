<div align="center">

# 👓 EyeOn 아이온

**안경 브랜드에 맞는 판매처를 찾고, 그곳에 보낼 상세페이지와 책자를 만들어 주는 웹 서비스**

[![contributors](https://img.shields.io/github/contributors/LLM-Academy/llm-02-p2-team05?style=flat-square)](https://github.com/LLM-Academy/llm-02-p2-team05/graphs/contributors)
[![issues](https://img.shields.io/github/issues/LLM-Academy/llm-02-p2-team05?style=flat-square)](https://github.com/LLM-Academy/llm-02-p2-team05/issues)
[![pull requests](https://img.shields.io/github/issues-pr/LLM-Academy/llm-02-p2-team05?style=flat-square)](https://github.com/LLM-Academy/llm-02-p2-team05/pulls)
[![last commit](https://img.shields.io/github/last-commit/LLM-Academy/llm-02-p2-team05/dev?style=flat-square&label=last%20commit%20(dev))](https://github.com/LLM-Academy/llm-02-p2-team05/commits/dev)

[브랜드 웹](https://4sight-eyewear.vercel.app/) · [안경원 웹](https://4sight-optical.vercel.app/) · [관리자 웹](https://4sight-admin.vercel.app/) · [작업물 모음](https://llm-academy.github.io/llm-02-p2-team05/) · [유저 플로우 v2](docs/plan/flow/20261210_userflow_v2.md) · [서비스 명세](docs/plan/spec.md) · [문서 목록](docs/README.md) · [개발 로그](logs/dev_log.md)

<img src="docs/images/readme_hero.png" alt="EyeOn 첫 화면: 검은 배경에 빛줄기가 비치는 안경 사진과 '판매처를 찾는 일은 EyeOn이 합니다.'" width="820">

<sub>EyeOn 첫 화면 (2026-12-16 캡처)</sub>

</div>

---

**EyeOn**은 대구의 작은 안경 브랜드가 쓰는 웹 서비스입니다. 브랜드와 제품 정보를 넣으면 에이전트가 **맞는 판매처를 이유와 함께 맞는 순서로 추천**하고, 고른 판매처에 맞춰 **상세페이지와 책자**를 만듭니다. 같은 안경이라도 판매처에 따라 먼저 보여 줄 내용이 달라집니다.

- 팀: LLM Academy 2기 프로젝트 2 · 5팀 · 2026-12-07 ~ 2026-12-17 ([일차별 산출물](docs/plan/service/20261208_deliverable_map_v1.md))
- 대상: OEM으로 만들어 오다가 자기 브랜드를 시작한 대구의 안경 업체 ([페르소나](docs/plan/persona/20261208_persona_profile_v1.md))
- 만드는 것: 판매처 추천, 상세페이지, 책자 ([유저 플로우 v2](docs/plan/flow/20261210_userflow_v2.md)) `[결정 필요]`

## 이용 순서

| 순서 | 대표가 하는 일 | EyeOn이 하는 일 |
| --- | --- | --- |
| 1. 정보 입력 | 브랜드 정보와 제품 사진·사양을 적음 | 카드로 정리하고 빠진 것만 질문 |
| 2. 상세페이지 만들기 | 유형을 고르지 않음. 제품 정보를 확인하면 상세페이지가 바로 만들어짐 | 안경 전문(안경원·도매몰)용으로 글과 디자인을 만듦 |
| 3. 홍보물 제작 | 보고 말로 고치거나 직접 고친 뒤 승인 | 안경 전문용으로 만들고 검수 |
| 4. 판매처 고르기 | 추천한 곳 가운데 한 곳 이상 고름 | 등록한 안경원을 서버 /ai/match 점수(안경원 웹과 같은 값) 순서로 한 줄씩, 한 쪽에 10곳: 이름 · 맞는 정도 막대(숫자 없음) · 이유 한 줄 · ⓘ. 위 5곳은 "추천" 표시와 함께 미리 선택하고, 위쪽 줄에서 추천 선택 · 전체 선택 · 선택 해제 · 다음 |
| 5. 내보내기 | 글을 읽고 고친 뒤 보냄 (안경원은 여기서, 온라인몰은 복사해서 직접) | 판매처마다 보낼 글, 상세페이지·카탈로그 PDF, 링크·QR 준비 |

## 화면

| 1. 세부 정보 | 2. 판매처 고르기 |
| --- | --- |
| <img src="docs/images/readme_screen_info.png" alt="세부 정보 화면: 왼쪽에 적으면 오른쪽 정보 확인에 바로 나옴" width="420"> | <img src="docs/images/readme_screen_shop.png" alt="판매처 고르기 화면: 여러 제품을 맞는 판매처별로 나눠 보여 줌" width="420"> |

| 3. 홍보물 확인·수정 | 4. 보낼 글 확인 |
| --- | --- |
| <img src="docs/images/readme_screen_page.png" alt="홍보물 화면: 왼쪽 흰 띠의 도구로 직접 고치고, 오른쪽 아래 채팅창에서 말로 고침" width="420"> | <img src="docs/images/readme_screen_share.png" alt="보낼 글 확인 화면: 판매처마다 글과 함께 보낼 파일" width="420"> |

브랜드 웹의 예시 화면입니다 (2026-12-14 캡처, 지어낸 예시 제품. 사이트 색은 티타늄 그레이).

## 주요 기능

🟢 내 컴퓨터에서 AI까지 동작 · ⚪ 계획. **배포본에서는 AI가 꺼져 있습니다** (웹과 한 Vercel 프로젝트로 합치는 코드는 준비됨, 운영 배포 전. [순서](apps/server/README.md#배포-vercel)). AI가 꺼져 있으면 화면 시안으로 동작합니다.

| 기능 | 설명 | 상태 |
| --- | --- | --- |
| 📎 **파일로 정보 채우기** | PDF·워드·엑셀·PPT·HWPX·ODT·마크다운·텍스트·JSON·HTML·사진, 도면(DXF·SVG), 3D(STL·OBJ·STEP)를 올리거나 화면 어디에든 끌어다 놓으면 읽어서 제품·브랜드 칸을 채움. 근거 문장을 보여 주고 대표가 고른 것만 넣음 (HWP·DWG 등은 못 읽음. 3D·도면 크기는 단위 확인 필요). 안경원 웹도 같은 종류를 읽고 끌어다 놓기를 받음 (브라우저 화면 시험은 [미확인]) | 🟢 |
| 💾 **작업 자동 저장** | 로그인한 계정의 브랜드 정보·제품·상세페이지·카탈로그·사진을 DB(`brand_works`, `brand_work_items`, 비공개 사진 상자 `work-photos`)에 자동 저장. 다른 기기에서 이어서 작업, 저장 상태는 왼쪽 아래에 표시. 로컬 시험(가짜 Supabase)만 통과, 운영 확인 [미확인] | 🟡 |
| 👓 **사진 판독·강점 추천** | 정면 사진을 올리자마자 AI가 종류, 테 모양, 림, 색, 소재를 읽어 빈 칸에 채우고 "사진에서"로 표시 (소재는 아세테이트·혼합·금속까지만, 티타늄은 확인 필요). 브랜드 강점은 적은 브랜드·제품 정보로 3개까지 추천해 위에 두고 나머지는 접어 둠. 서버가 없으면 규칙으로 추천. 제품 "자랑할 점"도 무게·소재로 추천. 예시 사진 1장과 예시 브랜드로 확인 (2026-12-15) | 🟡 |
| 📝 **정보 입력** | 파일 올리기와 세부 정보를 다른 페이지로 받음. 적는 대로 옆의 정보 확인에 나오고, 강점은 직접 쓸 수 있음. 필수 항목이 비면 다음으로 가지 않고 그 질문으로 데려감 | 🟢 |
| 🗂️ **정보 카드** | 브랜드 카드와 제품 카드. 매칭과 홍보물이 모두 이 카드를 씀. 확인 화면에서 AI가 근거 있는 강점을 모두 찾고, 그 강점에 맞춰 홍보물에 꼭 넣을 내용을 고름 | 🟢 브랜드 정보의 "더 적기"에 연혁·만드는 생각·공장·만드는 순서·품질 칸이 있고(소개서를 올리면 AI가 찾아 채움), 상세페이지·카탈로그의 "브랜드 이야기"와 도매몰 브랜드관에 그대로 실림 (현직자 면담 1명 기준) |
| ✍️ **적는 동안 AI 확인** | 브랜드·제품 정보를 적고 잠시 멈추면 바뀐 값, 서로 안 맞는 값, 더 적으면 좋은 칸, 쓸 만한 문구(근거 칸과 함께)를 옆에 보여 줌 | 🟢 |
| 🖼️ **상세페이지 한 화면** | 유형을 묻지 않고 안경 전문용 한 장을 만듦. 왼쪽에 AI 생성, 홍보 문구(광고 카피 포함), 제품 정보. 오른쪽에 미리보기. "수정하기"를 누르면 편집 화면으로 감. 디자인은 홍보 기획안(A5)을 먼저 받아 구역(data-block)이 붙은 HTML(A7)로 받음. 보낼 안경원 그룹을 고르면 그룹 특징이 기획·글·디자인에 들어가고 그룹마다 따로 저장됨. 착용 사진은 여러 장 넣을 수 있음 (추가 사진 모두 더해 10장) | 🟢 그룹을 넣은 상세페이지의 실제 AI 답은 `[미확인]` |
| 🧭 **유형 없는 상세페이지** | 판매처 유형(안경 전문·패션몰·종합몰 등)을 고르지 않고, 옛 /ai/kind도 부르지 않음. 제품 하나에 안경 전문용 상세페이지 한 장. 옛 저장 데이터의 다른 유형은 불러올 때 안경 전문으로 옮김 (2026-12-16 `refactor/웹-agent-switch`) | 🟢 |
| 🧭 **AI 안경원 매칭** | 안경 하나를 골라 매칭하면 안경원 전체를 잘 맞는 순서로 보여 줌. 안경원 웹에서 받은 "지금 들이는 안경"과 "더 필요한 안경"을 DB에 저장해 씀. 순위는 안경·속성·안경원·샘플 문의를 이은 그래프(Personalized PageRank)로 냄. ⓘ에서 맞는 항목과 다른 항목(종류, 테 모양, 림, 소재, 무게, 색상, 가격대, 최소 주문, 납기, 샘플, 손님 나이대) 확인. 매칭된 곳에만 제안. 매칭을 돌리면 서버 `/ai/match`(PR #349)의 점수(`match_results.final`)를 카드에 함께 보이고(서버가 없거나 실패하면 기존 순위만), 받은 문의 화면에는 `[AI로 문의 정리하기]`로 `/ai/inquiry_digest`의 요약·우선순위를 보임. 안경원 웹 맞춤 추천은 `my_picks()`(`apps/server/sql/my_picks_v1.sql`)로 같은 점수의 순위만 읽어 "브랜드도 추천"을 표시(점수는 안 보임, 실제 DB·화면 확인 `[미확인]`). 순위의 정확도는 검증 전. 실제 안경원 값은 `apps/server/sql/shops_match_v1.sql`을 실행해야 저장됨 ([설계](docs/agent/20261215_shop_match_v1.md)) 화면에 들어오면 알아서 찾고(입력이 바뀌면 다시), 안경원마다 맞는 정도 막대·맞은 항목·ⓘ 이유 창을 보여 줌 |
| 📨 **그룹 카탈로그·맞춤 메일** | 승인한 안경원 그룹 하나에 카탈로그 한 권(그룹의 주 카드가 메시지, 상세페이지와 같은 기획→디자인 길)과 안경원마다 맞춤 메일(카드마다 한 구역 "찾으시는 ○○에는 A, B", 맞는 제품 없는 카드는 뺌, 안경원별 병렬)을 만들고, 카탈로그 승인 → 메일 그룹 한 번에 승인 → 도매몰 안경원에 보냄. 브랜드 웹 카탈로그 화면 아래 "그룹으로 보내기" 칸, 안경원 웹 받은 제안에 맞춤 메일(칸막이 안)·카탈로그 링크. 서버 로컬 시험은 가짜 AI·가짜 DB로 통과, **실제 DB·AI·Gmail로는 확인 전 `[미확인]`**. 운영 DB에 `apps/server/sql/promo_v1.sql` → `ai_calls_v13.sql`을 적용해야 동작함 |
| 💬 **문의 카드·대화방·홍보 결과** | 안경원 문의는 카드(종류·수량·받고 싶은 날짜·업체 위치·받는 방법·업체 특성·연락 방법, 샘플은 개수·받을 색 여러 개·받을 주소·용도)로 가고 문의사항은 카드 다음에 글로 따로 올라가며, 브랜드와 안경원은 한 쌍당 대화방 하나에서 글·카드·첨부를 주고받음(읽음 표시). 브랜드가 보낸 홍보(HTML·이미지·첨부)는 안경원 웹 '홍보' 구역에 따로 나오고, 브랜드 웹 '홍보 결과'에서 전체·홍보별·안경원별로 몇 곳에 보내 몇 곳이 읽고 답했는지 보고, 문의 카드마다 '성사(수량)·불발'을 표시하면 '판매 현황'에 제품별 문의 수·성사 건수·판매 수량이 쌓임(브랜드가 표시한 만큼만 셈, 결제·배송 연동 없음). SQL(`apps/server/sql/chat_v1.sql`)은 로컬 PostgreSQL 17에서 검사 통과, 브라우저 시험은 브랜드 웹 12개(`python -m pytest apps/web/tests/local`)·안경원 웹 13개(`apps/optical/tests/local/test_chat.py`) 통과(2026-12-16, 예시 화면). 브랜드는 본 주문·가격 확인 카드에 **견적서**(단가·납기·유효기간·조건·프로모션 문구 한 줄, 총액=수량×단가)를, 성사 표시 뒤에 **확정서**(성사 수량·금액, 샘플은 금액 없는 확인서)를 카드 내용 자동 채움 → 미리보기 → 보내기로 대화방에 올리고 안경원 웹 대화에 카드로 보임 (`apps/server/sql/quote_v1.sql`, 로컬 PostgreSQL 17 검사 통과, 안경원은 견적서에 수락·수정 요청(내용 필수)·거절로 답하고(`quote_reply`), 문의 카드에는 안경원 이름·담당자가 서버에서 채워져 브랜드 카드에 보임. 브랜드 웹 20개·안경원 웹 채팅 18개 통과, 2026-12-17, 예시 화면). 운영 DB 적용은 `chat_v1.sql`만 했고 `quote_v1.sql`은 `[미확인]` |
| 🤝 **판매처 추천** | 승인한 제품을 하나 또는 여러 개 고르면, 안경원 매칭(/ai/match 점수) 순서로 판매처를 맞는 이유와 함께 보여 주고 여러 곳을 고를 수 있음. 옛 /ai/shops는 더 부르지 않음 (시연은 [가상 판매처 7곳](docs/research/data/20261211_demo_retailers_v2.csv)과 화면용 2곳, 안경원 웹에 매장 정보를 적은 안경원이 있으면 그곳) | 🟢 |
| 🏷️ **브랜드·안경 추천 (안경원 웹)** | 안경원이 매장 정보(나이대, 가격대, 중요하게 보는 것)를 적으면 도매몰 첫 화면에서 브랜드+안경 묶음, 브랜드, 안경을 탭으로 나눠 맞는 만큼 보여 줌. 추천마다 이유와 근거(매장 기준, 어느 안경의 어떤 값)를 붙이고, 근거가 목록에 정말 있는지 서버가 확인하고, 검수 AI가 한 번 더 봄 ([구조도](docs/agent/20261214_brand_recommend_v1.md)). 브랜드 목록 안에서만 고르고, 안경 값에 없는 숫자와 과장 표현은 뺌. AI가 안 되면 정해진 규칙으로 고름. 브랜드·안경은 아직 예시 값 | 🟢 |
| 🔎 **찾는 안경 (안경원 웹 내 매장)** | 매장이 찾는 안경을 전체 1장 + 세부 카드 최대 6장으로 직접 골라 저장, 카드마다 켜기·끄기, 전체 조건은 카드가 물려받고 카드 값이 이김. 예전 한 묶음은 SQL로 카드 1장이 됨. **말로 알려 주기·사진으로 넣기**(AI 초안, [맞아요]를 눌러야 저장, 되묻기 2번까지), 매장 사진 읽기, 자료·글 읽기로 폼 채우기, 소개글 초안도 됨. 맞춤 추천 화면에는 **찾는 안경 카드별 AI 추천**(입력이 바뀔 때와 [다시 추천]에서만 AI를 부르고 그 사이는 저장본, AI가 안 되면 규칙 추천). 샘플 문의 쓰기 화면에는 **AI 문의 초안**(초안만, 읽고 고쳐 직접 보냄). 가짜 AI 답으로 화면 시험 24개 통과, 서버 시험 336개 통과(실제 AI 호출 없음, 실제 AI 품질 `[미확인]`), 실제 DB 적용 전 `[미확인]` ([설계](docs/agent/20261215_agent_master_v7.md)) | 🟡 |
| 📷 **착샷 만들기** | 안경 사진 한 장으로 가상 모델 착용샷과 제품컷을 만듦. 모델 8명(10대~60대), 구도, 포즈, 배경(화보용 단색·생활 장소)과 옷을 고르거나 원하는 장면을 직접 적음. 안경 컷은 정면·45도·측면·확대를 고름(안 보이는 옆모습은 AI가 짐작). 한 번에 1장씩 만듦. 상세페이지를 처음 만들 때 대표 화보 1장이 자동으로 들어가고, 나머지는 편집 화면에서 구역에 맞춰 한 장씩 만들어 원본과 비교한 뒤 넣음 | 🟢 |
| 🛍️ **긴 상세페이지** | 안경 전문용으로 글을 씀. 대표 사진부터 착용컷, 특징, 확대, 치수, 사양까지 구역마다 이미지가 들어감. 빠진 사진은 편집 화면에 "사진 넣기" 칸으로만 보임 | 🟢 |
| 🎨 **자유 디자인** | AI(Gemini)가 팀이 만든 디자인 틀 8종(상세페이지 시안 3종·카탈로그 틀 5종) 중 제품·판매처에 맞는 틀을 골라, 그 틀 코드를 바탕으로 제품마다 상세페이지를 HTML로 짬. "고급스럽게", "틀 E로"처럼 말하면 틀을 바꾸고, 일부만 말하면 지금 틀에서 그 부분만 고침. 글은 정보 카드 것만 쓰고, 못 들어준 요청은 알려 줌 | 🟢 |
| 🎬 **만드는 과정 보기** | AI가 문장을 쓰고, 착샷을 그리고, HTML로 페이지를 쌓는 모습을 실시간으로 보여 줌 ([구조도](docs/agent/20261211_page_make_v1.md)) | 🟢 |
| 📘 **카탈로그 (PDF·PNG·HTML)** | '내 제품'에서 제품샷(12장까지)과 테크팩·사양표(6개까지)를 한꺼번에 올리면 AI가 사양과 브랜드 정보를 채우고, 대표가 확인한 뒤에만 저장. 카탈로그 화면은 왼쪽에서 AI가 추천한 "내세울 점"을 고르고 생성하며, 오른쪽에 이메일용(PNG)과 인쇄용(PDF) 미리보기. 판매처 유형 없이 안경 전문 기준으로 강조. **틀 5종은 예시**이고 브랜드·보낼 안경원 그룹·제품에 따라 색, 표지, 쪽마다 제품 수, 착용 사진 배치, 쪽 순서가 달라짐 (AI가 정하고, AI 전에는 그룹 특징에 맞춘 규칙). 그룹마다 따로 저장. 착용 사진은 직접 올리거나 AI로 만들어 8장까지 넣고 인쇄용·이메일용·웹 링크에 모두 들어감 | 🟢 |
| 🔐 **회원가입 (사이트별)** | 한 이메일·비밀번호로 브랜드 웹과 안경원 웹에 따로 가입. 가입은 이메일·비밀번호·약관 동의만 받고, 담당자·연락처(필수)는 브랜드 웹 "브랜드 정보", 안경원 웹 "내 매장 정보"에서 받음. 사이트별 가입은 Supabase `members` 표 ([members_v1.sql](apps/server/sql/members_v1.sql), 운영 DB 적용 2026-12-15). 배포본에서 실제 메일로 끝까지 가입해 보는 확인은 `[미확인]` | 🟢 |
| 🏬 **안경원 도매몰에 올리기** | 안경원 웹 화면을 미리 보면서 고치고 올리거나 내림. 실제 저장은 `[미확인]`이고, 올린 안경은 안경원 웹이 제품 표를 읽게 된 뒤에 보임 | ⚪ |
| ✅ **말로 고치기와 검수** | 글·디자인·숫자를 채팅창에서 말로 고침. PC에서는 상세페이지가 크게 보이게 메뉴·순서 줄·채팅창을 접고 펼 수 있음. 직접 고칠 때 넣을 수 있는 블록·미니블록·요소·텍스트는 302가지. 정보에 없는 숫자와 과장 표현은 뺌. 글을 쓰는 AI(정보 읽기, 요약, 판매처·브랜드 추천, 홍보물 글, 디자인, 보낼 글, 말로 고치기)는 모두 검수 AI(Gemini)를 한 번 더 거쳐, 자료에 없는 말을 빼고 화면에 알림 | 🟢 |
| ✉️ **보내기와 보낸 기록** | 고른 판매처마다 글 초안 (안경원은 샘플 제안, 온라인몰은 입점 신청서용 소개)과 링크·QR·PDF. 고친 글은 판매처마다 따로 저장. 안경원 웹의 안경원에는 확인 단추를 누르면 제품마다 한 건씩 올라가고, 나머지는 대표가 직접 보냄. 판매처마다 카탈로그 설정(제목·색·표지·글·보여 줄 정보·맺는 말)을 그대로 따른 뉴스레터형 영업 메일(인사, 표지·브랜드 소개, 제품별 사진·사양·상세페이지 단추, 전체 카탈로그 링크, 거래 조건, 연락처 띠)을 만들어, 판매처에 맞춘 받는 사람(대표가 적어 둔 주소, 없으면 판매처 정보의 주소. 안경원 주소는 공개하지 않아 직접 적음)과 함께 메일 앱·Gmail 창에 넣고, 사진·단추가 든 본문은 복사해 붙여 넣고, 상세페이지·카탈로그 PDF는 첨부 파일로 붙임. QR은 메일에 넣지 않고 인쇄물에만. Google 클라이언트 ID를 넣으면 Gmail 임시보관함에 완성된 메일을 바로 만듦 ([Gmail 임시 메일 v1](docs/spec/20261215_gmail_draft_v1.md), 실제 계정 시험 `[미확인]`). 받은 분은 카탈로그 링크에서 PDF로 저장. 메일 속 링크는 로그인한 뒤 짧은 링크(`/?s=번호`, [짧은 링크 v1](docs/spec/20261215_short_link_v1.md))로 바뀌고 보낸 순간의 내용이 그대로 남음 (Supabase `4sight`에 `share_links_v1.sql` 실행함 2026-12-15, 배포 웹에서 실제 메일 확인 `[미확인]`). 보낸 곳은 기록에 남고 내 작업실에서 봄 | 🟢 |
| 🧪 **e2e·AI 하네스** (개발자용) | 배포본을 브라우저로 열어 화면 흐름 확인(브랜드 웹 12개·안경원 웹 13개, 그중 기능이 아직 없는 7개는 `unimpl`로만 기록), 지어낸 입력으로 AI 답을 규칙대로 채점(하네스 9개, 그중 4개 `unimpl`). 시험은 트랙(T1~T10)별 파일이고, 시험 자료(지어낸 사양서·사진·안경원 A·B·C와 정답표)는 `apps/server/tests/fixtures/`. GitHub Actions에서 돌고 결과는 관리자 앱으로 (AI 답 원문은 artifact `harness-out`). 시험 공통 틀의 GitHub Actions 실행은 `[미확인]` | ⚪ |
| 🧾 **AI 호출 기록** (개발자용) | AI를 부를 때마다 기능·지시문·모델·걸린 시간·결과·토큰을 한 줄씩 남김. 사용자가 넣은 글과 AI 답은 남기지 않음. Supabase에 [ai_calls_v1.sql](apps/server/sql/ai_calls_v1.sql)을 실행한 뒤부터 쌓임 ([설계](docs/plan/20261214_admin_page_needs_v1.md)) | 🟢 |
| 📡 **AI 실행 기록·대시보드** (개발자용) | 요청마다 시작·끝을 남겨(`ai_runs`), 관리자 앱 대시보드에서 누가 어느 AI를 돌리는지, 지금 몇 건 도는지 5초마다 봄. 실행 중인 기능 카드는 깜빡임. AI 키별 오늘 사용량·하루 한도·남은 횟수도 봄. Supabase에 [ai_runs_v1.sql](apps/server/sql/ai_runs_v1.sql), [ai_calls_v2.sql](apps/server/sql/ai_calls_v2.sql), [ai_calls_v3.sql](apps/server/sql/ai_calls_v3.sql), [ai_calls_v4.sql](apps/server/sql/ai_calls_v4.sql)을 실행한 뒤부터 쌓임. 지어낸 기록으로 화면만 확인 | 🟡 |
| 🔑 **AI 키 넘기기** | 한 키가 429(한도)를 받으면 1분 쉬게 하고 `GEMINI_API_KEY_2`, `_3`…으로 다시 부름. 착샷도 `CLOUDFLARE_ACCOUNT_ID`·`CLOUDFLARE_API_TOKEN`에 쉼표로 적은 계정을 같은 방식으로 돌려 씀. 어느 키·계정으로 불렀는지 번호만 기록. 무료 한도는 Google·Cloudflare 계정마다 세므로 다른 계정에서 만든 키여야 한도가 늘어남. 단위 테스트로만 확인 | 🟡 |
| 🛠️ **관리자 앱** (개발자용) | 홈(완료 현황·내가 할 일), 점검(10회 점검 표, 한 번 실행, UI 평가), 검토([검토 기록](https://4sight-admin.vercel.app/#review/records)·보정·승인), AI(대시보드·호출·사용량·품질·실행 단계), 데이터(표·정리·시험 계정·작업 기록), 팀(역할 관리자·검토자·보기, 초대 링크). 사용자 웹과 따로 배포 ([apps/admin](apps/admin/README.md)). 내 컴퓨터에서 pytest 84개 통과 (가짜 Supabase·GitHub, 2026-12-16). 팀원 로그인 후 이용 | 🟡 |

하지 않는 것: 판매처에 대신 연락하기, 계약 중개, 광고 집행, 결제·쇼핑몰 자동 등록.

## 기술 스택

| 영역 | 스택 |
| --- | --- |
| 웹 | ![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) 프레임워크 `[결정 필요]` |
| 서버·에이전트 | Python + FastAPI `[팀 확인 전]`, 글은 Gemini, 착샷은 Cloudflare Workers AI (FLUX.2 klein). 모두 무료 범위 `[팀 확인 전]` |
| 배포 | ![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white) ![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222?style=flat-square&logo=githubpages&logoColor=white) ![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white) |
| 협업·도구 | ![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white) ![Slack](https://img.shields.io/badge/Slack%20PR%20알림-4A154B?style=flat-square&logo=slack&logoColor=white) ![Claude Code](https://img.shields.io/badge/Claude%20Code-D97757?style=flat-square&logo=claude&logoColor=white) |

- 근거: `apps/web/index.html`, `.github/workflows/` (`deploy-vercel.yml`, `deploy-pages.yml`, `pr-slack-notify.yml`), `.github/scripts/*.py`, `.claude/skills/`
- 정해지지 않은 것은 [`apps/README.md`](apps/README.md)와 [서비스 명세 7절](docs/plan/spec.md)에 있습니다. 정해지면 이 표를 바로 고칩니다.

---

## 지금 개발 중인 것

<!--
이 절은 언제나 dev 브랜치의 지금 모습과 같아야 합니다.
기능·성능·실행 방법·폴더 구조가 바뀌면 같은 PR에서 바로 고칩니다 (docs/git-convention.md "README 갱신 규칙").
성능 수치는 측정 조건(데이터, 설정, 날짜, 커밋)을 함께 적고, 직접 측정하지 않은 수치는 [미확인]으로 씁니다.
-->

**지금: 판매처 추천을 넣은 새 흐름(v4) 확정하기** (마지막 갱신 2026-12-10)

할 일, 담당, 진행 상태는 [이슈](https://github.com/LLM-Academy/llm-02-p2-team05/issues)에서 봅니다. 정하지 않은 것(범위, 기술 스택, 착용 사진 담당, 발표일)도 이슈에 있습니다.

### 성능

| 지표 | 값 | 측정 조건 (기기·모델·날짜·커밋) |
| --- | --- | --- |
| 홍보물 글 쓰기+검수 | 4.6~4.7초 (2회) | 지어낸 제품 1개, 큰 모델이 붐벼 `gemini-3.5-flash-lite`로 넘어간 상태, 2026-12-11, 커밋 전. 큰 모델(`gemini-4-hydrogen`)을 먼저 기다리면 최대 20초 더 걸림 |
| 착샷 2장 만들기+비교 | 10초 (1회) | 예시 안경 사진 1장, `flux-2-klein-4b` 768×1024, 2026-12-11, 커밋 전 |
| 업체 평가 ("이걸로 팔 수 있겠다", 5점) | - | 아직 없음 |

## 볼 수 있는 곳

| 사이트 | 무엇이 있나 | 언제 바뀌나 | 주소 |
| --- | --- | --- | --- |
| **브랜드 웹** (Vercel) | 실제 서비스 화면 (`apps/web/`, 지금은 EyeOn 화면 시안이 첫 화면이고, AI 서버도 같은 주소로 배포할 예정이고 지금 AI는 꺼져 있음) | `main`에 들어가면 자동 (`dev`로 가는 PR에는 미리보기 주소가 댓글로 달림) | [4sight-eyewear.vercel.app](https://4sight-eyewear.vercel.app/) |
| **안경원 웹** (Vercel) | 안경원 사장님용 화면 (`apps/optical/`, 로그인과 도매몰. 매장 정보를 적으면 AI가 맞는 브랜드와 안경을 추천. 지금은 지어낸 가상 브랜드 54곳·상품 873개(브랜드마다 12개 이상, 로고·브랜드 이야기 포함, 설계 [docs/spec/20261215_db_mock_data_v2.md](docs/spec/20261215_db_mock_data_v2.md))가 DB에 있고 상세페이지는 접을 수 있고, 상품 사진은 얼굴 검사를 거쳐 577장만 공개. 실제 브랜드 상품 508개는 숨김. 맞춤 추천·제안·문의 화면, 카테고리 포함: 데스크톱은 홈·목록·상세에서 왼쪽 고정, 그 밖은 ☰ 서랍) | `main`에 들어가면 자동으로 할 예정. 지금은 자동 배포가 실패해 손으로 배포함 (2026-12-11, GitHub Secrets 확인 중) | [4sight-optical.vercel.app](https://4sight-optical.vercel.app/) |
| **관리자 앱** (Vercel, 팀원 로그인 필요) | 점검·검토·승인, AI 기록, 데이터 관리, 팀 (`apps/admin/`) | `main`에 들어가면 자동 | [4sight-admin.vercel.app](https://4sight-admin.vercel.app/) |
| **작업물 모음** (GitHub Pages) | 기획·조사 문서와 발표 자료 HTML. 첫 화면에서 결과물·발표 자료·작업 과정 근거 자료를 탭으로 나눠 봄 (`.github/site/results.txt`, 하루 끝에 정리) | 문서는 `main`에 들어가면 자동 (`dev → main`은 하루 3번), 발표 자료는 `presentation` 브랜치에 들어가면 바로 | [바로가기](https://llm-academy.github.io/llm-02-p2-team05/) `[확인 필요: 첫 배포 전]` |

- 작업물 모음에는 `apps/`와 `backup/` 폴더가 올라가지 않습니다. 서비스 화면은 Vercel에만 올라갑니다.
- Vercel 배포는 GitHub Actions에서 Vercel CLI로 합니다 (`.github/workflows/deploy-vercel.yml`). 조직 소유자 승인이 필요한 Vercel GitHub 연동은 쓰지 않습니다. 자세한 규칙: [docs/git-convention.md "웹 배포 (Vercel)"](docs/git-convention.md#웹-배포-vercel)
- `apps/web/public/` 폴더는 만들지 않습니다. Vercel 프로젝트 설정이 `public/`이 있으면 그 폴더만 배포해서 첫 화면이 404가 됩니다 (2026-12-09 확인). 로고·파비콘 PNG는 `apps/web/assets/`에 두고, 브라우저가 자동으로 찾는 `favicon.ico`만 `apps/web/` 바로 아래에 둡니다.
- 문서 목록과 미리보기: [docs/README.md](docs/README.md#주요-문서)

## 실행 방법

- 배포본: <https://4sight-eyewear.vercel.app/> (`apps/web/index.html`과 같은 화면)
- 웹: `apps/web/index.html`을 브라우저로 엽니다. 지금은 설치할 것이 없습니다.
- 화면 시안: `apps/web/`에서 `python -m http.server 5173`을 실행하고 <http://localhost:5173/>을 엽니다. 화면(첫 화면부터 보내기까지. 왼쪽 메뉴는 기능 이름만 둡니다: 제작(카탈로그, 상세페이지, 착용샷) · 보내기(AI 안경원 매칭, 안경원 그룹, 안경원에 보내기, 도매몰 등록). 내 작업실과 계정은 위쪽 줄 단추로, 내 제품·브랜드 정보는 내 작업실의 블록으로 엽니다. 묶음 안 메뉴는 늘 펼쳐 보입니다. 내 작업실은 위쪽 줄의 "내 작업실"로 열고, 블록 네 개(내 제품, 만든 홍보물, 보낸 기록과 문의, 브랜드 정보)로 보여 주고 블록을 누르면 그 내용만 크게 보며(만든 홍보물은 카탈로그 · 상세페이지 · 착용샷 탭, 상세페이지는 판매처로 거르고 정렬하고 자세히 · 그리드 · 앨범으로 봄), 안쪽 화면과 브랜드 정보 화면 맨 위의 탭 줄로 다른 블록에 바로 가고 위쪽 줄의 "내 작업실"에 지금 위치가 표시되고 내 제품은 사진을 왼쪽에 둔 가로 블록 두 칸으로 보이고, 상세페이지 메뉴는 바로 만들기 화면을 엽니다; 만들기는 제품마다 파일 올리기 → 세부 정보 → 홍보물 확인·수정, 보내기는 보낼 제품 → 판매처 고르기 → 보낼 글 확인 → 보내기)과 판매처 담당자 화면을 한눈에 보려면 `/screens.html`을 엽니다. 회원가입은 안경 브랜드만 받고, 안경원은 모든 화면의 위쪽 줄과 첫 화면 주요 기능 아래의 링크로 안경원 도매몰(`apps/optical/`)에 갑니다. 사진·글꼴·3D 안경·QR은 인터넷이 있어야 나옵니다. 화면 글꼴은 Noto Sans KR이고, 홍보물의 "고딕"은 Pretendard 그대로입니다. 홍보물 확인·수정 화면에서는 AI가 만든 글자·사진·배경을 끌어서 옮기고 고칩니다 (`apps/web/js/editor.js`). 왼쪽에서 디자인을 바꾸고 블록·미니블록·이미지·요소·텍스트를 넣으며, 오른쪽 작은 화면에서 블록 순서를 바꿉니다 (`apps/web/js/blocks.js`). 입력 내용은 브라우저에만 저장됩니다. "새로 보내기"(`apps/web/js/send_flow.js`)와 "받은 문의"(`apps/web/js/market.js`)는 Supabase에 `apps/server/sql/proposals_v1.sql`을 실행하고 안경원 웹을 이은 뒤에 동작합니다. 예시 값으로 보려면 주소 끝에 `?screen=send`나 `?screen=asks`를 붙입니다. 왼쪽 메뉴 보내기의 "안경원 그룹"은 AI가 브랜드마다 묶은 안경원 그룹을 제품 사진 카드로 고르고(그룹 이름 옆 ⓘ에 주 고객·특징·추천 제품), 업데이트 주기·이번 주 새 안경원·그룹 변경 확인과 적용·보낸 기록(보낼 당시 그룹 이름)을 보여 줍니다. 서버에 그룹 표(`shop_groups`)가 아직 없어 지금은 예시 값이고, "선택한 그룹으로 진행"은 지금의 보내기 화면으로 이어집니다 (`apps/web/js/groups.js`, 예시는 `?screen=groups`, 설계는 [그룹핑 운영](docs/agent/20261216_shop_grouping_ops_v1.md)). "내 제품"에서 제품을 더하고 고치고 지우며(`apps/web/js/menu.js`), "카탈로그 만들기"에서 브랜드 소개와 고른 제품을 A5 홍보물로 꾸며 PDF로 저장합니다(`apps/web/js/catalog.js`). "안경원 도매몰"은 안경원 웹을 그대로 불러와 미리 보면서 고치고 올리거나 내립니다(`apps/web/js/mall_link.js`, 예시는 `?screen=mall`). 미리보기를 보려면 안경원 웹도 5174 포트로 켭니다([apps/optical/README.md](apps/optical/README.md#실행)). 올리기는 로그인한 뒤 Supabase에 `apps/server/sql/products_v1.sql`을 실행해야 저장됩니다(실제 저장 `[미확인]`). 올린 안경은 안경원 웹이 제품 표를 읽게 된 뒤에 안경원에 보입니다. 첫 화면은 사진, 만든 이유(기사에 실린 안경 업체의 말), 눌러 보는 예시 창, 숫자, 주요 기능 3개로 짧게 두고, 이용 순서·주요 기능 전체·자주 묻는 질문은 따로 엽니다 (주소 `?p=steps`, `?p=can`, `?p=faq`). 작업실 화면은 화면마다 주소 `?w=`가 바뀌어(예: `?w=list`, `?w=brand`, `?w=brand-detail`, `?w=cata`, 제품 단계는 `?w=info.0`) 뒤로 가기·앞으로 가기·새로 고침·주소 공유가 그 화면으로 갑니다 (`apps/web/js/studio.js`의 `routeSync`·`routeOpen`). PC의 왼쪽 메뉴는 ☰를 눌렀을 때만 본문 위에 열리고, 화면을 옮기거나 창을 줄이거나 본문을 누르거나 Esc를 누르면 닫힙니다. 브랜드 정보는 늘 1. 파일 올리기부터 열리고, 파일을 읽어 채우거나 "다음"을 누르면 2. 세부 정보로 갑니다. 세부 정보는 왼쪽에 적고 오른쪽 "브랜드 정보 확인"에서 바로 보며(721~900px 폭에서도 두 단, 휴대폰은 확인 칸이 위에 붙음), "저장하고 상세페이지 만들기"(제품 파일 올리기로)와 "저장만 하기"(내 작업실로)로 저장합니다. 제품 추가는 브랜드 정보가 비어 있어도 바로 제품 등록으로 갑니다. "예시로 해 보기"(빈 제품 목록 화면)는 로그인 없이 입력 → 판매처 추천 → 홍보물 확인 → 내보내기 화면까지 엽니다. 예시 내용은 저장하지 않으며, 로그인한 뒤에만 저장합니다 (`apps/web/js/screens.js`, `apps/web/js/auth.js`). AI 기능은 아래 서버를 함께 켜야 동작합니다 (웹 주소는 <http://localhost:5173/> 또는 8797). 로그인은 Supabase를 쓰고, Vercel 환경 변수에 공개 키를 넣기 전까지는 시안으로 동작합니다 ([로그인 v1](docs/spec/20261211_login_v1.md)). 가입은 이메일로만 하고 카카오·Google은 가입한 뒤 연결해서 로그인에 씁니다. 회원가입은 화면 안에서 이메일 인증번호를 먼저 확인해야 마칠 수 있고, 비밀번호 찾기도 메일로 받은 인증번호로 확인합니다. 로그인 화면에서 아이디·비밀번호 찾기로 갈 수 있습니다. 위쪽 메뉴(모든 화면 검정)의 "회원가입"과 "로그인"은 서로 다른 화면을 엽니다. 회원가입은 브랜드만 받고, 이메일(아이디 @ 주소 고르기, "이메일 인증하기" 버튼은 주소 오른쪽), 비밀번호(8~20자, 영문·숫자·특수문자를 모두 섞음), 약관 동의를 같은 화면에서 받습니다. 가입 화면에는 브랜드 정보 칸(브랜드 이름, 담당자, 연락처, 지역)이 없습니다. 가입한 뒤 작업실 왼쪽 메뉴의 "업체 정보"에서 적고, 그 내용은 Supabase 계정 정보에 저장합니다. 같은 화면에서 카카오·Google을 계정에 연결할 수 있습니다(Supabase에서 Manual linking을 켜야 함).
- 상세페이지 틀 v0: `apps/web/templates/detail_page.html`을 브라우저로 엽니다 (시연용 지어낸 데이터). 주소 끝에 `?view=maker`를 붙이면 한국어 대조문과 규칙 점검 결과가 보입니다. 설명: [apps/web/templates/README.md](apps/web/templates/README.md)
- 한국어 시연 화면: `apps/web/templates/detail_page_ko.html`을 브라우저로 엽니다 (시연용 지어낸 데이터, 명세 v2 기준). 영어판 틀과 따로 둡니다.
- 상세페이지 디자인 시안 3종: `apps/web`에서 서버를 띄우고 `/templates/mockups/`를 엽니다. 한글판·영어판을 나란히 비교합니다. 설명: [apps/web/templates/README.md](apps/web/templates/README.md) "디자인 시안"
- 카탈로그 레이아웃 틀 5종 (4면·8면, 빈 칸): `apps/web/templates/catalog/`의 HTML 파일을 브라우저로 엽니다. 사진과 시연 값은 넣지 않은 틀입니다. 설명: [apps/web/templates/README.md](apps/web/templates/README.md) "카탈로그 틀"
- 안경원 화면: [apps/optical/README.md](apps/optical/README.md)의 순서로 실행합니다 (로그인과 도매몰. 안경은 Supabase 제품 표(products)를 읽고, 표가 비면 예시 값). 배포본: <https://4sight-optical.vercel.app/> (브랜드 웹과 다른 Vercel 프로젝트).
- 관리자 앱(개발자용): `apps/admin`에서 실행합니다. 로그인 없이 화면만 보려면 `.env`에 `ADMIN_LOGIN=off`. 설치·실행·배포: [apps/admin/README.md](apps/admin/README.md)
- 테스트: 서버 단위 테스트는 `apps/server`에서 `pytest`. 배포본에 돌리는 e2e(브랜드 웹 화면 흐름, Playwright)와 AI 하네스(정해 둔 입력으로 AI 답 채점)는 GitHub Actions `e2e.yml`·`ai-harness.yml`에서 돌고, 관리자 앱에서 실행·결과를 봅니다. e2e: [apps/web/tests/e2e/run_e2e.py](apps/web/tests/e2e/run_e2e.py)·[apps/optical/tests/e2e/run_e2e.py](apps/optical/tests/e2e/run_e2e.py) (`--only T5`로 트랙만, `--list`로 목록. 웹 e2e용 가상 브랜드·안경원·도면 자료: [fixtures/README.md](apps/web/tests/e2e/fixtures/README.md), 매장 사진은 커밋하지 않아 로컬 전용), 하네스: [apps/server/README.md](apps/server/README.md#ai-하네스), 하네스·규격서 시험 자료: [apps/server/tests/fixtures/README.md](apps/server/tests/fixtures/README.md). 한 라운드 결과를 Claude Code가 사람 검토자처럼 검토해 관리자 앱에 등록하는 `test-review.yml`과 검토 지시문: [.github/review/README.md](.github/review/README.md). 10라운드 자동 점검 n8n 워크플로(가짜 관리자 API로만 시험, 진짜 n8n 실행 `[미검증]`): [.github/n8n/README.md](.github/n8n/README.md)
- 서버(AI): `apps/server`에서 실행합니다. `.env`에 `GEMINI_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`이 필요합니다. 로그인 없이 시험하려면 `AI_LOGIN=off`도 넣습니다. 설치·실행·배포: [apps/server/README.md](apps/server/README.md)

---

<details>
<summary><b>폴더 구조</b></summary>

```
.
├── README.md             현재 상태 (기능·성능이 바뀌면 바로 갱신)
├── CLAUDE.md             작업 규칙 (폴더 구조 기준 포함)
├── apps/
│   ├── web/              브랜드용 웹페이지 (화면, 에이전트 대화 화면)   [결정 필요]
│   │   └── templates/    홍보물 틀 (상세페이지 v0, 시연 데이터 영어판·한국어판, 한국어 화면 detail_page_ko, mockups/ 디자인 시안 3종, catalog/ 카탈로그 빈 틀 5종 × 4면·8면)
│   ├── optical/          안경원용 도매몰 (따로 배포)
│   ├── admin/            개발자용 관리자 앱 (따로 배포)
│   └── server/           API 서버와 AI 에이전트 (FastAPI, 팀 확인 전). src/agent/designs/ 디자인 AI가 불러 보는 틀 8종
├── docs/                 고쳐 쓰는 문서 (git 규칙, 기획, 조사, 에이전트 설계)
│   └── daily/            일차별 산출물 목록 (날짜 폴더 YYYYMMDD마다 README 하나)
├── logs/
│   ├── dev_log.md           개발 로그, 날짜별 (PR 병합 때 자동 기록)
│   ├── dev_log_detail.md    개발 로그, PR별 (자동 기록)
│   └── conversations/       작업별 대화 기록
├── presentation/YYYYMMDD/ 발표 자료 (presentation 브랜치에 먼저 올리고 dev에도 둠)
├── archive/              폐기·보류한 문서
├── .github/              PR·이슈 템플릿, 자동 승격, 로그 자동 기록
└── .claude/skills/       Claude 스킬 (git-task-commit)
```

- 모든 대분류 폴더에 `README.md`가 있습니다. 넣는 것과 규칙은 그 README를 봅니다.

</details>

<details>
<summary><b>협업 규칙</b></summary>

- 브랜치: 최신 `dev`에서 작업 브랜치 → `dev`로 PR (README 갱신 + 대화 기록 포함) → 리뷰 1명 → 병합. `dev → main`은 하루 3번(09·12·18시 무렵, 한국 시간) 자동입니다. 발표 자료는 `presentation` 브랜치로 PR한 뒤 `dev`에도 넣습니다. `dev`·`main`·`presentation`은 삭제·강제 푸시가 막혀 있습니다.
- PR 알림: Slack 채널의 "오늘 PR 스레드" ([설정](docs/git-convention.md#slack-pr-알림-하루-스레드))
- 자세한 규칙: [CLAUDE.md](CLAUDE.md), [docs/git-convention.md](docs/git-convention.md)
- 개발 로그: [logs/dev_log.md](logs/dev_log.md) · 대화 기록: [logs/conversations/](logs/conversations/)

</details>
