# Dalion DL-01 시연용 제작 도면

- 날짜: 2026-12-16
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `docs/design-dl01-drawing`

## 요청
- 저장소에 있는 안경 테크팩 자료(`docs/research/samples/`, `docs/design/dalion/`)를 바탕으로 시연에 쓸 도면 만들기.
- "거의 모든 정보가 다 들어가 있어야 해."

## 결정
- 시연 모델은 Dalion DL-01. 테크팩 시안 v0.3에서 비어 있던 렌즈 높이, 전체 폭, 두께, 공차, 부품, 포장, 시험 칸을 채운 A3 4쪽 도면으로 만듦.
- HTML 원본이 치수 값으로 그림을 그리고, 이것을 PDF로 뽑음.
- 시연 서버가 PDF에서 글자를 뽑아 읽으므로 1쪽에 "제품 요약" 표를 둠.
- 기존 시연 값은 그대로 쓰고, 일부 치수는 제품 사진 비율로 계산하고(렌즈 중심 간격 69 mm 기준), 나머지는 시연용으로 가정함. 구분은 4쪽 "값의 근거" 표에 적음.
- 실물 측정값이 아니므로 모든 쪽에 생산에 쓰지 말라는 안내를 넣음.
- 원산지, 바코드, 시험 성적서 번호는 지어내지 않고 확인 전·발급 전·아직 없음으로 적음.
- 렌즈 곡선은 처음 값이 사진보다 각져 보여 사진 윤곽에 맞춰 다시 구함 (둘레 127.1 → 126.0 mm).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/design/dalion/dalion_dl01_drawing_v1.html` | 도면 원본 |
| 추가 | `docs/design/dalion/dalion_dl01_drawing_v1.pdf` | 시연에 쓰는 A3 4쪽 PDF |
| 추가 | `docs/design/dalion/images/` (2개) | 도면 3쪽의 제품 사진. 테크팩 시안 PDF에서 꺼냄 |
| 수정 | `docs/README.md` | `design/dalion/` 설명에 도면 추가 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 글자·상자 겹침, 화면 오류 | PDF로 뽑을 때 자동 검사, 4쪽을 눈으로 확인 | 통과 |
| 정면 윤곽 | 정면도를 제품 사진에 겹쳐 봄 | 통과 (림·브리지는 거의 맞음, 코받침 위치는 조금 다름) |
| 서버에서 글자 읽기 | `apps/server/src/agent/files.py`의 읽기 함수로 PDF를 읽어 크기·무게·소재·색상·최소 주문·납기·샘플 가격 검색 | 통과 |
| 시연 화면에 올려 AI가 칸을 채우는지 | 해 보지 않음 | 미확인 |

## 남은 일
- 시연 화면에 PDF를 올려 AI가 읽은 값을 확인하기.
- 가정한 치수·공차·시험 조건은 공장 확인 전 값임 `[확인 필요]`.

## 출처
- `docs/plan/flow/20261214_brand_scenario_v1.md`
- `docs/design/dalion/dalion_techpack_draft_v3.pdf` 3쪽
- `apps/server/sql/mock/data/brands_v1/dalion.json`
- `docs/research/samples/20261214_sample_docs_summary_v1.md`
