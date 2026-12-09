# 제품 속성 표 스키마 열, 오케스트레이터 목록, 저장 형식 확정 줄

- 날짜: 2026-12-09
- 담당: 소형 (요청), Claude (작업)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/schema-orchestrator-readme` / 미정 (아직 push하지 않음)

## 요청
- 코디네이터 요청(소형님 승인): 다음 작업 3가지를 각각 커밋으로 나눠 한 브랜치에 모은다. 병합과 리뷰 요청은 하지 않는다.
  1. 제품 속성 표에 자료형, 허용 값, 필수 여부 열 추가 (기존 값은 바꾸지 않음)
  2. `orchestrator.md` 새로 만들기 (내용은 옮기지 않고 링크와 노드 목록 요약만)
  3. 3일차 README에 "JSON으로 확정" 줄 추가

## 결정
- 저장 형식은 JSON으로 둔다. 상세페이지 틀이 이미 `window.EYEON_DATA` JSON을 읽고, `product`·`images`·`copy`에 `{en, ko}` 쌍이 중첩되어 CSV 한 행으로 표현하기 어렵다. CSV와 API는 전달 방식이라 저장 형식이 아니다.
- 필수 여부 규칙: 속성 표의 "업체 확인 필요" 열에 "(필수)"가 있으면 필수, 없으면 선택. 이 규칙은 열 이름에서 유추한 것이라 팀 확인이 필요하다.
- 허용 값이 정해지지 않은 항목은 지어내지 않고 `[결정 필요]`로 둔다.
- `orchestrator.md`는 처음 `docs/spec/`에 두었다가, CLAUDE.md의 폴더 기준(에이전트 설계는 `docs/agent/`)에 맞춰 `docs/agent/`로 옮겼다. 기존 에이전트 문서는 옮기지 않았다. 옮긴 파일의 링크는 `../spec/20261209_agent_architecture_v1.md#5-오케스트레이터-langgraph`로 고쳤다.
- 체크리스트의 "CSV·API" 문구는 저장소 파일에 없고 LMS 화면에만 있어서 repo에서는 고칠 수 없다. 대신 3일차 README에 확정 줄을 추가했다.
- 체크 상태(✅, 🟡)는 바꾸지 않았다. 데이터 명세 표의 "저장 형식 `[결정 필요]`" 표시는 그대로 두었다. 확정 줄과 표가 서로 맞지 않으므로 팀이 정리해야 한다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `docs/plan/20261209_products_vision_v1.csv` | 자료형, 허용 값, 필수 여부 열 3개 추가 (기존 8개 열과 값은 그대로) |
| 이동 | `docs/spec/orchestrator.md` → `docs/agent/orchestrator.md` | 노드 13개 목록과 사람 확인 지점, 되돌림 규칙, 5절 링크 (경로 수정) |
| 수정 | `docs/daily/20261209/README.md` | 저장 형식 JSON 확정 문단 추가 |
| 추가 | `logs/conversations/20261209_schema_orchestrator_json.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 속성 표 행 수와 열 수 | Python csv로 읽어 행마다 열 수 확인 | 통과 (15행, 11열) |
| 기존 8개 열과 값 보존 | `origin/dev` 파일과 행 단위 비교 | 통과 |
| `orchestrator.md` 링크 대상 | 5절 앵커 `#5-오케스트레이터-langgraph` 확인 | 미확인 (렌더링 미확인) |
| README 확정 줄 | 문단 렌더링 | 미확인 |

## 남은 일
- (정리됨, 코디네이터 결정) `orchestrator.md`는 `docs/agent/`로 옮겼습니다. 기존 에이전트 문서는 `docs/spec/`에 그대로 둡니다.
- (정리됨) 데이터 명세 표의 저장 형식 표시를 "JSON 확정 (2026-12-09)"로 바꿨습니다.
- 속성 표의 "[결정 필요] 형태 목록"(1, 2, 6, 8번) 채우기
- 3일차 체크리스트 문구 "CSV·API"를 LMS에서 고치기

## 출처
- 직접 확인한 파일: `docs/plan/20261209_data_spec_v1.md` 0절, `docs/plan/20261209_products_vision_v1.csv`, `docs/spec/20261209_agent_architecture_v1.md` 5절, `docs/daily/20261209/README.md`
- 규칙 기준: 저장소 `CLAUDE.md`의 폴더 기준과 대화 기록 규칙
