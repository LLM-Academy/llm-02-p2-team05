# PR Slack 알림 (하루 스레드)

- 날짜: 2026-12-08
- 담당: [확인 필요]
- 도구: Claude Code (로컬)
- 브랜치 / PR: `chore/config-pr-slack-notify` / 이 기록과 같은 PR

## 요청
- PR을 올리면 Slack 채널(`실전프로젝트-5조`)로 알림이 가게 하고 싶다. TREAGENT 때처럼.
- 알림이 너무 많이 갈 것 같아 걱정된다.
- 매일 "PR 여기 올려 주세요" 메시지 하나를 두고, 모든 소식을 그 스레드 댓글로 다는 방식으로 한다.
- Slack 앱 만들기·채널 ID 찾기·GitHub Secret/Variable 넣는 법을 단계별로 물어봄. 설정을 마친 뒤 커밋·PR 요청.

## 결정
- **하루 스레드 방식**: 채널에는 하루에 메시지 1개(`📋 MM/DD PR 스레드`), PR 소식은 그 스레드에 답글로 단다.
  - Slack 봇 토큰(`chat:write`, `groups:history`) + GitHub Actions로 구현.
  - 부모 메시지 ID를 따로 저장하지 않고, 오늘(KST) 채널 기록에서 같은 문구를 찾는다. 없으면 그날 첫 PR 때 만든다. 그래서 예약 실행이 필요 없다.
  - 동시에 두 PR이 와도 부모 메시지가 두 번 생기지 않게 `concurrency`로 차례 실행.
  - 알릴 이벤트: 열림·리뷰 준비 완료(리뷰 요청), 병합, 닫힘. 초안 PR은 알리지 않음.
  - PR 제목 등은 `env`로 넘겨 명령어 주입을 막음.
  - 설정이 없으면 실패하지 않고 건너뜀. `SLACK_PR_NOTIFY=false`로 끌 수 있음.
- 고르지 않은 것
  - DM: Webhook을 DM에 연결하면 만든 사람 본인 DM으로만 가서 팀원이 못 봄.
  - 전용 채널 새로 만들기: 하루 스레드면 기존 채널도 조용해서 필요 없음.
  - Incoming Webhook(TREAGENT 방식): 보낸 메시지 ID를 돌려주지 않아 스레드 답글을 달 수 없음. PR마다 채널 메시지가 생김.
  - Slack의 GitHub 앱: 코드가 필요 없고 PR별 스레드는 되지만, PR마다 채널 메시지가 생기고 우리가 정한 메시지 아래로 모을 수 없음.
- Slack 앱은 "Paste a manifest"로 만들기로 함 (scope `chat:write`, `groups:history`, `token_rotation_enabled: false`). 토큰 교체를 켜면 12시간마다 만료되어 GitHub Secret이 쓸모없어지기 때문.
- 알아 둘 점: 스레드 답글은 기본적으로 알림이 가지 않는다. 리뷰 요청을 놓치지 않게 팀원이 그날 스레드를 팔로우하거나 확인해야 한다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `.github/workflows/pr-slack-notify.yml` | PR 이벤트를 오늘 Slack 스레드에 답글로 보냄 |
| 수정 | `docs/git-convention.md` | "Slack PR 알림" 절 추가, `결정 필요`의 Slack 항목을 결정됨으로 |
| 수정 | `CLAUDE.md` | "저장소 작업"에 Slack 알림 한 줄 |
| 수정 | `README.md` | 폴더 구조의 `.github/` 설명, 협업에 PR 알림 한 줄 |
| 추가 | `logs/conversations/20261208_pr_slack_notify.md` | 이 파일 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 워크플로 YAML 문법 | PyYAML로 읽어 `on`·`jobs` 확인 | 통과 |
| 실행 스크립트 셸 문법 | `run:` 부분을 꺼내 `bash -n` | 통과 |
| 오늘 부모 메시지가 없으면 만들고 그 아래 답글 | 가짜 Slack 응답(`curl` 대체)으로 로컬 실행 | 통과 |
| 오늘 부모 메시지가 있으면 그 스레드에 답글(병합됨) | 같은 방법 | 통과 |
| PR 제목의 `<`, `>`, `&`, `"`, `$(...)`가 명령어로 실행되지 않고 글자로 들어감 | 같은 방법, 제목에 해당 문자 넣음 | 통과 |
| Slack API 오류(`not_in_channel`)면 오류를 출력하고 실패 | 같은 방법 | 통과 |
| 토큰이 없으면 건너뛰고 성공 | 같은 방법 | 통과 |
| 실제 Slack에 부모 메시지·답글이 달림 | Slack 설정 후 이 PR을 열어 확인 | 미확인 |
| 같은 날 두 번째 PR이 같은 스레드에 달림 | 실제 PR 두 개로 확인 | 미확인 |

## 남은 일
- Slack 봇 앱 생성, 채널 초대, GitHub `SLACK_BOT_TOKEN`(Secret)·`SLACK_CHANNEL_ID`(Variable) 입력: 사용자가 완료했다고 함. Claude가 직접 확인하지는 않음.
- 이 PR을 열 때 실행되는 Actions 결과와 Slack 채널에서 실제 동작 확인.

## 출처
- `docs/git-convention.md` 기존 `결정 필요` 항목 (Slack 알림)
- Slack API `chat.postMessage`(`thread_ts`), `conversations.history` 사용법은 Claude의 기존 지식 기준 [확인 필요: 공식 문서 대조]
