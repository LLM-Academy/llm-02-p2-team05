# README의 로고·파비콘 위치 문장을 실제 위치에 맞추기

- 날짜: 2026-12-09
- 담당: Claude (매일 저장소 점검에서 찾음, 사용자 요청으로 수정)
- 도구: Claude Code
- 브랜치 / PR: `docs/readme-logo-path` / 생성 후 기입

## 요청
- 저장소 점검 결과 README에서 고칠 곳이 있으면 고치기.

## 결정
- README "볼 수 있는 곳" 아래 문장 "로고·파비콘은 `apps/web/` 바로 아래에 둡니다"를 실제 위치로 고침: PNG는 `apps/web/assets/`, `favicon.ico`만 `apps/web/` 바로 아래. CLAUDE.md "이미지" 절과 같은 내용.
- 고치지 않은 것
  - "배포본은 `apps/web/index.html`과 같은 화면": 18:07 `dev → main` 승격 뒤 다시 맞으므로 그대로 둠.
  - 깨진 상대 링크 7개, `docs/README.md`의 `plan/` 행에 새 문서 2개가 없는 것: README 문장 수정과 범위가 달라 이번 PR에 넣지 않음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `README.md` | 로고·파비콘 위치 문장 1줄 |
| 추가 | `logs/conversations/20261209_readme_logo_path.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 적은 위치에 파일이 있음 | `git ls-tree origin/dev apps/web` 목록 확인 (`assets/favicon_*.png`, `assets/logo_*.png`, `favicon.ico`) | 통과 |

## 남은 일
- 깨진 상대 링크 7개 고치기 (그중 3개는 `docs/feature-list-v1`, `docs/revision-log-v1` 병합 시 해결)
- `docs/README.md`의 `plan/` 행에 `20261209_spec_v1.md`, `20261209_user_stories_v1.md` 추가
