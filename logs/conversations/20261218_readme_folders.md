# README 맨 위 문제 정의, 폴더별 README를 같은 형식으로

- 날짜: 2026-12-18
- 담당: 사용자와 Claude Code
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/readme-folders` / 이 PR
- 이전 기록: [20261218_readme_intro.md](20261218_readme_intro.md) (#506). #506은 첫 커밋만 병합되었고, 그 뒤 같은 브랜치에 올린 변경을 이 PR로 옮겼다.

## 요청
- 매칭에 AI도 쓰지 않나? 폴더 구조는 트리와 폴더 README 안내 표로 하는 게 낫다.
- 폴더마다 README를 지금 상태로 적는다. `apps/`는 무엇이고 어떻게 쓰는지, 관리자 웹은 환경 변수까지. 시연 데이터에 관리자 웹은 없어도 되나?
- 너무 길다. 루트 README처럼 줄이되, 로컬 실행 방법과 환경 변수는 다 들어와야 한다.
- `docs/`와 그 하위 폴더, `presentation/`, `logs/`, `archive/` README도 같은 형식으로.
- (팀원 의견) 사진·영상·링크는 스크롤 전에는 잘 안 본다. 개요를 맨 위에 두고, 문제 정의부터 읽혀 궁금하게 만들자.
- 웹 첫 화면 그림이 맨 위에 꼭 있어야 하나? → 화면 절로 옮긴다.

## 결정
- **매칭 설명:** 코드(`apps/server/src/agent/match.py`, `apps/web/js/match.js`) 기준으로 고쳤다. 매칭 에이전트(AI)가 카드마다 맞는 정도와 이유를 쓰고, 코드가 상한(조건 위반 40점, 피할 것 20점)·우선순위 가중치·문의 가산(최대 15)을 적용한다. Personalized PageRank는 아이웨어 웹 목록의 보조 순서다. 발표 자료의 "−최대 40점"은 감점처럼 읽히지만 코드는 상한이다.
- **루트 README 맨 위:** "좋은 안경을 만들어도, 팔 곳을 찾기 어렵습니다"(문제 숫자 3줄) → "EyeOn은 이렇게 풉니다"(한 줄 답과 에이전트 4개·검증·웹·팀) → 첫 화면 그림 → 시연 영상. 숫자는 기획 배경 표(출처 있음)에서 옮겼고, 현장의 말은 따옴표로 인용했다. "프로젝트 개요" 절은 "기획 배경"으로 이름을 바꿨다.
- 아이웨어 웹 첫 화면 그림은 맨 위에서 빼고 "주요 기능 → 화면"의 첫 화면 표로 옮겨 웹 3개(아이웨어·라인업·관리자) 첫 화면을 한 줄로 맞췄다. 문구가 "EyeOn은 이렇게 풉니다"와 겹치고, 시연 영상을 아래로 밀었기 때문이다.
- **루트 README 그 밖:** 폴더 구조를 트리와 폴더별 README 안내 표로. 관리자 웹은 따로 넣는 시연 데이터가 없고 두 웹의 실행 기록을 본다는 설명과 `ADMIN_LOGIN=off`, 시험 계정 안내를 넣었다.
- **README 형식:** 가운데 머리(제목·한 줄 소개·링크·그림) → 짧은 표. 앱 README는 주요 기능 → 로컬에서 실행 → 환경 변수 → 시험 → 폴더 → 관련 문서.
- **앱 README:** `apps/web/README.md`는 새로 만들었다. 관리자 웹은 환경 변수 19개 전체(이름은 `apps/admin/src`가 읽는 이름과 `.env.example`을 대조)와 처음 한 번 5단계. AI 서버는 에이전트별 주소 표와 환경 변수 표(빠진 주소를 `src/api/` 실제 경로로 채우고, 없는 `/ai/kind`는 뺌). 라인업 웹의 옛 "배포본 AI 꺼짐" 문장은 없앴다. `apps/README.md`의 실제와 다른 권장 구조(`public/`, `src/`)는 지웠다.
- **SQL 순서:** AI 서버 SQL은 파일이 50개 가까이 되어 다 적지 않고 `ai_server_v1` 먼저·번호 순·파일 맨 위 안내를 따르라고만 적었다 (`[확인 필요]`).
- **docs:** `docs/README.md`를 먼저 볼 문서·폴더·규칙으로 다시 쓰고, 하위 7개(`agent/`, `plan/`, `spec/`, `research/`, `persona/`, `design/`, `pitch/`)에 README를 새로 만들었다. 문서 설명은 각 파일 맨 위 제목에서 옮겼다. `daily/`는 그대로.
- **presentation·logs·archive:** 규칙과 목록 내용은 그대로 두고 형식만 맞췄다. 발표 목록은 `presentation` 브랜치 기준(최종 덱 v38, 시연 영상)이고, 같은 파일을 #507로 `presentation`에 먼저 넣었다 (병합됨).
- **고르지 않은 것:** 앱 README에 동작 메모·AI 주소별 긴 설명을 남기기(너무 길다는 의견), 개요를 표로 쓰기(GitHub에서 빈 머리 줄이 생김), #506 브랜치에 계속 올리기(이미 병합됨).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `README.md` | 맨 위 문제 정의·답, 매칭 설명, 폴더 구조, 관리자 웹 안내 |
| 수정 | `apps/README.md`, `apps/admin/README.md`, `apps/optical/README.md`, `apps/server/README.md` | 같은 형식으로 다시 씀 |
| 추가 | `apps/web/README.md` | 아이웨어 웹 README |
| 수정 | `docs/README.md` | 먼저 볼 문서·폴더·규칙 |
| 추가 | `docs/{agent,plan,spec,research,persona,design,pitch}/README.md` | 하위 폴더 README |
| 수정 | `presentation/README.md`, `logs/README.md`, `archive/README.md` | 같은 형식 |
| 추가 | `logs/conversations/20261218_readme_folders.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| README 링크 | README 18개의 상대 링크·그림 경로·제목 앵커를 스크립트로 확인 | 통과 |
| 관리자 웹 환경 변수 이름 | `apps/admin/src`가 읽는 이름과 `.env.example` 대조 | 통과 |
| AI 서버 주소 | `apps/server/src/api/`의 라우터 경로와 대조 | 통과 |
| 발표 README가 두 브랜치에서 같음 | `origin/presentation`과 비교 | 통과 |
| 관리자 웹 테스트 | `apps/admin`에서 `pytest` | 미확인 |
| GitHub 화면 모양 | 올린 뒤 보기 | 미확인 |

## 남은 일
- 발표 자료 매칭 슬라이드의 "−최대 40점" 표현을 "상한"으로 고칠지 팀이 정한다.
- AI 서버 SQL 전체 실행 순서를 정리한다 (`[확인 필요]`).
- 팀원 역할 표는 팀원이 한 번 읽고 고친다.
