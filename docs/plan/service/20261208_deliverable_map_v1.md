# 데일리 산출물 × 강의 산출물 분류표 (v1)

- 목적: 프로젝트 데일리 산출물(1일차~최종)마다 **강의(Day01~Day30)에서 만들어 본 산출물 중 무엇을 다시 써야 하는지** 정리합니다. 이슈를 만들 때 이 표의 한 절 = 이슈 하나, 표의 행 = 이슈 안 체크박스로 씁니다.
- 이슈: 이 표를 바탕으로 일차별 이슈 #20~#28(라벨 `daily`)을 만들었습니다. 이슈에는 LMS 원문과, 강의에서 더 할 것(TAM·SAM·SOM, BM 캔버스, 레드팀 등)까지 체크박스로 더 자세히 있습니다. 진행 체크는 이슈에서 합니다.
- 기준 자료: LMS 데일리 산출물 안내(1~8일차, 최종) 문구, 강의 자료 폴더 `1. 강의 자료/`의 md (개인 PC 자료, 저장소에 없음).
- 읽은 범위: Day01~Day30 강의 노트는 "오늘의 목표와 산출물" 절과 본문에 나온 파일 경로를 기준으로 분류했습니다. 본문 전체를 한 줄씩 읽지는 않았습니다. 실습 폴더는 파일 이름과 앞부분만 봤습니다.
- "우리 저장소" 칸: 2026-12-08 `docs/plan-service-definition` 브랜치 기준. ✅ 있음 · 🟡 일부 · ⬜ 없음.

---

## 1일차 (12/7) 팀 구성·주제 후보

LMS: 역할 분담표, 협업 규칙, 주제 후보 2~3개 비교표 (고객 필요 · 에이전트 역할 · 기간 내 완성 · 데이터 확보, 1~5점, 지역 기반 새 주제인지)

| 담을 것 | 참고할 강의 산출물 | 우리 저장소 |
| --- | --- | --- |
| 역할 분담표 (기획·제작·개발·검증·조장) | Day01 팀 구성표 · 팀 한 줄 소개 | 🟡 `plan/service/20261208_service_plan_v1.md` 6절 분담안 (확정 전) |
| 협업 규칙 (아침 모임, 연락, 결정 방식, 기록 위치) | Day02 팀 저장소 협업 규칙(pull·작은 커밋·메시지), Day20 팀 `CLAUDE.md` v2, Day24 기능 하나 = 브랜치 하나 = PR 하나 | 🟡 `CLAUDE.md`, `git-convention.md` (기록 위치·브랜치는 있음, 아침 모임·연락·결정 방식 없음) |
| 주제 후보 비교표 (1~5점) | Day12 `ax/ideas_top3.md`, `ax/opportunity_matrix.csv` · Day06 `inventory/top3_rationale.md` | ⬜ (`plan/feedback/20261208_feedback_v1.md`에 확정 주제만 있음) |

## 2일차 (12/8) 기획안 초안 (주제 발표)

LMS: 대상 사용자와 문제·근거, 에이전트 역할, 데이터·출처 후보와 사용 확인 계획, 발표 피드백과 확정 주제

| 담을 것 | 참고할 강의 산출물 | 우리 저장소 |
| --- | --- | --- |
| 대상 사용자 | Day07 `brand/customer_persona.md` (상황·행동·동기·불만) | ✅ `research/customer/20261208_persona_v1.md`, `plan/persona/20261208_persona_profile_v1.md` |
| 문제와 근거 | Day11 `painpoint/painpoint_def.md`, `journey_map`, `voc_classified.csv` · Day04 `research/reviews/report.md` · Day10 `valuechain_v1` | ✅ VOC v1·v2, 페인포인트 v1, 여정 지도 v1, 밸류체인 v0·v1 |
| 에이전트 역할 | Day07 한 장 기획서 `onepager.md` (AI의 역할 항목) · Day12 `ax/jtbd.md` | ✅ `plan/service/20261208_service_plan_v1.md` 3절 |
| 데이터·출처 후보 | Day03 `research/data/sources.md`, `crosscheck.md` | 🟡 `research/data/20261208_crosscheck_v1.md` (자료 목록 따로 없음 → 3일차) |
| 사용 확인 계획 (누구에게 무엇을) | Day15 `market/verify.md` · Day17 `docs/test/plan.md` | 🟡 `research/data/20261208_partner_inventory_v1.md`, 서비스 기획 v1 7절 |
| 발표 피드백과 확정 주제 | Day18 `docs/pitch/feedback.md` (피드백 시트 형식) | ✅ `plan/feedback/20261208_feedback_v1.md` |
| 한 장 기획서 (열 항목) | Day07 `onepager.md` (열 항목) | ✅ `plan/service/20261210_onepager_v2.md` |
| 산업 리서치 원페이지 (참고 자료, 업체 1곳) | Day09 `onepager.md` · `sources.md` | 🟡 `research/valuechain/20261208_industry_onepager_fantom_v1.md` (공개 기사만, 공시·IR 출처 없음) |
| AX 기회 매트릭스 (기회 10개, 1~5점) | Day12 `ax/opportunity_matrix.csv` | 🟡 `plan/ax/20261209_ax_opportunity_matrix_v1.csv` (점수는 팀 확인 전 초안) |
| 리스크 4종 점검 | Day12 `ax/risk_check.md` | 🟡 `plan/ax/20261208_risk_check_v1.md` (법 조항 `[확인 필요]`) |
| AX 아이디어 Top 3 | Day12 `ax/ideas_top3.md` | 🟡 `plan/ax/20261208_ax_ideas_top3_v1.md` (4위 동점 `[팀 확인]`) |

## 3일차 (12/9) 데이터·이용 흐름

LMS: 데이터·자료 목록(자료명·출처·쓰는 곳, 출처 없는 숫자 금지), 입력→처리→결과 흐름, AI가 할 일과 사람이 확인할 부분

| 담을 것 | 참고할 강의 산출물 | 우리 저장소 |
| --- | --- | --- |
| 데이터·자료 목록 | Day03 `research/data/sources.md`, `data_spec.md` · Day05 `archive/metadata.csv` (한 줄 = 한 건, 출처·URL·저작권) · Day25 `docs/data_spec.md` | 🟡 `docs/research/data/20261209_data_sources_v1.md` (CSV 40행) |
| 입력→처리→결과 흐름 | Day14 `spec/userflow.md`, `spec/dataflow.md`, `spec/scenario.md` (As-Is → To-Be) · 실습 1112 `spec/user_flow.md` · 실습 1123 `orchestrator.md` (에이전트 순서·사람 체크포인트 표) | 🟡 `plan/spec.md` (입력·출력·흐름), 서비스 기획 v1 3절 |
| AI가 할 일 / 사람이 확인할 부분 | Day12 `ax/risk_check.md` · Day19 `modeling/ai_guideline.md` (저작권·개인정보·AI 표시) | 🟡 서비스 기획 v1 "AI가 하는 일과 하지 않는 일" |

## 4일차 (12/10) 핵심 기능·구현 범위

LMS: 보완한 기획안(바꾼 부분과 이유 한 줄씩), 기능 목록(10일 안 핵심 / 확장), 팀원별 담당과 단계별 일정

| 담을 것 | 참고할 강의 산출물 | 우리 저장소 |
| --- | --- | --- |
| 바꾼 부분과 이유 | 실습 1112 `spec/decision_log.md` (질문·상태·답·근거) · Day13 `bm/redteam_log.md` (반영/보류 + 이유) | 🟡 서비스 기획 v1 0절 |
| 기능 목록 (핵심 / 확장) | Day14 `spec/spec.md` v1 (목표·사용자·기능·제약·완료 기준), 유저 스토리 + 인수 조건, `spec/ia.md` · Day16 `docs/mvp.md` | 🟡 서비스 기획 v1 5절, `plan/spec.md`, `plan/page_structure.md` |
| 담당과 일정 | Day26 `docs/build_plan.md` (작업 분할·순서·완료 기준) · Day16 `docs/plan.md` | 🟡 서비스 기획 v1 6절 (확정 전) |
| (참고) 경쟁·차별점 | Day15 `market/competitors.md`, `positioning.html` | 🟡 서비스 기획 v1 4절 |

## 5일차 (12/11) 1차 시제품

LMS: 1차 시제품(링크 또는 캡처), 시연 피드백과 보완 목록, 아직 안 되는 부분과 원인 가설

| 담을 것 | 참고할 강의 산출물 | 우리 저장소 |
| --- | --- | --- |
| 1차 시제품 | Day16 프로토타입 v0, `docs/design/log.md` · Day17 MVP v1 | 🟡 `apps/web/index.html` (소개 한 장) |
| 에이전트 지시서 (글 작성·검수) | Day07·Day20 브랜드 스킬 `SKILL.md` · 실습 1123 `prompts/system_writer.md`, `system_reviewer.md` | ⬜ `apps/server/src/agent/prompts/` |
| 착용 사진 시험 | Day22 `brand/visual/visual_rules.md`, `image_plan.md`, `brand/character/fixed.md` (기준 이미지로 고정) | ⬜ |
| 피드백·보완 목록 | Day17 `docs/v1_todo.md` | ⬜ |
| 안 되는 부분과 원인 가설 | Day24 `docs/mvp_audit.md` (스펙과 다른 점·깨지는 지점) · Day26 `docs/error_cases.md` | ⬜ |

## 6일차 (12/14) 중간 시제품 (중간 발표)

LMS: 입력→실행→결과가 이어진 중간 시제품 링크, 남은 수정 목록(우선순위·담당), 중간 발표 자료와 피드백

| 담을 것 | 참고할 강의 산출물 | 우리 저장소 |
| --- | --- | --- |
| 중간 시제품 링크 | Day24 `spec.md` v2 + `docs/acceptance_v2.md` + `progress.md`, Vercel 배포 · Day25 데이터 저장(Supabase), `docs/data_model.md` | ⬜ |
| 수정 목록 (우선순위·담당) | Day26 `docs/build_log.md` · Day24 `progress.md` | ⬜ (이슈로 관리) |
| 검수 기준 | Day21 `factcheck.md`, `evidence.md` (주장-근거 표) | ⬜ |
| 중간 발표 자료·피드백 | Day18 `public/pitch/index.html`, `docs/pitch/outline.md`, `script.md`, `qa.md`, `feedback.md` | ⬜ `presentation/20261214/` |

## 7일차 (12/15) 사용 확인

LMS: 누구에게·어떤 방식으로·무엇을 확인했는지와 결과, 실제 사용자와 동료 모의 테스트 구분, 오류·불편과 고칠 순서

| 담을 것 | 참고할 강의 산출물 | 우리 저장소 |
| --- | --- | --- |
| 테스트 계획·세션 기록 | Day17 `docs/test/plan.md`, `docs/test/sessions/P1.md` | ⬜ |
| 결과 (실제 사용자 / 모의 구분) | Day17 `docs/test/results.md`, `auto_check.md` · Day29 `quality/user_test.md` | ⬜ |
| 생성물 품질 채점 | Day29 `quality/rubric.md`, `.claude/agents/grader.md`, `grading/round1.md` · Day19 `modeling/eval/scores.csv` (블라인드 비교) | ⬜ |
| 오류·불편과 고칠 순서 | Day17 `docs/v1_todo.md` | ⬜ |

## 8일차 (12/16) 피드백 반영·오류 수정

LMS: 개선 결과물 링크, 수정 전·후 비교(무엇을 왜, 확인 결과), 남은 한계와 최종 전 할 일

| 담을 것 | 참고할 강의 산출물 | 우리 저장소 |
| --- | --- | --- |
| 수정 전·후 비교 | Day07 `brand/test/before.md`, `after.md`, `diff_note.md` · Day20 `modeling/prompts/before_after.md` · Day13 `redteam_diff.md` · Day29 `grading/round2.md` | ⬜ |
| 배포 전 점검 | Day29 `quality/security_review.md`, `predeploy_checklist.md` | ⬜ |

## 최종 (12/17)

LMS: 최종 에이전트·산출물·발표자료·시연 영상 / 기획안 최종 수정(바뀐 내용과 이유) / `main`에 최종본, README(소개·이용 흐름·실행 방법·기록·역할·기여) / 실제 사용자와 모의 테스트 구분 / 키·개인정보·출처 없는 숫자 금지

| 담을 것 | 참고할 강의 산출물 | 우리 저장소 |
| --- | --- | --- |
| 발표자료 | Day18 HTML 피치덱 · Day30 `demo/index.html`, `demo/notes.md` | ⬜ `presentation/20261217/` |
| 시연 영상 | Day30 `demo/backup.mp4` · Day23·Day26 Remotion 영상 조립 | ⬜ |
| 기획안 최종 | 실습 1112 `spec/decision_log.md` 형식으로 바뀐 내용 정리 | 🟡 서비스 기획 v1 |
| README (소개·흐름·실행·기록·역할·기여) | Day29 `kit/README.md` · Day30 `portfolio/case_study.md`, `handoff/mapping.md` | 🟡 루트 `README.md` (역할·기여, 이용 흐름 없음) |

---

## 이번 프로젝트에 쓰지 않는 강의 자료

| 자료 | 이유 |
| --- | --- |
| 실습 1102 `docs/dummy/products/`, 1110 `archive/batch1~3/r_*.md` (리뷰 300건), 1113 `docs/0*_*.md` (쇼핑몰 규정) | 실습용 가상 데이터 |
| 실습 1125 `peacock_brand_project/`, 1120 `Day20_뉴스룸/` | 다른 브랜드 예시. 스킬 구조(`brand-qa`, `brand-visual` 등)와 채널별 규칙(인스타그램 등) 형식만 참고 가능 |
| Day27 대시보드·수요예측, Day28 자동화 워크플로우, Day21 주간 리포트 예약 발행 | 데이터·서비스 트랙과 운영 자동화 내용. 이번 2주 범위 밖 |
| Day08 숏폼 스토리보드, Day23 영상 생성 | 시연 영상을 만들 때만 참고 |

## 지금 빠진 것 (먼저 할 것)

1. 1일차: 주제 후보 비교표 (1~5점), 아침 모임·연락·결정 방식
2. 3일차: 데이터·자료 목록 (자료명·출처·쓰는 곳)
3. 4일차: 담당·일정 확정, 바뀐 이유 기록(결정 기록)
