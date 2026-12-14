# 관리자 앱 대시보드: 누가 어느 AI를 돌리는지, 지금 몇 건 도는지, AI 키별 한도

- 날짜: 2026-12-14
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/admin-live-runs` / #[PR 번호]

## 요청
- TREAGENT 관리 화면처럼 "각 에이전트가 돌아가면 불이 뜨도록" 되어 있는지 물음 → 없었음.
- "ai 서버도 수정하고, user 별로 어디에 돌고 전체로 몇 건이 돌고 있는지 다 기록해야 할 것 같아."
- "ai 키 별로 몇 개가 남았는지", "ai 기록 탭 첫 화면은 대시보드로", "제목은 단어 형태로", "ai 키별로 한도랑 사용량 다 보여야 할 것 같아."

## 결정
- AI 서버는 Vercel에서 요청마다 따로 떠서 메모리로는 "지금 도는 중"을 알 수 없음 → Supabase에 `ai_runs` 표를 새로 둠. 화면 요청 하나 = 한 줄. 시작할 때 running, 끝나면 ok·error (`ai_run_start`, `ai_run_end` 함수, 사용자 토큰으로 부름).
- 기존 `ai_calls`(단계별, 끝날 때 한 번에)는 그대로 두고 같은 request_id로 이어 봄.
- 쓰기 제한: 로그인한 사람이 함수를 직접 불러 가짜 줄을 넣을 수 있어서, 하루 줄 수를 오늘 AI 사용 횟수(최대 100)까지로 묶음. 끝은 본인의 running 줄만 바꿈.
- 끝을 못 남긴 실행(서버가 중간에 멈춤)은 표를 고치지 않고, 관리자 앱이 330초(서버 최대 실행 300초 + 여유)가 넘으면 "끊김"으로 보여 줌.
- `/ai/read`의 큰 파일 가져오기는 같은 요청의 준비 일이라 실행으로 세지 않음 (`track=False`).
- 관리자 앱: AI 기록 메뉴 맨 앞에 대시보드. ① 최근 5분 안에 쓴 사람(사용자 id 앞 8자)과 지금 하는 일 ② 기능 8개 카드(도는 중이면 테두리·점 깜빡임, 오늘 횟수·오류·끊김, 누르면 호출 기록) ③ 최근 실행 30건. 화면을 보고 있을 때만 5초마다 다시 부름.
- "움직임 줄이기" 설정에서는 테두리 번짐을 끄고 점만 밝기로 천천히 깜빡임 (도는 중인 건 알아야 하므로).
- 정리 작업 "오래된 AI 호출 기록"이 `ai_runs`도 같은 기간으로 지움. 표 둘러보기에 `ai_runs` 추가.
- 첫 화면: 대시보드을 **대시보드**로 바꾸고 접속자·에이전트·키·최근 실행을 한 화면에 둠. 메뉴·탭·제목을 단어형으로 (AI/데이터/테스트, 대시보드/상태/호출/사용량/품질, 표/정리/시험 계정/작업 기록, 실행/결과/비교, 접속자/에이전트/키 등).
- 키별 사용량: 서버가 Gemini 키 1번만 쓰고 `_2`·`_3`은 읽기만 하고 있었음. 사용자 선택("넘어가기도 추가")에 따라, 429를 받은 키는 60초 쉬게 하고 같은 질문을 다음 키로 다시 부르게 함. 호출 기록에 키 번호(`key_slot`)만 남김 (`ai_calls_v2.sql`). 이 SQL 전에 서버가 먼저 배포돼도 기존 함수가 모르는 값은 무시하므로 기록은 그대로 남음.
- 한도: 공식 문서에서 "한도는 키가 아니라 프로젝트마다", "하루 한도는 태평양 시간 0시에 다시 참"을 확인 (https://aistudio.google.com/docs/rate-limits, 2026-12-14). 모델별 무료 하루 횟수는 로그인해야 보이는 화면(https://aistudio.google.com/rate-limit)에만 있어 가져오지 못함 → 관리자 앱 `GEMINI_RPD`에 사람이 넣고, 비우면 "한도 모름". Cloudflare는 하루 그림 장수(기본 68, `.env.example` 계산값).
- Gemini의 "오늘"은 태평양 시간, Cloudflare는 UTC로 셈. Windows에 시간대 자료가 없어 태평양 시간은 서머타임 규칙으로 계산 (패키지를 더하지 않음).
- 대시보드의 실행 정보는 5초, 키·사용량은 무거워서 30초마다 다시 불러옴.
- 고르지 않은 것:
  - 관리자 앱만 고쳐 "방금 끝난 호출"을 보여 주기: 긴 작업이 도는 동안 불이 안 들어와서 요청과 맞지 않음.
  - 단계(지시문)마다 지금 어디쯤인지 남기기: 요청마다 Supabase 쓰기가 많이 늘어서 이번엔 요청 단위만. 단계는 끝난 뒤 `ai_calls`로 봄.
  - 키 넘기기 없이 기록만 하기: 2·3번 키가 늘 0으로 보여 의미가 없음 (사용자가 넘기기를 고름).
  - `tzdata` 패키지 추가: 규칙 계산으로 충분하고 의존성이 늘지 않음.
  - 웹 페이지 접속(AI를 안 부르는 방문)까지 세기: 웹은 정적 파일이라 서버가 모름. "최근 5분 안에 AI를 쓴 사람"으로 정함.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/sql/ai_runs_v1.sql` | `ai_runs` 표, `ai_run_start`·`ai_run_end` 함수 |
| 수정 | `apps/server/src/api/ai.py` | `run`·`answer`가 시작·끝을 남김, 큰 파일 가져오기는 `track=False` |
| 수정 | `apps/server/src/supabase.py` | `run_start`, `run_end` (3초까지 기다림, 실패해도 답은 그대로) |
| 수정 | `apps/server/src/agent/calls.py` | `request_id()` |
| 추가 | `apps/server/tests/test_runs.py` | 실행 기록 테스트 |
| 추가 | `apps/server/sql/ai_calls_v2.sql` | `ai_calls.key_slot`과 그것을 받는 `log_ai_call` |
| 수정 | `apps/server/src/agent/llm.py` | Gemini 키 여러 개, 429면 다음 키, 키 번호 기록 |
| 수정 | `apps/server/tests/test_calls.py` | 키 넘기기 테스트 |
| 수정 | `apps/admin/.env.example` | `GEMINI_RPD`, `CLOUDFLARE_DAILY_IMAGES` |
| 수정 | `apps/admin/src/api/ai.py` | `/api/live`, `/api/keys` |
| 수정 | `apps/admin/src/api/data.py`, `apps/admin/src/config.py` | 정리 작업·표 둘러보기에 `ai_runs` |
| 수정 | `apps/admin/web/index.html`, `admin.js`, `admin.css` | 대시보드(접속자·에이전트·키·최근 실행), 5초 새로고침, 깜빡이는 카드, 단어형 제목 |
| 추가 | `apps/admin/tests/test_live.py` | 대시보드 API 테스트 |
| 수정 | `README.md`, `apps/server/README.md`, `apps/admin/README.md` | 기능, SQL 실행 순서 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| AI 서버 테스트 | `pytest -q` (apps/server) | 통과 (151개) |
| 관리자 앱 테스트 | `pytest -q` (apps/admin) | 통과 (39개) |
| 키 넘기기 | 가짜 Gemini로 429 → 다음 키, 쉬는 키 건너뛰기, 모든 키 429 | 통과 |
| 태평양 시간 | 서머타임 시작·끝 앞뒤 시각 | 통과 |
| 대시보드 "키" | 지어낸 호출 기록(키 1·2·3, Cloudflare)으로 로컬에서 띄움 | 통과: 모델별 사용/한도/남은 횟수와 막대, 안 쓴 3번 키는 미사용, 앱 한도 43/500·31/100 |
| 다른 메뉴 | 모든 탭을 차례로 열어 봄 | 통과 (품질은 지어낸 데이터에 요청 id가 없어 오류, 실제 데이터와 무관) |
| admin.js 문법 | `node --check` | 통과 |
| 대시보드 실행 정보 | 지어낸 실행 기록 6건으로 로컬에서 띄움 (실제 Supabase 안 부름) | 통과: 사용자 3명, 실행 중 2건, 도는 카드 2개 깜빡임, 15분 된 running은 끊김, 5초마다 시각이 바뀜, 카드를 누르면 그 기능의 호출 기록 |
| 움직임 줄이기 설정 | 같은 화면에서 계산된 스타일 확인 | 통과 (카드 번짐 꺼짐, 점은 2.4초로 깜빡임) |
| 실제 Supabase에서 함수 동작 | SQL 실행 뒤 브랜드 웹에서 AI 사용 | 미확인 |

## 남은 일
- Supabase SQL Editor에서 `apps/server/sql/ai_runs_v1.sql`, `apps/server/sql/ai_calls_v2.sql` 실행 (사람). 실행 전에는 서버가 경고만 남기고 AI 답은 그대로.
- AI Studio Rate Limit 화면에서 모델별 하루 횟수를 보고 관리자 앱 `GEMINI_RPD`에 넣기 (사람) `[확인 필요]`.
- `GEMINI_API_KEY_2`·`_3`이 서로 다른 Google 프로젝트의 키인지 확인 `[확인 필요]`.
- AI 서버 배포 뒤 실제 요청으로 대시보드에 불이 들어오는지 확인.
