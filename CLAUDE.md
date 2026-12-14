# CLAUDE.md — 작업 규칙

Claude Code가 이 저장소에서 작업할 때 따르는 규칙입니다.

## 기본 원칙

- 답변과 문서는 한국어로 씁니다.
- 확인하지 않은 정보는 사실처럼 쓰지 않습니다. `[미검증]`, `[확인 필요]`로 표시합니다.
- 출처는 실제로 확인한 주소나 파일 위치만 씁니다.
- 수치는 출처(또는 측정 조건)와 함께 적습니다.

## 폴더 구조 기준

이 저장소의 목표는 **AI 에이전트가 들어간 웹페이지**입니다. 근거: Turborepo의 `apps/`·`packages/` 구분, Next.js의 `public/` 폴더 규칙, TREAGENT의 폴더 운영 규칙 (맨 아래 "출처").

| 폴더 | 넣는 것 |
| --- | --- |
| `apps/web/` | 브랜드(공장)용 웹페이지 (화면, 에이전트 대화 화면). 정적 파일은 `public/` |
| `apps/optical/` | 안경원용 웹페이지. `apps/web/`과 다른 Vercel 프로젝트로 배포 |
| `apps/admin/` | 개발자용 관리자 앱 (AI 기록, 데이터 관리, 테스트 실행). 브랜드 웹과 같은 Vercel 프로젝트의 `/admin`으로 배포. Supabase 비밀 키를 읽는 코드는 여기에만 |
| `apps/server/` | API 서버와 AI 에이전트 (`src/agent/prompts/`, `src/agent/tools/`). 웹 프레임워크 하나로 처리하면 만들지 않음 |
| `docs/` | 고쳐 쓰는 문서: `plan/`(기획·명세), `research/`(조사), `agent/`(에이전트 설계), `git-convention.md` |
| `logs/` | 덧붙이기만 하는 기록: `dev_log.md`·`dev_log_detail.md`(개발 로그, 자동), `conversations/`(대화 기록) |
| `presentation/YYYYMMDD/` | 발표 자료 (html 원본, 내보낸 pptx, 대본, 발표 전용 이미지 `assets/`). 만드는 과정은 `backup/`, 최종본만 날짜 폴더 바로 아래. `presentation` 브랜치에 먼저 올리고 `dev`에도 같은 파일을 둠 |
| `archive/` | 폐기·보류한 문서 |
| `.github/`, `.claude/` | 템플릿, 자동화, 스킬 |

- 아직 정하지 않은 것: 웹 프레임워크, 서버를 따로 둘지, 서버 언어. 정해지면 `apps/README.md`와 이 표를 고칩니다. `[결정 필요]`
- 두 앱이 같이 쓰는 코드가 생기면 `packages/`를 새 대분류로 만들지 팀이 정합니다.

### 위치 고르는 순서

1. 하는 일에 맞는 **대분류**(위 표의 최상위 폴더)를 고릅니다.
2. 그 안에 **이미 있는 하위 폴더**가 맞으면 그곳에 둡니다.
3. 맞는 곳이 **없을 때만** 새 하위 폴더를 만듭니다. 하위 폴더는 미리 만들지 않고, 실제 파일이 들어올 때 만듭니다.
- 새 **대분류**(최상위 폴더)는 임의로 만들지 않습니다. `결정 필요`로 올려 팀이 정한 뒤 이 표와 루트 `README.md`에 함께 반영합니다.

### 대분류 README

- 모든 대분류 폴더에는 `README.md`가 있습니다. 대분류는 README와 함께 미리 만들어 둡니다.
- 폴더 README에는 넣는 것, 넣지 않는 것, 하위 폴더 표, 그 폴더의 이름 규칙을 적습니다.
- 하위 폴더를 새로 만들거나 없애면 같은 PR에서 그 대분류 README의 하위 폴더 표를 고칩니다.
- `presentation/`과 `archive/`의 README에는 목록 표(발표 목록, 보관 목록)가 있습니다. 파일을 넣을 때 같은 PR에서 한 줄 추가합니다.
- 예외: `.github/`, `.claude/`는 도구가 정한 폴더라 README를 두지 않습니다.

### 깊이

- 하위 폴더는 **2단계까지**가 기본입니다 (예: `docs/research/<주제>/`, `presentation/20261215/assets/`). 더 깊어지면 구조를 먼저 확인받습니다.
- 예외: `apps/<앱>/` 안은 프레임워크가 정한 구조를 따릅니다. 테스트는 각 앱의 `tests/`에 둡니다.

### 나누지 않기

- 같은 성격의 자료를 여러 폴더에 나누지 않습니다. 예: 조사 자료는 모두 `docs/research/`, 시스템 프롬프트는 모두 `apps/server/src/agent/prompts/`, 작업 기록은 모두 `logs/`.
- `docs/`와 `logs/`의 구분: 내용을 계속 고쳐 최신으로 유지하는 것은 `docs/`, 한 번 쓰면 덧붙이기만 하는 기록은 `logs/`.
- 서버·브라우저가 실행 중에 남기는 로그(`*.log`, 에이전트 호출 기록 등)는 `logs/`에 두지 않고 git에 올리지 않습니다. 사용자 대화 내용이 섞일 수 있기 때문입니다.
- 같은 내용의 다른 형식(md와 html, pptx와 pdf)은 같은 폴더에 둡니다.

### 폐기·보류

- 폐기·보류한 문서는 지우지 않고 `archive/`로 옮깁니다 (`git mv`). 원래 위치를 알 수 있게 `archive/` 아래에 원래 대분류 이름을 붙입니다 (예: `archive/docs_plan/`).
- 원래 문서를 대체한 문서가 있으면, 옮긴 문서 맨 위에 대체 문서 위치를 적습니다.
- 코드는 `archive/`로 옮기지 않고 그냥 지웁니다 (git 이력에 남음).

### 이미지

- 이미지는 **쓰는 곳 기준**으로 둡니다.
  - 웹페이지에 나오는 이미지·아이콘: 그 앱의 `assets/` (예: `apps/web/assets/logo_eyeon.png`, 브라우저가 자동으로 찾는 `favicon.ico`만 앱 폴더 바로 아래). `apps/web/public/` 폴더는 만들지 않습니다. 지금 Vercel 설정은 `public/`이 있으면 그 폴더만 배포해서 첫 화면이 404가 됩니다 (2026-12-09 확인). 웹 프레임워크를 정하면 그 규칙에 맞춰 다시 정합니다.
  - 문서에만 쓰는 그림 (화면 캡처, 구조도): 그 문서 옆 `images/` (예: `docs/plan/images/`)
  - 발표에만 쓰는 그림: 발표일 폴더의 `assets/` (예: `presentation/20261215/assets/`)
- 같은 이미지를 여러 곳에 복사하지 않고, 상대경로로 참조합니다.
- 사진의 위치 정보(EXIF)는 올리기 전에 지웁니다.

### 이동·이름 변경

- 파일 이동은 `git mv`로 해서 이력을 유지합니다. 커밋 타입은 `rename`입니다.
- 이동 전에 `원래 경로 → 새 경로 → 함께 고칠 인용 위치` 목록을 보여 주고 확인받습니다.
- **이동 PR에는 내용 수정을 섞지 않습니다.** 이동과 내용 수정은 PR을 나눕니다.
  - 예외: 발표 최종본을 `backup/`에서 날짜 폴더로 올릴 때는 이동과 이미지 경로 수정(`../assets/` → `assets/`)을 한 PR에 넣고 커밋만 나눕니다 (`presentation/README.md`).

### 발표 자료와 배포

- 발표 자료는 **HTML로 만듭니다** (PowerPoint로 직접 만들지 않음). 슬라이드는 `<section class="slide">`, 16:9(1280×720). PPT가 필요하면 최종본에서 `python .github/scripts/html_to_pptx.py <html>`로 내보내 같은 폴더에 둡니다.
- 발표 자료는 처음부터 `presentation/YYYYMMDD/backup/`에서 만들고, 발표할 버전만 `git mv`로 날짜 폴더 바로 아래로 올립니다. 이전 최종본은 `backup/`으로 내립니다.
- 발표 자료는 `presentation` 브랜치에서 작업 브랜치를 따고 `presentation`으로 PR합니다. 병합되면 Pages "발표 자료" 탭에 바로 나옵니다. 그다음 같은 파일을 `dev`에도 PR로 넣어 두 브랜치의 `presentation/`을 같게 맞춥니다.
- `dev`에 들어간 html과 `docs/`의 md는 `.github/workflows/deploy-pages.yml`이 GitHub Pages에 배포합니다 (배포 기준은 `dev`). `backup/` 폴더(어느 위치든)와 `apps/`는 배포하지 않습니다. 그 밖에 뺄 것은 `.github/site/exclude.txt`에 적습니다. 사이트 첫 화면의 결과물/작업 과정 토글은 `.github/site/results.txt`로 나누고, 이 목록은 하루 끝(18:07 승격 전)에 한 번 정리합니다.
- 저장소가 공개라 `backup/`도 GitHub에서는 보입니다. 밖에 보이면 안 되는 자료는 올리지 않습니다.
- 이동한 뒤 저장소의 md·html·py에서 옛 경로를 검색해 함께 고치고, 상대 링크가 깨지지 않았는지 확인해 보고합니다.
- 다른 브랜치가 같은 폴더를 바꾸고 있는지(`git branch -r`) 확인한 뒤 옮깁니다.

### 파일명

- 영문 소문자, 숫자, `_`만 씁니다. 공백, 한글, 대문자, 하이픈은 쓰지 않습니다.
- `final`, `최종`, `new` 같은 말은 쓰지 않습니다. 버전이 있는 문서는 `_v1`, `_v2`를 붙이고, 새 버전은 새 파일로 만듭니다.
- 날짜가 붙는 파일은 `YYYYMMDD_<주제>` 형식입니다 (대화 기록, 발표 파일).
- 예외: `README.md`, `CLAUDE.md`, `SKILL.md`, `git-convention.md`, 그리고 `apps/` 안의 코드 파일. 코드 파일 이름은 그 언어·프레임워크 관례를 따릅니다 (예: React 컴포넌트 `ChatPanel.tsx`, 설정 파일 `package.json`).

## 저장소 작업

- Git 규칙은 [docs/git-convention.md](docs/git-convention.md)를 따릅니다 (장수 브랜치 3개: `dev`, `main`, `presentation`).
- 새 작업은 파일을 고치기 전에 반드시 최신 `dev`(발표 자료는 최신 `presentation`)에서 `<타입>/<영역>-<설명>` 브랜치를 만듭니다. 작업 하나 = 브랜치 하나 = PR 하나.
- 커밋 제목은 `<타입>/<영역>: <내용>` 형식입니다 (예: `feat/웹: 에이전트 대화 화면 추가`).
- 커밋과 푸시는 사용자가 요청했을 때만 합니다.
- 커밋·PR·병합 요청을 받으면 `.claude/skills/git-task-commit/SKILL.md` 순서를 따릅니다.
- `main`, `dev`, `presentation`에 직접 푸시하지 않습니다. 세 브랜치는 저장소 규칙으로 삭제·강제 푸시가 막혀 있습니다. 병합은 팀원 1명 승인 후 사람이 합니다.
- `dev → main`은 `.github/workflows/promote-dev-to-main.yml`이 하루 3번(09:07, 12:07, 18:07 KST) 자동으로 합니다. 멈출 때는 저장소 변수 `AUTO_PROMOTE`를 `false`로 둡니다.
- PR을 열거나 병합·닫으면 `.github/workflows/pr-slack-notify.yml`이 Slack 채널의 "오늘 PR 스레드"에 답글로 알립니다. 설정과 끄는 방법은 `docs/git-convention.md` "Slack PR 알림".
- 이슈는 자동으로 만들지 않습니다. 사용자가 요청할 때만 만듭니다.
- 기존 미커밋 변경을 임의로 덮어쓰거나 삭제하지 않습니다. 파일 삭제는 목록을 먼저 보여 주고 확인받습니다.

## README 즉시 갱신

- `README.md`의 "현재 상태"는 언제나 `dev`의 지금 모습과 같아야 합니다.
- 기능, 성능 수치, 실행 방법, 폴더 구조를 바꾸는 작업이면 같은 커밋(또는 같은 PR)에서 README를 함께 고칩니다. 사용자가 따로 요청하지 않아도 합니다.
- 성능 수치는 측정 조건(데이터, 설정, 날짜, 커밋)을 함께 적습니다. 직접 측정하지 않은 수치는 `[미확인]`으로 씁니다.

## 대화 기록

- 작업을 커밋하기 전에 `logs/conversations/YYYYMMDD_<주제>.md`에 이번 대화를 요약해 같은 PR에 넣습니다. 형식은 [logs/conversations/README.md](logs/conversations/README.md)를 따릅니다.
- 요청, 결정(고르지 않은 대안 포함), 바꾼 파일, 검증 결과, 남은 일을 적습니다.
- 키·토큰·개인정보·개인 PC 경로는 적지 않습니다.

## 개발 로그 (자동)

- 작업 PR이 `dev`에 병합되면 `.github/workflows/dev-log.yml`이 `logs/dev_log.md`(날짜별)와 `logs/dev_log_detail.md`(PR별)에 바로 기록합니다. "로그 남겨 줘"라고 따로 할 필요가 없습니다.
- 로그 파일은 손으로 고치지 않습니다. 작업 PR에도 넣지 않습니다.
- 자동 기록은 PR 본문의 `## 변경 내용`, `## 대화 기록`, `## 수용 기준 검증` 절을 읽습니다. PR 템플릿의 이 제목들을 바꾸지 않고 채웁니다.

## 개인정보

- 실제 사용자 데이터, 키, 토큰, 개인 메모는 저장소에 올리지 않습니다. 비밀 값은 `.env`에 두고 `.env.example`만 올립니다.
- LLM API 키는 서버 쪽 환경 변수에만 둡니다. 브라우저로 내려가는 웹 코드(`apps/web/`, `apps/optical/`)에 키를 넣지 않습니다.
- 에이전트와 나눈 실제 사용자 대화는 저장소에 올리지 않습니다. 예시가 필요하면 지어낸 대화로 씁니다.

## 출처

- Turborepo 문서 "Structuring a repository": `https://turborepo.com/docs/crafting-your-repository/structuring-a-repository` (원문 `vercel/turborepo`의 `apps/docs/content/docs/crafting-your-repository/structuring-a-repository.mdx`, 2026-12-08 확인). "We recommend starting with splitting your packages into `apps/` for applications and services and `packages/` for everything else, like libraries and tooling."
- Next.js 문서 "Project structure", "public Folder" (원문 `vercel/next.js`의 `docs/01-app/01-getting-started/02-project-structure.mdx`, `docs/01-app/03-api-reference/03-file-conventions/public-folder.mdx`, 2026-12-08 확인). 최상위 `public`은 "Static assets to be served".
- TREAGENT `CLAUDE.md`의 "폴더 구조 기준", "이동·이름 변경 작업 기준" (`k-1026/TREAGENT`, 2026-12-08 클론본).
