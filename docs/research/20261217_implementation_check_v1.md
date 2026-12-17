# 구현 확인표 (2026-12-17, 브랜치 feat/server-agent-planner)

기준: 구조도 v4(`presentation/20261218/backup/20261217_ai_tech_diagrams_v4.pptx`). 서버 시험 534개 통과(`apps/server`, `python -m pytest -q`). **시험은 모두 가짜 AI로 돌렸고, 실제 Gemini·Cloudflare·Supabase 실행은 한 번도 하지 않았습니다 `[미검증]`.**

## 1. 기능별 확인표

| 구조도 항목 | 코드 위치 | 시험 | 상태 |
| --- | --- | --- | --- |
| 도구 상자(허용·반복금지·횟수·서버값 막기, 승인/보내기 도구 없음) | `src/agent/tools.py` (`Toolbox`) | `test_promo_maker.py::test_toolbox_blocks_*`, `test_no_approve_or_send_tool_*` | 가짜 AI로 확인 |
| 도구 9개: search_brand, get_facts, get_group, search_refs, check_copy, check_page, wear_photo, **search_source, view_file** | `tools.py` | 같은 파일 + `test_ai.py` | 확인 |
| ① 읽기: 원본 직접 읽기(워드·PPT·엑셀은 원본으로 보내고 안 되면 글로 대체) | `tasks.py`, `files.py` | `test_office_files_go_to_the_ai_as_originals*`, `test_office_file_falls_back_*` | 가짜 AI. **Gemini가 원본 Office를 받는지 `[확인 필요]`** |
| ① 읽기: 빈 칸 다시 찾기 (search_source / view_file / search_brand, 최대 2바퀴) | `tasks._fill_gaps`, `prompts/read_fill.md` | `test_ai.py::test_read_fills_a_gap_*`, `test_read_view_file_crops_*`, `test_read_value_without_quote_or_view_is_dropped`, `test_read_fill_failure_keeps_the_first_read` | 가짜 AI로 확인 |
| ① 읽기: 이미 적은 브랜드 값과 다르면 conflicts | `tasks._brand_conflicts`, `api/ai.py /read`의 `brand` 입력 | `test_read_reports_brand_value_that_differs_*` | 서버만. **웹이 `brand`를 아직 안 보냄** |
| ① 추천 에이전트 (강점·추천 대상·홍보 문구, 근거 이름 필수, 검수 AI) | `agent/recommend.py`, `POST /ai/recommend` | `test_recommend_*` 4개 + `test_recommend_scouts_*` | 서버 확인. **웹 화면에 아직 안 붙음** |
| ① 추천의 도구 사용 (search_brand·get_facts) | `agent/scout.py`, `prompts/scout.md` | `test_recommend_scouts_with_tools_*` | 가짜 AI로 확인 |
| ② 자료 만들기: 기획 에이전트(도구로 자료 찾기) → 글·디자인·착샷 병렬 → 비평(70점 미만이면 해당 갈래 1회 다시) | `agent/promo_maker.py`, `POST /ai/promo` | `test_promo_maker.py` 전부(병렬 스레드, 갈래 실패 유지, 비평 재실행 상한) | 가짜 AI로 확인 |
| ② 카탈로그를 고정 틀 없이 새로 짜기(AI 실패 시 기존 틀로 대신) | `tasks.catalog_fresh`, `prompts/catalog_fresh.md` | `test_promo.py::test_fresh_catalog_*` 3개 | 가짜 AI. **실제 출력 품질 `[미검증]`** |
| ② 착샷(원본과 같은 안경인지 확인 통과분만) | `wear_photo` 도구, `promo_maker` 착샷 갈래 | `test_wear_lane_*`, `test_wear_photo_tool_without_photo_*` | 가짜 AI. **실제 Cloudflare 이미지 `[미검증]`** |
| ③ 매칭: AI 판단 + 코드 계산(가중치·상한·30 미만·이력 가산) | `agent/match.py` (이번에 안 바꿈) | 기존 시험 | 기존 상태 그대로 |
| ④ 문의 초안·문의 정리 (코드 검사, 재요청, 사람이 발송) | `shop_inquiry.py`, `inquiry_digest.py` (이번에 안 바꿈) | 기존 시험 | 기존 상태 그대로 |
| 맞춤 메일 제거 | `mail_plan.py`·프롬프트 삭제, `/mail`·`/promo/drafts`·`/promo/sent` 삭제 | `test_routes_*`(메일 주소 없음, `what:"mail"` → 422) | 서버·웹 코드에서 제거 확인 |
| Supabase 허용 목록 | `sql/ai_calls_v17~v19.sql` | `test_calls.py` | v17·v18·v19 모두 적용 완료 |

## 2. 직접 확인하는 방법

서버 시험 전체:

```powershell
cd D:\CJ_AX\llm-02-p2-team05_planner\apps\server; python -m pytest -q
```

기능별 시험만:

```powershell
cd D:\CJ_AX\llm-02-p2-team05_planner\apps\server; python -m pytest -q tests/test_promo_maker.py tests/test_ai.py -k "read or recommend or promo"
```

실제 AI로 확인하려면 서버를 `.env`(Gemini·Cloudflare 키, Supabase 주소)와 함께 띄우고, 로그인한 토큰으로 `/ai/read`(사진·워드 파일 올리기), `/ai/recommend`, `/ai/promo`를 한 번씩 부릅니다. 실행 기록은 Supabase `agent_runs`·`agent_steps`에서 단계별로 볼 수 있습니다.

## 3. 아직 확인하지 못한 것 (발표 전에 한 번 돌려 볼 것)

1. Gemini가 DOCX·PPTX·XLSX 원본을 바로 받는지 `[확인 필요]`
2. 읽기·추천·자료 만들기가 실제 모델에서 도구를 제대로 고르는지 (가짜 AI는 정해진 답만 줌)
3. 새로 짠 카탈로그 HTML의 실제 모양(웹 화면은 문법 검사만 했고 브라우저로 열지 않음)
4. 긴 병렬 실행이 Vercel 시간 제한 안에 끝나는지 `[결정 필요]`
5. 웹에 안 붙은 것: `/ai/recommend` 화면, `/ai/read`의 `brand` 입력, `#c=` 링크로 공유하는 카탈로그 표지(옛 모양)
6. 코드 저장소 반영: 커밋·PR 안 함, 최상위 `README.md`의 "현재 상태"도 아직 안 고침
