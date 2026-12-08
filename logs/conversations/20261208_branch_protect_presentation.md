# main 브랜치 복구, 장수 브랜치 삭제 방지, presentation 브랜치 분리

- 날짜: 2026-12-08
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `chore/config-presentation-branch` / [확인 필요: PR 번호]

## 요청
- 원격 `main` 브랜치가 없어졌으니 되살리고, 다시 없어지지 않게 해 달라.
- `dev → main`으로 올려 달라.
- 발표 자료는 `presentation` 브랜치로 따로 두고, Pages에서도 따로 보이게 해 달라.
- 필요 없는 것(병합 끝난 원격 브랜치, 로컬 브랜치, 루트 임시 파일)을 지워 달라.

## 결정
- 원인: PR #33(`main → dev`)을 병합할 때 저장소 설정 "병합 후 브랜치 자동 삭제"(`delete_branch_on_merge`)가 head 브랜치인 `main`을 지움 (GitHub 활동 기록 `branch_deletion`, 2026-12-08 08:35 UTC).
- 복구: 지워지기 직전 커밋 `b913be7`(PR #30 병합 커밋)로 `main`을 다시 만들고, 자동 승격 워크플로를 손으로 실행해 `dev` 위치로 올림.
- 방지: 저장소 규칙(ruleset) "main·dev·presentation 삭제·강제 푸시 금지"를 만듦. 규칙은 `deletion`, `non_fast_forward` 두 가지만. 자동 승격은 일반 fast-forward push라 막히지 않음.
  - 고르지 않은 것: "병합 후 브랜치 자동 삭제" 끄기 (작업 브랜치 정리가 다시 손일이 됨), PR 필수 규칙 (자동 승격의 봇 push가 막힘).
- `presentation` 브랜치: `main`에서 만들고 같은 규칙에 넣음. 발표 PR은 `presentation`으로 보냄.
- Pages: Pages 환경은 `main`에서만 배포할 수 있어서(환경 배포 브랜치 정책 확인), 배포는 언제나 `main` 기준으로 돌고 `presentation/` 폴더만 `presentation` 브랜치에서 가져옴. `presentation`에 push되면 작은 워크플로가 `deploy-pages.yml`을 `main` 기준으로 다시 실행함. 첫 화면에 "발표 자료" 탭을 따로 둠.
  - 고르지 않은 것: `presentation` 브랜치에서 직접 Pages 배포 (환경 정책에 막힘), Pages 환경 정책에 `presentation` 추가 (`presentation`의 오래된 워크플로가 사이트 전체를 다시 만들 수 있음).
- 이 결정은 이전 규칙("장수 브랜치 2개, 발표도 `dev`를 거침")을 바꿈. `docs/git-convention.md`, `CLAUDE.md`, `presentation/README.md`, `README.md`를 함께 고침.
- 정리: `dev`에 병합 끝난 원격 브랜치 12개 삭제(병합 안 된 `feat/web-detail-page-template`은 남김), 로컬 병합 브랜치 6개와 Vercel 작업용 worktree 삭제, 로컬 `main`을 원격에 맞춤, 루트의 git에 없는 임시 파일 2개(초기 번들, Vercel 수동 배포 스크립트) 삭제.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `.github/workflows/deploy-pages.yml` | 언제나 `main`을 받고, `presentation/`은 `presentation` 브랜치에서 가져옴 |
| 추가 | `.github/workflows/deploy-pages-presentation.yml` | `presentation` push 때 Pages 다시 배포 |
| 수정 | `.github/scripts/build_site.py` | 첫 화면에 "발표 자료" 탭 추가 |
| 수정 | `docs/git-convention.md` | 장수 브랜치 3개, 삭제 방지 규칙, 발표 자료 흐름 |
| 수정 | `CLAUDE.md`, `presentation/README.md`, `README.md` | 같은 내용 반영 |

GitHub 설정 (파일 아님): ruleset 추가, `main` 복구, `presentation` 브랜치 생성, 원격 브랜치 12개 삭제.

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| `main` 복구·승격 | `git ls-remote`, 승격 실행 결과 | 통과 (`main` = `dev` = `7e9f9c7`) |
| 세 브랜치에 규칙 적용 | `GET /rules/branches/<브랜치>` | 통과 (`deletion`, `non_fast_forward`) |
| 실제 삭제 시도가 거절되는지 | - | 미확인 (삭제 시험은 하지 않음) |
| 발표 탭 | 임시 `presentation/20261299/` 파일로 `build_site.py` 실행 | 통과 (발표 자료 1개, `backup/` 제외) |
| `presentation` push → Pages 재배포 | - | 미확인 (이 PR이 `main`을 거쳐 `presentation`에 들어간 뒤 확인) |

## 남은 일
- 이 PR이 `dev → main`으로 올라간 뒤, `main → presentation` PR을 한 번 병합해 `presentation`에 새 워크플로를 넣기.
