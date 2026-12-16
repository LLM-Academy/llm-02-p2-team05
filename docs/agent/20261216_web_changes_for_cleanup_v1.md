# 서버 정리에 맞춰 웹이 바꿔야 할 것 (v1)

작성: 2026-12-16, 서버 정리 창 (`refactor/서버-agent-cleanup`). 근거: 이 날짜 `origin/dev`에서 `apps/web`을 검색한 결과 (줄 번호는 그때 기준이라 어긋날 수 있음).
서버의 `/ai/kind`, `/ai/shops`, 틀 선택(`/ai/design`)은 모두 아직 남아 있습니다 (웹이 부르는 코드는 지우지 않기로 함). 아래 웹 전환이 끝나고 걷힌 PR이 병합된 뒤 별도 커밋으로 지웁니다.

| # | 서버 | 웹에서 바꿀 것 | 부르는 곳 | 끝났다는 기준 |
| --- | --- | --- | --- | --- |
| 1 | `/ai/kind` (남아 있음) | 유형 추천 호출을 없앱니다 | `apps/web/js/ai.js` `aiKind()`(367~382, `callAI("kind")`), `kinds.js:57`이 `aiKind()`를 씀 | `callAI("kind"` 검색 결과 없음 |
| 2 | `/ai/kind` 뒤 정리 | 브랜드 유형(optician·fashion·general) 개념 제거: `S.kind`, `KINDS`(screens.js), `copyKey`·`shopFacts`의 유형 인자, 유형별 버전 `kinds.js`, 유형 고르기 화면 | `S.kind`·`KINDS`를 쓰는 18개 파일: ai.js, screens.js, send_flow.js, studio.js, kinds.js, page_list.js, market.js, mall_link.js, detail.js, blocks.js, catalog_tpl.js, editor.js, free.js, live.js, match.js, menu.js, share_link.js (eyewear3d.js의 `p.kind`는 소재라 다름) | `S.kind`·`KINDS`·`kvOks`·`withVer` 참조 없음 |
| 3 | `/ai/shops` (남아 있음) | **[다른 팀원 담당]** 매칭 페이지(`match.js`)는 다른 팀원이 따로 만드는 중이라 이 문서의 대상이 아닙니다. 판매처 매칭을 `/ai/match`(C1, 제품 1×안경원 ≤10곳, 저장본 재사용)로 바꾸는 일은 그쪽에서 합니다 | `match.js:146` `callAI("shops", …)`(다른 팀원 담당), `ai.js` `aiShops()`(384~394) → `screens.js:659` `shopPicks`, `send_flow.js:24·301` | `callAI("shops"` 검색 결과 없음 |
| 4 | 틀 선택 (남아 있음) | `/ai/design`을 A7 `design_html`(등록 에이전트)로 바꾸고 시안 틀(`tpl-a~h`) 의존을 뺍니다 | `ai.js:436~440` `callAI("design", …)`, 결과의 `tpl` 값, 편집기가 읽는 `tpl-*` 클래스 | `callAI("design"` 가 새 주소를 부름. A7 서버 에이전트가 먼저 있어야 함 `[결정 필요]` |
| 5 | (후보) `/ai/brands` | 안경원 웹 추천을 `/ai/shop_picks`(B6)로 | `apps/optical/js/recommend.js:27` | `/ai/brands` 호출 없음 |

## 순서 제안
1 → 2는 같이 (유형을 없애면 aiKind도 사라짐). 3은 독립. 4는 A7이 서버에 생긴 뒤. 5는 안경원 웹 창.
각 단계가 끝나면 서버 쪽 코드(`/ai/shops`: 라우트·`tasks.shops`·`prompts/shops.md`·T1 시험·harness 케이스, 틀 선택: `tasks.py`·`agent/designs/*.html`·`prompts/design_pick.md`)를 이 PR 또는 후속 PR에서 지웁니다.

## 주의
- 서버는 웹의 `aiKind`가 걷힌 PR이 병합된 뒤에 `/ai/kind`를 지웁니다 (그 전에 지우면 웹 유형 추천이 404).
- 시험 이름(`check_items_v1.json` 의 `case_names`)은 바꾸지 않습니다. `/ai/shops`를 지울 때 T1 하네스 케이스(`t1_match.json`의 route)는 `/ai/match`로 옮기고 이름은 그대로 둡니다.
