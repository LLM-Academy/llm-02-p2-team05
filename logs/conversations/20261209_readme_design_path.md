# docs/README의 design 행 경로 고치기

- 날짜: 2026-12-09
- 담당: 소형 (결정), Claude
- 도구: Claude Code
- 브랜치 / PR: `docs/readme-design-path` / 생성 후 기입

## 요청
- #74에서 적은 `docs/README.md`의 `design/` 행이 `apps/web/public/` 경로로 남아 있으니 실제 위치에 맞게 고치기 ("1 하고 2도 해").

## 결정
- 확인해 보니 `public/` 경로는 #85(폴더 정리)에서 이미 `apps/web/assets/`로 고쳐져 있었음.
- 남은 차이 하나만 고침: `favicon.ico`는 `assets/`가 아니라 `apps/web/` 바로 아래에 있음 (CLAUDE.md 이미지 규칙과 같음).
- 다른 행은 건드리지 않음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `docs/README.md` | `design/` 행 한 줄 |
| 추가 | `logs/conversations/20261209_readme_design_path.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 적힌 위치에 파일이 있음 | dev의 `apps/web/assets/`(PNG 6개)와 `apps/web/favicon.ico` 확인 | 통과 |

## 남은 일
- 없음
