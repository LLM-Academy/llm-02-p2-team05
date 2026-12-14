# 관리자 웹 파비콘 (Vercel 프로젝트 아이콘)

- 날짜: 2026-12-14
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `feat/admin-favicon` / #[확인 필요]

## 요청
- dev 기준으로 도매몰·관리자 웹·브랜드 웹과 AI 서버를 내 컴퓨터에서 띄워 보기
- 관리자 웹 배포가 왜 안 되는지 확인
- Vercel 프로젝트 목록에서 관리자 웹(4sight-admin)도 EyeOn 로고로 나오게 하기

## 결정
- 관리자 웹에 파비콘이 없어(운영 `/favicon.ico` 404) Vercel이 기본 아이콘을 보여 준다고 보고, 브랜드 웹의 파비콘을 쓰게 함
- 안경원 웹(`add_shared_to_optical.py`)과 같은 방식으로, 배포할 때와 로컬에서 볼 때 `apps/web`의 파비콘을 `apps/admin/web/`으로 복사. 같은 이미지를 저장소에 두 번 올리지 않으려고 복사본은 `.gitignore`
- 고르지 않은 것: 파비콘 파일을 `apps/admin/web/`에 직접 커밋 (같은 이미지 중복 금지 규칙에 어긋남), Vercel 정적 폴더 `public/` 사용 (FastAPI 프로젝트에서 동작을 확인하지 못함 [확인 필요])
- 배포 원인 조사 결과(이 PR에서 고치지 않음):
  - 운영 관리자 웹의 `/config.js`에 Supabase 주소·공개 키가 비어 있어 로그인이 안 됨 → Vercel 관리자 프로젝트 Production 환경 변수를 사람이 넣어야 함
  - `promote-dev-to-main.yml`이 브랜드 웹·안경원 웹 배포만 직접 실행하고 관리자 웹 배포는 실행하지 않아, main 운영 배포가 자동으로 돌지 않음

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `.github/scripts/add_shared_to_admin.py` | 브랜드 웹 파비콘 3개를 관리자 웹으로 복사 |
| 수정 | `.github/workflows/deploy-admin.yml` | 배포 전 복사 실행, 브랜드 웹 파비콘이 바뀌어도 배포 |
| 수정 | `.gitignore` | 복사본 제외 |
| 수정 | `apps/admin/web/index.html` | 파비콘 링크 3줄 |
| 수정 | `apps/admin/README.md` | 로컬에서 복사 명령 안내 |
| 추가 | `logs/conversations/20261214_admin_favicon.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 로컬에서 파비콘 3개가 나온다 | 관리자 앱을 로컬로 띄우고 `/favicon.ico`, `/assets/favicon_32.png`, `/assets/favicon_180.png` 요청 | 통과 (모두 200) |
| 관리자 앱 테스트 | `python -m pytest -q` (apps/admin) | 통과 (28개) |
| Vercel 프로젝트 목록 아이콘이 로고로 바뀐다 | 운영 배포 뒤 Vercel 대시보드 확인 | 미확인 |

## 남은 일
- 병합 뒤 Actions에서 "관리자 앱 배포"를 main으로 직접 실행 (자동 승격이 관리자 배포를 부르지 않음)
- `promote-dev-to-main.yml`에 `gh workflow run deploy-admin.yml --ref main` 추가 (별도 PR)
- Vercel 관리자 프로젝트 Production 환경 변수 채우기 (사람)
- 브랜드 웹(4sight)도 Vercel에서 기본 아이콘으로 보임. 운영 파비콘은 200이라 원인 [확인 필요]

## 출처
- `.github/scripts/add_shared_to_optical.py`, `.github/workflows/deploy-admin.yml`, `.github/workflows/promote-dev-to-main.yml` (dev, 2026-12-14 확인)
- 운영 주소 `https://4sight-admin.vercel.app/favicon.ico`, `/config.js` 응답 (2026-12-14 확인)
