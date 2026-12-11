# 배포 실패 고치기 (uv 설치)

- 날짜: 2026-12-11
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/deploy-uv-install` / 미정

## 요청
- 추가로 할 일이 있는지, 파일을 올리면 알아서 채워 주는지 확인해 달라.
- 배포 실패를 고치고 PR을 올려 달라.

## 결정
- 원인: #171에서 AI 서버(Python)를 웹과 함께 빌드하게 된 뒤 `vercel build`가 `uv`를 찾지 못해 배포가 모두 실패했다 (`[UV_ERROR] uv is required but was not found in PATH`).
- 빌드 전에 `pip install -q uv`를 실행한다.
- 파일 자동 채움은 코드에 있지만, 운영에 AI 서버가 올라가지 않아 아직 쓸 수 없다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `.github/workflows/deploy-vercel.yml` | uv 설치 단계 추가 |
| 추가 | `logs/conversations/20261211_deploy_uv_install.md` | 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 설정 파일 문법 | YAML 읽기 | 통과 |
| 서버 패키지 버전 | `uv pip compile` (Linux, Python 3.12) | 통과 |
| 빌드 | 로컬 `vercel build` | 실패 (Windows 심볼릭 링크 권한 오류라 uv와 무관) |
| 빌드 | PR의 GitHub Actions | 미확인 |

## 남은 일
- 병합 뒤 운영의 `/ai/status` 확인
- Supabase 4sight에서 `apps/server/sql/ai_server_v1.sql`을 실행했는지 `[확인 필요]`
- 로그인해서 파일 올리기 시험
