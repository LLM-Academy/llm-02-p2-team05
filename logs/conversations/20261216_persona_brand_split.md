# 브랜드 자료를 브랜드 설명과 제품으로 나누기

- 날짜: 2026-12-17
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치: `rename/persona-brand-split`

## 요청
- `docs/persona/brand/` 안에서도 브랜드 설명 자료와 제품 자료를 폴더로 나누기.

## 결정
- `brand/about/`: 브랜드 정리 md, 회사 소개서, 견적서, 거래조건, 카톡 대화, 폰 메모.
- `brand/product/`: 제품 10종 표 csv, 제품 소개서, 단가표 xlsx, 제작 도면 10종 html.
- 견적서와 폰 메모는 제품 정보도 들어 있지만 거래·업무 자료라 `about`에 둠.
- 깊이가 `docs/persona/brand/<폴더>`로 3단계가 되지만 사용자 요청으로 진행. 단계 규칙은 PR 본문에서 확인받음.
- 이동만 하고 내용은 고치지 않음 (브랜드 정리 md의 상대 링크와 README 경로만 맞춤).

## 바꾼 파일
| 구분 | 이전 경로 | 새 경로 |
| --- | --- | --- |
| 이동 | `docs/persona/brand/` 6개 (회사 소개서, 견적서, 거래조건, 카톡, 메모, 브랜드 정리 md) | `docs/persona/brand/about/` |
| 이동 | `docs/persona/brand/` 4개 (단가표, 제품 소개서, 제품 csv, 도면 html) | `docs/persona/brand/product/` |
| 수정 | `docs/persona/brand/about/20261216_demo_dalion_brand_v1.md` | 상대 링크 |
| 수정 | `docs/README.md` | `persona/` 행 |

## 검증
- 이동 뒤 브랜드 정리 md의 링크 대상 경로가 실제로 있는지는 확인 안 함 (미확인).
