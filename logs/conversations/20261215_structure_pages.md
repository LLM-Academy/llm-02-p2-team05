# 기술·해결 파트 구조 페이지 (에이전트·화면 흐름·서비스 구조)

- 날짜: 2026-12-15
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/presentation-structure-pages` / (PR 생성 후 기재)

## 요청
- 중간발표 기술·해결 파트에 들어갈 구조도를 최신 dev 기준으로 다시 그려 달라는 요청.
- 멘토 피드백(기술 설명 부족, 흐름 끊김, 기술과 사용자 흐름 연결, 장표 간결하게·장면 구체적으로) 반영.
- 한 장에 한 주제로 나누기: AI 에이전트(브랜드 웹, 안경원 웹 각각), 두 웹 화면 흐름, 서비스 구조.
- 작은 주석 글씨는 빼고 이름만 남기기. 착샷 만들기와 안경원 웹 브랜드 소개 AI가 빠지지 않게 하기.
- 말풍선으로 Gemini(글·검수·추천·디자인)와 Cloudflare(착샷·제품컷)를 구분하고, 꼬리는 AI 서버 쪽으로 향하게 하기.
- 파일 작성 후 PR까지 진행 요청.

## 결정
- 발표 자료는 `presentation` 브랜치 기준으로 작업 브랜치를 따고 `presentation`에 PR (CLAUDE.md "발표 자료와 배포"). dev 기준 skill 대신 이 규칙을 따름.
- 작업 파일은 `presentation/20261215/backup/`에 둠. 최종본 승격(날짜 폴더 바로 아래)은 팀 확인 후 별도 PR.
- 에이전트 도구는 dev 코드의 `TOOLS`(6개)를 기준으로 하고, 착샷은 도구 7번째로 표시. dev 기획 AI 도구에는 아직 착샷이 없어 `[확인 필요]`로 남김 (아래 남은 일 참고).
- 설계 문서(`docs/agent/20261211_agent_architecture_v1.md`)의 도구 11개와 차이가 있어, 발표에서는 dev 기준을 쓰기로 함.
- 안경원 웹 브랜드관의 "AI 브랜드 소개"는 요청대로 표시. dev에서는 아직 AI를 거치지 않는 것으로 보여 `[확인 필요]`.
- 검토한 대안: 기존 deck SVG 스타일을 그대로 따르는 방식은 채택하지 않음 (세부 주석 글씨가 많아 요청과 맞지 않음).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `presentation/20261215/backup/20261215_agent_set_dev_v1.html` | 에이전트 구조 초안 (dev 기준) |
| 추가 | `presentation/20261215/backup/20261215_architecture_diagrams_v1.html` | 서버·웹·DB·AI 구조도 초안 |
| 추가 | `presentation/20261215/backup/20261215_final_structure_pages_v1.html` | 구조 페이지 1차 (에이전트, 화면 흐름, 서비스 구조) |
| 추가 | `presentation/20261215/backup/20261215_final_structure_pages_v2.html` | 구조 페이지 2차 (브랜드 웹·안경원 웹 에이전트 분리, 화면 흐름 가로 확장, 착샷 도구 반영) |
| 추가 | `presentation/20261215/backup/20261215_screen_flow_ai_v1.html` | 두 웹 화면 흐름 + AI 패널 초안 |
| 추가 | `presentation/20261215/backup/20261215_service_structure_v1.html` | EYEON 서비스 구조 (v45 디자인 기준, Admin 예정 표시 제거) |
| 추가 | `presentation/20261215/backup/20261215_structure_simple_v1.html` | 간단한 구조도 초안 |
| 추가 | `presentation/20261215/backup/20261215_web_ai_unified_v1.html` | 화면과 AI를 합친 초안 |
| 추가 | `logs/conversations/20261215_structure_pages.md` | 이 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 개인 경로·계정 문자열 포함 여부 | 백업 html에서 사용자 계정명과 로컬 드라이브 경로 검색 | 통과 (없음) |
| 브라우저 렌더링 (글자 겹침, 점선 우회) | 미실행 | 미확인 |
| 링크 깨짐 | 미실행 (상대 링크 없음) | 미확인 |

## 남은 일
- 브라우저에서 final_structure_pages_v2 렌더링 확인 (화면 흐름의 점선 우회, 도구 칸 글자 넘침).
- 기획 AI 도구에 착샷 추가 여부 결정 (`결정 필요`). dev의 `apps/server/src/agent/tasks.py` `TOOLS`에는 아직 없음.
- 안경원 웹 브랜드관의 "AI 브랜드 소개"를 실제로 AI로 만들지 결정 (`결정 필요`). dev에서는 정해진 값으로 보임 `[확인 필요]`.
- 발표 흐름(문제 정의, 가설 검증, 직접 조사 데이터와 인터넷 데이터 구분)은 별도 장표 작업으로 진행.
- 최종본은 팀 확인 후 `presentation/20261215/`로 올림 (backup에서 `git mv`).

## 출처
- `apps/server/src/agent/tasks.py` (`TOOLS` 목록, dev 기준)
- `apps/server/src/agent/prompts/planner.md` (기획 도구 설명, dev 기준)
- `apps/server/src/api/ai.py` (AI 라우트 목록, dev 기준)
- `apps/optical/js/mall.js` (브랜드관 소개 값 표시, dev 기준)
- `presentation/20261214/backup/20261214_mid_presentation_v45.html` (서비스 구조 상세 디자인 참고)
- `docs/agent/20261211_agent_architecture_v1.md` (도구 11개 설계, 발표에서는 dev 기준과 다름)
