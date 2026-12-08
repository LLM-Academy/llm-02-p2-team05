# 저장소 초기 구성: TREAGENT Git 규칙 가져오기

- 날짜: 2026-12-08
- 담당: [확인 필요]
- 도구: Claude Code (클라우드)
- 브랜치 / PR: `claude/loving-meitner-jl9sgh` / 미생성

## 요청
- TREAGENT에서 쓰던 Git 규칙을 그대로 가져와 쓰고 싶다.
- 바꿀 점: 대화 기록을 모두 남기고 싶다.
- 이슈를 꼭 만들어야 하는지 궁금하다.
- (두 번째 요청) 대화 기록은 A 방법(작업별 요약 md)으로. 폴더는 `docs/`, `src/` 형태로 바꾼다. 기능·성능이 바뀌면 README를 바로바로 고치고, 맨 앞 README는 지금 상태 그대로 보이게 한다. `main`으로는 9시, 12시, 18시에 올린다(시간은 조금 바꿔도 됨). 개발 로그도 남긴다.

- (세 번째 요청) `presentation`은 `docs/` 밖으로 뺀다. 개발 로그는 "PR 뒤 로그 남겨 줘"라고 따로 말하지 않아도 PR 때 바로 기록되게 한다.
- (네 번째 요청) TREAGENT 폴더 규칙 6가지(위치 고르는 순서, 2단계 깊이, 같은 성격 나누지 않기, 폐기 문서 보관, 이미지는 쓰는 곳 기준, `git mv`와 이동 PR 분리)는 꼭 넣는다. 폴더 구조는 실제 서비스들의 git 폴더 구성을 바탕으로 한다.

- (다섯 번째 요청) 지금 폴더 규칙이 좋다. 다만 로그는 문서가 아니므로 `docs/` 밖으로 뺀다.
- (여섯 번째 요청) `logs/`가 최상위에 있어야 하는지 물음. 모든 대분류 폴더에 README를 넣기로 함.
- (일곱 번째 요청) 목표는 모델 개발이 아니라 웹페이지 구현이고, 웹페이지에 AI 에이전트를 넣는 것. 이 기준으로 구조를 다시 봄.
- (여덟 번째 요청) `logs/`가 최상위에 있는 게 맞는지 다시 확인. 네 가지 안(최상위 유지, `docs/logs/`, 루트 `CHANGELOG.md` + `conversations/`, `records/`로 묶기) 중 **최상위 `logs/` 유지**를 고름.

## 결정
- 규칙 원본: TREAGENT의 `git-convention.md`, `CLAUDE.md` "저장소 작업"·"개발 로그", PR·이슈 템플릿, `git-task-commit` 스킬, `promote-dev-to-main.yml`.
- 장수 브랜치: `dev`, `main` 2개. 발표 자료는 브랜치 대신 최상위 `presentation/YYYYMMDD/` 폴더에 둠 (세 번째 요청).
- 자동 승격 시각: 09:07, 12:07, 18:07 KST + 18:37 백업. GitHub 스케줄이 정시에 몰려 늦거나 건너뛰는 것을 피하려고 7분으로 옮김 (TREAGENT 워크플로 주석의 같은 이유).
- 자동 승격의 html 빌드 점검과 Pages 배포 단계는 뺌 (이 저장소에는 아직 대상이 없음). 테스트가 생기면 점검 단계를 추가하기로 함.
- 대화 기록: 작업별 요약 md(A 방법)를 작업 PR에 함께 넣음. 원문 export(B)와 hook 자동 저장(C)은 키·개인 경로가 섞일 위험이 있어 고르지 않음.
- 로그 위치: 개발 로그와 대화 기록을 `docs/`에서 최상위 `logs/`로 옮김. 기준은 "계속 고쳐 최신으로 유지하는 문서는 `docs/`, 덧붙이기만 하는 기록은 `logs/`". 학습 실행 로그는 `logs/`에 두지 않기로 해서 이름이 겹치지 않게 함.
- `logs/`는 최상위에 둠. 이유: 문서와 성격이 다르고(고치지 않는 기록), 찾기 쉬우며, 자동 기록 스크립트 경로가 단순함. Keep a Changelog도 변경 기록을 찾기 쉬운 이름으로 두라고 하지만, 루트에 두라는 문장은 원문에서 확인하지 못함 (근거 부족). 고르지 않은 것: `docs/logs/`(사용자가 로그는 문서가 아니라고 함), `.github/` 아래(도구 폴더라 사람이 찾기 어려움).
- 대분류 README: 11개 대분류 모두에 README를 둠. 그래서 대분류는 README와 함께 미리 만들어 두고, 하위 폴더만 파일이 생길 때 만들도록 규칙을 바꿈. `data/`, `models/`는 `.gitignore`에 README 예외를 둠. `src/.gitkeep`은 `src/README.md`로 대체. (이후 웹 구조로 바꾸면서 대분류가 5개가 되었고, `data/`·`models/` 예외도 뺌.)
- 웹 + 에이전트 기준 재구성: ML용 폴더(`src/`, `tests/`, `scripts/`, `notebooks/`, `data/`, `models/`, `reports/`)를 빼고 `apps/web/`, `apps/server/`로 바꿈.
  - 근거: Turborepo 문서의 `apps/`(앱·서비스) / `packages/`(공용 코드) 구분, Next.js 문서의 `public/`(정적 파일) 규칙. 둘 다 원문 저장소에서 확인.
  - 에이전트는 서버 쪽 `src/agent/`에 두고, 프롬프트(`prompts/`)와 도구(`tools/`)를 나눔. LLM API 키를 브라우저 코드에 넣지 않기 위해서.
  - 커밋 영역을 `웹`, `서버`, `에이전트`로 바꿈.
  - 고르지 않은 것: 최상위에 `web/`, `server/`를 바로 두는 구조(TREAGENT의 `dev/app`, `dev/server`와 비슷). 근거 자료가 있는 `apps/` 쪽을 고름. `packages/`는 공용 코드가 생길 때 정함.
  - 아직 정하지 않은 것: 웹 프레임워크, 서버를 따로 둘지, 서버 언어, LLM 제공사.
- 앞의 ML 기준 근거(Python 패키징 src layout, Cookiecutter Data Science)는 이번 구조에서 쓰지 않아 출처에서 뺌.
- README: 맨 위 "현재 상태"(기능, 성능, 알려진 문제)를 기능·성능 변경 PR에서 바로 고침. 변경 이력은 개발 로그에 둠.
- 개발 로그: PR이 `dev`에 병합되면 GitHub Actions(`dev-log.yml`)가 PR 본문을 읽어 로그 두 파일에 덧붙이고 `dev`에 바로 커밋함.
  - 고르지 않은 것: 작업 PR 안에서 Claude가 로그를 쓰는 방법. 여러 PR이 같은 로그 파일을 고쳐 충돌이 나고, Claude를 안 쓰는 팀원 PR은 빠지기 때문.
  - 고르지 않은 것: TREAGENT처럼 요청할 때만 별도 PR로 갱신하는 방법. 사용자가 이 방식의 번거로움을 지적함.
- 폴더 구조: 근거를 원문으로 확인하고 정함.
  - Python 패키징 가이드의 src layout → `src/<패키지명>/` (import하는 코드를 따로 두어 개발 중인 사본이 실수로 import되는 것을 막음).
  - Cookiecutter Data Science v2 → `data/`(raw는 수정 금지, git에 안 올림), `models/`, `notebooks/`, `reports/figures/`, 비밀 값은 `.env`.
  - TREAGENT → 위치 고르는 순서, 2단계 깊이, 나누지 않기, `archive/`, 이미지 위치, `git mv`와 이동 PR 분리.
  - 고르지 않은 것: `configs/` 폴더. 근거 자료에서 확인하지 못해 필요할 때 `결정 필요`로 올리기로 함.
  - Cookiecutter의 노트북 이름 규칙(`1.0-jqp-...`)은 하이픈과 점을 써서 우리 파일명 규칙과 어긋나므로 `01_<이니셜>_<설명>.ipynb`로 바꿈.
- 이슈: TREAGENT와 같이 선택 사항. 자동 생성하지 않음. TREAGENT 이슈 템플릿에 남아 있던 "브랜치를 푸시하면 자동 생성" 문구는 현재 규칙과 어긋나서 고침.
- 커밋 타입에 `perf`, `test`를 추가함 (성능 변경을 README와 연결하기 위해).
- Slack 알림은 시크릿이 필요해 이번에는 넣지 않음 (`결정 필요`로 남김).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `README.md` | 현재 상태, 실행 방법, 폴더 구조, 협업 요약 |
| 추가 | `CLAUDE.md` | Claude 작업 규칙 (폴더, Git, README 즉시 갱신, 대화 기록, 개발 로그) |
| 추가 | `docs/git-convention.md` | TREAGENT 규칙을 2브랜치·하루 3번 승격으로 바꾼 협업 규칙 |
| 추가 | `logs/conversations/README.md` | 대화 기록 규칙과 형식 |
| 추가 | `logs/conversations/20261208_git_rules_setup.md` | 이 파일 |
| 추가 | `logs/dev_log.md`, `logs/dev_log_detail.md` | 개발 로그 (자동 기록 대상) |
| 추가 | `.github/workflows/dev-log.yml` | PR이 `dev`에 병합되면 개발 로그 자동 기록 |
| 추가 | `.github/scripts/update_dev_log.py` | PR 본문을 읽어 로그 두 파일에 덧붙이는 스크립트 |
| 추가 | `.github/workflows/promote-dev-to-main.yml` | `dev → main` 자동 승격 (09·12·18시) |
| 추가 | `.github/pull_request_template.md` | TREAGENT 템플릿 + README 갱신·대화 기록 칸 |
| 추가 | `.github/ISSUE_TEMPLATE/task.md` | TREAGENT 템플릿 수정본 |
| 추가 | `.claude/skills/git-task-commit/SKILL.md` | README·대화 기록 단계를 넣은 커밋 스킬 |
| 추가 | `.gitignore` | TREAGENT에서 가져와 TREAGENT 전용 줄을 빼고 웹 빌드 결과(`.next/`, `dist/` 등)와 파이썬 캐시 추가 |
| 추가 | `apps/`, `docs/`, `logs/`, `presentation/`, `archive/`의 `README.md` | 대분류 폴더 설명 (5개) |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 워크플로 YAML 문법 (두 파일) | `python3 -c "import yaml; yaml.safe_load(...)"` | 통과 |
| 로그 스크립트가 PR 정보를 두 파일에 바르게 덧붙임 | 가짜 PR 이벤트 json으로 로컬 실행 후 결과 확인, 시험 줄은 되돌림 | 통과 |
| 같은 PR을 두 번 기록하지 않음 | 같은 이벤트로 두 번 실행 | 통과 |
| 실제 PR 병합 때 Actions에서 동작 | `dev`가 생긴 뒤 첫 PR 병합으로 확인 | 미확인 |
| 템플릿에 TREAGENT 전용 경로가 남지 않음 | `grep`으로 `presentation`, `EXIF`, `Expo`, `archive` 등 검색 | 통과 |
| 자동 승격이 실제로 09·12·18시에 동작 | `main`에 올라간 뒤 Actions 실행 기록 확인 | 미확인 |

## 남은 일
- `main`, `dev` 브랜치 만들기 (저장소가 비어 있음).
- 저장소 관리자 설정: Actions가 PR을 만들고 승인하도록 허용, `dev` 삭제 금지, 보호 규칙. 보호 규칙을 걸면 GitHub Actions를 우회 대상에 넣어야 로그 자동 기록과 승격 뒤 합치기가 동작함.
- 프로젝트 한 줄 소개와 담당자 이름 채우기.
- `결정 필요`: 승인 인원, Slack 알림, 기본 브랜치.

## 출처
- Keep a Changelog 1.1.0 (`olivierlacan/keep-a-changelog`의 `source/en/1.1.0/index.html.haml`, "What should the changelog file be named?")
- Turborepo 문서 "Structuring a repository" (`vercel/turborepo`의 `apps/docs/content/docs/crafting-your-repository/structuring-a-repository.mdx`)
- Next.js 문서 "Project structure", "public Folder" (`vercel/next.js`의 `docs/01-app/`)
- `k-1026/TREAGENT`의 `git-convention.md`, `CLAUDE.md`, `.github/pull_request_template.md`, `.github/ISSUE_TEMPLATE/task.md`, `.github/workflows/promote-dev-to-main.yml`, `.claude/skills/git-task-commit/SKILL.md`, `dev/dev_log_v1.md` (2026-12-08 클론본)
