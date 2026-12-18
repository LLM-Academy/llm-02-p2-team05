# docs/

문서를 둡니다. **계속 고쳐서 최신으로 유지하는 설명 자료**만 둡니다. 쌓이기만 하는 기록은 `logs/`에 둡니다.

## 들어 있는 것
| 경로 | 내용 |
| --- | --- |
| `git-convention.md` | Git 협업 규칙 |
| `plan/` | 기획·명세. 바로 아래에는 확정 명세만: 서비스 명세(`spec.md`), 상세페이지 구성 규칙(`page_structure.md`), 상세페이지 데이터셋 명세(`backup/20261209_data_spec_v1.md`), 팀 AI 사용 가이드라인(`20261209_ai_guideline_v1.md`). 나머지는 아래 하위 폴더, 관리자 웹 다시 설계(`20261215_admin_page_needs_v2.md` 계정·역할·메뉴·표·API, `20261215_admin_page_screens_v1.md` 화면 구성), 브랜드 웹 AI 안경원 매칭 화면 바꾸기(`20261216_match_view_change_v1.md`, 그림은 `images/20261216_match_view_*`) |
| `plan/board/` | 기획 보드: `20261208_board_home_v1.html`에서 시작하는 VOC·페르소나·여정 지도·가치사슬·페인포인트 페이지, 공용 `board_v1.css`·`.js`, 7개 페이지를 합친 PDF `20261208_board_v1.pdf` |
| `plan/service/` | 서비스 기획(`20261208_service_plan_v1.md`·`.html`), 기획 요약(`20261208_plan_brief_v2.html`, 제출용), 한 장 기획서, 4일차 산출물(`20261210_day4_plan_v1.md`, 두 웹 기획·기능 목록·일정), 데일리 산출물 분류표(`20261208_deliverable_map_v1.md`). 12/11 초안(팀 확인 전): 기능 목록 v2(`service/20261211_feature_list_v2.md`), 유저 스토리 v2(`service/20261211_user_stories_v2.md`), MVP 정의서 v2(`service/20261211_mvp_definition_v2.md`), 제작 계획 v1(`service/20261211_build_plan_v1.md`) |
| `plan/ax/` | AX 기회 매트릭스(`.md`·`.csv`), AX 아이디어 Top 3, 리스크 4종 점검 |
| `plan/persona/` | 페르소나 상세 프로필(`.md`·`.html`), JTBD |
| `plan/flow/` | 화면 맵(`20261208_screen_map_v1.html`), 유저 플로우와 화면 흐름도(`20261210_userflow_v2.md` (12/10 UPDATE, 이전 판 `backup/20261210_userflow_v4.md`), 이전 판 `20261209_userflow_v3.md`), 이용 흐름(`20261209_usage_flow_v1.md`), As-Is → To-Be 시나리오(`backup/20261209_scenario_v1.md`). 12/11 초안: 유저 플로우 v5(`20261211_userflow_v5.md`), 정보 구조와 스토리-화면 대응표 v1(`20261211_ia_v1.md`). 안경원 도매몰 유저 플로우와 화면 예시 구도 v1(`20261211_optical_mall_userflow_v1.html`), 화면 10개 기획서 v1(`20261211_optical_mall_screens_v1.html`), 브랜드 사장님 웹 화면 기획서 v1(`20261211_brand_screens_v1.html`). 12/14 시연 시나리오 v1: 안경 브랜드 대표님(`20261214_brand_scenario_v1.md`), 안경원 사장님(`20261214_optical_scenario_v1.md`). 그림은 `plan/images/` |
| `plan/feedback/` | 주제 발표 피드백 정리(`.md`·`.html`), 분류표(`20261210_feedback_triage_v2.md`), 12/10 현직자 멘토링 피드백 회의록(`20261210_mentoring_feedback_v1.md`) |
| `plan/images/` | `plan/` 문서에 쓰는 그림 (흐름도 svg, 화면 캡처) |
| `spec/` | 명세 초안 작업 폴더: 서비스 명세 초안(`20261209_spec_plan_draft_v1.md`), 에이전트 명세(`20261209_agent_spec_v1.md`·`_v2.md`), 에이전트 구조 설계(`20261209_agent_architecture_v1.md`, 그림은 `spec/images/`), 바이어 기준 문서 맞추기 목록(`20261209_doc_alignment_v1.md`), 로그인(`20261211_login_v1.md`, 이전 안 `20261209_social_login_v1.md`), 제품 표 설계(`20261214_products_table_v1.md`), Gmail 임시 메일 만들기(`20261215_gmail_draft_v1.md`), 메일 짧은 링크(`20261215_short_link_v1.md`), 구조도 시안(`*_v1.html`·`*_v2.html`). 확정 명세는 `plan/spec.md` |
| `persona/` | 시연 페르소나별 자료(가상): `brand/about/`(Dalion 김나래 대표의 브랜드 자료: 브랜드 정리, 회사 소개서, 견적서, 거래조건, 카톡·폰 메모)와 `brand/product/`(제품 자료: 제품 10종 표, 제품 소개서(모델별 설명), 단가표, 제작 도면 10종 html), `optical/`(망원 옵티컬 박도윤 사장: 매입 장부, 매장 소개서, 찾는 조건 정리(지금 들이는 안경·더 필요한 안경), 거래처 신청서, 상담 메모, 안경원 10곳 표). 기본 도면(DL-01)·테크팩은 `design/dalion/`. 내려받기용 묶음 `20261218_demo_data_pack_v1.zip`은 이 폴더의 파일 17개를 압축한 것이라, 파일을 고치면 다시 만들어 넣습니다 |
| `research/` | 조사 자료. 모두 아래 주제 폴더에 둡니다 |
| `research/voc/` | VOC 조사. 앞에는 결과만 두고, 합치기 전의 조사 파일 30개는 `research/voc/backup/`에 둠: 대구 안경 제조업체 VOC 조사(`v1.md`, `v2.csv`·`.html`)와 출처 확인, 판매처·소상공인 VOC와 서비스가 필요한 이유(`20261210_sales_channel_voc_v1.md`·`.csv`), 안경 도매몰 이용량과 우리 역할(`20261210_wholesale_usage_v1.md`), 안경 페인포인트 104건(`20261210_pain_points_v1.md`·`.csv`), 안경 전 분야 의견 747건(`20261210_eyewear_all_voc_v1.md`·`.csv`), 안경 마케팅 업체 48곳(`20261210_eyewear_marketing_companies_v1.csv`), 안경 회사 459곳의 사업 방식별 목록(`20261210_eyewear_companies_v1.md`·`.csv`), 도매 구조와 업체별 판매 방식 175건(`20261210_eyewear_sales_methods_v1.md`·`.csv`), 중계와 상세페이지 제작에 맞는 의견 168건(`20261210_service_fit_voc_v1.md`·`.csv`)과 도매 업체 160곳(`20261210_eyewear_wholesalers_v1.csv`), 도매상 문제점·직접 연결·상세페이지로 다시 고른 의견 54건(`20261210_direct_connect_voc_v1.md`·`.csv`), 업계 흐름과 주체별 VOC 76건(`20261210_industry_by_actor_v1.md`, `20261210_industry_by_actor_voc_v1.csv`), 상세페이지 VOC 60건과 TOP 5(`20261210_detail_page_voc_summary_v1.md`·`.pdf`, `20261210_detail_page_voc_v1.csv`), 구매자·판매자·판매처 VOC 조사 v3(`20261210_eyewear_voc_v3_seongji.md`·`.csv`, 판로·거래처 근거 포함) |
| `research/valuechain/` | 산업 전체 밸류체인 맵(`.md`·`.html`), 수출 마케팅 밸류체인 맵, 산업 리서치 원페이지(팬텀옵티칼), 안경 산업 실태 분석(`20261215_eyewear_industry_analysis_v1.md`·`.html`: 구조도, 포터 5가지 힘, 가치사슬, KOIA·DART·KOSIS 수치, 판관비), 업계 흐름도(`20261215_eyewear_industry_flow_v1.html`). 12/15 기획 파트 근거 자료(수치 정리, 가설 보강안, 원자료 CSV)는 `presentation/20261215/backup/`에 있다. 구조도 그림은 `research/valuechain/images/` |
| `research/customer/` | 페르소나 조사, 수출 고객 여정 지도(`.md`·`.html`), 페인포인트 정의서(`v1`·`v2`, 중계·판매처별 상세페이지 기준 `20261210_painpoint_v3.md`) |
| `research/category/` | 안경 카테고리 기준 조사: 쇼핑몰별 분류 방식과 우리 기준 제안(`20261210_eyewear_category_v1.md`) |
| `research/matching/` | 안경 생산 위탁업체(발주처) 매칭 기준과 후보 조사(`20261210_partner_matching_criteria_v1.md`) |
| `research/data/` | 자료원 목록·데이터 출처(`.md`·`.csv`), 메타데이터(`.csv`), 숫자 교차검증표, 업체 인벤토리(자료용), 안경원 DB 보강 자료(12/15: 보강 CSV 11,005행·이미지 URL CSV·보강 결과 md, `20261215_optical_shops_*_v1`. 값은 텍스트 기반 추정) |
| `research/reference/` | 실제 안경 상세페이지 레퍼런스 91곳(`20261210_eyewear_detail_page_reference_v1.html`, 캡처는 `research/reference/images/eyewear_*`, 추가 조사와 실제 화면 레퍼런스 섹션 포함), 착용 사진 만드는 방법 비교(`20261209_wearing_photo_methods_v1.html`), 상세페이지를 만드는 곳 경쟁사 통합본(`20261210_competitor_detail_page_merged_v1.html`). 영업 첫 연락에 사진을 넣는 방법(`20261214_sales_message_images_v1.md`). 나머지 레퍼런스 조사 자료는 `backup/`(`docs/research/reference/backup/`)로 옮겼습니다 |
| `pitch/` | 중간 발표 자료 초안: 구성안(`outline.md`), 원고(`script.md`), 예상 질문(`qa.md`). 팀 확인 전 |
| `images/` | 루트 `README.md`와 이 README에 쓰는 그림: 서비스 화면 캡처, 작업물 미리보기 (`readme_*`). 시연 영상 3분할 `readme_demo_part1~3_v1.mp4`(합 3분 57초)와 미리보기 GIF `readme_demo_part1~3_v1.gif`, 영상에서 뽑은 화면 `readme_feat_*.jpg`, 배포본·관리자 웹 캡처 `readme_shot_*_v1.jpg`, 발표 자료 v40에서 뽑은 그림 `readme_user_flow_v1.png`·`readme_service_structure_v1.png`·`readme_agents_v1.png`·`readme_agent_{read,make,match,sales}_v1.png`, 공통 통제 흐름도 `readme_agent_flow_v1.svg` (2026-12-18) |
| agent/ | 에이전트 설계: 전체 아키텍처 한 장(20261211_architecture_v1.html), 기획(20261210_agent_plan_v3.md), 구조 설계서(20261211_agent_architecture_v1.md), 지금 상세페이지를 만드는 구조(20261211_page_make_v1.md), 안경원 도매몰의 브랜드·안경 추천 구조(20261214_brand_recommend_v1.md), 도구와 외부 API(20261211_agent_tools_v1.md), 받아 올 키 목록(20261211_api_keys_v1.md), 착용샷 모델 기획안(20261211_model_plan_v1.md)과 예시안 화면(20261211_model_gallery_v1.html), 구성 시안 5개(20261211_agent_concepts_v1.html), 실행 순서(orchestrator.md). 그림은 agent/images/ (2026-12-14 코드 기준 전체 AI 구조도는 agent_current_v1.svg). 12/11: 요약 AI 지시문과 검수 기준 v2, 12/11 UPDATE(20261211_prompts_v3.md). 조원 v1은 backup/20261211_prompts_v1.md. 12/15 재구조화: 에이전트 마스터 설계 v7(20261215_agent_master_v7.md, 21개 에이전트·4개 흐름·찾는 안경 전체+세부 카드·AI 맞춤 추천), 데이터와 AI 아닌 기능 확정표(20261215_data_and_features_v1.md, 두 웹 연결·버튼·미구현 목록·샘플 문의 보내기 설계). 이전 판 v1~v6과 중간 자료(agent_redesign, shop_agent_match, agent_flow_table, catalog_detail_cases)는 같은 폴더. **12/15~16 완료 점검 설계**: 기능 점검·트랙 10개·UI 평가 v3(20261215_done_criteria_v3.md, 앞 판 v1·v2), 테스트할 기능 55개(20261215_test_features_v1.md), 구현 창 나누기와 창별 지시문(20261215_build_sessions_v1.md), 데이터·기능 확정표 v2(20261215_data_and_features_v2.md, 관리자 웹 팀원·점검·검토 표), 안경원 그룹핑 운영(20261216_shop_grouping_ops_v1.md). 기준 목록 원본은 apps/admin/sql/check_items_v1.json |
| `*/backup/` | 고치기 전 옛 판을 두는 곳. 이름과 날짜는 그대로 둡니다. 예: `plan/backup/`, `plan/flow/backup/`, `plan/images/backup/`, `agent/backup/`, `research/data/backup/` |
| `daily/` | 일차별 산출물 목록. 날짜 폴더(`YYYYMMDD/`)마다 README 하나가 제출 체크리스트와 파일 링크를 가짐 ([규칙](daily/README.md)) |
| `design/` | 디자인 자료: 로고 후보(`logo_candidates/`, 파일 이름에 안 번호와 채택 여부). 웹페이지에 실제로 쓰는 로고·파비콘 PNG는 `apps/web/assets/`, `favicon.ico`만 `apps/web/` 바로 아래 |
| `design/dalion/` | Dalion DL-01 시연 이미지 2장(상세페이지·카탈로그)과 테크팩 시안 v0.3 PDF, 시연용 제작 도면 `dalion_dl01_drawing_v1`(A3 4쪽, html 원본과 pdf. 가상 제품이라 실물 측정값 아님) |
| `research/samples/` | 안경 샘플 사양서·주문서·계좌 서류 공개 PDF 15개(a1~c1)와 자료 정리 문서(`20261214_sample_docs_summary_v1.md`) |

## 주요 문서

| [페르소나 상세 프로필](https://llm-academy.github.io/llm-02-p2-team05/docs/plan/persona/20261208_persona_profile_v1.html) | [수출 고객 여정 지도](https://llm-academy.github.io/llm-02-p2-team05/docs/research/customer/20261208_export_journey_v1.html) |
| --- | --- |
| ![페르소나 상세 프로필](images/readme_docs_persona.png) | ![수출 고객 여정 지도](images/readme_docs_journey.png) |

| 문서 | 내용 |
| --- | --- |
| [기획 보드](https://llm-academy.github.io/llm-02-p2-team05/docs/plan/board/20261208_board_home_v1.html) ([원본](plan/board/20261208_board_home_v1.html)) | VOC·페르소나·여정 지도·가치사슬·페인포인트를 한 곳에서 넘겨 보는 페이지 |
| [기획 요약 v2](https://llm-academy.github.io/llm-02-p2-team05/docs/plan/service/20261208_plan_brief_v2.html) ([PDF](daily/20261208/20261208_plan_brief_v2.pdf)) | 제출용 8쪽 요약. 무엇을 만드는지(서비스 흐름도, 상세페이지 예시)를 먼저, 근거(VOC·여정·가치사슬·페인포인트 그래프)를 뒤에 |
| [서비스 기획 v1](plan/service/20261208_service_plan_v1.md) | 누구를 위해, 무엇을, 어떻게. MVP 범위 기준 |
| [서비스 명세 v1](plan/spec.md) · [상세페이지 구성 규칙 v1](plan/page_structure.md) · [데이터셋 명세 v2 (부분 수정)](plan/20261210_data_spec_v2.md) | 입력·출력·흐름, 상세페이지 7개 섹션 규칙, 상세페이지가 받는 JSON 항목 |
| [데일리 산출물 분류표 v1](plan/service/20261208_deliverable_map_v1.md) | 1일차~최종 산출물마다 다시 쓸 강의 산출물과 지금 있는 문서 |
| [주제 발표 피드백 정리 v1](plan/feedback/20261208_feedback_v1.md) | 12/8 발표 피드백과 처음 정한 주제 |
| [발표 피드백 분류표 v2 (12/10 UPDATE)](plan/feedback/20261210_feedback_triage_v2.md) | 피드백 항목을 반영 완료·보류·질문으로 나누고 근거 파일과 다음 행동을 적은 표 |
| [페르소나 상세 프로필 v1](plan/persona/20261208_persona_profile_v1.md) | 대표 사용자 3명 설정 (지어낸 인물) |
| [`research/`](research/) | VOC, 밸류체인, 고객 여정, 페인포인트, 협업 후보 업체 조사 |

## 규칙
- 버전이 있는 문서는 `_v1`, `_v2`를 붙이고, 새 버전은 새 파일로 만듭니다.
- 문서에만 쓰는 그림은 그 문서 옆 `images/`에 둡니다.
- 폐기·보류한 문서는 `archive/`로 옮깁니다.
