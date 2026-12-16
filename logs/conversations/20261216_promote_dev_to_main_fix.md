# dev → main 자동 승격 실패 수정

- 날짜: 2026-12-16
- 담당: 이소정
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/ci-promote-merge` / 미정

## 요청
- dev → main 승격이 안 된다, 한 번 봐 달라 (Actions 어노테이션 캡처 첨부).
- 승격 문제가 계속 발생한다 → 반복되지 않게 고쳐 달라.

## 원인 (확인한 것)
- `promote-dev-to-main.yml`이 `git push origin origin/dev:refs/heads/main`(fast-forward만 가능)으로 올림.
- 사람이 dev → main PR을 병합 커밋으로 올리면(#288, #314) main에만 병합 커밋이 생김 → 봇 push가 `non-fast-forward`로 거절. 2026-12-15 07:01 UTC 이후 8번 중 7번 실패 (`gh run list`).
- 별도 요인: dev에만 `.github/workflows/ai-harness.yml` 변경이 있어, 기본 토큰으로는 그 push가 거부될 수 있음.

## 결정
- 봇이 main을 받아 그 위에서 dev를 병합(fast-forward 가능하면 ff, 아니면 병합 커밋)한 뒤 push. main을 dev에 되돌려 합칠 필요가 없어짐. 충돌이 나면 멈춤.
- 고르지 않은 것: (1) main을 dev에 합치는 PR을 그때그때 올리기 — 사람이 병합 커밋으로 올릴 때마다 반복됨. (2) 강제 push — 저장소 규칙으로 막혀 있고 위험.
- 워크플로 파일 변경은 기본 토큰으로 push할 수 없어 여전히 사람 PR이 필요함 (PAT/앱 토큰은 도입하지 않음 `[결정 필요]`).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `.github/workflows/promote-dev-to-main.yml` | push 단계를 "main에 dev 병합 후 push"로 변경, 오류 안내문 수정 |
| 수정 | `docs/git-convention.md` | 자동 승격 동작·병합 방식 설명을 새 동작에 맞춤 |
| 추가 | `logs/conversations/20261216_promote_dev_to_main_fix.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 워크플로 YAML 문법 | `yaml.safe_load` | 통과 |
| 실제 승격 동작 | Actions 실행 | 미확인 (이 PR이 main에 올라간 뒤 확인 필요) |

## 남은 일
- 이 수정이 main에 들어가야 스케줄이 새 버전으로 돈다. 이번에는 ai-harness.yml 변경 때문에 사람이 dev → main PR을 올려야 함.
- 병합 후 `Run workflow`로 한 번 돌려 성공하는지 확인.
- 워크플로 파일이 바뀐 승격도 봇이 하게 하려면 PAT/앱 토큰 도입 여부 `[결정 필요]`.

## 출처
- Actions 실행 목록과 실패 로그(`gh run list`, 사용자가 붙여 준 로그)
- `.github/workflows/promote-dev-to-main.yml`, `docs/git-convention.md`
