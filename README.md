# 안경 공장 홍보물 에이전트

> 제품 사진과 공장 이야기만 넣으면, 온라인과 해외 박람회에서 쓸 홍보물 한 세트를 만들어 줍니다.

LLM Academy 2기 프로젝트 2 · 5팀

대구의 작은 안경테 공장이 바이어에게 보낼 홍보물(상세페이지, 영문 책자, 인스타 게시글, 착용 사진)을 에이전트와 함께 만드는 웹페이지입니다.
대상, 결과물, 이용 흐름은 [서비스 기획 v1](docs/plan/20261208_service_plan_v1.md)을 봅니다.

| 🌐 우리 웹페이지 | 📂 작업물 모음 (기획·조사·발표) |
| --- | --- |
| `준비 중` (Vercel 배포 전) | [llm-academy.github.io/llm-02-p2-team05](https://llm-academy.github.io/llm-02-p2-team05/) |

![지금의 웹페이지: 소개 페이지 한 장 (준비 중)](docs/images/readme_hero.png)

<sub>지금의 웹페이지 (`apps/web/index.html`). 아직 소개 글 한 장이고, 서비스 화면이 생기면 이 그림을 바꿉니다.</sub>

---

## 지금 개발 중인 것

<!--
이 절은 언제나 dev 브랜치의 지금 모습과 같아야 합니다.
기능·성능·실행 방법·폴더 구조가 바뀌면 같은 PR에서 바로 고칩니다 (docs/git-convention.md "README 갱신 규칙").
성능 수치는 측정 조건(데이터, 설정, 날짜, 커밋)을 함께 적고, 직접 측정하지 않은 수치는 [미확인]으로 씁니다.
-->

**지금: 1~2일차, 범위와 소재 카드 정하기** (마지막 갱신 2026-12-08)

할 일, 담당, 진행 상태는 [이슈](https://github.com/LLM-Academy/llm-02-p2-team05/issues)에서 봅니다. 정하지 않은 것(범위, 기술 스택, 착용 사진 담당, 발표일)도 이슈에 있습니다.

### 성능

| 지표 | 값 | 측정 조건 (기기·모델·날짜·커밋) |
| --- | --- | --- |
| 상세페이지 1개 생성 시간 | - | 아직 없음 |
| 업체 평가 ("이걸로 팔 수 있겠다", 5점) | - | 아직 없음 |

---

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
├── presentation/YYYYMMDD/ 발표 자료
├── archive/              폐기·보류한 문서
├── .github/              PR·이슈 템플릿, 자동 승격, 로그 자동 기록
└── .claude/skills/       Claude 스킬 (git-task-commit)
```

- 모든 대분류 폴더에 `README.md`가 있습니다. 넣는 것과 규칙은 그 README를 봅니다.

## 볼 수 있는 곳

| 사이트 | 무엇이 있나 | 언제 바뀌나 | 주소 |
| --- | --- | --- | --- |
| **우리 웹페이지** (Vercel) | 실제 서비스 화면 (`apps/web/`) | `main`에 들어가면 자동 (`dev`로 가는 PR에는 미리보기 주소가 댓글로 달림) | 준비 중 (첫 배포 전) |
| **작업물 모음** (GitHub Pages) | 기획·조사 문서와 발표 자료 HTML. 첫 화면에 목차가 자동으로 생김 | `main`에 들어가면 자동 (`dev → main`은 하루 3번) | [바로가기](https://llm-academy.github.io/llm-02-p2-team05/) `[확인 필요: 첫 배포 전]` |

- 작업물 모음에는 `apps/`와 `backup/` 폴더가 올라가지 않습니다. 서비스 화면은 Vercel에만 올라갑니다.
- Vercel 배포는 GitHub Actions에서 Vercel CLI로 합니다 (`.github/workflows/deploy-vercel.yml`). 조직 소유자 승인이 필요한 Vercel GitHub 연동은 쓰지 않습니다. 자세한 규칙: [docs/git-convention.md "웹 배포 (Vercel)"](docs/git-convention.md#웹-배포-vercel)
- 문서 목록과 미리보기: [docs/README.md](docs/README.md#주요-문서)

## 실행 방법

- 웹: `apps/web/index.html`을 브라우저로 엽니다. 지금은 설치할 것이 없습니다.
- 상세페이지 틀 v0: `apps/web/templates/detail_page.html`을 브라우저로 엽니다 (시연용 지어낸 데이터). 주소 끝에 `?view=maker`를 붙이면 한국어 대조문과 규칙 점검 결과가 보입니다. 설명: [apps/web/templates/README.md](apps/web/templates/README.md)
- 에이전트 코드가 들어오면 설치·실행 명령과 환경 변수(`.env.example`)를 여기에 적습니다.

## 협업 규칙

- 브랜치: 최신 `dev`에서 작업 브랜치 → `dev`로 PR (README 갱신 + 대화 기록 포함) → 리뷰 1명 → 병합. `dev → main`은 하루 3번(09·12·18시 무렵, 한국 시간) 자동입니다.
- PR 알림: Slack 채널의 "오늘 PR 스레드" ([설정](docs/git-convention.md#slack-pr-알림-하루-스레드))
- 자세한 규칙: [CLAUDE.md](CLAUDE.md), [docs/git-convention.md](docs/git-convention.md)
- 개발 로그: [logs/dev_log.md](logs/dev_log.md) · 대화 기록: [logs/conversations/](logs/conversations/)
