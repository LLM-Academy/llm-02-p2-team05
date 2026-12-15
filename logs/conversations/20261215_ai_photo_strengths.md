# 사진으로 테 모양·소재 자동 판독, 강점 AI 추천

- 날짜: 2026-12-15
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/web-ai-photo-strengths` / [확인 필요]

## 요청
- 제품·브랜드·카탈로그 데이터를 받을 때 이미지를 보고 AI가 바로 둥근 테인지 네모인지, 소재 등을 읽게 해 달라.
- 지금은 강점을 직접 고르게 하는데, AI 추천을 넣어 사실상 선택지를 줄여 달라.

## 결정
- 정면 사진을 올리자마자 새 AI `/ai/look`이 종류, 테 모양, 림, 색, 소재를 짐작합니다. 비어 있는 칸만 채우고, 채운 칸은 "사진에서"로 표시합니다. 직접 적은 값은 덮지 않습니다.
- 소재는 사진으로 아세테이트(ac), 앞테 아세테이트+금속 다리(mix), 금속테까지만 고릅니다. 사진으로 티타늄인지 알 수 없어 금속이면 "금속테 (티타늄인지 확인 필요)"로 둡니다. ti·tiall을 사진으로 고르는 것은 지어낸 값이 될 수 있어 하지 않았습니다.
- 카탈로그·파일 올리기(`/ai/read`)도 사진만 있을 때 같은 기준으로 소재를 짐작하도록 지시문을 고쳤습니다.
- 브랜드 강점은 새 AI `/ai/strengths`가 적은 브랜드·제품 정보에서 근거 있는 보기를 3개까지 고릅니다. 화면은 추천을 이유와 함께 위에 두고, 나머지는 "다른 보기"로 접고, "추천대로 모두 고르기" 버튼을 둡니다. 서버가 없으면 규칙(소재, 무게, 색 수, 가격대, 최소 주문)으로 고릅니다.
- 제품 "자랑할 점"은 AI 없이 규칙으로 추천합니다 (무게 18g 이하 → 가벼워요, 다리 베타티타늄 → 탄성). 보기가 적고 근거가 숫자라 AI를 부를 필요가 없다고 봤습니다.
- 고르지 않은 것: 추천하지 않은 보기를 아예 숨기기. 대표님이 다르게 생각할 수 있어 접어 두기만 했습니다.
- 지금 브랜치(`fix/optical-photo-fallback`)의 미커밋 변경을 건드리지 않으려고, 최신 `dev`에서 별도 worktree로 작업했습니다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `apps/server/src/agent/prompts/look_photo.md` | 사진 판독 지시문 |
| 추가 | `apps/server/src/agent/prompts/strengths.md` | 강점 추천 지시문 |
| 추가 | `apps/server/sql/ai_calls_v4.sql` | 호출·실행 기록 허용 목록에 `/ai/look`, `/ai/strengths`, `look_photo`, `strengths` 추가 |
| 수정 | `apps/server/src/agent/tasks.py` | `look_photo()`, `strengths()` |
| 수정 | `apps/server/src/api/ai.py` | `POST /ai/look`, `POST /ai/strengths` |
| 수정 | `apps/server/src/agent/prompts/read_files.md` | 사진만 있을 때 소재 짐작 기준 |
| 수정 | `apps/server/tests/test_ai.py`, `test_calls.py` | 새 AI 시험, 허용 목록 시험을 v4로 |
| 수정 | `apps/admin/src/api/ai.py` | 대시보드 AGENTS에 두 기능 |
| 수정 | `apps/web/js/ai.js` | 사진 판독, 강점 추천(AI·규칙), 추천 보기 화면 |
| 수정 | `apps/web/js/inputs.js`, `screens.js`, `studio.js` | 사진 올리면 바로 판독, "사진에서" 표시, 추천 보기 연결 |
| 수정 | `apps/web/css/inputs.css` | 판독 결과·추천 보기 모양 |
| 수정 | `README.md`, `apps/server/README.md` | 기능 표, 주소 표, SQL 실행 순서 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 시험 | `pytest` (apps/server) | 통과 (174개) |
| 관리자 앱 시험 | `pytest` (apps/admin) | 통과 (39개) |
| 사진 판독 | 예시 사진 `assets/products/dalion/dl02_front.png`를 로컬 서버(로그인 끔)의 `/ai/look`에 보냄 | 통과 (오벌, 풀림, 은색, 금속테) |
| 강점 추천 | 지어낸 브랜드 정보로 `/ai/strengths` 호출, 브라우저 브랜드 정보 화면 | 통과 (소재, 착용감, 디자인 추천, 나머지 2개 접힘) |
| 화면 | 로컬 브라우저에서 사진 판독 결과, "사진에서" 표시, 자랑할 점 추천, "추천대로 모두 고르기" | 통과 |
| 로그인한 실제 업로드 흐름 | - | 미확인 |
| Supabase에 `ai_calls_v4.sql` 실행 | - | 미확인 (실행 전에는 두 기능의 호출 기록만 빠지고 답은 나옴) |

## 남은 일
- Supabase에서 `apps/server/sql/ai_calls_v4.sql` 실행
- 로그인한 상태로 실제 휴대폰 사진을 올려 판독 정확도 확인

## 출처
- `apps/server/src/agent/tasks.py`, `apps/server/src/agent/rules.py`, `apps/web/js/inputs.js`, `apps/server/sql/ai_calls_v3.sql`
