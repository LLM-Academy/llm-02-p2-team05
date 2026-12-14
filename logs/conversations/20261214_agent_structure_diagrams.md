# 웹별 에이전트 구조도 만들기

- 날짜: 2026-12-14
- 담당: 박민지
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/presentation-agent-structure` / [확인 필요]

## 요청
- 브랜드·안경원·Admin 웹의 에이전트 구조도를 각각 관례에 맞춰 그리기. Mermaid로 하되 SVG로 넣고, 발표용이라 세부 정보는 빼기.
- 지금 기획된 내용을 기준으로 하기.
- 에이전트 기획 v3의 구조도 모양으로 그리되 오른쪽 설명 칸은 빼고, 이소정 님의 에이전트 변경을 찾아 최신으로 맞추기.

## 결정
- 슬라이드 3장을 HTML 하나에 넣었습니다. v2가 쓸 판이고, v1(Mermaid 자동 배치)은 과정 파일로 둡니다.
- v2는 v3 그림의 색과 구성을 따르고 설명 칸 6개를 뺐습니다. 색 설명은 아래로 옮겼습니다.
- v2의 SVG는 칸 자리를 직접 잡아 그렸습니다. Mermaid 자동 배치로는 글자가 너무 작아지고, 격자형(block)은 칸 높이와 화살표가 어긋났습니다. 같은 흐름의 Mermaid 원본을 HTML 안에 넣었지만 그림과 자동으로 이어지지 않아 함께 고쳐야 합니다.
- 최신 변경(#207, #220, #221)은 `dev`에서 확인했습니다. 강점 모두와 꼭 넣을 내용, 입력 확인, 판매처 맞는 곳 모두를 넣었습니다. 디자인 틀 8종은 세부 정보라 뺐습니다.
- "LangGraph" 글자는 뺐습니다. 기획 문서에는 있지만 서버 코드는 LangGraph 없이 반복문으로 동작합니다.
- Admin 웹은 자체 AI가 없어, 두 웹이 쓰는 AI의 실행 기록을 보고 시험을 실행하는 구조로 그렸습니다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `presentation/20261214/backup/20261214_agent_structure_v2.html` | 웹별 에이전트 구조도 3장 (쓸 판) |
| 추가 | `presentation/20261214/backup/20261214_agent_structure_v1.html` | 이전 판 (Mermaid 자동 배치) |
| 수정 | `presentation/README.md` | 발표 목록 12/14 줄에 구조도 추가 |
| 추가 | `logs/conversations/20261214_agent_structure_diagrams.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 글자가 겹치거나 잘리지 않음 | Chrome으로 1280×720 화면을 찍어 눈으로 확인 (v2 3장) | 통과 |
| v2의 Mermaid 원본 문법 | `mermaid.parse` | 통과 (3개) |
| PPT로 내보내기 | `html_to_pptx.py` | 미확인 |

## 남은 일
- 기획 기준이라 아직 코드에 없는 것이 그림에 있습니다: 기획 AI가 전체 순서를 정하는 부분(지금은 말로 고치기에만 씀), 판매처 조사, 시장 흐름, 안경원 웹의 브랜드 추천 AI(지금은 규칙으로 고름).
- 병합한 뒤 같은 파일을 `dev`에도 PR로 넣기.

## 출처
- `dev`의 `docs/agent/20261210_agent_plan_v3.md`, `docs/agent/images/agent_system_v3.svg`, `docs/agent/images/agent_current_v1.svg`
- `dev`의 `apps/server/README.md`, `apps/server/src/agent/tasks.py`, `apps/admin/README.md`, `apps/optical/README.md`
