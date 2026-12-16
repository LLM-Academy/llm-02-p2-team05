# 배포 막힘 원인(시험 기준 불일치) 고침

- 날짜: 2026-12-16
- 담당: 사용자 (이름 미기재)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/test-check-frame-t1` / (PR 생성 후 기재)

## 요청
- `main` 배포가 멈춘 원인(AI 서버 테스트 실패)을 고침.
- 기준은 최근 동작을 따름.

## 원인
- T1-07: 기준 제목은 "다시 매칭해 주세요" 안내를 기대했으나, 최근 커밋(`ba18098`)에서 안내 없이 자동으로 다시 찾도록 바뀌었음.
- T1-01: 웹 E2E `match_view_parts`(띠·순위 줄·ⓘ 창)가 기준 T1-01(순서 A>B>C)에 잘못 연결되어 있었음.

## 결정
- T1-07 기준을 최근 동작에 맞춤: 제목을 "안내 없이 자동으로 다시 찾음", 시험 이름을 `match_stale_refind`로 바꿈.
- T1-01: `match_view_parts`의 기준 연결을 뺌.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/admin/sql/check_items_v1.json` | T1-07 제목과 시험 이름 |
| 수정 | `apps/web/tests/e2e/cases/t1_match.py` | `match_view_parts`의 기준 연결 제거 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 시험 기준 검사 | `pytest tests/test_check_frame.py` (apps/server) | 4개 통과 |
| JSON·Python 문법 | 파싱 | 통과 |
| 배포 워크플로 | 머지 후 GitHub Actions 확인 | 미확인 |

## 남은 일
- PR 병합 후 `dev → main` 배포가 성공하는지 확인.
