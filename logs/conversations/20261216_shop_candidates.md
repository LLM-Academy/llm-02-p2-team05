# 안경원 후보 적재 SQL·스크립트 정리

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/db-shop-candidates-2` / 미정 (커밋만 함, 푸시·PR 전)

## 요청
- 미커밋으로 남아 있던 안경원 후보 적재 파일을 커밋할 수 있게 정리해 달라는 요청.
- 워크트리 `shop-candidates`(브랜치 `feat/db-shop-candidates`)에 있던 파일을 최신 `origin/dev` 기준의 새 브랜치로 옮김.

## 결정
- 옛 브랜치 위에 바로 커밋하지 않고 `origin/dev`에서 새 브랜치를 따서 파일만 옮김 (옛 브랜치가 `dev`보다 102커밋 뒤처짐).
- 설계 문서 `docs/spec/20261215_db_design_v1.md`는 한 줄 수정만 적용됨 (3-way 병합으로 충돌 없이 적용).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/sql/shop_candidates_v1.sql` | 안경원 후보 테이블 적재 SQL |
| 추가 | `apps/server/sql/load_shop_candidates.py` | 후보 적재 스크립트 |
| 추가 | `docs/research/data/20261216_shop_candidates_skipped_v1.csv` | 적재에서 제외된 후보 목록 |
| 수정 | `docs/spec/20261215_db_design_v1.md` | 설계 문서 한 줄 수정 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| SQL 실행 | 실행하지 않음 | 미확인 |
| 적재 스크립트 실행 | 실행하지 않음 | 미확인 |
| 파일 존재와 새 브랜치 기준 상태 | `git status` | 통과 |

## 남은 일
- SQL 적용과 스크립트 실행 전에 검증 필요. 운영 DB에 적용하기 전 확인 [확인 필요].
- 푸시와 PR은 아직 하지 않음.

## 출처
- 원본: 워크트리 `.claude/worktrees/shop-candidates`의 미커밋 파일 (직접 확인함)
