<div align="center">

# 🤖 docs/agent

**AI 에이전트 설계: 구조, 지시문, 매칭, 점검 기준**

<img src="../images/readme_agents_v1.png" alt="AI 에이전트 기능 4개: 파일 읽기, 자료 제작, 양방향 AI 매칭, 영업" width="720">

</div>

## 먼저 볼 문서

| 문서 | 내용 |
| --- | --- |
| [에이전트 재구조화 v7](20261215_agent_master_v7.md) | **지금 설계의 기준.** 에이전트 21개, 흐름 4개, 찾는 안경 카드, AI 맞춤 추천 |
| [AI 설계 문서 v2](20261217_ai_design_docs_v2.html) | 구조도와 기능별 설명 한 장 (바뀐 방향 반영) |
| [AI 안경원 매칭 설계](20261215_shop_match_v1.md) | 제품 ↔ 안경원 점수, 이유, 코드 상한 |
| [완료 점검 설계 v3](20261215_done_criteria_v3.md) | 트랙 10개, E2E·AI 하네스, UI 평가 |

## 문서

| 묶음 | 문서 |
| --- | --- |
| 🧭 전체 설계 | [재구조화 v7](20261215_agent_master_v7.md) · [에이전트 재설계](20261215_agent_redesign_v1.md) · [흐름 구조표](20261215_agent_flow_table_v1.md) · [구조 설계서](20261211_agent_architecture_v1.md) · [전체 아키텍처](20261211_architecture_v1.html) · [AI 설계 문서 v1](20261217_ai_design_docs_v1.html)·[v2](20261217_ai_design_docs_v2.html) |
| 🤝 매칭·추천 | [안경원 매칭](20261215_shop_match_v1.md) · [안경원 쪽 에이전트·매칭·그룹](20261215_shop_agent_match_v1.md) · [안경원 그룹핑 운영](20261216_shop_grouping_ops_v1.md) · [그룹 화면 답변](20261216_group_ui_reply_v1.md) · [브랜드·안경 추천](20261214_brand_recommend_v1.md) |
| 🖼️ 제작 | [상세페이지 만드는 구조](20261211_page_make_v1.md) · [카탈로그·상세페이지 경우의 수](20261215_catalog_detail_cases_v1.md) · [가상 모델 기획](20261211_model_plan_v1.md) · [모델 예시안](20261211_model_gallery_v1.html) |
| 🔧 도구·지시문·키 | [도구와 AI별 구조](20261211_agent_tools_v1.md) · [요약 지시문·검수 기준 v3](20261211_prompts_v3.md) · [받아 올 키 목록](20261211_api_keys_v1.md) |
| ✅ 데이터·점검 | [데이터·기능 확정표 v2](20261215_data_and_features_v2.md) · [완료 점검 v3](20261215_done_criteria_v3.md) · [테스트할 기능 55개](20261215_test_features_v1.md) |
| 🪟 구현 진행 | [구현 창 나누기](20261215_build_sessions_v1.md) · [새 창 킥오프 묶음](20261216_handoff_pack_v1.md) · [총괄 프롬프트](20261216_orchestrator_prompt_v1.md) · [창별 프롬프트](20261216_window_prompts_v1.md) · [붙여 넣을 프롬프트 v1](20261216_paste_prompts_v1.md)·[v2](20261216_paste_prompts_v2.md) |
| 🗂️ 초기 기획 | [에이전트 기획 v3](20261210_agent_plan_v3.md) · [오케스트레이터 v2](20261210_orchestrator_v2.md) · [구성 시안 5개](20261211_agent_concepts_v1.html) |
| 📜 이전 판 | 재구조화 [v1](20261215_agent_master_v1.md)~[v6](20261215_agent_master_v6.md) · 확정표 [v1](20261215_data_and_features_v1.md) · 점검 [v1](20261215_done_criteria_v1.md)·[v2](20261215_done_criteria_v2.md) |

그림은 `images/` (코드 기준 전체 구조도 `images/agent_current_v1.svg`), 고치기 전 판은 `backup/`에 있습니다. 실제 지시문은 [apps/server/src/agent/prompts/](../../apps/server/src/agent/prompts/), 점검 기준 원본은 [apps/admin/sql/check_items_v1.json](../../apps/admin/sql/check_items_v1.json)입니다.
