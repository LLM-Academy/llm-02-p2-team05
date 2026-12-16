# 상세페이지 에이전트 1단계 (F2: A3 사진 분석, A4 공통 틀)

- 날짜: 2026-12-16
- 담당: 서버 창 (F0 창에서 이어서)
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/서버-page-agents` (F0 브랜치 `feat/서버-agent-base` 위에서 땀) / PR 315

## 요청
- F2 1단계: v7 1절 A3(사진 분석 확장), A4(요약·공통 틀). 지금 `/ai/look`·`/ai/summary`는 바꾸지 않고 새 길로 만듦. 지시문은 `prompts/`에만, 지어낸 데이터만.

## 결정
- **F0 병합 전에 시작**: F0 PR이 아직 열려 있어 F0 브랜치 위에서 땀. F0가 병합되면 `dev` 기준으로 rebase 필요. [확인 필요]
- 에이전트는 F0의 등록 틀(`@register`)로 만든 첫 사례: `photo_analyze`, `frame`. 응답은 `{out, source}`.
- A3 출력은 데이터 확정표 2-2의 9칸 중 `glasses`(안경인지)를 더한 것. 정해진 값(성별·얼굴형·나이대·마감)은 보기에서만, 글 칸은 길이·개수 제한, 숫자·과장·연락처가 든 줄은 버림. 사진 속 사람은 얼굴형만 일반적으로 적고 누구인지·나이·인종은 말하지 않게 지시문에 적음.
- A4는 요약 카드의 강점 **이름만** 받아 순서를 정하고, AI가 새 강점을 만들거나 지우지 못하게 코드가 막음 (빠뜨린 것은 뒤에 붙임). 말투는 4가지(담백·따뜻·세련·활기).
- AI가 안 될 때: A3는 빈 분석, A4는 받은 순서 그대로 + 담백 + 브랜드 소개 글(검사 통과 시).
- **웹 연결(사용자가 "웹 연결까지"라고 함)**: 화면의 제품·브랜드 정보는 브라우저 저장소(`DB`, `S`)에 있고 DB 표에는 승인(올리기) 때만 들어가므로, 분석·틀도 먼저 거기에 붙이고 승인 뒤 저장. 큰 함수 `publish_product`를 고치지 않고 작은 저장 함수 둘을 따로 둠. 분석·틀 호출이 실패해도 사진 판독·요약·올리기는 그대로 되게 `try/catch`로 감쌈. 화면에 새로 보이는 것은 없음 (확인·고치는 화면은 2단계 이후) `[결정 필요]`.
- 새 SQL: `page_base_v1.sql`(칸 2개 + 저장 함수 2개), `ai_calls_v6.sql`(기록 허용 목록에 새 길·지시문 이름 추가. 안 하면 그 요청의 기록이 통째로 거부됨).
- `products`·`brands`는 anon도 읽는 표라, `analysis`·`frame`도 같은 읽기 범위를 따름 (도매몰에 공개되는 제품·브랜드의 홍보 재료라 문제 없다고 봄) `[확인 필요]`.
- 고르지 않은 것: 기존 `/ai/look`을 새 틀로 옮기기(F7 정리), 사진 분석을 `/ai/look`에 합치기(응답 모양을 바꾸게 됨).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/src/agent/photo_analyze.py` | A3 |
| 추가 | `apps/server/src/agent/frame.py` | A4 |
| 추가 | `apps/server/src/agent/prompts/photo_analyze.md`, `frame.md` | 지시문 (새로 만든 것, 바꾸기 전 글 없음) |
| 수정 | `apps/server/src/api/ai.py` | `/ai/photo_analyze`, `/ai/frame` |
| 추가 | `apps/server/sql/page_base_v1.sql`, `ai_calls_v6.sql` | 칸·기록 허용 목록 |
| 추가 | `apps/server/tests/test_page_read.py` | 17개 |
| 수정 | `apps/server/tests/test_calls.py`, `test_agent_base.py` | 가장 새 `ai_calls_v*.sql`을 보고, 길 이름에 `_` 허용 / 틀 파일이 직접 등록하지 않는지로 바꿈 |
| 수정 | `apps/web/js/ai.js` | `aiAnalyze`(사진 판독 뒤 이어서 호출, 제품에 `analysis`), `aiFrame`(요약 뒤 호출, `DB.frame`) |
| 수정 | `apps/web/js/mall_link.js` | 올리기 성공 뒤 `mlSaveAI`가 저장 함수 두 개 호출 |
| 수정 | `apps/server/sql/page_base_v1.sql` | 본인 줄만 쓰는 `save_product_analysis`, `save_brand_frame` 함수 추가 (`publish_product`는 건드리지 않음) |
| 수정 | `apps/server/README.md` | 설명 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 전체 pytest | `pytest` (F0 뒤 213개 → 232개) | 통과 |
| SQL 문법 | `pglast`로 두 파일 해석 | 통과 (실행 검증 아님) |
| 가짜 LLM으로 두 에이전트 | 모르는 값·숫자·과장·연락처 제거, 기록에 원문 없음, AI 실패 시 대체 | 통과 |
| 실제 AI(Gemini)로 지어낸 안경 사진 분석 | 비용이 들어 하지 않음 | **미확인** |
| SQL 운영 적용 | `page_base_v1.sql` → `ai_calls_v6.sql` 순서로 실행 (2026-12-16, 사용자 승인) | 통과 |
| 적용 결과 조회 | 새 칸 2개, 저장 함수 2개(익명 실행 불가, 로그인 사용자만), 기록 허용 목록에 새 길 포함 | 통과 |
| 로그인 계정으로 저장 함수 실행 | 실제 로그인 필요 | **미확인** |
| 웹 JS 문법 | `node --check ai.js mall_link.js` | 통과 |
| 웹이 두 길을 부르고 올린 뒤 저장 함수를 부르는지 | pytest가 소스 문자열 확인 | 통과 (실행은 아님) |
| 브라우저에서 실제로 사진 올려 분석이 붙는지, 승인 뒤 저장되는지 | 서버·Supabase·Gemini 필요 | **미확인** |
| 웹 E2E(`apps/web/tests/e2e`) | 이 창에서 돌리지 않음 | **미확인** |

## 남은 일
- (완료) 운영 적용: `page_base_v1.sql` → `ai_calls_v6.sql`.
- 분석·틀을 화면에 보여 주고 대표님이 고치게 하는 UI는 2단계 이후.
- F2 2단계(A5~A7), 3단계(A8, X2).
- 켜지는 기준 번호: T3-01~T3-05, T9 일부 중 이 단계로 켜지는 것은 `check_items_v1.json`을 읽어 PR에 적어야 함 `[확인 필요]`.
