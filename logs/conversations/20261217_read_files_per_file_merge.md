# 파일 올리기 400 오류: 키 읽기와 파일별 읽기·AI 합치기

- 날짜: 2026-12-17
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/server-gemini-keys-read-per-file` / #[확인 필요]

## 요청
- 브랜드 정보 "파일 올리기"에서 "AI가 답하지 못했습니다 (400)"이 난다. 키는 제대로 넣었다.
- Vercel이 쉼표를 못 읽는 것 같다 (Gemini 키를 쉼표로 넣었다).
- 제품별로 따로 AI를 불러 읽고 검수하고, 마지막에 전체에서 AI가 합치게 한다.

## 결정
- 원인 조사: 로컬 `.env`의 키 3개와 두 모델은 일반·스트리밍 호출 모두 200, 글·사진·스캔 PDF·긴 글도 재현되지 않음. 그래서 Vercel 쪽 값이 다르다고 봄. Vercel 로그는 Hobby라 1시간만 남아 이번에는 못 봄 `[확인 필요]`.
- Gemini 키는 쉼표로 여러 개를 적는 방식이 아니었음(쉼표는 Cloudflare 규칙). 한 칸에 쉼표·줄바꿈으로 넣어도 나눠 읽도록 `gemini_keys()`를 고침. 환경 변수를 `_2`, `_3`으로 나눠 넣는 방법도 그대로 됨.
- 400의 사유를 알 수 있게 구글 오류 메시지를 오류 문구와 호출 기록에 남김 (키 모양 글자는 가림).
- `read_files`: 붙여 넣은 글과 파일마다 AI를 따로 부르고 따로 검수. 마지막에 새 지시문 `merge_read`로 AI가 같은 제품 묶기와 겹치는 브랜드 칸의 값 고르기를 번호로만 함(값은 못 만듦). 다른 값은 `conflicts`로 알림. 합치기 AI가 실패하면 이름이 같은 제품만 코드로 합침.
- 고르지 않은 것: AI로 전체를 한 번 더 검수(파일을 다시 다 보내야 해서 요청이 커짐), 파일을 병렬로 읽기(무료 한도와 ContextVar 전달 때문에 순서대로).
- 새 지시문 이름이 호출 기록 SQL 허용 목록에 필요해 `ai_calls_v15.sql`을 만듦. Supabase 적용은 하지 않음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/server/src/config.py` | 키를 쉼표·줄바꿈으로 나눠 읽음 |
| 수정 | `apps/server/src/agent/llm.py` | 구글 오류 사유를 오류 문구·기록에 남김 |
| 수정 | `apps/server/src/agent/tasks.py` | 파일별 읽기·검수, AI 합치기 |
| 추가 | `apps/server/src/agent/prompts/merge_read.md` | 합치기 지시문 |
| 추가 | `apps/server/sql/ai_calls_v15.sql` | 허용 목록에 merge_read |
| 수정 | `apps/server/tests/test_ai.py` | 파일별 읽기·합치기 시험 |
| 수정 | `README.md` | 정보 입력 줄 갱신 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 전체 시험 | `python -m pytest -q tests` (apps/server) | 통과 (511개) |
| 키 나누기 | 쉼표·줄바꿈 값으로 `gemini_keys()` 호출 | 통과 |
| 실제 Gemini로 파일 여러 개 합치기 | - | 미확인 |
| Vercel에서 400이 사라짐 | - | 미확인 |

## 남은 일
- Supabase에 `ai_calls_v15.sql` 실행.
- 배포 뒤 같은 자료로 다시 올려 400 해결 확인. 계속되면 오류 문구에 붙는 사유를 확인.
- `conflicts`를 화면에서 보여 줄지 정함.
