<div align="center">

# 📐 docs/spec

**기능별 명세: 로그인, DB, 제품 표, 메일, 자동 저장**

<img src="../images/readme_service_structure_v1.png" alt="서비스 구조" width="680">

</div>

## 먼저 볼 문서

| 문서 | 내용 |
| --- | --- |
| [DB 전체 설계](20261215_db_design_v1.md) | 브랜드·안경 매칭 중심 표 구조 |
| [제품 표](20261214_products_table_v1.md) | brands, products, product_colors, product_images, pages |
| [로그인](20261211_login_v1.md) | Supabase 로그인과 키 넣는 순서 |

## 문서

| 묶음 | 문서 |
| --- | --- |
| 🗄️ DB | [DB 전체 설계](20261215_db_design_v1.md) · [제품 표](20261214_products_table_v1.md) · [목업 데이터 v2](20261215_db_mock_data_v2.md) · [DB 데이터 구축 결과](20261215_db_data_build_v1.md) · [데이터 목록](20261209_data_inventory_v1.md) ([csv](20261209_data_inventory_v1.csv)) |
| 🔐 로그인 | [로그인](20261211_login_v1.md) · [간편 로그인 준비](20261209_social_login_v1.md) · [소셜 로그인 SQL](20261211_social_hook_v1.sql) · [인증 메일 문구](20261211_email_templates_v1.html) |
| 📨 메일·링크·저장 | [Gmail 임시 메일](20261215_gmail_draft_v1.md) · [짧은 링크](20261215_short_link_v1.md) · [작업 자동 저장](20261216_work_autosave_v1.md) |
| 🗂️ 초기 에이전트 명세 | [에이전트 명세 v1](20261209_agent_spec_v1.md)·[v2](20261209_agent_spec_v2.md) · [구조 설계](20261209_agent_architecture_v1.md) · [구조도](20261209_agent_structure_v1.html) · [전체 구조](20261209_agent_architecture_v2.html) · [LangGraph 흐름](20261209_agent_graph_v2.html) · [spec 추가 초안](20261209_spec_plan_draft_v1.md) · [문서 맞추기 목록](20261209_doc_alignment_v1.md) |

확정 명세는 [plan/spec.md](../plan/spec.md), 지금 에이전트 설계는 [agent/](../agent/README.md)에 있습니다. 그림은 `images/`.
