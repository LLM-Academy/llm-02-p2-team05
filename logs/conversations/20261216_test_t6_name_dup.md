# T6 시험 이름 중복 고침 (2026-12-16)

## 요청
- 총괄 세션: `dev`의 서버 시험 `test_names_are_unique_across_suites`가 깨져 있다. 이름 한 줄만 고쳐 별도 PR로 올려라.

## 원인과 결정
- #348이 브랜드 웹·안경원 웹 T6 파일에 같은 이름 `mall_publish_then_listed`를 둠.
- 안경원 쪽(목록에 보이는지 확인) 함수 이름을 `mall_listed_after_publish`로 바꾸고, 웹 쪽은 그것을 가리키는 주석만 고침. 웹 쪽 함수 이름은 그대로(게시 쪽).
- 기준 목록 `check_items_v1.json`의 T6-01 `case_names`에 새 이름을 추가(안 하면 `test_items_and_track_match_check_items`가 실패). 이름만 바뀌고 시험 내용은 같음.
- 고르지 않은 대안: 웹 쪽 이름을 바꾸기 — 주석이 안경원 쪽 이름을 가리키고 있어 안경원 쪽을 바꾸는 편이 변경이 적음.

## 검증
- `python -m pytest -q` (apps/server): 410 통과. E2E 자체는 돌리지 않음(`[미확인]`, 이름만 바뀜).
