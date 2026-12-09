# Pages 배포 기준을 dev로 바꾸기

- 날짜: 2026-12-09
- 담당: LEE SOJUNG (요청자)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `chore/deploy-pages-from-dev` / (PR 생성 후 기록)

## 요청
- 작업물 모음 웹페이지를 `dev` 기준으로 배포하고 싶다. 배포 기준을 `main`에서 `dev`로 바꿔 달라.

## 결정
- `deploy-pages.yml`: 트리거를 `dev` 푸시로, 문서 체크아웃을 `dev`로 바꿨다.
- `deploy-pages-presentation.yml`: 발표 자료 병합 뒤 재실행 기준을 `dev`로 바꿨다.
- Vercel 운영 배포(`apps/web/`)는 바꾸지 않았다 (`main` 기준 유지).
- 고려했지만 고르지 않은 것: `main` 트리거를 남기고 `dev`도 추가 (배포 기준이 둘이 되어 헷갈림).
- 규칙 문서(`CLAUDE.md`, `docs/git-convention.md`)의 배포 기준 문장도 `dev`로 고쳤다.
- 실행 전 필요: `github-pages` 환경의 허용 브랜치에 `dev`를 추가해야 한다. 이 설정은 저장소 관리자가 해야 하므로 이 PR에서 바꾸지 않았다 `[확인 필요]`.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `.github/workflows/deploy-pages.yml` | 트리거와 체크아웃 기준을 dev로 |
| 수정 | `.github/workflows/deploy-pages-presentation.yml` | 재실행 기준을 dev로 |
| 수정 | `CLAUDE.md` | 배포 기준 문장 |
| 수정 | `docs/git-convention.md` | 배포 흐름 설명 |
| 추가 | `logs/conversations/20261209_deploy_from_dev.md` | 이 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 워크플로 문법 | 파일 내용 확인 | 미확인 (YAML 검사 도구 실행 안 함) |
| 환경 허용 후 배포 성공 | 병합 뒤 Actions 실행 확인 | 미확인 |

## 남은 일
- `github-pages` 환경에 `dev` 허용 추가 (저장소 설정)
- 병합 뒤 Actions에서 배포 실행 확인

## 출처
- `gh api repos/LLM-Academy/llm-02-p2-team05/environments/github-pages` 응답: 허용 브랜치 `main`만 있음 (2026-12-09 확인)
