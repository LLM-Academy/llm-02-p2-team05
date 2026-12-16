# 관리자 앱 n8n 요청 3가지

- 날짜: 2026-12-16
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/admin-n8n-api` / PR 번호는 PR 본문 참고

## 요청
- PR #368(n8n)이 부탁한 3가지: 검토 줄 상태 갱신, `POST /api/tests/run`의 `scope=final`, 시간 초과 실행을 error로 표시하는 API.

## 결정
- 상태 갱신은 `POST /api/reviews` 등록 시점에 함. 검토 작업(`.github/review/review_bot.py`, 고치지 않음)이 보내는 본문에 run_id가 없어서, 선택 `run_id`를 받고 없으면 같은 점검·라운드의 가장 오래된 queued 검토 줄을 찾음. pass→passed, fail·hold→failed. recheck는 줄을 바꾸지 않음.
- `scope`는 `kind=review`에서만 받고 워크플로 입력 `scope`로 넘김(워크플로에 이미 있는 입력). `final`은 라운드·검토 대상 실행이 없고 `campaign_id`만 필요.
- 시간 초과 API는 `POST /api/tests/expire`, n8n 열쇠 전용(사람 거절). 이미 끝난 줄은 그대로.
- 고르지 않은 것: n8n에 `GET /api/reviews` 읽기 허용(사람용 API라 열쇠 범위를 넓히게 됨).
- `check_items_v1.json`은 바꾸지 않음. `.github/` 파일도 바꾸지 않음.

## 바꾼 파일
- `apps/admin/src/api/tests.py`, `apps/admin/src/api/reviews.py`, `apps/admin/tests/test_team_checks.py`, `apps/admin/README.md`

## 검증
- `python -m pytest -q` (apps/admin): 94 통과 (새 시험 8개 포함). 진짜 Supabase·n8n·Actions 연결은 미확인.

## 남은 일
- `review_bot.py`가 본문에 `run_id`를 보내면 줄 찾기가 더 정확해짐(선택, 창 .github 쪽).
- n8n 워크플로가 `/api/tests/expire`를 부르게 하는 일(.github/n8n 쪽).
