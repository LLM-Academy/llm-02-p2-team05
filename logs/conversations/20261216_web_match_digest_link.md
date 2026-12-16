# 브랜드 웹·안경원 웹에 매칭·문의 정리 잇기 (2026-12-16)

## 요청
- 총괄 세션: #349의 SQL이 운영 DB에 적용됐으니, 브랜드 웹이 `/ai/match`·`/ai/inquiry_digest`를 부르게 잇고, 안경원 웹이 `match_results`의 같은 점수를 읽게 하라. 기존 PageRank·`/ai/shops`는 지우지 말 것. 별도 PR, 병합은 하지 않음.

## 결정
- 브랜드 웹 `match.js`: 기존 `/ai/shops` 흐름 뒤에 `/ai/match`를 부름(안경원 ≤10곳). 실패해도 기존 결과는 그대로. 줄마다 `점수 N (문의 +M)`을 덧붙이고 같은 매칭 안에서는 서버 점수로 먼저 정렬.
- 브랜드 웹 `market.js`: 저장된 `inquiry_notes`는 AI 없이 읽어 요약·우선순위를 보이고, `[AI로 문의 정리하기]`를 눌렀을 때만 `/ai/inquiry_digest`(문의가 열릴 때만 돈다는 규칙 유지). 데모에서는 버튼을 숨김.
- 안경원 웹: `match_results`는 브랜드만 읽을 수 있어서(RLS) v7 9절대로 함수 `my_picks()`를 새로 둠. 순위와 `reason_shop`만 돌려주고 점수는 안 줌. `picks_ai.js`에서 카드별 추천 줄에 "브랜드도 추천" 표시와 순서 반영. 함수나 표가 없으면 조용히 건너뜀. [고르지 않은 대안: 안경원에도 점수 숫자를 보여 주기 — v7 9절 "점수는 안 줌"과 어긋나 제외]
- 두 웹이 "같은 점수"를 쓰는 방식 = 브랜드는 `final`, 안경원은 같은 `final`로 매긴 순위. 숫자까지 보여 줄지는 `[결정 필요]`.

## 바꾼 파일
- `apps/web/js/match.js`, `apps/web/js/market.js`, `apps/web/css/match.css`, `apps/web/css/studio.css`
- `apps/optical/js/picks_ai.js`, `apps/optical/css/wants.css` (이번 단계만 최소로)
- `apps/server/sql/my_picks_v1.sql` (새 SQL)
- `README.md`

## 검증
- `node --check` 4개 JS 통과. `my_picks_v1.sql` pglast 구문 통과(실제 DB 실행은 하지 않음).
- 로컬에서 두 웹의 화면 열기: 브랜드 웹 `?screen=asks` 오류 없음, 안경원 웹 로그인 화면 열림. 콘솔 오류 없음.
- 로그인이 필요한 흐름(실제 `/ai/match` 호출, `my_picks()` 표시)과 E2E(T1-01·07)는 `[미확인]`. 실제 AI는 부르지 않음.

## 남은 일
- `my_picks_v1.sql`을 운영 DB에 적용(총괄), 적용 뒤 로그인 화면 확인.
- #349가 병합돼야 `/ai/match`·`/ai/inquiry_digest`가 `dev`에서 동작.
