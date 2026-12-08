# 프로젝트 소개형 README

- 날짜: 2026-12-08
- 담당: 소정
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/plan-service-definition` / [확인 필요: PR 전]

## 요청
- "지금 기획에 맞게 git readme를 다시 작성해줘."
- "출처가 중요한 게 아니라 진짜 그 프로젝트 페이지를 만들어야 할 것 같다. 이미지 넣을 부분은 이미지 넣고, 지금 어디를 개발 중인지, 기획 html 결과물 볼 수 있는 곳과 우리 웹페이지를 다 설정해야 할 것 같다."
- 1~3번(최신 dev 받기, 이미지, README) 적용 후 커밋.

## 결정
- README를 규칙 문서가 아니라 **프로젝트 소개 페이지**로 바꿈: 맨 위 바로가기(우리 웹페이지 / 작업물 모음 / 진행 상황), 대상·결과물·이용 흐름을 그림과 함께, "지금 개발 중인 것"(일차별 진행표, 영역별 담당·상태), 폴더 구조·협업 규칙은 맨 아래 접기.
- 출처 표는 README에서 빼고 기획·조사 문서에 맡김.
- README 그림은 `docs/images/`에 둠. 루트 `images/`는 새 대분류가 되므로 고르지 않음. `docs/README.md` 표에 `images/` 추가.
- 결과물 그림(`readme_outputs.svg`)은 실제 결과물이 없어 **구성 예시 그림**으로 그리고, 그림 안에 "실제 화면은 첫 결과물이 나오면 바꿈"이라고 적음.
- 진행표 담당자는 서비스 기획 v1 6절 분담안을 그대로 쓰고, 확정 전이라고 표시.
- 커밋 뒤 `dev`에 PR #15(`spec.md`, `page_structure.md`)와 #16(기획 보드)이 병합되어 `dev`를 다시 합침. `docs/README.md` 충돌은 `dev`의 `plan/` 설명을 쓰고 `images/` 줄을 더해 해결. README 문서 표에 기획 보드, 서비스 명세, 상세페이지 구성 규칙 링크 추가.
- 서비스 링크 기준 문서는 `service_plan_v1.md`. PR #15의 `spec.md`와 겹치는 부분은 팀이 정할 일.
- Pages 첫 배포 확인(dev → main 수동 승격)과 Vercel 배포는 `main` 변경·외부 공개라 이번에 하지 않음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `README.md` | 프로젝트 소개형으로 다시 씀 |
| 수정 | `docs/README.md` | `images/` 줄 추가 |
| 추가 | `docs/images/readme_hero.png` | 지금의 웹 소개 페이지 캡처 |
| 추가 | `docs/images/readme_flow.svg` | 이용 흐름 6단계 |
| 추가 | `docs/images/readme_outputs.svg` | 소재 카드 → 결과물 3종 구성 예시 |
| 추가 | `docs/images/readme_docs_persona.png`, `readme_docs_journey.png` | 작업물 HTML 미리보기 |

- 서비스 기획 v1(md·html), 피드백 정리 HTML, 페르소나 여정 HTML은 같은 내용이 PR #16으로 먼저 `dev`에 들어가, 이 PR의 변경에는 남지 않음.

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| README 상대 링크 | 링크 경로마다 파일 존재 확인 | 통과 (18개) |
| 그림 표시 | 헤드리스 Chrome으로 렌더링해 글자 넘침 확인 | 통과 |
| GitHub에서 README 표시 | 푸시 후 확인 | 미확인 |
| Pages 링크 열림 | - | 미확인 (첫 배포 전) |

## 남은 일
- Pages 첫 배포 확인 (`dev → main` 승격 뒤)
- `apps/web` Vercel 배포 후 README 주소 채우기
- 실제 서비스 화면·결과물이 나오면 `readme_hero.png`, `readme_outputs.svg` 교체
- `결정 필요`: 범위, 소재 카드 항목, 에이전트 구성, 기술 스택, 착용 사진 담당, 발표일, `service_plan_v1.md`와 `spec.md` 정리

## 출처
- `docs/plan/20261208_service_plan_v1.md`, `docs/plan/20261208_feedback_v1.md`, `docs/plan/20261208_persona_profile_v1.md`
- `.github/workflows/deploy-pages.yml`, `.github/scripts/build_site.py`
- GitHub API `repos/LLM-Academy/llm-02-p2-team05/pages` (2026-12-08 확인: `build_type: workflow`)
