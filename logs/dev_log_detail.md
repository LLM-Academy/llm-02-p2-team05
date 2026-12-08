# 개발 로그: PR별 변경 내용

- 날짜별 요약: [dev_log.md](dev_log.md)
- 작업 PR이 `dev`에 병합되면 `.github/workflows/dev-log.yml`이 자동으로 덧붙입니다. 손으로 고치지 않습니다.
- PR 본문의 "변경 내용"과 "수용 기준 검증"의 `미확인` 행을 옮긴 것입니다. 작성 당시 설명이며 다시 검증하지 않았습니다.

## 2026-12-08

### [#1](https://github.com/LLM-Academy/llm-02-p2-team05/pull/1) chore/설정: PR 소식을 Slack 하루 스레드로 알림

- `so-jung0729` · `chore/config-pr-slack-notify` → `dev` · 12:03 병합 · 파일 5개 · +174 −2
- 대화 기록: [20261208_pr_slack_notify.md](conversations/20261208_pr_slack_notify.md)
- 변경 내용

    **무엇을 바꿨나**
    PR을 열거나(리뷰 준비 완료 포함) 병합·닫으면 Slack `실전프로젝트-5조` 채널의 "📋 MM/DD PR 스레드"에 답글로 알리는 워크플로(`pr-slack-notify.yml`)를 추가했습니다. 채널에는 하루에 메시지 1개만 올라옵니다.

    **왜 바꿨나**
    `docs/git-convention.md`의 `결정 필요` 항목(Slack 알림)을 정했습니다. PR마다 채널 메시지가 생기면 팀 대화가 묻혀서, 하루 스레드 하나에 모으는 방식을 골랐습니다. GitHub 앱과 Incoming Webhook은 정해 둔 메시지 아래로 답글을 달 수 없어 고르지 않았습니다.
- 미확인
    - | 6 | 병합하면 같은 날 스레드에 "병합됨" 답글이 달린다 | 병합 후 확인 | 미확인 |
