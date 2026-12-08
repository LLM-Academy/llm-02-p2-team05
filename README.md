# llm-02-p2-team05

> AI 에이전트가 들어간 웹페이지. 한 줄 소개: [확인 필요]

## 현재 상태

<!--
이 절은 언제나 dev 브랜치의 지금 모습과 같아야 합니다.
기능·성능·실행 방법·폴더 구조가 바뀌면 같은 PR에서 바로 고칩니다 (docs/git-convention.md "README 갱신 규칙").
성능 수치는 측정 조건(데이터, 설정, 날짜, 커밋)을 함께 적고, 직접 측정하지 않은 수치는 [미확인]으로 씁니다.
-->

- 마지막 갱신: 2026-12-08 (저장소 초기 구성)
- 단계: 준비 중. 아직 코드(`apps/`)가 없습니다.

### 되는 기능

| 기능 | 상태 | 위치 | 비고 |
| --- | --- | --- | --- |
| - | - | - | 아직 없음 |

### 성능

<!-- 예: 첫 화면 로딩 시간, 에이전트 첫 응답까지 걸린 시간, 에이전트 응답 성공률, 질문 1회당 LLM 비용 -->

| 지표 | 값 | 측정 조건 (기기·네트워크 · 모델 · 날짜 · 커밋) |
| --- | --- | --- |
| - | - | 아직 없음 |

### 알려진 문제·한계

- 없음

## 실행 방법

- 아직 없음. `apps/`에 코드가 들어오면 설치·실행 명령과 필요한 환경 변수(`.env.example`)를 여기에 적습니다.

## 폴더 구조

```
.
├── README.md             현재 상태 (기능·성능이 바뀌면 바로 갱신)
├── CLAUDE.md             작업 규칙 (폴더 구조 기준 포함)
├── apps/
│   ├── web/              웹페이지 (화면, 에이전트 대화 화면)   [결정 필요]
│   └── server/           API 서버, AI 에이전트 (prompts, tools) [결정 필요]
├── docs/                 고쳐 쓰는 문서 (git 규칙, 기획, 조사, 에이전트 설계)
├── logs/
│   ├── dev_log.md           개발 로그, 날짜별 (PR 병합 때 자동 기록)
│   ├── dev_log_detail.md    개발 로그, PR별 (자동 기록)
│   └── conversations/       작업별 대화 기록
├── presentation/YYYYMMDD/ 발표 자료 (최종본만 앞에, 만드는 과정은 backup/)
├── archive/              폐기·보류한 문서
├── .github/              PR·이슈 템플릿, 자동 승격, 로그 자동 기록, Slack PR 알림, HTML 배포
└── .claude/skills/       Claude 스킬 (git-task-commit)
```

- 모든 대분류 폴더에 `README.md`가 있습니다. 폴더마다 넣는 것과 규칙은 그 README를 봅니다.
- 하위 폴더(`apps/web/`, `docs/plan/` 등)는 파일이 생길 때 만듭니다.
- 위치 고르는 순서, 깊이(2단계), 폐기, 이미지, 이동 규칙: [CLAUDE.md "폴더 구조 기준"](CLAUDE.md#폴더-구조-기준)

## 협업

- 브랜치: `dev`(개발) → `main`(최종). `dev → main`은 하루 3번(09·12·18시 무렵, 한국 시간) 자동으로 올라갑니다.
- 작업 순서: 최신 `dev`에서 작업 브랜치 → 커밋 → `dev`로 PR (README 갱신 + 대화 기록 포함) → 리뷰 1명 → 병합 → 개발 로그 자동 기록.
- PR 알림: Slack 채널의 "오늘 PR 스레드"에 답글로 옵니다 ([설정](docs/git-convention.md#slack-pr-알림-하루-스레드)).
- HTML 자료 사이트: `main`의 html(발표 최종본, 문서)을 GitHub Pages로 배포합니다. `backup/`은 넣지 않습니다. 주소는 Pages를 켠 뒤 `https://llm-academy.github.io/llm-02-p2-team05/` [확인 필요: 아직 Pages를 켜지 않음] ([배포 규칙](docs/git-convention.md#html-배포-github-pages)).
- 자세한 규칙: [docs/git-convention.md](docs/git-convention.md)
- 개발 로그: [logs/dev_log.md](logs/dev_log.md) · 대화 기록: [logs/conversations/](logs/conversations/)
