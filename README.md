# llm-02-p2-team05

> AI 에이전트가 들어간 웹페이지. 한 줄 소개: [확인 필요]

## 현재 상태

<!--
이 절은 언제나 dev 브랜치의 지금 모습과 같아야 합니다.
기능·성능·실행 방법·폴더 구조가 바뀌면 같은 PR에서 바로 고칩니다 (docs/git-convention.md "README 갱신 규칙").
성능 수치는 측정 조건(데이터, 설정, 날짜, 커밋)을 함께 적고, 직접 측정하지 않은 수치는 [미확인]으로 씁니다.
-->

- 마지막 갱신: 2026-12-08 (웹 소개 페이지 추가)
- 단계: 준비 중. 웹은 정적 소개 페이지 한 장만 있고, 에이전트 기능은 아직 없습니다.

### 되는 기능

| 기능 | 상태 | 위치 | 비고 |
| --- | --- | --- | --- |
| 서비스 소개 페이지 (준비 중) | 정적 HTML | `apps/web/index.html` | 디자인 없음. Vercel 배포 경로 시험용. 배포 주소는 [확인 필요: 아직 배포 안 함] |

### 성능

<!-- 예: 첫 화면 로딩 시간, 에이전트 첫 응답까지 걸린 시간, 에이전트 응답 성공률, 질문 1회당 LLM 비용 -->

| 지표 | 값 | 측정 조건 (기기·네트워크 · 모델 · 날짜 · 커밋) |
| --- | --- | --- |
| - | - | 아직 없음 |

### 알려진 문제·한계

- 없음

## 실행 방법

- 웹 소개 페이지: `apps/web/index.html`을 브라우저로 엽니다. 설치할 것이 없습니다.
- 에이전트 코드가 들어오면 설치·실행 명령과 필요한 환경 변수(`.env.example`)를 여기에 적습니다.

## 배포

사이트는 두 개이고, 올라가는 내용이 겹치지 않습니다.

| 사이트 | 올라가는 것 | 배포 방법 | 주소 |
| --- | --- | --- | --- |
| 작업물 모음 | `docs/`, `presentation/`의 html (기획·조사 문서, 발표 자료) | `main`에 들어가면 GitHub Pages로 자동 배포 | `https://llm-academy.github.io/llm-02-p2-team05/` [확인 필요: 2026-12-08 확인 때 404. 배포 워크플로가 아직 `main`에 없음] |
| 프로젝트 결과 웹페이지 | `apps/web/` (우리 서비스 화면) | Vercel CLI로 배포 | [확인 필요: 아직 배포 안 함] |

- Pages는 `apps/`를 올리지 않습니다. 서비스 화면은 Vercel에만 올라갑니다.
- Vercel 프로젝트의 Root Directory는 `apps/web`입니다.
- Vercel은 GitHub 연동(조직 소유자 승인이 필요) 대신 CLI로 배포합니다. GitHub Actions로 자동화할지는 [결정 필요].

## 폴더 구조

```
.
├── README.md             현재 상태 (기능·성능이 바뀌면 바로 갱신)
├── CLAUDE.md             작업 규칙 (폴더 구조 기준 포함)
├── apps/
│   ├── web/              웹페이지 (지금은 소개 index.html 한 장, 프레임워크 [결정 필요])
│   └── server/           API 서버, AI 에이전트 (prompts, tools) [결정 필요]
├── docs/                 고쳐 쓰는 문서 (git 규칙, 기획, 조사, 에이전트 설계)
├── logs/
│   ├── dev_log.md           개발 로그, 날짜별 (PR 병합 때 자동 기록)
│   ├── dev_log_detail.md    개발 로그, PR별 (자동 기록)
│   └── conversations/       작업별 대화 기록
├── presentation/YYYYMMDD/ 발표 자료 (최종본만 앞에, 만드는 과정은 backup/)
├── archive/              폐기·보류한 문서
├── .github/              PR·이슈 템플릿, 자동 승격, 로그 자동 기록, Slack PR 알림, 작업물 모음 배포(Pages)
└── .claude/skills/       Claude 스킬 (git-task-commit)
```

- 모든 대분류 폴더에 `README.md`가 있습니다. 폴더마다 넣는 것과 규칙은 그 README를 봅니다.
- 하위 폴더(`apps/web/`, `docs/plan/` 등)는 파일이 생길 때 만듭니다.
- 위치 고르는 순서, 깊이(2단계), 폐기, 이미지, 이동 규칙: [CLAUDE.md "폴더 구조 기준"](CLAUDE.md#폴더-구조-기준)

## 협업

- 브랜치: `dev`(개발) → `main`(최종). `dev → main`은 하루 3번(09·12·18시 무렵, 한국 시간) 자동으로 올라갑니다.
- 작업 순서: 최신 `dev`에서 작업 브랜치 → 커밋 → `dev`로 PR (README 갱신 + 대화 기록 포함) → 리뷰 1명 → 병합 → 개발 로그 자동 기록.
- PR 알림: Slack 채널의 "오늘 PR 스레드"에 답글로 옵니다 ([설정](docs/git-convention.md#slack-pr-알림-하루-스레드)).
- 사이트 두 개(작업물 모음 = GitHub Pages, 결과 웹페이지 = Vercel)의 주소와 구분: [배포](#배포) 절. Pages 규칙: [docs/git-convention.md](docs/git-convention.md#html-배포-github-pages).
- 자세한 규칙: [docs/git-convention.md](docs/git-convention.md)
- 개발 로그: [logs/dev_log.md](logs/dev_log.md) · 대화 기록: [logs/conversations/](logs/conversations/)
