# CLI로 세 프로젝트 배포, 루트 requirements.txt 고침

- 날짜: 2026-12-17
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/ci-root-requirements` / PR 번호는 PR 화면 참고
- 이전 기록: [20261217_vercel_git_only_deploy.md](20261217_vercel_git_only_deploy.md)

## 요청
- Actions 배포를 지운 뒤(#476) Vercel 대시보드에서 다시 배포하려 했으나, Actions가 올린 배포는 prebuilt라 Redeploy가 잠겨 있고 Git 연결(Connect Git)도 지금은 안 됨.
- "세 개 다 배포" → CLI로 브랜드 웹·관리자 앱·안경원 웹을 운영에 배포. 이어서 "PR 올려 줘".

## 결정
- 이 컴퓨터의 Vercel CLI로 `origin/main`(`f774eae`)을 저장소 밖 임시 폴더로 꺼내 배포함 (작업 폴더의 미커밋 변경이 섞이지 않게).
  - 관리자·안경원: 앱 폴더만 따로 복사해 올림. `cd ../..` 빌드 명령은 앱 폴더만 올리면 실패하므로, 공용 파일 복사와 로그인 키 넣기를 먼저 하고 복사본의 `buildCommand`를 뺌.
  - 브랜드 웹: Vercel `4sight` 프로젝트의 Root Directory가 `apps/web`이라 루트 `vercel.json`의 빌드 명령이 실패 → 사용자 허락을 받아 Root Directory를 비움 (`docs/git-convention.md`의 설정과 같음).
- 브랜드 웹 빌드가 `PYTHON_REQUIREMENTS_PARSE_ERROR`로 실패: Vercel 파이썬 빌더가 루트 `requirements.txt`의 `-r apps/server/requirements.txt`를 읽지 못함 (uv 설치는 됐고, 그 뒤 파서가 실패). 이번 PR에서 루트 파일에 의존성을 직접 적고, 두 파일이 같은지 확인하는 테스트를 더함.
- 고르지 않은 것: 루트 파일을 없애고 `apps/server/requirements.txt`만 두기 — Vercel은 루트(프로젝트 루트)의 `requirements.txt`로 `api/index.py` 의존성을 설치하므로 필요함.
- Windows에서 `git archive`로 꺼내면 `core.autocrlf` 때문에 줄바꿈이 CRLF가 되어 `-r` 경로 끝에 `\r`이 붙음. 배포할 때는 `git -c core.autocrlf=false archive`로 꺼냄.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `requirements.txt` | `-r` 대신 의존성 직접 적기 |
| 추가 | `apps/server/tests/test_root_requirements.py` | 루트와 서버 의존성이 같은지 확인 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 세 프로젝트 운영 배포 | `vercel deploy --prod`, 주소 응답 | 통과 (브랜드 웹 `/`, `/health`, `/ai/status` 200, 관리자·안경원 200) |
| 의존성을 직접 적은 requirements로 Vercel 빌드 | 같은 내용으로 CLI 배포 | 통과 |
| 서버 테스트 | `apps/server`에서 `python -m pytest -q` | 통과 (537개) |

## 남은 일
- `/ai/status`의 `text_keys`가 배포 전 6, 배포 뒤 3 → Vercel `4sight` 운영 환경 변수의 Gemini 키 수 `[확인 필요]`.
- 세 프로젝트의 Git 연결(Connect Git)은 아직 안 됨. 연결 전까지는 `main`이 바뀌어도 자동 배포되지 않음 (CLI로 손으로 배포).
