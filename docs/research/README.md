<div align="center">

# 🔎 docs/research

**현장 의견(VOC), 산업 구조, 고객 여정, 매칭 기준, 데이터 출처, 구현 점검**

<img src="../images/readme_docs_journey.png" alt="수출 고객 여정 지도" width="620">

</div>

## 먼저 볼 문서

| 문서 | 내용 |
| --- | --- |
| [VOC 의견 모음](voc/20261210_voc_opinions_v1.md) | 현장 의견을 묶은 결과 ([csv](voc/20261210_voc_opinions_v1.csv), [전체 csv](voc/20261210_voc_all_v1.csv)) |
| [현장 설문 응답 (pdf)](voc/20261216_field_survey_response_v1.pdf) | 안경 제조·유통 현장 설문 Google Forms 응답 1건 화면 저장본 (2026-12-16, 27쪽) |
| [안경 산업 실태 분석](valuechain/20261215_eyewear_industry_analysis_v1.md) ([html](valuechain/20261215_eyewear_industry_analysis_v1.html)) | 구조도, 5가지 힘, 가치사슬, KOSIS·DART 수치 |
| [시연 데이터 v3](data/20261211_demo_data_v3.md) | README 시연 제품 M-07 등 지어낸 데이터 설명 |
| [구현 확인표](20261217_implementation_check_v1.md) | 2026-12-17 기준 무엇이 되는지 |

## 이 폴더 바로 아래 (12/17 점검)

| 묶음 | 문서 |
| --- | --- |
| ✅ 구현 상태 | [구현 확인표](20261217_implementation_check_v1.md) · [기술 파트 4개 상태](20261217_tech_four_status_v1.md) · [강조할 점·약한 점](20261217_tech_four_emphasis_gaps_v1.md) · [끊긴 버튼 지도](20261217_button_map_v1.md) |
| 🤖 에이전트로 바꾸기 | [자율 에이전트 계획](20261217_agent_autonomy_plan_v1.md) · [바꿀 목록](20261217_agent_conversion_plan_v1.md) · [AI 사용처와 다시 붙일 것](20261217_ai_rewiring_list_v1.md) |
| 📝 지시문·검수 | [지시문 전체](20261217_prompts_all_v1.md) · [추천 검수 기준 점검](20261217_review_criteria_recommend_v1.md) |

## 하위 폴더

| 폴더 | 넣는 것 | 대표 문서 |
| --- | --- | --- |
| [voc/](voc/) | 현장 의견 조사 결과, 현장 설문 응답 (합치기 전 30개는 `backup/`) | [의견 모음](voc/20261210_voc_opinions_v1.md) |
| [valuechain/](valuechain/) | 산업 밸류체인, 실태 분석, 업계 흐름도 | [대구 안경 밸류체인](valuechain/20261208_daegu_eyewear_valuechain_v1.md) · [업계 흐름도](valuechain/20261215_eyewear_industry_flow_v1.html) |
| [customer/](customer/) | 페르소나 조사, 수출 고객 여정, 페인포인트 | [여정 지도](customer/20261208_export_journey_v1.md) · [페인포인트 v3](customer/20261210_painpoint_v3.md) |
| [matching/](matching/) | 매칭 기준과 레퍼런스 | [안경원 매칭 레퍼런스 v2](matching/20261215_match_reference_v2.md) |
| [category/](category/) | 안경 분류 기준 | [카테고리 기준 조사](category/20261210_eyewear_category_v1.md) |
| [data/](data/) | 자료원 목록, 교차검증, 시연 데이터 CSV, 안경원 DB 보강 | [자료원](data/20261209_sources_v1.md) · [교차검증](data/20261208_crosscheck_v1.md) · [안경원 보강 결과](data/20261215_optical_shops_enrichment_report_v1.md) |
| [reference/](reference/) | 상세페이지 레퍼런스 91곳, 착용 사진 방법, 경쟁사 | [상세페이지 레퍼런스](reference/20261210_eyewear_detail_page_reference_v1.html) · [영업 메일 사진](reference/20261214_sales_message_images_v1.md) |
| [samples/](samples/) | 안경 사양서·주문서 공개 PDF 15개 | [자료 정리](samples/20261214_sample_docs_summary_v1.md) |

수치는 출처와 함께 적고, 확인하지 못한 값은 `[미검증]`으로 둡니다.
