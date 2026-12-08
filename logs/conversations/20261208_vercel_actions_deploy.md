# Vercel 자동 배포(Actions)와 PR 없는 자동 승격

- 날짜: 2026-12-08
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `chore/config-vercel-deploy` / #[확인 필요: PR 번호]
- 이전 기록: [20261208_web_minimal_page.md](20261208_web_minimal_page.md) (웹 소개 페이지, PR #12)

## 요청
- Vercel을 Git과 연결해서 쓰고 싶은데 안 됨. 웹 대시보드에서 프로젝트를 만들었더니 404.
- 조직 승인을 기다리는 동안 GitHub Actions로 자동 배포하고 싶음.
- 지금 무엇을 어디서 봐야 하는지 전부 알려 달라.
- 자동 승격이 PR을 만들 수 없으니, PR 없이 바로 `main`에 올리도록 바꿔 달라.

## 결정
- **Vercel 배포는 GitHub Actions + Vercel CLI**로 한다 (`deploy-vercel.yml`). Vercel 문서 "Deploying from CLI"의 `vercel pull` → `vercel build` → `vercel deploy --prebuilt` 순서를 따름.
  - `dev`로 가는 PR에서 `apps/web/`이 바뀌면 미리보기 배포, PR에 주소 댓글(같은 댓글을 고쳐 씀). `main`이면 운영 배포.
  - 고르지 않은 것: Vercel Git 연동(조직 소유자 승인 필요, 아직 안 남), 내 PC에서 CLI 수동 배포(매번 손으로 해야 함).
  - 토큰이 필요함. Actions는 브라우저 로그인을 할 수 없기 때문. 토큰은 팀 범위·만료일을 정해 본인이 만들고 `gh secret set`으로 등록 (Claude는 토큰을 다루지 않음).
- **자동 승격을 PR 없이 fast-forward push로** 바꾼다.
  - 이유: 승격이 오늘 두 번 실패함. 로그: "GitHub Actions is not permitted to create or approve pull requests". 저장소 Settings > Actions의 해당 체크박스와 "Read and write permissions"가 회색으로 잠겨 있음 → 조직 정책 (API: `default_workflow_permissions: read`, `can_approve_pull_request_reviews: false`).
  - 가능 여부 확인: `main`에 보호 규칙·ruleset 없음, `main`이 `dev`의 조상이라 fast-forward 가능(70커밋 차이), 워크플로에 `contents: write`를 적으면 쓰기 가능(개발 로그 자동 기록이 같은 방식으로 동작 중).
  - 잃는 것: 승격 PR 기록과 Slack 알림. 대신 Actions 요약에 커밋 목록을 남김. 원래 승격 PR도 봇이 만들고 봇이 병합해 사람 검토는 없었음.
  - 병합 커밋이 없어지므로 "main을 dev에 합치기" 단계를 지움.
  - 고르지 않은 것: 조직 소유자에게 PR 허용을 부탁하고 기다리기(언제 될지 모름), 별도 토큰(PAT)으로 PR 만들기(토큰이 또 하나 늘어남), 매번 사람이 `dev → main` PR 만들기.
- 두 작업이 같은 파일(`promote-dev-to-main.yml`)을 고쳐서 한 브랜치·한 PR로 묶음 (둘 다 배포 자동화).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `.github/workflows/deploy-vercel.yml` | Vercel 미리보기·운영 배포 |
| 추가 | `logs/conversations/20261208_vercel_actions_deploy.md` | 이 대화 기록 |
| 수정 | `.github/workflows/promote-dev-to-main.yml` | PR 대신 fast-forward push, "main을 dev에 합치기" 삭제, 승격 뒤 Vercel 운영 배포 실행, `pull-requests: write` 삭제 |
| 수정 | `docs/git-convention.md` | "`dev` → `main` 올리기" 순서·이유·실패 시 할 일, 병합 방식 줄, "웹 배포 (Vercel)" 절 추가 |
| 수정 | `README.md` | "볼 수 있는 곳" 표의 Vercel 줄, Vercel 배포 방식 한 줄 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 워크플로 YAML 문법 | Python `yaml.safe_load`로 두 파일 읽기 | 통과 |
| `gh pr comment --edit-last --create-if-none` 옵션 | 로컬 `gh` 2.103 도움말 | 통과 (러너 버전은 미확인) |
| 옛 표현(`gh pr create`, PR 허용 안내) 남음 여부 | `git grep` | 통과 |
| 다른 원격 브랜치가 워크플로를 고치는지 | 원격 브랜치별 `git diff` | 통과 (없음) |
| Vercel 미리보기·운영 배포 | - | 미확인 (Secrets 미등록) |
| PR 없는 자동 승격 | - | 미확인 (`main`에 올라간 뒤 확인) |

## 남은 일
- Vercel 토큰을 만들고 Secrets 3개(`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`) 등록. Project ID는 웹에서 만든 프로젝트의 것 (Root Directory `apps/web`로 바꿔 둠).
- 첫 `dev → main`은 사람이 PR로 올림. 올라갈 커밋에 `.github/workflows/` 변경이 있어 봇 push가 거절될 수 있음 `[확인 필요]`. 올리면 Pages가 처음 배포됨 → 주소 확인 후 README의 `[확인 필요]` 지우기.
- 조직 소유자에게 부탁: Vercel GitHub App 설치 승인, Actions PR 허용. 승인되면 Vercel Git 연동으로 바꾸고 `deploy-vercel.yml`을 지움 (배포가 두 번 되지 않게).
- 끝난 작업 폴더(`feat/web-minimal-page` worktree) 정리.

## 출처
- Vercel 문서 "Deploying from CLI" (`https://vercel.com/docs/cli/deploying-from-cli`), "Vercel for GitHub" (`https://vercel.com/docs/git/vercel-for-github`). Vercel 커넥터의 문서 검색으로 확인.
- 자동 승격 실패 로그: GitHub Actions 실행 48011547187 (2026-12-08)
- `gh api repos/LLM-Academy/llm-02-p2-team05/actions/permissions/workflow`, `.../branches/main/protection`, `.../rulesets` (2026-12-08)
