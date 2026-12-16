# T9 제품군·이미지: 분류 값 사전과 시험

- 날짜: 2026-12-16
- 담당: 트랙 T9 창 (Claude Code, 로컬)
- 브랜치 / PR: `test/t9-제품군-이미지` / PR 번호는 PR 본문 참고

## 요청
- 기준 T9-01~04의 시험을 `case_names` 이름대로 만들고, "실패 예상"인 것(T9-01, T9-03 배포본)을 고침.
- 분류 값 사전(done_criteria_v3 9절 9번)을 먼저 정해 두 웹이 같은 값을 쓰게 함. `products_db.js`는 T6보다 먼저 병합.

## 결정
- `apps/web/js/vocab.js` 하나가 원본. 안경원 웹에는 `add_shared_to_optical.py`가 복사(복사본은 git 제외, 배포 조건에 경로 추가).
- 값은 도매몰이 거르는 값 기준. 브랜드 웹은 올릴 때 사전 값으로 저장(안경→시력교정 안경, 검정→블랙, 순티타늄→티타늄), 도매몰은 읽을 때 한 번 더 바꿔 옛 값으로 올라간 제품도 걸림.
- 도매몰 `mall.js`의 필터 값 목록은 사전에서 가져옴(같은 값 한 곳). 색 필터는 제품이 가진 색 전부(`colorCats`).
- 제품 목록에는 생산지 필터가 없고 브랜드 목록에만 있음(`borigin`). 시험은 이에 맞춤. 제품 생산지 값은 건드리지 않음.
- 고르지 않은 것: `tasks.py`의 금속 소재 글("금속테 (티타늄인지 확인 필요)")은 T2 파일이라 고치지 않음(사전은 이 글도 "금속"으로 읽음). `run_harness.py`는 공통 틀이라 고치지 않음.
- 운영 안경원 웹의 깨진 제품 사진 6장: dev에 고침(`5c7dae5`, `products_db.js` 저장소 이름 처리)이 있고 `origin/main`에도 들어 있음. 배포본 재확인은 `[확인 필요]`.

## 바꾼 파일
- 추가: `apps/web/js/vocab.js`, 시험 `apps/{web,optical}/tests/e2e/cases/t9_vocab.py`, `apps/server/tests/harness/cases/t9_vocab.json`
- 수정: `apps/web/js/mall_link.js`, `apps/optical/js/products_db.js`, `apps/optical/js/mall.js`, 두 `index.html`(스크립트 한 줄), `add_shared_to_optical.py`, `.gitignore`, `deploy-optical.yml`(경로), `apps/optical/README.md`

## 검증
- 내 컴퓨터(정적 서버, 가짜 DB 응답): T9 E2E 통과 — 안경원 4개(+images_optical), 브랜드 웹 2개(+images_web). 옛 `products_db.js`로 되돌리면 `optical_filter_brand_product`가 실패함을 확인.
- 서버 pytest 279개 통과. 배포 주소(운영·미리보기)에서는 `미확인`.
- T9-02 하네스는 `ready:false`(미구현): `run_harness.py`에 look 채점이 없음.

## 남은 일
- 창2: `run_harness.py`에 `kind: look`과 `$photo:` 본문 채우기, T2: `tasks.py` `LOOK_MATERIAL`의 금속 값을 `금속`으로 → 그 뒤 `look_values_in_vocab`의 `ready` 지움.
- 올릴 때 저장값이 바뀌므로 이미 올라간 제품은 한 번 "고친 내용 안 올림"으로 보일 수 있음.
