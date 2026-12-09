# 홍보물 에이전트 데이터 목록 · DB 구조 v1

- 날짜: 2026-12-09
- 담당: LEE SOJUNG (결정), Claude
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/spec-data-inventory` / #102

## 요청
- 홍보물 에이전트가 쓰고 만드는 데이터를 목록으로 정리 (지어낸 것 없이, 확인 안 된 것은 표시, 기존 문서는 고치지 않음).
- 일일 산출물로 낼 HTML·PDF로 만들고, 읽기 쉽게, 바뀐 에이전트 구조 설계에 맞춰 다시 보고, DB 구조도를 그림.
- HTML에서 근거는 빼고, 웹페이지를 만들 때 필요한 데이터 목록과 DB 구조만 남김.
- 팀 메타데이터 CSV(`docs/research/data/20261209_metadata_v1.csv`)를 바탕으로, CSV를 기준으로 다시 적기.
- 업체가 넣는 값은 "시연용만 있음"이 아니라 받는 곳이 있는지로 보기.

## 결정
- 데이터 목록의 기준 원본은 CSV(`20261209_data_inventory_v1.csv`). 칸 15개는 팀 메타데이터와 이름·순서가 같음. md의 1절 표와 HTML·PDF는 CSV에서 만듦.
- 번호는 `A-01`~`A-49`. 메타데이터의 `D01`~`D40`과 겹치지 않게 함. 메타데이터와 이어지는 곳은 근거에 적음 (A-20 사진 읽기 항목 ↔ D40, A-24 시연 데이터 ↔ D38).
- `grade`는 메타데이터처럼 "누가 만든 값인가": 업체 제공 14, 팀 작성 9, 팀 설정 1, AI 생성 11, 코드 생성 14. 이 문서에서 정한 것이라 `[결정 필요]`.
- `status`는 grade마다 다른 질문: 업체 제공은 받는 칸·화면이 있나, 팀 작성·설정은 파일이 있나, AI·코드 생성은 만드는 코드가 있나.
- 외부 자료(시장 조사 등)는 웹을 만드는 데 필요한 데이터가 아니라 기획 근거라서 뺌.
- DB 구조(표 15개 + Storage 버킷 4개)는 제안. 표 이름·칸은 `[결정 필요]`.
- 고르지 않은 것: 흐름 단계 4묶음(업체 입력·미리 준비·중간 데이터·최종 결과물). 메타데이터 grade와 뜻이 달라서 바꿈. 3층 구조(브랜드·제품·재료·결과물) 묶음도 제안했지만 CSV 기준을 고름.
- 팀 메타데이터 CSV와 `docs/README.md`는 고치지 않음 (기존 문서 수정 안 함).
- HTML·PDF는 일일 산출물이라 `docs/daily/20261209/`에 둠 (사용자 결정). 원본 CSV·md와 DB 그림은 `docs/spec/`에 둠.
- 쓰지 않게 된 관계도 `docs/spec/images/data_inventory_flow_v1.svg`는 이번 PR에 넣지 않음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/spec/20261209_data_inventory_v1.csv` | 데이터 목록 49행 (기준 원본, 메타데이터와 같은 칸) |
| 추가 | `docs/spec/20261209_data_inventory_v1.md` | 요약, 데이터 목록(CSV에서 생성), DB 구조 제안 |
| 추가 | `docs/daily/20261209/20261209_data_inventory_v1.html` | 일일 산출물 HTML (근거 뺀 판) |
| 추가 | `docs/daily/20261209/20261209_data_inventory_v1.pdf` | HTML을 PDF로 내보낸 것 (약 15쪽) |
| 수정 | `docs/daily/20261209/README.md` | 3일차 산출물 표에 한 줄 추가 |
| 추가 | `docs/spec/images/data_inventory_db_v1.svg` | DB 구조도 |
| 추가 | `logs/conversations/20261209_spec_data_inventory.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| CSV 머리줄이 팀 메타데이터와 같음 | 두 파일 첫 줄을 스크립트로 비교, 행마다 칸 15개 | 통과 |
| CSV 49행, UTF-8 BOM | 행 수·첫 3바이트 확인 | 통과 |
| 화면·그림에 옛 `D-` 번호가 남지 않음 | HTML·SVG에서 `D-\d\d` 검색 | 통과 |
| 웹 시안에서 업체 값 받는 칸 | `apps/web/js/studio.js`의 `Q`, `screens.js`의 `BQ`·`MENU` 읽음 | 통과 |
| HTML 표지·목록·DB 구조도가 깨지지 않음 | Edge로 렌더해 화면 캡처 확인 | 통과 |
| PDF 쪽 나눔 | 쪽마다 보지 않음 | 미확인 |

## 남은 일
- grade 나누기와 `rights_holder` 값 팀 확인 `[결정 필요]`.
- DB 표 이름·칸 팀 확인 `[결정 필요]`.
- `docs/README.md`의 `spec/` 줄에 이 문서 추가 (기존 문서라 이번 PR에서는 고치지 않음).
- 구조 설계 문서(`20261209_agent_architecture_v1.md`)가 바뀌면 CSV를 다시 맞춤.

## 출처
- `docs/spec/20261209_agent_architecture_v1.md` (작업 중 사본, 1~11절)
- `docs/research/data/20261209_metadata_v1.csv` (dev)
- `apps/web/js/studio.js`, `apps/web/js/screens.js`, `apps/web/templates/demo_data.js`
