# 다음에 붙여 넣을 프롬프트 (물결 2~4) — 자율 규칙 포함

- 2026-12-16. 먼저 열 3개(창1 관리자 웹, 창2 시험 틀, F0 기반)는 [20261216_paste_prompts_v1.md](20261216_paste_prompts_v1.md)에 있습니다. 이 파일은 **그 다음 창**들입니다. 블록 안에 자율 규칙이 이미 들어 있어 통째로 복사해 붙이면 됩니다.
- 열 때의 순서와 조건은 제목 아래에 적었습니다. 선행 PR이 병합된 뒤에 엽니다.
- 블록 안 지시문은 [window_prompts_v1.md](20261216_window_prompts_v1.md)와 같고(자율 규칙만 앞에 붙임), 읽을 문서는 모두 dev에 있습니다.
- 트랙 창(T)은 시험을 만들고 알려진 고장을 고칩니다. 새 기능·에이전트는 F 창이 만듭니다. 트랙 창은 시험 틀(`e2e_common.py`의 `@case`)을 그대로 씁니다.


# 물결 2 — 창1·창2·F0가 병합된 뒤 (동시에 최대 5~6개)

## 1. F1 — 샘플 문의 보내기 (sendAsk)

열 조건: F0 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
도매몰(apps/optical)의 샘플 문의 보내기 sendAsk(form)를 만들어 줘. 지금은 mall.js의 폼 제출이 sendAsk를 부르는데 정의가 없어 문의가 안 가.
설계는 docs/agent/20261215_data_and_features_v2.md 6-5-1 (경우 3가지, 공통 처리, 오류 메시지, 중복 23505, 표 없음 PGRST205·42P01, 연락처 비면 막기).
inquiries 표 규칙은 apps/server/sql의 proposals_v1.sql 등 기존 SQL을 먼저 읽고, 칸이 부족하면 새 SQL 파일로 (적용은 내가 함).
카탈로그 문의는 받고 싶은 샘플(제품·색)을 문의 글에 자동으로 적어 줘(300자), items jsonb는 2차.
브랜드 웹의 받은 문의 화면(apps/web)에서 그 문의가 보이는지도 확인해 (브랜드 화면 고치는 건 이 PR에서 최소만).
시험: 안경원 E2E에 이 흐름을 더하되 T6-03(ready=True로 올림)은 T6 창과 겹치지 않게 PR 설명에 적기만 해. 실제 사용자 연락처 대신 지어낸 값만 써.
이 창의 끝나는 기준: 안경원이 샘플 문의를 보내면 브랜드 웹에서 문의가 보임(지어낸 계정 둘로 확인).
최신 dev에서 worktree·브랜치(feat/안경원-send-ask)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 2. F2 — 브랜드 상세페이지 제작 (A3~A8)

열 조건: F0 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
브랜드 웹의 상세페이지 제작 에이전트를 v7대로 만들어 줘. 읽을 것: docs/agent/20261215_agent_master_v7.md 1절 표의 A3~A8, 3-1·3-2(흐름),
5절 지시문 전문, docs/agent/20261211_page_make_v1.md(지금 상세페이지를 만드는 구조), docs/agent/20261215_data_and_features_v2.md 6-3(직접 편집기와 AI 제작 HTML).
단계마다 PR 하나씩: ① A3 사진 분석 확장, A4 요약·공통 틀 ② A5 홍보 기획, A6 카피, A7 디자인 HTML (data-block 구역 표시, 편집기가 구역 단위로 다룸) ③ A8 이미지와 자산 이력, X2 image_check.
지금 dev에 있는 /ai/look, /ai/copy, /ai/design 응답은 바꾸지 말고 새 길로 만들어 이어붙여. 기능이 안정되면 옛 길을 지우는 건 F7에서.
상세페이지 저장 위치는 docs/agent/20261215_done_criteria_v3.md 9절 결정(T3 창과 같은 결정)을 따라. T3 창이 send_flow.js 링크 부분을 고치니 그 파일은 건드리지 마.
시스템 프롬프트는 apps/server/src/agent/prompts/에만, 바꾸기 전후 응답 예시를 PR에. 이미지는 지어낸 안경 사진으로만 확인.
켜지는 기준: T3-01~T3-05, T9 일부. 끝나는 기준은 PR마다 지어낸 브랜드 하나로 A3→A7이 이어져 상세페이지 한 장이 나오는 것.
apps/admin·apps/optical은 건드리지 마. F0 병합 뒤 최신 dev에서 worktree·브랜치(feat/서버-page-agents)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 3. T7 계정

열 조건: 창2 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T7(계정)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T7인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T7 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t7_*.py, 하네스: apps/server/tests/harness/cases/t7_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
탈퇴(두 웹), 안경원 아이디 찾기 안내, 비밀번호 규칙 통일, 안경원 PASSWORD_RECOVERY. 인증번호 시험은 관리자 앱 /api/tests/otp가 생기기 전까지 skipped.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t7-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 4. T9 제품군·이미지

열 조건: 창2 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T9(제품군·이미지)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T9인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T9 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t9_*.py, 하네스: apps/server/tests/harness/cases/t9_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
분류 값 사전(done_criteria_v3 9절)을 먼저 정해 두 웹이 같은 값을 쓰게. products_db.js는 T6보다 먼저 병합. 운영 안경원 웹의 깨진 제품 사진 6장은 dev에 고침이 있는지 먼저 확인.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t9-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 5. T3 상세페이지

열 조건: 창2 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T3(상세페이지)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T3인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T3 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t3_*.py, 하네스: apps/server/tests/harness/cases/t3_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
직접 올린 사진이 있어도 공유 링크가 비지 않게. 상세페이지 저장 위치는 done_criteria_v3 9절 결정대로. send_flow.js는 링크 부분만 고치고 T5보다 먼저 병합.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t3-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 6. T1 매칭

열 조건: 창2 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T1(매칭)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T1인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T1 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t1_*.py, 하네스: apps/server/tests/harness/cases/t1_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
매칭은 브랜드 웹과 안경원 웹이 같은 점수를 쓰게. 하네스 shops 입력 모양을 서버와 맞추기(cases_v1.json:20 ↔ tasks.py:226-227). T1-08~12(안경원 그룹핑 운영)는 docs/agent/20261216_shop_grouping_ops_v1.md대로 만들되 기능이 생기기 전까지 ready=False. 그룹을 가리키는 카탈로그·메일 초안 표를 만들 때는 스냅샷 칸(group_set_id, group_key, group_snapshot, group_change, resolution)을 처음부터 함께 넣을 것(나중에 넣으면 이미 만든 것의 구성을 알 수 없음).
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t1-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 7. T2 파일 → 글 뽑기 → 추천

열 조건: 창2 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T2(파일 → 글 뽑기 → 추천)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T2인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T2 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t2_*.py, 하네스: apps/server/tests/harness/cases/t2_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
ai.js는 이 트랙만 고침. 7개째 파일이 조용히 빠짐, 일괄 올리기에서 4MB 넘는 파일의 저장소 저장을 건너뜀, 연도 상한 2026을 고침.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t2-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```


# 물결 3

## 8. F3 — 안경원 입력·AI 맞춤 추천·문의 초안 (B1~B7)

열 조건: F0·F1 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
도매몰(apps/optical)의 안경원 쪽 에이전트를 v7대로 만들어 줘. 읽을 것: docs/agent/20261215_agent_master_v7.md 1-0절(찾는 안경 여러 개), 1절 표의 B1~B7,
3-2(안경원 입력 흐름)·3-5·7절(화면 ↔ 에이전트)·9절(shop_wants·shop_want_talks·shop_picks 표)·10절 5·5b·6단계.
단계마다 PR 하나씩: ① shop_wants(전체 1장 + 세부 카드 최대 6장)와 지금 shops.want 옮기기, 직접 고르기 화면 ② B4 이야기로 찾는 안경(최대 2번 되물음), B7 사진으로 찾는 안경,
   B1 매장 사진 읽기, B2 자료·폼 읽기, B3 소개글 초안 (AI 초안은 안경원이 [맞아요]를 눌러야 적용) ③ B6 AI 맞춤 추천: 지금 /ai/brands(apps/server tasks.py)를 shop_picks로 키우고, 입력이 바뀔 때·[다시 추천]일 때만 AI를 부르고 그 사이엔 저장본, 실패하면 규칙 추천
   ④ B5 문의 초안(F1의 sendAsk가 병합된 뒤): 초안만 만들고 안경원이 고쳐 보냄, X1이 제품·색이 실제 목록에 있는지 검사.
음성 입력은 만들지 않음. 참고 사진 공개는 기본 끔(카드마다 켜면 브랜드에게 보임). 안경원이 쓴 글은 AI에 넘기기 전에 X3로 이메일·전화를 가려.
SQL은 apps/server/sql/shop_wants_v1.sql 등 새 파일로 (적용은 내가 함). 시스템 프롬프트는 prompts/에만, 바꾸기 전후 응답 예시를 PR에.
T7 창이 로그인·탈퇴·비밀번호를, T9 창이 분류 값 사전을 고치니 그 파일은 건드리지 마.
켜지는 기준: T8-01·02(B1), T1·T2 일부, T6-03(F1과 함께). 끝나는 기준은 단계마다 지어낸 안경원으로 확인.
apps/admin·apps/web은 건드리지 마. F0·F1 병합 뒤 최신 dev에서 worktree·브랜치(feat/안경원-shop-agents)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 9. 검토 작업 창 (Claude 검토)

열 조건: 창1의 검토 API(D단계) 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
GitHub Actions에서 Claude Code가 한 라운드를 사람 검토자처럼 빡세게 검토하는 작업을 만들어 줘.
읽을 것: docs/agent/20261215_done_criteria_v2.md 6-2(검토 방법), v3 4절(UI 평가 두 입장), docs/plan/20261215_admin_page_needs_v2.md 2-6(review-bot 열쇠),
표는 apps/admin/sql/admin_v3.sql의 test_reviews·review_sheets·ui_reviews.
만들 것: ① .github/workflows/test-review.yml ② 검토 지시문 test_review.md, ui_review.md (위치는 .github/review/ 아래 새로, README에 적기)
③ 결과를 관리자 앱 POST /api/reviews로 보내기 (REVIEW_BOT_TOKEN만 씀).
규칙: 시험마다 검토표(review_sheets)를 쓰고 인용이 없는 '예'는 통과가 아님, 보류는 통과가 아님, 심각 지적은 다시 한 번 봄.
AI 답 원문은 Actions artifact(harness-out.json)에서만 읽고 DB에 넣지 않음. 지어낸 시험 데이터만 인용(200자까지).
첫 라운드에서는 사람 검토 20개와 맞춰 보는 보정을 위해 Claude 판정을 숨겨 둔 채 저장 (관리자 웹 보정 화면과 맞춤).
GitHub Secrets ANTHROPIC_API_KEY, REVIEW_BOT_TOKEN은 사람이 넣음: 없으면 어디에 넣어야 하는지 PR 설명에 적기.
창1·창2·트랙 파일은 건드리지 마. 최신 dev에서 worktree·브랜치를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 10. T5 홍보 메일

열 조건: T3 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T5(홍보 메일)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T5인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T5 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t5_*.py, 하네스: apps/server/tests/harness/cases/t5_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
T3 병합 뒤 시작. Gmail 임시보관함은 가짜 처리로 시험하고, 실제 저장(T5-06)은 수동 한 번. Google 클라이언트 id가 비어 단추가 꺼진 것(auth_config.js:12)은 설정 문제이니 코드는 고치지 말고 PR 설명에 적어.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t5-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 11. T6 두 웹 연결

열 조건: T9 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T6(두 웹 연결)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T6인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T6 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t6_*.py, 하네스: apps/server/tests/harness/cases/t6_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
T9 병합 뒤 시작. 견본 사진(sample:s2)이 도매몰에서 깨지는 것, MALL_OPEN=false 안내 문구를 고쳐. sendAsk 구현은 F1 창이 하니, F1이 병합되면 T6-03을 ready=True로 올려.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t6-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 12. T8 매장 사진 → 매장 정보

열 조건: T7 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T8(매장 사진 → 매장 정보)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T8인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T8 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t8_*.py, 하네스: apps/server/tests/harness/cases/t8_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
T7 병합 뒤 시작. 매장 사진 읽기 기능(B1 shop_look)은 F3 창이 만들어. 이 트랙은 시험만 만들고, F3가 병합되기 전까지 ready=False로 두었다가 병합되면 True로 올려.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t8-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 13. T4 카탈로그

열 조건: T2 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
트랙 T4(카탈로그)을 맡아 줘. 기준은 apps/admin/sql/check_items_v1.json에서 track이 T4인 것,
설명은 docs/agent/20261215_done_criteria_v3.md 2절, 고칠 수 있는 파일은 같은 문서 3-2의 T4 줄.
① 기준마다 case_names 이름 그대로 시험을 만들어 줘 (E2E: apps/web/tests/e2e/cases/·apps/optical/tests/e2e/cases/의 t4_*.py, 하네스: apps/server/tests/harness/cases/t4_*.json).
   창2가 만든 공통 틀(.github/scripts/e2e_common.py)의 @case(track, items, ready)를 그대로 써.
② docs/agent/20261215_test_features_v1.md의 "실패 예상"에 적힌 것 중 이 트랙 것을 고쳐 줘.
③ 기능이 아직 없는 기준은 ready=False로 두고 미구현으로 기록돼 있는지 확인해 줘.
T2 병합 뒤 시작. 견본 표지 사진 crossOrigin, 웹 카탈로그 링크에 실제 사진이 들어가게.
다른 트랙 파일·공통 틀·apps/admin은 건드리지 마. 작은 결정은 done_criteria_v3 9절대로.
PR 본문 "수용 기준 검증"에 기준 번호별 결과(통과·실패·미구현·미확인)를 적어. 지어낸 데이터만 써.
최신 dev에서 자기 worktree·브랜치(test/t4-... 또는 feat/...)를 만들고, 커밋·PR은 내가 말할 때만 해.
```


# 물결 4

## 14. F4 — 매칭과 문의 정리 (C1, D1)

열 조건: F2, F3 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
브랜드 웹의 매칭(C1)과 받은 문의 정리(D1)를 만들어 줘. 읽을 것: docs/agent/20261215_agent_master_v7.md 1절 C1·D1, 3-3·3-4·3-5(찾는 안경 카드별 매칭), 5-4(문의 의도가 매칭 interest로),
9절(match_results, inquiry_notes), 10절 7·8단계. 이미 있는 브라우저 PageRank 매칭과 /ai/shops는 지우지 말고 새 길로 이어붙여.
① C1: 제품 1개 × 안경원 10곳을 한 호출로, 카드별 fit_by_want와 가장 맞는 카드(best_want)로 match_results 저장. 코드가 카드 priority 가중치(1:1.0, 2:0.85, 3:0.7)와 전체의 avoid 조건을 적용. 입력이 같으면 input_hash로 저장본 재사용.
   브랜드 웹과 안경원 웹이 같은 점수를 쓰게 (T1 창이 시험을 만드니 시험은 건드리지 말고, 켜지는 기준 번호를 PR에 적기).
② D1: 받은 문의 ≤20건을 요약·의도(want_id 포함)·우선순위로 inquiry_notes에 저장, 브랜드만 읽음, 문의 원문은 다시 저장하지 않음, 열 때만 돎. 의도는 브랜드 쪽 요청에서만 읽어 안경원이 꾸며 낼 수 없게.
D2 답장 초안은 2차라 만들지 마. SQL은 apps/server/sql/match_notes_v1.sql 새 파일(적용은 내가 함).
F2(제품·승인 제품 읽기)와 F3(shop_wants)이 병합된 뒤 시작. 켜지는 기준: T1-01~07.
apps/admin·apps/optical은 건드리지 마. 최신 dev에서 worktree·브랜치(feat/서버-match-digest)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 15. F5 — 안경원 그룹 묶기·추천 카드 (C2)

열 조건: F4 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
브랜드 웹의 안경원 그룹 묶기(C2)와 추천 카드를 만들어 줘. 읽을 것: docs/agent/20261216_shop_grouping_ops_v1.md 전체(운영 설계, 이 문서가 v7 3-3의 "바뀌면 다시 묶기 추천"을 대체함),
docs/agent/20261215_agent_master_v7.md 1절 C2, 3-3, 3-5, 9절(suggestion_cards).
꼭 지킬 것: 기본은 월 1회 묶기 + 주 1회 점검(코드만, AI 없음), 새 안경원은 승인 없이 지금 그룹에 더함(매칭만),
다시 묶기는 제안 → 변경 비교 화면 → 사람이 [적용]해야 바뀜(버리면 아무것도 안 바뀜), 지금 그룹을 C2 입력에 넣고 코드가 이어 붙임(50% 겹침, 15점 문턱, 30% 큰 변화 표시),
그룹을 가리키는 기록은 스냅샷(group_set_id, group_key, group_snapshot, group_change, resolution)을 가져 이전 기록이 어긋나지 않게, 적용 뒤 "정리할 것" 목록(4-3).
SQL은 apps/server/sql/shop_groups_v1.sql (shop_group_sets, shop_groups, shop_group_members, brand_settings, suggestion_cards 포함, 적용은 내가 함).
카탈로그·메일 초안 표(F6)보다 **먼저** 이 스냅샷 칸이 있어야 해 (그래서 F6보다 앞).
시험은 T1 창이 만드니 건드리지 말고, 켜지는 기준 T1-08~12를 PR에 적어. 단계마다 PR: ① 표·새 안경원 더하기 ② 다시 묶기·비교·적용 ③ 정리할 것·점검 카드·주기 설정.
F4 병합 뒤 최신 dev에서 worktree·브랜치(feat/서버-shop-groups)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 16. F6 — 카탈로그와 홍보 메일 (C3)

열 조건: F5 병합 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
그룹 단위 카탈로그와 홍보 메일을 만들어 줘. 읽을 것: docs/agent/20261215_agent_master_v7.md 1절 A5~A8·C3, 3-3·3-5(카드마다 한 구역), 10절 10·11단계,
docs/agent/20261215_data_and_features_v2.md 3-1(브랜드 웹 화면)·4(두 곳을 잇는 흐름)·6-1(저장 위치), docs/agent/20261216_shop_grouping_ops_v1.md 4절(그룹 바뀔 때 기록).
① 카탈로그: 상세페이지와 같은 파이프라인으로 그룹의 주 카드가 메시지가 되게, PDF. 견본 표지 사진 crossOrigin·웹 카탈로그 링크 사진은 T4 창이 고치니 겹치지 않게 PR에 적기.
② 메일(C3): 안경원마다 병렬로, 카드마다 한 구역("찾으시는 ○○에는 A, B"), 맞는 제품이 없는 카드는 뺌, 그룹 한 번에 승인 → 보내기, 초안은 proposal_drafts.
   proposal_drafts와 카탈로그 표에는 F5의 스냅샷 칸을 넣고, 도매몰 받은 제안 HTML은 "카탈로그 한 권 + 맞춤 메일 + PDF 링크"로.
   Gmail 임시보관함 저장은 T5 창이 시험하니, 그 코드의 모양은 바꾸지 마.
SQL은 apps/server/sql/promo_v1.sql 새 파일(적용은 내가 함). 시스템 프롬프트 변경 전후 응답 예시를 PR에. 지어낸 데이터만.
켜지는 기준: T4-01~04, T5-01~06. F5 병합 뒤 최신 dev에서 worktree·브랜치(feat/웹-catalog-mail)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 17. F7 — 총괄 기획 AI와 정리 (A1)

열 조건: 위 F 창이 모두 병합된 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
총괄 기획 AI(A1)와 정리를 해 줘. 읽을 것: docs/agent/20261215_agent_master_v7.md 1절 A1, 3절(그래프 4개), 10절 12·13단계, 8절(한도).
① 총괄이 에이전트를 부르는 루프(도구 호출 한도, 사람 확인 지점에서 멈춤)와 관리자 앱에서 실행 기록(agent_runs, agent_steps)을 보는 화면에 필요한 읽기 API는 apps/admin 창1이 하니, 이 창은 서버 쪽 기록만 맞춰.
② 정리: kind 칸, 옛 /ai/shops, 틀 선택 코드를 지우되 지우기 전에 지울 목록을 보여 줘서 내가 확인한 뒤에 지워. 코드는 archive로 옮기지 않고 지움.
③ 한도 ai_limits의 test·live 모드가 모든 에이전트에 적용되는지 확인.
위 모든 F 창이 병합된 뒤 시작. 최신 dev에서 worktree·브랜치(refactor/서버-agent-cleanup)를 만들고, 커밋·PR은 내가 말할 때만 해.
```

## 18. n8n 창 (맨 마지막)

열 조건: 위가 다 병합된 뒤

```
작업 규칙:
- 코드 작성, pytest, 로컬 E2E, 린트는 내가 묻지 않아도 돌리고, 실패하면 원인을 찾아 바로 고쳐 다시 돌려. 같은 곳에서 3번 연속 막히면 멈추고 무엇을 해 봤는지 보고해.
- 끝나는 기준은 아래에 적은 기준 번호의 시험이 통과하는 것. 통과 못 하면 이유와 함께 "미통과"로 적어.
- 내가 말하기 전에는 하지 마: ① 운영 Supabase에 SQL 적용 (SQL은 파일만 쓰고 적용 순서를 PR 설명 맨 위에) ② 커밋·푸시·PR·병합 ③ 실제 AI 호출 비용이 드는 시험 (가짜 LLM으로) ④ 파일·코드 삭제 (목록 먼저 보여 주고 확인) ⑤ 프롬프트 변경은 바뀌기 전후 응답 예시를 보여 주고 확인.
- 다른 창의 파일을 고치지 마. 겹치면 멈추고 알려.
- 지어낸 데이터만. 실제 사용자 글·사진·연락처·키·UID·이메일은 저장소·로그에 넣지 마.
- 저장소 루트 폴더가 아니라 최신 origin/dev에서 만든 자기 git worktree에서만 일해 (CLAUDE.md "저장소 작업").
- 참고 문서 중 dev에 아직 없는 것은 읽기만 해 (고치지 마): D:\CJ_AX\llm-02-p2-team05\.claude\worktrees\check-design\docs\agent\20261216_handoff_pack_v1.md (마이너 목록 7절), 같은 폴더의 20261216_window_prompts_v1.md.

---
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절을 읽고 따라 줘.
docs/agent/20261215_done_criteria_v2.md 6-1·6-4대로 n8n 워크플로를 만들어 줘.
순서: 관리자 앱에 점검 만들기(POST) → 라운드마다 브랜치 E2E·안경원 E2E·하네스를 GitHub Actions로 실행 → 끝나기를 기다림(관리자 앱에서 상태 확인) →
검토 작업(test-review) 실행 → 다음 라운드. 10번. 중간에 실패하면 그 라운드를 실패로 기록하고 멈추지 말고 다음으로(단, 같은 곳에서 3번 연속 막히면 멈춤).
쓰는 열쇠는 CHECK_ROBOT_TOKEN 하나뿐 (관리자 앱 API만 부름). 워크플로 JSON은 .github/n8n/ 아래 새로 두고, 열쇠 값은 파일에 넣지 말고 n8n Credential 이름만 적어.
n8n 설치·실행 방법과 사람이 할 일을 .github/n8n/README.md에 적어.
끝나는 기준: 1라운드가 사람 손 없이 돌고 관리자 웹 점검 표의 칸이 채워지며 검토 기록이 보임.
n8n 작업은 apps/admin을 고치지 않음 (필요한 API가 없으면 창1에 부탁하는 글을 PR 설명에 적기). 커밋·PR은 내가 말할 때만 해.
```
