# 웹 소개 페이지 추가와 배포 사이트 구분

- 날짜: 2026-12-08
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `feat/web-minimal-page` / #[확인 필요: PR 번호]

## 요청
- Vercel을 GitHub 조직에 연결하려 했더니 "조직 소유자 승인 대기" 안내가 나옴. 어떻게 하면 되는지.
- 승인을 기다리지 않고 Vercel CLI와 GitHub CLI로 진행하고 싶음.
- 디자인은 생각하지 말고, 우리가 만들려는 것을 적은 `index.html`을 만들어 달라.
- 작업물 모음은 GitHub(Pages)로, 프로젝트 결과 웹페이지는 Vercel로 나눈다. README를 그에 맞게 고쳐 달라.

## 결정
- Vercel은 GitHub App 연동 대신 **CLI로 배포**한다. 조직 소유자 승인이 필요 없기 때문.
  - 고르지 않은 것: 조직 승인 기다리기(언제 될지 모름), 개인 계정으로 fork해서 연결(저장소가 둘로 갈라짐).
  - GitHub Actions로 자동 배포할지는 `[결정 필요]`. 저장소 권한이 ADMIN이라 `gh secret set`으로 Secrets 등록은 가능함을 확인.
- 웹 프레임워크가 아직 정해지지 않아, **정적 `apps/web/index.html` 한 장**으로 배포 경로부터 확인한다.
  - 고르지 않은 것: 프레임워크부터 정하기(팀 결정 필요).
  - 내용은 서비스 기획 v1(`docs/plan/20261208_service_plan_v1.md`)을 따름. 이 문서는 아직 `dev`에 올라오지 않은 다른 작업의 미커밋 파일이라, 이 PR 시점에는 저장소에 없음 `[확인 필요: 기획 문서 PR]`. 서비스 이름은 정해지지 않아 "안경 공장 홍보물 에이전트"로 임시 표기. 팀원 이름·페르소나·통계 수치는 공개 페이지라 넣지 않음.
- 사이트 두 개를 README "배포" 절에 표로 정리: 작업물 모음 = GitHub Pages(`docs/`, `presentation/` html), 결과 웹페이지 = Vercel(`apps/web/`, Root Directory `apps/web`).
- 원래 작업 폴더에 다른 작업의 미커밋 변경이 있어 브랜치를 바꿀 수 없었음. 그 변경을 건드리지 않으려고 별도 worktree에서 최신 `origin/dev`로 브랜치를 만들어 작업함.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/web/index.html` | 서비스 소개 "준비 중" 정적 페이지 (디자인 없음) |
| 추가 | `logs/conversations/20261208_web_minimal_page.md` | 이 대화 기록 |
| 수정 | `README.md` | 현재 상태·되는 기능·실행 방법, "배포" 절 추가, 협업의 Pages 문구, 폴더 구조 |
| 수정 | `apps/README.md` | 하위 폴더 표의 `web/` 상태 |
| 수정 | `docs/git-convention.md` | "배포하지 않는 것"의 `apps/` 줄에 Vercel로 따로 배포한다고 추가 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| `index.html`이 열리고 한글이 깨지지 않음 | 브라우저 패널에서 파일 열기, 탭 제목 확인 | 통과 |
| Pages가 `apps/`를 배포하지 않음 | `.github/site/exclude.txt`, `docs/git-convention.md` 확인 | 통과 (문서 기준) |
| Pages 사이트 접속 | `https://llm-academy.github.io/llm-02-p2-team05/` 요청 | 404. `deploy-pages.yml`이 아직 `main`에 없음 (`git ls-tree origin/main`) |
| README 옛 Pages 문구 제거 | README에서 옛 문구 검색 | 통과 |
| Vercel 배포 | - | 미확인 (아직 안 함) |

## 남은 일
- Vercel CLI 설치(`npm i -g vercel`), `vercel login`(본인이 브라우저에서), `apps/web`에서 첫 배포. 주소를 README "배포" 표에 적기.
- 자동 승격으로 `deploy-pages.yml`이 `main`에 올라간 뒤 Pages 주소가 열리는지 확인하고 README의 `[확인 필요]` 지우기.
- `[결정 필요]` Vercel 자동 배포를 GitHub Actions로 할지, 웹 프레임워크, 서비스 이름.

## 출처
- `docs/plan/20261208_service_plan_v1.md` (서비스 소개 내용, 아직 `dev`에 없음)
- `.github/workflows/deploy-pages.yml`, `.github/workflows/promote-dev-to-main.yml`, `.github/site/exclude.txt`
- `docs/git-convention.md` "HTML 배포 (GitHub Pages)"
