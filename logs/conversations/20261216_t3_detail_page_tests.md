# T3 상세페이지 시험과 공유 링크 고침

- 날짜: 2026-12-16
- 담당: 트랙 T3 창 (총괄 창이 시작)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `test/t3-detail-page` / 아직 없음

## 요청
- 기준 T3-01~05의 시험을 `case_names` 이름 그대로 만들고, "실패 예상"인 T3-03을 고치고, 기능이 없는 것은 미구현으로 둠.

## 결정
- 직접 올린 정면 사진은 보낼 때 `product-photos`(공개 상자)에 `<사용자>/share/<해시>.<확장자>`로 올리고, 링크(`#b=`) 맨 끝 칸에 경로만 담음 (done_criteria_v3 9절 13). 받는 쪽은 경로 모양이 맞을 때만 우리 저장소 주소로 바꿔 씀.
- 로그인 안 됐거나 올리기에 실패하면 링크는 비고 PDF 안내 (예전과 같음).
- T3-04는 서버 표 `promo_docs`가 없어 `ready=False` (9절 12). `check_items_v1.json`에는 `ready: true`로 되어 있어 어긋남 → 관리자 창에 알림.
- E2E는 예시 화면에서 `sb`·`USER`·저장소 올리기만 가짜로 꽂아 실제 계정 없이 같은 코드 길을 탐.
- 고르지 않은 것: 사진 원본을 링크에 담기(너무 큼), 짧은 링크 표에 사진 저장(표 변경 필요).
- 공통 틀 최소 수정: `run_harness.py`에 `design` 채점, `test_harness.py`에 `/ai/design` 가짜 답 (design_no_script 때문, 총괄 확인 대기).

## 바꾼 파일
- `apps/web/js/send_flow.js`, `apps/web/js/screens.js`(pack·unpack 한 칸), `apps/web/tests/e2e/cases/t3_page.py`
- `apps/server/tests/harness/cases/t3_page.json`, `run_harness.py`, `tests/test_harness.py`, `tests/test_t3_design.py`
- `docs/agent/20261215_test_features_v1.md`

## 검증
- 브랜드 웹 E2E T3 (로컬 서버): example_share, page_list, share_link_same_look, share_link_with_user_photo 통과, page_reopen_same 미구현.
- 서버 pytest 286 통과. 실제 AI 호출은 하지 않음 (T3-01·05 실제 AI 점검은 미확인).

## 남은 일
- T3-04 서버 저장(`promo_docs`). 추가 사진·착용샷은 아직 링크에서 빠짐. 사이드 메뉴가 1280 화면에서 가려 T5 send_flow가 로컬에서 실패 (T5 몫).
