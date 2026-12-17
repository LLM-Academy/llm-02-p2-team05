# Git 협업 규칙

TREAGENT(`k-1026/TREAGENT`)의 `git-convention.md`를 바탕으로, 이 저장소에 맞게 바꾼 규칙입니다.

- TREAGENT와 다른 점
  - 장수 브랜치는 3개(`dev`, `main`, `presentation`)입니다. 발표 자료는 `presentation` 브랜치에 먼저 올려 Pages에 따로 보이고, 같은 파일을 `dev`에도 둡니다 (2026-12-10 바꿈).
  - `dev → main` 자동 승격을 하루 3번(09:00, 12:00, 18:00 무렵, 한국 시간) 합니다.
  - 기능·성능이 바뀌면 같은 PR에서 `README.md`를 바로 고칩니다.
  - 작업마다 대화 기록(`logs/conversations/`)을 같은 PR에 남깁니다.
  - 개발 로그는 PR이 `dev`에 병합될 때 자동으로 기록됩니다.
  - 폴더는 웹페이지 + AI 에이전트 기준으로 `apps/`·`docs/`·`logs/` 구조를 씁니다 (`CLAUDE.md` "폴더 구조 기준").

## 장수 브랜치 3개

| 브랜치 | 역할 | 들어오는 길 |
| --- | --- | --- |
| `dev` | 지금 개발 중인 것. 코드(`apps/`), 문서(`docs/`) 등 모든 작업이 모이는 곳. 발표 자료도 같은 파일을 둠 | 작업 브랜치 → `dev` PR |
| `main` | 최종. 시연·제출에 쓰는 확인된 상태 | `dev → main` 자동 승격, `hotfix` PR |
| `presentation` | 발표 자료(`presentation/`). Pages 첫 화면의 "발표 자료" 탭에 따로 나옴 | 발표 작업 브랜치 → `presentation` PR |

- `dev → main`은 정해진 시간에 자동으로 올라갑니다 (아래 "`dev` → `main` 올리기"). `hotfix`는 사람이 PR을 열고 승인한 뒤 병합합니다.
- 세 브랜치는 저장소 규칙(Settings > Rules > Rulesets, "main·dev·presentation 삭제·강제 푸시 금지")으로 **삭제와 강제 푸시가 막혀 있습니다** (2026-12-08 설정). 일반 push(fast-forward)는 막지 않으므로 자동 승격은 그대로 동작합니다.
  - 이 규칙을 건 이유: 2026-12-08에 `main → dev` PR(#33)을 병합하자, 저장소 설정 "병합 후 브랜치 자동 삭제"가 head 브랜치인 `main`을 지웠습니다. 규칙이 있으면 이런 PR을 병합해도 세 브랜치는 지워지지 않습니다.

## 발표 자료 (`presentation` 브랜치)

- 발표 작업은 최신 `presentation`에서 브랜치를 만듭니다 (`git fetch origin` → `git switch -c docs/presentation-<설명> origin/presentation`). PR 대상도 `presentation`입니다. 병합은 `Squash and merge`입니다.
- `presentation`에 병합되면 `.github/workflows/deploy-pages-presentation.yml`이 Pages를 바로 다시 배포합니다. `dev → main` 승격을 기다리지 않습니다.
  - HTML 배포(Pages)는 `dev` 기준으로 돕니다. `presentation/` 폴더만 `presentation` 브랜치에서 가져옵니다 (`deploy-pages.yml`). `github-pages` 환경에 `dev` 배포를 허용해 두어야 합니다.
- `presentation`에 병합한 발표 파일은 `dev`에도 PR로 넣어 두 브랜치의 `presentation/`을 같게 둡니다 (`main`에는 자동 승격으로 들어감). 사이트에는 `presentation` 브랜치 것만 나오므로, `dev`에만 올리면 나오지 않습니다.
- `presentation`은 가끔 `main`을 합쳐 최신 설정(워크플로, 스크립트, 규칙 문서)을 받습니다: `main → presentation` PR을 `Create a merge commit`으로 병합합니다. 특히 `deploy-pages-presentation.yml`은 이 동기화로 `presentation`에 들어간 뒤부터 동작합니다.

## 흐름

1. 새 작업은 파일을 고치기 전에 반드시 최신 `dev`에서 작업 브랜치를 만듭니다 (`git fetch origin` → `git switch -c <브랜치> origin/dev`).
2. 작업 브랜치에서 커밋하고 푸시합니다.
3. 같은 PR에 아래 두 가지를 함께 넣습니다.
   - 기능·성능이 바뀌었으면 `README.md`의 "현재 상태"를 고칩니다.
   - 이번 작업의 대화 기록 `logs/conversations/YYYYMMDD_<주제>.md`를 추가합니다.
4. `dev`로 PR을 엽니다. 작업 중 공유가 필요하면 Draft PR을 씁니다.
5. 팀원 1명이 리뷰하고 승인하면 사람이 병합합니다.
6. 병합이 끝나면 작업 브랜치를 삭제합니다 (원격은 `--delete-branch` 또는 `git push origin --delete <브랜치>`, 로컬은 `git branch -d <브랜치>`).

## `dev` → `main` 올리기

- `.github/workflows/promote-dev-to-main.yml`이 하루 3번 자동으로 올립니다.

| 목표 시각 (KST) | cron (UTC) | 비고 |
| --- | --- | --- |
| 09:07 | `7 0 * * *` | 아침 |
| 12:07 | `7 3 * * *` | 점심 |
| 18:07 | `7 9 * * *` | 저녁 |
| 18:37 | `37 9 * * *` | 저녁 백업 |

- 정시(`0분`)는 GitHub 스케줄이 몰려 늦거나 건너뛸 수 있어서 7분으로 옮겼습니다. 시각은 워크플로 파일의 `cron`만 바꾸면 됩니다 (KST = UTC + 9시간).
- 손으로 실행하려면 Actions 탭에서 이 워크플로를 `Run workflow` 합니다.
- 순서: `dev`가 `main`보다 앞섰는지 확인 → **`main`에 `dev`를 병합해 push** → HTML 배포(Pages)와 웹 배포(Vercel) 다시 실행.
- **PR을 만들지 않습니다.** 조직 정책으로 GitHub Actions가 PR을 만들 수 없어서(2026-12-08 확인, 저장소 설정이 잠겨 있음) 봇이 `main`에 바로 push합니다. `main`이 `dev`의 조상이면 fast-forward, 아니면 `main` 위에서 `dev`를 병합(병합 커밋)합니다. 어느 경우든 `main`을 `dev`에 다시 합칠 필요가 없습니다.
  - 올라간 커밋 목록은 Actions 실행 화면의 요약(Summary)에 남습니다. Slack 알림은 가지 않습니다.
  - `main`에만 있는 커밋(예: `hotfix`, 사람이 올린 `dev → main` 병합 커밋)이 있어도 멈추지 않습니다. 병합 충돌이 날 때만 멈춥니다. 강제 push는 하지 않습니다. (2026-12-16: 예전 fast-forward 방식은 사람이 병합 커밋으로 올린 뒤 계속 거절되어 이 방식으로 바꿈)
  - 올라갈 커밋에 `.github/workflows/` 변경이 있으면 봇 권한으로 push가 거절될 수 있습니다 `[확인 필요]`. 이때는 사람이 `dev → main` PR을 만들어 `Create a merge commit`으로 병합합니다.
- **사람의 승인이 없습니다.** 실행 확인·개인정보·키 확인은 `dev`에 병합하는 작업 PR 단계에서 합니다. 테스트가 생기면 워크플로의 "점검" 단계에 추가합니다.
- 멈추기: Settings > Secrets and variables > Actions > Variables에서 `AUTO_PROMOTE`를 `false`로 둡니다. 시연 직전처럼 `main`을 고정할 때 씁니다.
- 필요한 설정(저장소 관리자가 1회)
  - 스케줄 워크플로는 기본 브랜치(`main`)에 있는 파일만 실행됩니다. 이 파일이 `main`에 올라간 뒤부터 동작합니다. 처음 한 번은 Actions 탭에서 브랜치를 `dev`로 골라 `Run workflow` 합니다.
  - `main`에 보호 규칙(직접 푸시 금지)을 걸면 승격도 막힙니다. 걸 때는 우회 대상(bypass)에 GitHub Actions를 넣습니다.
  - 삭제 금지는 위 "장수 브랜치 3개"의 저장소 규칙으로 이미 켜져 있습니다.
- `main`의 긴급 오류는 `main`에서 `hotfix/...` 브랜치를 따서 `main`으로 PR을 열고, 병합 직후 `dev`에도 합칩니다.

## 브랜치

- 형식: `<타입>/<영역>-<짧은-설명>` (영문 소문자, 단어는 `-`로 잇기)
- 예: `feat/web-chat-panel`, `feat/agent-search-tool`, `fix/server-timeout`, `docs/plan-user-flow`
- 타입은 아래 커밋 타입과 같습니다.
- 브랜치 하나 = 작업 하나 = PR 하나.
- `main`, `dev`, `presentation`에 직접 푸시하지 않습니다.
- 이슈는 자동으로 만들지 않습니다. 브랜치를 만들거나 푸시해도 이슈가 생기지 않습니다.

## 커밋 메시지

- 형식: `<타입>/<영역>: <변경 내용>`
- 예
  - `feat/웹: 에이전트 대화 화면 추가`
  - `feat/에이전트: 검색 도구 추가`
  - `docs/기획: 실험 계획 정리`
  - `docs/대화기록: 대화 화면 작업 기록`
- 타입 목록

| 타입 | 용도 |
| --- | --- |
| `feat` | 새 기능·새 산출물 |
| `fix` | 오류 수정 |
| `perf` | 성능 개선 |
| `docs` | 기획·리서치·문서·대화 기록 |
| `refactor` | 동작은 같고 구조만 정리 |
| `style` | 서식·표현만 변경 |
| `rename` | 파일·폴더 이동, 이름 변경 |
| `test` | 테스트 추가·수정 |
| `chore` | 설정·빌드·기타 잡무 |
| `hotfix` | 긴급 수정 (`main`에서 따고, 반영 뒤 `dev`에도 합침) |

- 영역 목록 (폴더 기준, 필요하면 팀이 추가)

| 영역 | 폴더 |
| --- | --- |
| `웹` | `apps/web/` |
| `서버` | `apps/server/` (에이전트 제외) |
| `에이전트` | `apps/server/src/agent/` (프롬프트, 도구) |
| `기획` | `docs/plan/` |
| `리서치` | `docs/research/` |
| `발표` | `presentation/` |
| `보관` | `archive/` |
| `대화기록` | `logs/conversations/` |
| `로그` | `logs/dev_log*.md` (자동 기록) |
| `문서` | `README.md`, `docs/` 공통 |
| `설정` | `.github/`, `.claude/`, 루트 설정 파일 |

- 제목은 한 줄, 50자 안쪽으로 씁니다. 끝에 마침표를 붙이지 않습니다.
- 커밋 하나에는 의미 있는 변경 하나만 담습니다.
- `git add -A`보다 파일을 지정해 커밋합니다.

## PR (Pull Request)

- 제목: 커밋 제목과 같은 형식을 씁니다.
- 대상 브랜치: 작업 PR은 `dev`, `hotfix`는 `main`입니다.
- 본문은 [PR 템플릿](../.github/pull_request_template.md)을 따릅니다. 실행하지 않은 검증은 `미확인`으로 적습니다.
- README 갱신: 기능·성능이 바뀐 PR은 `README.md`의 "현재 상태"를 같은 PR에서 고칩니다. 안 바뀌었으면 PR 본문에 "해당 없음"으로 적습니다.
- 대화 기록: 이번 작업의 `logs/conversations/` 파일 경로를 PR 본문에 적습니다.
- 이슈 연결: 이슈를 따로 만든 작업에만 씁니다. 다 끝나면 `Closes #번호`, 일부만 끝나면 `관련 이슈 #번호`. 이슈가 없으면 "해당 없음". (`Closes`는 기본 브랜치 `main`으로 병합될 때만 자동으로 닫히므로, `dev` 병합 때는 직접 닫습니다.)
- 리뷰어는 팀원 1명 이상 지정합니다. 승인 후 사람이 병합합니다.
- 병합 방식: 작업 브랜치 → `dev`는 `Squash and merge`입니다. `dev → main`은 자동 승격이 올리고(fast-forward 또는 병합 커밋), 사람이 PR로 올릴 때만 `Create a merge commit`입니다.
- 예외: `main`을 `dev`에 합치는 PR은 반드시 `Create a merge commit`으로 병합합니다. squash로 병합하면 `main` 쪽 이력이 빠져 다음 승격이 충돌합니다 (TREAGENT 2026-12-03 사례).

## README 갱신 규칙

- `README.md` 맨 위의 "현재 상태"는 언제나 `dev`의 지금 모습과 같아야 합니다.
- 다음이 바뀌면 같은 PR에서 바로 고칩니다: 되는 기능, 안 되는 기능, 성능 수치, 실행 방법, 폴더 구조.
- 성능 수치는 측정 조건(데이터, 설정, 날짜, 커밋)을 함께 적습니다. 직접 측정하지 않은 수치는 `[미확인]`으로 표시합니다.
- 변경 이력은 README에 길게 쌓지 않고 개발 로그(`logs/`)에 둡니다.

## 대화 기록 (`logs/conversations/`)

- 작업 하나(대화 세션 하나)마다 파일 하나를 만들고, 같은 PR에 넣습니다.
- 형식은 [logs/conversations/README.md](../logs/conversations/README.md)를 따릅니다.
- 대화 원문 전체가 아니라 요청, 결정, 바꾼 파일, 검증, 남은 일을 요약합니다.
- 키·토큰·개인정보·개인 PC 경로는 적지 않습니다.

## 개발 로그 (`logs/`)

- 작업 PR이 `dev`에 병합되면 `.github/workflows/dev-log.yml`이 바로 기록합니다. "로그 남겨 줘"라고 따로 할 필요가 없습니다.
  - `logs/dev_log.md`: 날짜, PR 연 사람, 제목, PR 링크, 대화 기록 링크
  - `logs/dev_log_detail.md`: PR 본문의 "변경 내용"과 "수용 기준 검증"의 `미확인` 행
- 봇이 `dev`에 커밋 `docs/로그: #번호 개발 로그 자동 기록`을 직접 올립니다. 그래서 작업 PR끼리 로그 파일로 충돌하지 않습니다.
- 자동 기록은 PR 본문의 `## 변경 내용`, `## 대화 기록`, `## 수용 기준 검증` 제목을 읽습니다. 템플릿의 제목을 바꾸지 않습니다.
- 로그 파일은 손으로 고치지 않습니다. 잘못 기록됐으면 별도 `fix/로그-...` PR로 고칩니다.
- `dev`에 보호 규칙(직접 푸시 금지)을 걸면 봇 커밋도 막힙니다. 이때는 규칙의 우회 대상(bypass)에 GitHub Actions를 넣습니다. `main`에 거는 보호 규칙과 자동 승격도 같습니다.

## Slack PR 알림 (하루 스레드)

- `.github/workflows/pr-slack-notify.yml`이 PR 소식을 `실전프로젝트-5조` 채널에 보냅니다.
- 채널에는 하루에 메시지 1개만 올라오고, 그날의 PR 소식은 모두 그 스레드에 답글로 달립니다(TREAGENT 알림 형식). 그날 첫 PR 이벤트 때 부모 메시지를 만듭니다.

```
📋 12/08 오늘의 PR
   오늘 올라온 PR은 이 스레드에 모아요. 리뷰 요청이 보이면 확인 부탁드려요 🙏
  └ 👀 리뷰 요청 — sojung님이 PR을 올렸어요.
    feat/웹: 에이전트 대화 화면 추가
    `feat/web-chat-panel` → `dev`
    확인 부탁해요: https://github.com/.../pull/12
  └ ✅ dev 반영 — feat/웹: 에이전트 대화 화면 추가
    pmj님이 dev에 병합했어요. 작업 시작 전에 dev를 받아 가세요.
```

| 이벤트 | 답글 |
| --- | --- |
| PR 열림, 초안 → 리뷰 준비 완료 | 👀 리뷰 요청 — 연 사람, 제목, 브랜치 → 대상, PR 주소 |
| 병합 | ✅ (대상 브랜치) 반영 — 제목, 병합한 사람, "작업 시작 전에 받아 가세요" |
| 병합 없이 닫힘 | ❌ 닫힘 — 제목, 닫은 사람 |

- 링크 미리보기(PR 본문 펼침)는 끕니다. 부모 메시지는 봇이 쓴 글 중 `MM/DD 오늘의 PR`이 들어 있는 것으로 찾습니다.

- 초안(Draft) PR은 알리지 않습니다. 날짜는 한국 시간 기준이라, 어제 연 PR이 오늘 병합되면 오늘 스레드에 달립니다.
- 스레드 답글은 기본적으로 알림이 가지 않습니다. 팀원은 그날 스레드를 "스레드 팔로우"하거나 직접 확인합니다.
- 필요한 설정 (1회)
  - Slack: 봇 앱을 만들고 Bot Token Scopes에 `chat:write`, `groups:history`를 넣어 설치한 뒤, 채널에 봇을 초대합니다.
  - GitHub: Settings > Secrets and variables > Actions에서 Secret `SLACK_BOT_TOKEN`(봇 토큰 `xoxb-...`), Variable `SLACK_CHANNEL_ID`(채널 ID)를 넣습니다.
  - 둘 중 하나라도 없으면 워크플로는 실패하지 않고 건너뜁니다.
- 끄기: Variables에서 `SLACK_PR_NOTIFY`를 `false`로 둡니다.
- 고르지 않은 것: Slack의 GitHub 앱(PR마다 채널 메시지가 생김), Incoming Webhook(스레드 답글을 달 수 없음). 근거는 [대화 기록](../logs/conversations/20261208_pr_slack_notify.md).

## HTML 배포 (GitHub Pages)

- `.github/workflows/deploy-pages.yml`이 `dev`의 html·md와 `presentation` 브랜치의 발표 자료를 모아 GitHub Pages에 올립니다. TREAGENT와 같은 방식입니다.
  - 첫 화면은 "결과물", "발표 자료", "작업 과정·근거 자료" 세 탭입니다. `presentation/` 아래 html은 "발표 자료" 탭에만 나옵니다.
  - `dev`에 html·md·이미지·css·js가 들어가면 실행됩니다.
  - 손으로 실행하려면 Actions 탭에서 이 워크플로를 `Run workflow` 합니다.
- 사이트 만드는 규칙은 `.github/scripts/build_site.py`입니다. 모든 html과 html이 참조하는 파일을 같은 경로로 복사하고, `<title>`로 목차(`index.html`)를 만듭니다.
  - `docs/` 아래 md는 같은 경로의 html로 바꿔 올립니다 (`markdown` 패키지, 배포 워크플로가 설치). 같은 이름의 html이 있으면 html을 씁니다. md끼리 링크는 html로 고치고, 배포하지 않는 md 링크는 GitHub 원본 화면으로 잇습니다.
- **첫 화면은 결과물만**: `.github/site/results.txt`에 적은 html이 "결과물"로 적은 순서대로 보이고, 첫 줄이 "여기서 시작" 카드가 됩니다. 나머지 html은 토글로 나뉜 "작업 과정·근거 자료" 쪽에 들어갑니다. 배포는 되므로 결과물 속 링크가 깨지지 않습니다.
  - **하루 끝에 한 번 정리**: 18:07 자동 승격 전에, 그날 `dev`에 들어온 html 중 결과물을 골라 `results.txt`를 고치는 PR(`chore/config-pages-results-YYYYMMDD`)을 하나 올립니다. 작업 PR마다 고치지 않아도 됩니다. 정리 전까지 새 html은 "작업 과정·근거 자료" 쪽에 보입니다. 목록에 적은 파일이 없으면 배포 로그에 경고가 나옵니다.
  - 아예 올리지 않을 파일은 `backup/`에 두거나 `exclude.txt`에 적습니다.
- **배포하지 않는 것**
  - `backup/` 폴더 (어느 위치든). 발표를 만드는 과정은 여기에 둡니다 (`presentation/README.md`).
  - `apps/` (웹앱 코드. 서비스 화면은 Vercel로 따로 배포합니다. 아래 "웹 배포 (Vercel)"), `.git`, `node_modules`
  - `.github/site/exclude.txt`에 적은 경로
- 발표 자료는 HTML로 만들고, PPT는 최종본에서 `.github/scripts/html_to_pptx.py`로 내보냅니다 (`presentation/README.md`). 내보낸 `.pptx`는 목차에 나오지 않고, html이 링크(`<a href="..._v3.pptx">`)로 걸어 둔 경우에만 사이트에 함께 올라갑니다.
- 최종본이 `backup/` 안의 파일이나 없는 파일을 참조하면 배포 로그에 경고가 나옵니다. 사이트에서 그 부분이 깨집니다.
- 저장소가 공개라 `backup/`도 GitHub에서는 보입니다. 밖에 보이면 안 되는 자료는 올리지 않습니다.
- 필요한 설정 (저장소 관리자가 1회): Settings > Pages > Source를 "GitHub Actions"로 바꿉니다.

## 웹 배포 (Vercel)

- 브랜드 웹(`apps/web/`)과 AI 서버(`apps/server/`)는 한 Vercel 프로젝트(`4sight`)에 **Vercel Git 연동**으로 올립니다. 루트 `vercel.json`이 설정을 가집니다: 빌드 명령(`set_login_key.py -`로 로그인 공개 키를 넣음), 출력 폴더 `apps/web`, 서버 함수 `api/index.py`(`apps/server/src/main.py`의 앱을 불러 옴), `ignoreCommand`(운영 배포일 때만 빌드).

| 언제 | 무엇을 | 결과 |
| --- | --- | --- |
| `main`이 바뀔 때 (자동 승격 포함) | Vercel이 직접 빌드해 운영 배포 | 고정 주소 갱신 |
| Vercel 대시보드 Deployments의 **Redeploy** | 같은 코드로 다시 빌드·배포 | 환경 변수를 바꾼 뒤 적용할 때 |
| PR·`main`이 아닌 브랜치 | 빌드하지 않음 | 무료 플랜 하루 배포 100회 한도 (2026-12-16) |

- `.github/workflows/deploy-vercel.yml`은 배포하지 않고 AI 서버 테스트만 합니다.
- Vercel 프로젝트 설정 (1회, 사람이 함): Settings > Git에 이 저장소 연결, Production Branch `main`, Root Directory는 비움(저장소 루트), Framework Preset `Other`, Build/Output/Install 명령은 비움(`vercel.json`이 정함), Ignored Build Step은 `Automatic`. 조직 소유자의 Vercel GitHub 앱 승인이 필요합니다.
- 안경원 웹과 관리자 앱도 같은 방식(Vercel Git 연동)입니다. GitHub Actions에서 Vercel CLI로 올리던 `deploy-optical.yml`·`deploy-server.yml`과 `deploy-admin.yml`의 배포 단계는 2026-12-17에 지웠습니다 (루트 `vercel.json`의 `functions`를 같이 읽어 안경원 빌드가 계속 실패). 두 프로젝트는 Root Directory를 각각 `apps/optical`, `apps/admin`으로 두고, 빌드 명령은 그 폴더의 `vercel.json`이 정합니다. Settings > General(Build and Deployment)의 "Include files outside the root directory"는 켜 둡니다 (빌드가 `../../.github/scripts/`를 부름).
- LLM API 키 같은 비밀 값은 Vercel 프로젝트 환경 변수에 넣습니다. 저장소와 `apps/web/` 코드에는 넣지 않습니다. 값을 바꾼 뒤에는 Redeploy해야 적용됩니다.
- 새 최상위 폴더 `api/`는 Vercel이 서버 함수를 루트의 `api/`에서만 찾아서 둔 것입니다 `[결정 필요]` (팀 확인).
- 순서: [apps/server/README.md](../apps/server/README.md#배포-vercel)

## 이슈

- 이슈는 자동으로 만들지 않습니다. 필요할 때만 사람이 [이슈 템플릿](../.github/ISSUE_TEMPLATE/task.md)으로 직접 만듭니다.
- 만드는 게 좋은 경우: PR 여러 개에 걸친 작업, 담당자·기한을 나눠야 하는 작업, 팀이 정해야 하는 결정, 지금 고치지 않는 버그.
- 그 밖에는 이슈 없이 작업 브랜치와 PR만으로 진행합니다. 이때 PR 본문에 작업 내용과 수용 기준을 직접 적습니다.

## 폴더

- 폴더 위치·깊이·폐기·이미지·이동 규칙은 [CLAUDE.md](../CLAUDE.md)의 "폴더 구조 기준"을 따릅니다.
- 파일 이동은 `git mv`로 하고, 이동 PR(`rename/...`)에는 내용 수정을 섞지 않습니다.
  - 예외: 발표 최종본을 `backup/`에서 날짜 폴더로 올릴 때는 이동과 이미지 경로 수정을 한 PR에 넣고 커밋만 나눕니다.

## 금지 사항

- `main`, `dev`, `presentation`에 직접 푸시, 강제 푸시(`git push --force`), 브랜치 삭제 금지
- 자동 승격(`promote-dev-to-main.yml`) 외의 방법으로 승인 없이 `main`에 병합하지 않음
- 다른 사람의 미커밋 변경을 덮어쓰거나 지우지 않음
- 민감 정보(개인정보, 키, 토큰)를 커밋하지 않음

## 결정 필요

- [ ] GitHub 설정(저장소 관리자): 기본 브랜치를 `dev`로 바꿀지, 두 브랜치에 보호 규칙(직접 푸시 금지, 승인 1명)을 걸지
- [ ] 승인 인원: 1명 (권장) / 2명
- [x] Slack 알림: 하루 스레드 방식으로 결정 (위 "Slack PR 알림" 절)
