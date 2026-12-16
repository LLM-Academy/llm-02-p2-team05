# 브랜드 웹 작업 DB 자동 저장

- 날짜: 2026-12-16
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/web-db-autosave` / 미생성

## 요청

제품·브랜드 정보를 올려도 저장이 안 되니 확인하고, 모든 작업이 DB에 저장되게 고치고, DB가 왜 터지는지 설명.

## 결정

- 작업 저장 표 2개와 비공개 사진 버킷을 새로 만들고 웹이 자동 저장 (채택). 도매몰용 `products`에 작업 중 값을 넣는 안은 채택하지 않음 (승인 전 값이 도매몰에 보임).
- DB 시간 초과: 원인은 행마다 도는 권한 함수와 동시 요청. 도매몰 조회 개선은 제안만 하고 적용하지 않음.

## 추가 요청: 끌어다 놓기와 읽을 수 있는 종류

- 모든 업로드에 끌어다 놓기(`drop.js`), 파일 종류 확장(마크다운·HTML·ODT·JSON 등, DXF·SVG 도면, STL·OBJ·STEP 3D). STEP은 머리말·부품 이름만, 치수는 단위 확인 필요로 표시.
- 안경원 웹(`apps/optical`)에도 `drop.js`·`drop.css`와 확장자 목록·안내 문구 확대를 넣음. 안경원 작업은 이미 DB 표에 직접 저장하는 구조라 자동 저장은 따로 붙이지 않음 [확인 필요: 전체 흐름은 다 읽지 않음].
- 채택하지 않은 것: DWG·FBX 등 변환 도구가 필요한 형식은 내보내기 안내만 함.

## 추가 요청: DB 시간 초과

- 안경원 웹 제품 조회를 동시 3개에서 순서대로 1개, 재시도 간격 늘림, 끝내 실패하면 빈 곳 없이 읽은 만큼만 보임. DB에는 `pages_in_mall` 부분 색인 1개만 추가(`apps/server/sql/mall_read_index_v1.sql`).
- 채택하지 않은 것: 정책을 집합 방식으로 바꾸기(1건 실행 0.24→0.30초, 빨라지지 않음), anon 제한 시간 3→8초(남용 방어가 약해짐), 한 번에 읽는 RPC(쿼리 1.6초). 효과는 측정하지 못함 [미검증].

## 바꾼 파일

`apps/server/sql/brand_works_v1.sql`, `apps/web/js/cloud_save.js`, `css/cloud_save.css`, `js/auth.js`, `js/studio.js`, `index.html`, `tests/e2e/fake_supabase.js`, `tests/e2e/local_work_sync.py`, `docs/spec/20261216_work_autosave_v1.md`, `apps/web/js/drop.js`, `apps/server/src/agent/files_3d.py`, `files.py`, `tests/test_files_more.py`, README

## 검증

로컬 시험(저장 3종), 서버 시험 506개, SQL 롤백 시험 통과. 끌어다 놓기 화면 시험과 운영 확인은 미확인.

## 남은 일

README 현재 상태 갱신, PR, 도매몰 조회 개선 제안 협의, localStorage 사진 용량.
