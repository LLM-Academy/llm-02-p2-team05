# AI 서버를 Vercel 서버리스로 배포할 준비

- 날짜: 2026-12-11
- 담당: 이소정
- 도구: Claude Code (로컬)
- 브랜치: `feat/server-vercel-ai`

## 요청

- 배포된 사이트에서 "AI 서버에 연결되어 있지 않습니다"가 나오는 이유를 찾아 달라.
- Vercel 서버리스로 AI를 돌릴 수 있는지, Railway가 필요한지, 용량이 큰 PDF는 어떻게 하는지.

## 원인

- Vercel에는 `apps/web`만 올라가 있고 `apps/server`는 배포하지 않았습니다. `ai.js`의 서버 주소도 배포본에서는 빈칸이었습니다.

## 결정

| 정한 것 | 이유 | 고르지 않은 것 |
| --- | --- | --- |
| AI 서버도 Vercel에 (웹과 다른 프로젝트) | 이미 쓰는 서비스이고, 최대 300초까지 실행돼 지금 기능에 충분함 | Railway: 관리할 서비스가 늘어남 |
| 합계 4MB가 넘는 파일은 Supabase Storage를 거침 | Vercel은 요청 한 번에 4.5MB까지만 받음 | 업로드 한도를 4MB로 낮추기: PDF가 쉽게 넘음 |
| `/ai`는 로그인 필수, 하루 한 사람 100번·전체 500번 `[결정 필요]` | 공개 주소라 막지 않으면 누구나 우리 키를 씀 | - |
| Supabase 비밀 키를 쓰지 않음 | 사용자의 로그인 토큰으로 본인 것만 다루게 함 | `SUPABASE_SECRET_KEY` 사용 |

## 바꾼 파일

| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/src/supabase.py`, `apps/server/sql/ai_server_v1.sql` | 로그인·횟수 확인, 큰 파일 가져오기 |
| 추가 | `apps/server/main.py`, `vercel.json`, `.python-version`, `.vercelignore` | Vercel 배포 설정 |
| 추가 | `.github/workflows/deploy-server.yml` | `main`에서 AI 서버 배포 |
| 추가 | `apps/server/tests/conftest.py`, `test_supabase.py` | 테스트 |
| 수정 | `apps/server/src/`, `apps/web/js/ai.js` | 로그인 확인, 큰 파일 올리기, 서버 주소 |
| 수정 | `.github/scripts/set_login_key.py`, `promote-dev-to-main.yml` | 서버 주소 넣기, 승격 뒤 서버 배포 |
| 수정 | README 3개, `docs/git-convention.md`, `.env.example` | 설명과 배포 순서 |

## 검증

| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 | `pytest` 65개 | 통과 |
| 웹의 파일 올리기 | 가짜 Supabase·서버로 7가지 경우 실행 | 통과 |
| SQL의 횟수 제한과 파일 권한 | 임시 DB(PGlite)에서 실행 | 통과 |
| 실제 Supabase와 Vercel에서 동작 | - | 미확인 |

## 남은 일

- Supabase, Vercel, GitHub 설정: `apps/server/README.md` "배포 (Vercel)"
- 하루 횟수 제한 값 정하기 `[결정 필요]`
- 워크플로 파일이 바뀌어 `dev → main` 자동 승격이 막힐 수 있음 `[확인 필요]`. 막히면 사람이 PR로 올림

## 출처

- Vercel 문서: <https://vercel.com/docs/functions/limitations>, <https://vercel.com/docs/frameworks/backend/fastapi>, <https://vercel.com/docs/functions/configuring-functions/duration> (2026-12-11 확인)
- Supabase 문서: <https://supabase.com/docs/guides/storage/security/access-control> (2026-12-11 확인)
