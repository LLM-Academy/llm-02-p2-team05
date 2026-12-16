# 에이전트 작업 창 프롬프트와 인수인계 자료 정리

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/agent-window-prompts-2` / 미정 (커밋만 함, 푸시·PR 전)

## 요청
- 미커밋으로 남아 있던 `docs/agent/` 프롬프트·인수인계 문서 5개를 커밋할 수 있게 정리해 달라는 요청.
- 워크트리 `check-design`(브랜치 `docs/agent-window-prompts`)에 있던 파일을 최신 `origin/dev` 기준의 새 브랜치로 옮김.

## 결정
- 옛 브랜치 위에 바로 커밋하지 않고 `origin/dev`에서 새 브랜치를 따서 파일만 옮김. 옛 브랜치는 `dev`보다 423커밋 뒤처져 있어 그 위 커밋은 `dev`의 최신 변경을 되돌릴 위험이 있음.
- 내용은 고치지 않음. 파일은 새 파일이라 `dev`와 충돌하지 않음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/agent/20261216_window_prompts_v1.md` | 작업 창별 프롬프트 |
| 추가 | `docs/agent/20261216_orchestrator_prompt_v1.md` | 총괄 창 프롬프트 |
| 추가 | `docs/agent/20261216_paste_prompts_v1.md` | 붙여넣기용 프롬프트 v1 |
| 추가 | `docs/agent/20261216_paste_prompts_v2.md` | 붙여넣기용 프롬프트 v2 |
| 추가 | `docs/agent/20261216_handoff_pack_v1.md` | 인수인계 자료 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 파일 존재와 새 브랜치 기준 상태 | `git status` | 통과 |
| 문서 내용 정확성 | 읽기 검토 안 함 | 미확인 |

## 남은 일
- 푸시와 PR은 아직 하지 않음 (커밋만 요청받음).
- 이 프롬프트가 현재 `dev`의 에이전트 설계와 맞는지는 [확인 필요].

## 출처
- 원본: 워크트리 `.claude/worktrees/check-design`의 미커밋 파일 (직접 확인함)
