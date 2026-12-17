# Vercel 배포를 Git 연동만으로 (Actions 배포 제거)

- 날짜: 2026-12-17
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/ci-vercel-git-only` / PR 번호는 PR 화면 참고

## 요청
- 안경원 웹 배포 워크플로가 `The pattern "api/index.py" defined in functions doesn't match any Serverless Functions` 오류로 계속 실패함.
- "연동하는 거 다 지우고 그냥 Vercel 웹에서 하도록 다 빼 버릴래."

## 결정
- GitHub Actions에서 Vercel CLI로 배포하던 것을 모두 지우고, 각 Vercel 프로젝트의 Git 연동(`main` push → 운영 빌드)만 쓰기로 함.
  - `deploy-optical.yml`, `deploy-server.yml` 삭제. `deploy-admin.yml`은 테스트만 남김.
  - `promote-dev-to-main.yml`이 승격 뒤 배포 워크플로를 부르던 단계 삭제 (Vercel GitHub 앱은 봇 push도 받음).
- Actions에서 하던 빌드 전 준비(로그인 공개 키 넣기, 공용 파일 복사, 착샷 모델 사진 복사)는 각 앱의 `vercel.json` `buildCommand`로 옮김. Root Directory를 앱 폴더로 두므로 `cd ../..`로 저장소 루트의 스크립트를 부름.
- 안경원 프로젝트는 Root Directory를 `apps/optical`로 둬야 함. 비워 두면 루트 `vercel.json`(브랜드 웹의 `functions: api/index.py`)을 읽어 같은 오류가 남.
- 고르지 않은 것: 복사본 폴더에서 CLI로 배포하는 방식(#475)을 계속 고치기 — 같은 오류가 반복되어 사용자가 원하지 않음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 삭제 | `.github/workflows/deploy-optical.yml` | Actions 안경원 배포 |
| 삭제 | `.github/workflows/deploy-server.yml` | Actions AI 서버 배포 |
| 수정 | `.github/workflows/deploy-admin.yml` | 배포 단계 제거, 테스트만 |
| 수정 | `.github/workflows/promote-dev-to-main.yml` | 배포 워크플로 호출 제거 |
| 수정 | `apps/optical/vercel.json`, `apps/admin/vercel.json`, `apps/server/vercel.json` | `buildCommand` 추가 (안경원은 `outputDirectory: "."`) |
| 수정 | `.github/scripts/set_login_key.py` | 설명 문구 |
| 수정 | `README.md`, `docs/git-convention.md`, `apps/optical/README.md`, `apps/admin/README.md` | 배포 설명 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 안경원·관리자 빌드 명령이 앱 폴더에서 돈다 | 로컬에서 각 앱 폴더에서 같은 명령 실행 | 통과 |
| 바꾼 워크플로 YAML 문법 | `yaml.safe_load` | 통과 |
| Vercel에서 실제 빌드 | Vercel Git 연동 배포 | 미확인 |
| FastAPI 프로젝트(관리자·AI 서버)에서 `vercel.json` buildCommand 실행 | Vercel 문서: FastAPI도 Build Command 지원 | `[확인 필요]` |

## 남은 일
- Vercel 웹에서(사람): 안경원 프로젝트 Root Directory `apps/optical`, "Include files outside the root directory" 켬, 환경 변수 `SUPABASE_PUBLISHABLE_KEY`(Production), Git 연결·Production Branch `main` 확인. 관리자 프로젝트는 Root Directory `apps/admin`.
- 안 쓰게 된 GitHub Secrets(`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_OPTICAL_PROJECT_ID`, `VERCEL_ADMIN_PROJECT_ID`, `VERCEL_SERVER_PROJECT_ID`) 지울지 `결정 필요`.

## 출처
- Vercel 문서 FastAPI "Build Command": https://vercel.com/docs/frameworks/backend/fastapi
- Vercel 문서 vercel.json `buildCommand`: https://vercel.com/docs/project-configuration/vercel-json
