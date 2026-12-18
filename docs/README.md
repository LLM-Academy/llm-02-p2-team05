<div align="center">

# 📚 docs

**EyeOn의 기획·조사·에이전트 설계·명세 문서**

[작업물 모음 사이트](https://llm-academy.github.io/llm-02-p2-team05/) · [기획 보드](https://llm-academy.github.io/llm-02-p2-team05/docs/plan/board/20261208_board_home_v1.html)

| [페르소나 상세 프로필](https://llm-academy.github.io/llm-02-p2-team05/docs/plan/persona/20261208_persona_profile_v1.html) | [수출 고객 여정 지도](https://llm-academy.github.io/llm-02-p2-team05/docs/research/customer/20261208_export_journey_v1.html) |
| :---: | :---: |
| <img src="images/readme_docs_persona.png" alt="페르소나 상세 프로필" width="380"> | <img src="images/readme_docs_journey.png" alt="수출 고객 여정 지도" width="380"> |

</div>

## 먼저 볼 문서

| 주제 | 문서 |
| --- | --- |
| 🧭 기획 | [서비스 기획](plan/service/20261208_service_plan_v1.md) · [기획 요약](https://llm-academy.github.io/llm-02-p2-team05/docs/plan/service/20261208_plan_brief_v2.html) · [서비스 명세](plan/spec.md) |
| 🖥️ 화면 | [아이웨어 웹 화면](plan/flow/20261211_brand_screens_v1.html) · [라인업 웹 화면](plan/flow/20261211_optical_mall_screens_v1.html) · [관리자 웹 필요 기능](plan/20261215_admin_page_needs_v2.md) |
| 🤖 에이전트 | [에이전트 마스터 v7](agent/20261215_agent_master_v7.md) · [에이전트 구조](agent/20261211_agent_architecture_v1.md) · [AI 안경원 매칭](agent/20261215_shop_match_v1.md) · [브랜드·안경 추천](agent/20261214_brand_recommend_v1.md) |
| ✅ 검증 | [완료 점검 기준 v3](agent/20261215_done_criteria_v3.md) · [데이터·기능 확정표 v2](agent/20261215_data_and_features_v2.md) · [구현 점검](research/20261217_implementation_check_v1.md) |
| 📐 명세 | [로그인](spec/20261211_login_v1.md) · [제품 표](spec/20261214_products_table_v1.md) · [짧은 링크](spec/20261215_short_link_v1.md) · [Gmail 임시 메일](spec/20261215_gmail_draft_v1.md) |
| 🔎 조사 | [VOC](research/voc/) · [밸류체인](research/valuechain/) · [시연 데이터](research/data/20261211_demo_data_v3.md) |
| 🧪 시연 자료 | [예시 자료 묶음 zip](persona/20261218_demo_data_pack_v1.zip) (가상 브랜드 Dalion, 가상 안경원 망원 옵티컬) |

## 폴더

폴더마다 README에 먼저 볼 문서와 파일 목록이 있습니다.

| 폴더 | 넣는 것 |
| --- | --- |
| [plan/](plan/README.md) | 기획·화면 흐름·피드백 (`board/`, `service/`, `ax/`, `persona/`, `flow/`, `feedback/`, `images/`) |
| [agent/](agent/README.md) | 에이전트 설계, 지시문, 점검 기준 (그림은 `agent/images/`) |
| [spec/](spec/README.md) | 기능별 명세 (로그인, 제품 표, 링크, 메일) |
| [research/](research/README.md) | 조사 자료 (`voc/`, `valuechain/`, `customer/`, `category/`, `matching/`, `data/`, `reference/`, `samples/`) |
| [persona/](persona/README.md) | 시연용 가상 자료 (`brand/`, `optical/`), 내려받기 묶음 zip |
| [design/](design/README.md) | 로고 후보, Dalion 시연 이미지·도면 |
| [daily/](daily/README.md) | 일차별 산출물 목록과 제출 원본 |
| [pitch/](pitch/README.md) | 중간 발표 구성안·원고·예상 질문 |
| `images/` | 루트 README와 앱 README에 쓰는 그림·영상 (`readme_*`) |
| `*/backup/` | 고치기 전 옛 판 |
| [git-convention.md](git-convention.md) | Git 협업 규칙 |

## 규칙

- **계속 고쳐 최신으로 유지하는 문서**만 둡니다. 쌓이기만 하는 기록은 `logs/`, 발표 자료는 `presentation/`, 폐기한 문서는 `archive/`.
- 파일명은 `YYYYMMDD_<주제>_v1` (영문 소문자·숫자·`_`). 새 버전은 새 파일(`_v2`)로 만듭니다.
- 문서에만 쓰는 그림은 그 문서 옆 `images/`에 둡니다.
- 시연 자료는 모두 지어낸 값입니다. `persona/`의 파일을 고치면 zip도 다시 만듭니다.
