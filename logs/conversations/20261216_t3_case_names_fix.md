# T3-04 시험 이름 기준 목록에 추가

- 날짜: 2026-12-16
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/테스트-t3-case-names`

## 요청
- #362에서 생긴 웹 시험 `agent_path_match_page_catalog`가 `check_items_v1.json`의 T3-04 `case_names`에 없어 `test_items_and_track_match_check_items`가 실패함. 고친다.

## 결정
- 시험 이름을 바꾸지 않고 T3-04 `case_names`에 더함 (총괄 창이 이 한 줄 수정을 허용).

## 바꾼 파일
- `apps/admin/sql/check_items_v1.json` (한 줄 추가)

## 검증
- `apps/server`에서 `python -m pytest -q`: 502 통과.

## 남은 일
- 없음
