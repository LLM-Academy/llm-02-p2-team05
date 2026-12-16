# 웹 배포를 Vercel Git 연동으로 (main만, 대시보드 Redeploy 가능)

- 날짜: 2026-12-17
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `chore/web-git-deploy-main-only` / PR 본문 참고

## 요청
- 환경 변수를 고친 뒤 Vercel 대시보드에서 직접 Redeploy할 수 있게 한다.
- git에서는 `main`이 바뀔 때만 배포되게 한다.

## 결정
- 지금 방식(GitHub Actions에서 서버를 `apps/web/api/`로 복사 → `vercel build` → `--prebuilt` 배포)은 대시보드 Redeploy가 막힘. 그래서 Vercel이 저장소를 받아 직접 빌드하는 Git 연동으로 바꿈.
- Vercel은 빌드 시작 전의 파일만 보고 함수를 찾는다고 봐서(`[미검증]`), 서버 함수 진입점 `api/index.py`를 저장소에 넣고 복사 단계(`add_server_to_web.py`)를 없앰.
- 함수 묶음에 `apps/server`가 들어가야 해서 Vercel 프로젝트의 Root Directory를 저장소 루트로 바꾸고 루트 `vercel.json`에 설정을 둠. 기존 `apps/web/vercel.json`(ignoreCommand)은 이 파일로 옮김.
- 로그인 공개 키는 빌드 명령 `set_login_key.py -`가 빌드 환경 변수에서 넣음.
- `main`만 배포: `ignoreCommand`가 production(Production Branch `main`)일 때만 빌드. `deploy-vercel.yml`은 AI 서버 테스트만 함.
- 고르지 않은 것: 빌드 중에 `api/`를 만드는 방식(함수로 안 잡힐 가능성), 서버 복사본을 git에 올리기, 안경원·관리자 웹까지 같이 바꾸기(요청 범위 밖).
- 새 최상위 폴더 `api/`는 CLAUDE.md상 팀 결정이 필요해 `[결정 필요]`로 표시.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `vercel.json`, `api/index.py`, `api/README.md`, `requirements.txt`, `.python-version` | Git 연동 빌드 설정과 서버 함수 진입점 |
| 삭제 | `apps/web/vercel.json`, `.github/scripts/add_server_to_web.py` | 루트로 옮김, 복사 단계 불필요 |
| 수정 | `.github/scripts/set_login_key.py` | `-`면 환경 변수에서 읽음 |
| 수정 | `.github/workflows/deploy-vercel.yml` | 배포 없이 테스트만 |
| 수정 | `README.md`, `docs/git-convention.md`, `apps/server/README.md`, `apps/server/src/agent/wearing.py` | 배포 방식 설명 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 테스트 | `python -m pytest -q tests` (apps/server) | 통과 (511개) |
| `api/index.py`가 루트에서 서버 앱을 불러옴 | 파일을 직접 불러 `app` 확인 | 통과 |
| 로그인 키 스크립트의 환경 변수 모드 | 임시 폴더에서 키 있음·없음 두 경우 실행 | 통과 |
| `vercel.json` 문법 | JSON 읽기 | 통과 |
| Vercel에서 실제 빌드·배포, `/ai/status`, 대시보드 Redeploy | - | 미확인 |

## 남은 일
- Vercel 대시보드 설정(Git 연결, Root Directory 비움, Framework Other, 빌드 명령 비움, Ignored Build Step Automatic)은 사람이 함. 조직 소유자의 Vercel GitHub 앱 승인 필요.
- 병합 뒤 첫 배포가 실패하면 Vercel 빌드 로그로 `api/` 인식·의존성 설치 단계를 확인.
- PR #444(`add_server_to_web.py` 수정)는 이 PR로 필요 없어짐.
