# T4 카탈로그 시험과 고침

- 날짜: 2026-12-16
- 담당: 총괄 창이 연 T4 자식 창
- 도구: Claude Code (로컬)
- 브랜치 / PR: `test/t4-catalog` / PR 번호는 PR 본문에

## 요청
- 트랙 T4(카탈로그) 기준 4개의 시험을 `case_names` 그대로 만들고, 시험 기능 문서의 "실패 예상" 중 T4 것(T4-03, T4-04)을 고침.

## 결정
- 시험은 예시 화면(`?screen=cata`)의 지어낸 제품 4개를 씀. AI 서버 답과 견본 사진 주소(unsplash)·저장소 주소는 지어낸 값·그림으로 가로챔 (실제 AI 호출 없음).
- T4-03의 방법은 E와 H인데 `case_names`가 하나뿐이고 시험 이름은 모든 묶음에서 하나여야 해(`test_check_frame.py`) 이름은 화면 시험이 갖고, 서버 쪽(사진을 모델에 넘김, 틀·색 거름)은 `test_t4_catalog.py` 단위 시험으로 봄. 하네스 JSON에는 같은 이름의 시험을 두지 않음.
- T4-04: 링크 만들 때 직접 올린 사진을 저장소에 올리는 기존 함수(`sharePhotoKick`)를 `catLink`에서 부름. 새 함수를 만들지 않음(이미 상세페이지 링크가 씀).
- 고르지 않은 것: 메일 쪽(`send_flow.js`)에서 올림이 끝날 때까지 카탈로그 링크 만들기를 미루는 것 → T5 파일이라 건드리지 않음.

## 바꾼 파일
- `apps/web/js/catalog_tpl.js`(catPhoto에 crossOrigin), `apps/web/js/catalog.js`(catLink에서 사진 올리기 시작)
- `apps/web/tests/e2e/cases/t4_catalog.py`(시험 4개), `apps/server/tests/test_t4_catalog.py`
- `docs/agent/20261215_test_features_v1.md`(T4 행)

## 검증
- 고치기 전 코드에서 catalog_sample_cover_photo, catalog_web_link_photos 실패, 고친 뒤 4개 모두 통과 (로컬 서버 + Playwright).
- 서버 pytest: 404개 통과, 1개 실패(`mall_publish_then_listed` 이름이 두 웹에 겹침, T6 것, dev에 이미 있음).

## 남은 일
- 실제 배포 주소·실제 저장소·실제 AI로는 돌려 보지 않음 `[미확인]`.
- 보내기 화면의 메일 본문 링크는 올림 전에 만든 링크가 한 번 나갈 수 있음 (T5 담당 확인 필요).
