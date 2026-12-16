# 지금 붙여 넣을 프롬프트 3개 (창1 관리자 웹 · 창2 시험 틀 · F0 기반)

- 2026-12-16. PR #308 병합 확인(dev에 `e2e_common.py`·`e2e_optical.yml` 있음). 새 창을 3개 열고 **코드 블록 전체**를 그대로 붙여 넣습니다. 자율 규칙과 참고 경로가 이미 들어 있어 더 붙일 것이 없습니다.
- 세 창은 서로 다른 파일만 고칩니다: 창1 `apps/admin/**`, 창2 `.github/scripts`·`tests`·`workflows`, F0 `apps/server/**` (SQL 포함).
- 다음 창(F1·F2·트랙 T1~T9)은 이 셋이 병합된 뒤에 엽니다. 프롬프트는 [window_prompts_v1.md](20261216_window_prompts_v1.md)에 있고, 앞머리에 같은 자율 규칙을 붙입니다.

## 1. 창1 — 관리자 웹

새 창에서 이 블록을 붙여 넣기. 제일 먼저 대시보드 멈춤(0단계)부터 봅니다.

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
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절·2절·3절을 읽고 따라 줘.
관리자 웹(apps/admin)을 docs/plan/20261215_admin_page_needs_v2.md 11절의 순서 A → B → C → D → E로 만들어 줘.
읽을 것: 화면 구성 docs/plan/20261215_admin_page_screens_v1.md, 표 apps/admin/sql/admin_v2.sql·admin_v3.sql (Supabase에 이미 적용돼 있음. 칸을 바꾸려면 새 파일 admin_v4.sql로 쓰고 적용은 내가 함),
기준 목록 apps/admin/sql/check_items_v1.json, 결과 JSON 모양 build_sessions_v1.md 3절.

0단계 (제일 먼저, 작은 PR 하나): 운영 관리자 앱의 AI > 대시보드가 "불러오는 중..."에서 안 끝나. 로그인은 되는 상태야(ADMIN_USER_IDS).
apps/admin/web/admin.js의 SCREENS.dashboard가 /api/live, /api/keys, /api/usage를 부르는데 어디서 멈추는지 로컬에서 재현해 원인을 찾고(ADMIN_LOGIN=off, 가짜 Supabase),
오류가 나면 화면에 이유가 보이게 고쳐. 운영 DB의 ai_runs(88행)·ai_calls(132행) 표는 있는 것을 확인했고, ai_usage 표가 있는지는 [확인 필요].

이어서 (묶음마다 PR 하나):
A 계정·팀: auth.py가 팀원 표(admin_members)를 읽어 역할(owner·reviewer·viewer)로 확인하고, ADMIN_USER_IDS는 팀원 표가 비었을 때만 쓰는 비상 열쇠로. 팀 탭(초대 링크는 화면에 한 번만 보여 주고 메일은 보내지 않음). 작업 기록(admin_actions)에 actor_kind·role.
B 점검 표: check_items_v1.json을 check_items 표에 넣고, 점검 만들기·결과 받기 API. 로봇 열쇠는 TEST_REPORT_TOKEN, CHECK_ROBOT_TOKEN, REVIEW_BOT_TOKEN을 서로 다른 값으로.
C 홈·점검 화면, D 검토·보정·승인, E AI·데이터 정리.

apps/admin/** 만 고쳐. 완료 기준은 AW-01~09(needs_v2 8절)와 AS-01~07(screens_v1 9절). pytest는 가짜 Supabase·GitHub로.
비밀 키는 apps/admin에만 두고 화면·로그에 값을 내보내지 마. apps/admin/README.md와 루트 README를 바뀐 만큼 고쳐.
브랜치는 feat/관리자-... 로, 커밋·PR은 내가 말할 때만 해.
```

## 2. 창2 — 시험 공통 틀 (이어받기)

새 창에서 이 블록을 붙여 넣기. PR #308은 병합됐으니 최신 dev에서 시작합니다.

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
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절·2절·3절을 읽고 따라 줘.
시험 공통 틀(docs/agent/20261215_done_criteria_v3.md 3-1의 0단계)의 나머지를 끝내 줘.
PR #308이 dev에 병합돼 있어: .github/scripts/e2e_common.py(시험 등록 @case, 단계 화면 저장, 깨진 이미지 모으기, unimpl 처리),
apps/web/tests/e2e/cases/ 와 apps/optical/tests/e2e/ 의 트랙 파일, .github/workflows/e2e.yml·e2e_optical.yml 이 이미 들어 있어. 이걸 먼저 읽고 이어서:
① 하네스를 트랙별 파일(apps/server/tests/harness/cases/t<n>_*.json)로 나누고, AI 답을 harness-out.json artifact로 남기고, ready:false는 건너뛰며 미구현으로 기록. 옛 하네스 이름 5개는 그대로.
② .github/scripts/report_tests.py가 detail(track, items, shots, broken_images, page_errors, output_ref)과 unimpl을 그대로 관리자 앱에 보내게.
③ 시험 자료 apps/server/tests/fixtures/ (지어낸 것만, done_criteria_v3 7절): 안경원 A·B·C와 정답표, 지어낸 사양서·사진 목록.
④ 시험 이름·items를 apps/admin/sql/check_items_v1.json에 맞추기 (예: 안경원의 images_optical이 T9-03). 옛 시험 이름은 그대로 둠.
결과 JSON 모양은 build_sessions_v1.md 3절. apps/admin/** 와 기능 코드는 건드리지 마.
GitHub Actions에서 workflow_dispatch로 한 번 실제로 돌려 결과를 PR에 적어 (내가 말하기 전에 푸시는 못 하니, 돌릴 수 있는 시점에 알려 줘). 안경원 시험 계정 Secret이 없으면 로그인 시험은 skipped가 정상.
끝나는 기준: 빈 트랙으로 두 웹 E2E와 하네스가 돌고 결과 파일이 그 모양, apps/server pytest 통과.
브랜치는 test/공통틀-... 로, 커밋·PR은 내가 말할 때만 해.
```

## 3. F0 — 기능·에이전트 기반

새 창에서 이 블록을 붙여 넣기. 이게 병합돼야 F1(샘플 문의 보내기)·F2(상세페이지 제작)를 엽니다.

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
먼저 CLAUDE.md와 docs/agent/20261215_build_sessions_v1.md 0절·2절을 읽고 따라 줘.
에이전트 기능을 올릴 기반(v7 10절 0단계)을 만들어 줘.
읽을 것: docs/agent/20261215_agent_master_v7.md 6절(공통 규칙)·8-1(한도 ai_limits)·9절(DB)·10절 0단계, docs/agent/20261215_data_and_features_v2.md 0절(조사로 알게 된 것)·2-5·2-6, docs/agent/20261216_window_prompts_v1.md의 F0 줄.
만들 것 (각각 따로 커밋, 한 PR):
① 안경원 회원 확인: members 역할을 확인하고 shops를 안경원 회원만 읽게. 지금은 로그인한 누구나 연락처·소개글·요구 글을 읽는 문제 (데이터 확정표 0절 6번, members_v1.sql 14줄·proposals_v1.sql 63-65줄 근거). SQL은 apps/server/sql/shops_guard_v1.sql.
② agent_steps·agent_runs 기록 틀(원문 없이 요약만), prompt_versions, ai_limits(test·live 모드, 숫자는 시작값). SQL은 apps/server/sql/agent_base_v1.sql.
③ 서버 쪽: 에이전트를 새 파일로 등록하는 틀 (이름, 입력 모양 검사, 도구 호출 한도, 실패하면 규칙으로 대신하기), X3 rules.mask (이메일·전화 가림), X1 check_rules의 뼈대.
④ 지금 /ai/* 응답과 이름은 바꾸지 마. 기존 apps/server pytest가 그대로 통과해야 해.
pytest는 가짜 LLM·가짜 Supabase로. SQL은 파일만 쓰고 운영 DB에 적용하지 마 (적용할 순서를 PR 설명 맨 위에 적기).
apps/admin, apps/web, apps/optical은 건드리지 마. 브랜치는 feat/서버-agent-base 로, 커밋·PR은 내가 말할 때만 해.
```
