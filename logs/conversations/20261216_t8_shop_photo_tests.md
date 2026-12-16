# T8 매장 사진 → 매장 정보 시험

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 총괄 창이 연 자식 창)
- 브랜치 / PR: `test/t8-매장사진` / PR 번호는 PR 본문 참고

## 요청
- 트랙 T8(T8-01~03) 시험을 `case_names` 이름 그대로 만들기: 안경원 웹 E2E, AI 하네스.
- test_features의 "실패 예상" 중 T8 몫 고치기, 기능이 없는 기준은 `ready=False`로 두기.

## 결정
- 먼저 확인한 것: 최신 dev에 매장 사진 읽기(B1 shop_look, PR #338)가 이미 병합돼 있음. 그래서 T8-01·02는 `ready=False`가 아니라 켬. 한 번 `auth.js`의 "준비 중" 문구를 고쳤다가, dev에 업로드·사진 읽기 단추가 켜져 있어 되돌림 (T8 "실패 예상" 항목은 test_features에 없었음).
- T8-03은 "꺼진 동안 준비 중으로만 안내"라, 기능이 켜진 지금은 "안내와 실제가 같음"으로 시험: 사진 읽기 단추가 눌리면 "준비 중"이라 하지 않고, 꺼져 있으면 "준비 중"만 안내하고 "채워 드립니다"라 하지 않음. 옛 시험은 실제 문구와 다른 글을 찾아 항상 통과했음.
- E2E는 예시 안경원(`?demo#my`)에서 `/ai/shop_look`을 지어낸 답으로 가로채 돌림: 계정·실제 AI·DB 쓰기가 필요 없어 건너뛰지 않음. 로그인 도우미(`_login.py`)는 쓰지 않음.
- 하네스: `checks_t8.py`(look_fields, look_no_people) 새로 만들고, 공통 틀 `run_harness.py`에 최소 수정 2가지(`$photo:파일` → base64, 본문에 facts가 없는 시험 허용). T9가 제안한 것과 같은 모양이라 겹치면 한쪽을 따름.
- 고르지 않은 것: 안경원 계정 로그인으로 실제 저장까지 보기. 시험 계정 DB에 쓰기가 생겨서 가짜 답·예시 화면으로 대신함.
- `check_items_v1.json`(apps/admin)의 T8-01·02 `ready:false`는 내 범위가 아니라 그대로 둠.

## 바꾼 파일
- `apps/optical/tests/e2e/cases/t8_shop_photo.py`, `apps/server/tests/harness/cases/t8_shop_photo.json`, `checks_t8.py`, `run_harness.py`(최소), `tests/test_harness.py`, `tests/test_t8_shop_photo.py`, `docs/agent/20261215_test_features_v1.md`(T8 3줄).

## 검증
- `pytest apps/server`: 329개 통과. `pytest apps/optical/tests/local`: 16개 통과.
- E2E T8 (로컬 정적 서버, 가짜 AI 답): optical_shop_photo_notice, optical_shop_photo_fill 통과. 운영 주소 실행은 미확인.
- 실제 AI 하네스(shop_look_fields, shop_look_no_people)는 비용이 들어 돌리지 않음: 미확인.

## 남은 일
- 운영/미리보기 주소에서 하네스 T8 실행 (shop_look은 `role="shop"`이라 시험 계정 역할 확인 필요 `[확인 필요]`).
- 총괄: `check_items_v1.json`의 T8-01·02 `ready`를 true로 (apps/admin 몫).
