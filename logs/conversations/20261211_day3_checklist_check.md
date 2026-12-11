# 3일차 체크리스트를 12/10 기획과 대조하고 문서 갱신

- 날짜: 2026-12-11
- 담당: 소형 (요청), Claude Code (클라우드)
- 도구: Claude Code (클라우드)
- 브랜치 / PR: `claude/project-thread-8346h8` / 없음 (커밋만, 푸시와 PR은 하지 않음)

## 요청
- 3일차 LMS 체크리스트 이미지를 12/10 최신 기획과 대조. 맞음, 수정 필요, 확인 필요로 나눠 보고.
- 승인 뒤 고치기: 옛 버전은 `backup/`으로 옮기고, 새 버전은 기준일 12/10을 붙이고 제목에 v2와 "12/10 UPDATE"를 넣음.
- 인스타는 뺌. 서버 언어와 LLM은 소정님 몫이라 판단에서 뺌.

## 결정
- 쓰는 사람: 공장 사장님과 안경원 사장님 (4일차 기획안). 소형님이 추천대로 승인.
- 판매처: 안경원과 온라인몰. 고르지 않은 대안은 "안경원만" (4일차 기획안). 팀 가이드(2026-12-11)와 에이전트 설계서가 온라인몰을 포함하므로 최신 자료에 따름.
- 우선 결과물: 상세페이지 먼저, 카탈로그 PDF는 12/16 이후. 고르지 않은 대안은 "인스타 우선" (멘토 의견). 최신 팀 가이드에 인스타 항목이 없어 따름.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 이동 | `docs/plan/flow/backup/20261210_userflow_v4.md` | 옛 유저 플로우 (브랜드 대표 기준) |
| 이동 | `docs/agent/backup/orchestrator.md` | 옛 파이프라인 (수출 4종 기준) |
| 이동 | `docs/plan/backup/20261209_data_spec_v1.md` | 옛 데이터셋 명세 |
| 이동 | `docs/plan/flow/backup/20261209_scenario_v1.md` | 옛 시나리오 (수출 바이어) |
| 이동 | `docs/research/data/backup/20261209_metadata_v1.csv` | 옛 메타데이터 |
| 추가 | `docs/plan/flow/20261210_userflow_v2.md` | 유저 플로우 v2 (12/10 UPDATE) |
| 추가 | `docs/plan/images/20261210_userflow_v2.svg`, `20261210_screenflow_v3.svg` | 12/10 기준으로 새로 그린 그림 (화면 14개) |
| 이동 | `docs/plan/images/backup/20261210_userflow_v4.svg`, `backup/20261210_screenflow_v2.svg` | 옛 그림 (브랜드 대표 기준) |
| 추가 | `docs/agent/20261210_orchestrator_v2.md` | 오케스트레이터 v2 (12/10 UPDATE) |
| 추가 | `docs/plan/flow/20261210_scenario_v2.md` | 시나리오 v2 (12/10 UPDATE, 장면 세부는 다음 판) |
| 추가 | `apps/web/templates/demo_data_ko.js` | 시연 데이터 한국어판 (명세 v2 모양). 기존 `demo_data.js`는 그대로 둠 |
| 추가 | `apps/web/templates/detail_page_ko.html`, `detail_page_ko.js` | 한국어 시연 화면 (영어판 틀과 따로) |
| 추가 | `docs/plan/20261210_data_spec_v2.md` | 데이터셋 명세 v2 (12/10 UPDATE): 공장·안경원 입력, 판매처, 문의, 문구 항목 표 |
| 추가 | `docs/research/data/20261210_metadata_v2.csv` | 12/10 판매처 후보 8행과 가상 판매처 5행 추가 (D41~D53) |
| 수정 | `README.md`, `docs/README.md`, 옛 링크가 있던 문서 몇 곳 | 옛 파일 링크를 backup 경로 또는 v2로 바꿈 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 새 문서 내부 링크 | 새 문서 4개의 상대 링크 존재 확인 | 통과 |
| 메타데이터 열 수 | 새 행의 필드 수 15 확인 | 통과 (기존 36행 한 줄은 원래 형식 그대로라 건드리지 않음) |
| 유저 플로우 그림 | XML 파싱 (python minidom) | 통과. 브라우저에서 그린 모습은 미확인 |
| 옛 링크 전수 확인 | 역사 기록(`logs/`)은 고치지 않음 | 미확인 |

## 남은 일
- 안경원용 데이터 칸 이름 정하기 (`[결정 필요]`).
- 오케스트레이터의 기획 AI 판매처 추천 순서 `[결정 필요]`.
- 서버 언어와 LLM은 소정님 결정.
