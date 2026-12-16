# Claude Code 검토 작업 (test-review.yml, 검토 지시문)

- 날짜: 2026-12-16
- 담당: 검토 작업 창 (총괄 창이 연 자식 창)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `test/review-bot` / PR 번호는 PR 본문 참고

## 요청
- Actions에서 Claude Code가 한 라운드를 사람 검토자처럼 검토하는 작업: ① `test-review.yml` ② 검토 지시문 `test_review.md`·`ui_review.md` (`.github/review/`, README에 적기) ③ 결과를 `POST /api/reviews`로 보내기 (`REVIEW_BOT_TOKEN`만)
- 규칙: 시험마다 검토표, 인용 없는 '예'·보류는 통과가 아님, 심각은 다시 봄, AI 답 원문은 artifact에서만, 인용은 지어낸 시험 데이터에서 200자까지, 첫 라운드는 Claude 판정을 숨긴 채 저장
- 창1·창2·트랙 파일은 건드리지 않음

## 결정
- 관리자 앱의 검토 API(`apps/admin/src/api/reviews.py`)가 이미 dev에 있어 그 모양에 맞춤. 로봇 열쇠로 읽을 수 있는 것만 씀 (`GET /api/tests/runs/{id}`, `/api/checks/{id}`, `/api/checks/{id}/round/{n}`).
- 방식은 설계 6-2의 C(Actions에서 Claude Code). `anthropics/claude-code-action` 대신 CLI(`claude -p`)를 직접 부름: 입력·옵션이 `[확인 필요]`인 액션보다, 도구를 `Read,Grep,Glob`로 좁히고 출력을 코드가 검사하는 쪽이 규칙을 지키기 쉬움. (고르지 않은 대안: 액션 사용, Claude API 한 번에 묶음 요약)
- 규칙은 모델에게 부탁하지 않고 `review_bot.py`가 다시 확인: 인용이 원문에 없으면 '예'→보류, 빠진 줄→보류, 심각은 처음 판단을 숨긴 새 호출로 재검토(두 번 다 심각이면 확정, 갈리면 보류).
- 첫 라운드는 저장소가 공개라 로그·요약·artifact에도 판정을 내지 않음 (관리자 웹은 사람이 20개를 다 넣기 전까지 숨김).
- 검토 실행 줄(`test_runs`)의 상태는 `REVIEW_BOT_TOKEN`으로 바꿀 수 없음 → 창1에 부탁할 일로 PR에 적음 (이 창이 `ADMIN_REPORT_TOKEN`을 쓰면 "열쇠 하나만" 규칙 위반).
- UI 평가 캡처 이름 `<web|optical>__<화면>__<1280|768|375>.png`는 이 창이 정한 임시 약속 `[결정 필요]`.

## 바꾼 파일
- 추가: `.github/workflows/test-review.yml`, `.github/review/{README.md, test_review.md, ui_review.md, review_bot.py, test_review_bot.py}`, 이 기록
- 수정: `README.md`(테스트 줄에 링크), `.gitignore`(`/review-work/`)

## 검증
- `python -m pytest .github/review -q`: 20개 통과 (가짜 Claude·가짜 관리자 앱. 관리자 앱의 `Review`·`UiRow` 모델에 등록 본문이 맞는지 포함)
- `apps/admin` pytest 85개 통과 (이 PR이 건드리지 않았음을 확인)
- 워크플로 YAML 파싱 확인. actionlint는 이 PC에 없어 미확인.
- 실제 Claude 호출과 Actions 실행은 비용·Secrets 때문에 미확인.

## 남은 일
- 사람: GitHub Secrets `ANTHROPIC_API_KEY`, `REVIEW_BOT_TOKEN`(관리자 Vercel 환경 변수와 같은 값) 넣기 → 한 번 실행해 보기
- 창1: `POST /api/reviews`가 검토 실행 줄을 끝난 것으로 표시하게 할지
- T10 창: UI 캡처 이름 맞추기
