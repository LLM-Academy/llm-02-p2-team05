# 루트 README를 프로젝트 소개용으로 다시 쓰기

- 날짜: 2026-12-18
- 담당: 사용자와 Claude Code
- 도구: Claude Code (로컬)
- 브랜치 / PR: `docs/readme-intro` / 이 PR

## 요청
- README로 프로젝트를 소개하고 싶다. 시연 영상을 잘라 같이 올리고, 예시 데이터를 내려받게 하고, 기능을 그림과 함께 짧게 소개하고, 각자 한 일을 정리한다.
- 홍보·프로젝트 README로 쓴다. 상태 표시·개발 중 목록·"볼 수 있는 곳"·협업 규칙은 빼고, 기능은 한 줄씩. 기획 의도, 서버·AI 에이전트 구조도, 파일 구조를 넣는다. 영상은 3칸으로 나누고 영상 설명은 넣지 않는다. 실제 화면 캡처를 쓰고 관리자 웹도 넣는다. 계정은 만들라고만 안내한다. AI 생성은 지금 다 된다.
- 발표 자료 v40과 포트폴리오 README 가이드를 읽고 다시 쓴다.
- 다른 팀(team03) README처럼 로컬에서 실행하는 방법을 넣고, 팀원 절은 맨 끝으로 옮긴다.
- 발표 자료의 유저 플로우, 서비스 구조, 에이전트 기능 4개 그림을 쓰고, 에이전트별 슬라이드 4장은 2×2 표로 넣는다.
- (PR 후) 매칭에 AI도 쓰지 않나? 폴더 구조는 트리와 폴더 README 안내 표로 하는 게 낫다.
- 폴더별 README를 지금 상태로 다 적는다. 특히 `apps/`는 무엇이고 어떻게 쓰는지, 관리자 웹은 설정할 것이 많으니 환경 변수까지 설명한다. 시연 데이터에 관리자 웹은 없어도 되나?
- 앱 README가 너무 길다. 루트 README처럼 글을 줄여 달라.
- 줄이더라도 로컬 실행 방법과 환경 변수는 다 들어와야 한다. docs README도 있어야 하지 않나.
- docs도 앱 README와 같이 폴더마다 README를 만든다.
- presentation, logs, archive README도 같은 형식으로.
- (팀원 의견) 사진·영상·링크는 스크롤 전에는 잘 안 본다. 개요를 맨 첫 줄에 두고, 궁금하면 내려 읽게 하자.
- 문제 정의를 먼저 두어 누구나 궁금하게 만들자.

## 결정
- 구성은 포트폴리오 가이드 순서를 따랐다: 시연 영상 → 프로젝트 개요 → 주요 기능·화면 → 서비스 이용 방법 → AI 에이전트 워크플로 → 서비스 구조 → 기술 스택 → 폴더 구조 → 로컬에서 실행하기 → 설계 판단과 검증 → 팀원 역할과 기여(맨 끝).
- 문제 상황 숫자, 가설, 시행착오, 한계, 에이전트 4개, 매칭 점수 규칙은 발표 자료 v40에서 옮겼다. 출처 이름은 발표 자료 출처 쪽 그대로 적었고 원문은 열어 보지 않았다.
- 시연 데이터는 영상과 같은 가상 제품 무영 M-07(G01) 하나로 이었다. 값은 `docs/research/data/20261211_demo_factories_v2.csv`와 대조했다.
- 웹 이름은 발표 자료에 맞춰 "아이웨어 웹(제조사) / 라인업 웹(안경원)"으로 통일했다. 관리자 웹은 발표 그림의 "운영 콘솔"과 같은 것으로 적었다.
- 영상은 전체 영상(3분 57초)을 1분 10초·1분 25초·1분 22초로 나눠 mp4 3개(합 약 9MB)와 미리보기 GIF 3개를 만들었다. 저장소 맨 위의 원본 영상(44MB)은 올리지 않는다.
- 계정 아이디·비밀번호는 저장소가 공개라 적지 않았다. 본인 이메일 가입만 안내하고, 관리자 웹은 팀원 계정만 된다고 적었다.
- 관리자 웹 캡처는 배포본에 로그인할 수 없어서, 내 컴퓨터에서 테스트용 가짜 데이터로 띄워 찍었다. README에 "숫자는 예시"라고 적었다.
- 발표 그림은 발표 자료의 복사본에서 슬라이드를 PNG로 내보내 잘랐다 (원본 발표 파일은 그림 하나가 깨져 있어 복사본에서 고침, 원본은 손대지 않음).
- 제가 따로 그린 시스템 구조도는 발표 그림으로 바꾸면서 지웠다. 에이전트 흐름도는 발표 그림과 겹치는 아래쪽을 빼고 "모든 에이전트가 거치는 통제" 한 줄만 남겼다.
- 매칭 설명을 코드(`apps/server/src/agent/match.py`, `apps/web/js/match.js`) 기준으로 고쳤다. 점수는 매칭 에이전트(AI)가 카드마다 맞는 정도와 이유를 쓰고 코드가 상한(조건 위반 40점, 피할 것 20점)·우선순위 가중치·문의 가산(최대 15)을 적용한 최종 점수이고, 두 웹이 같은 값을 읽는다. Personalized PageRank는 아이웨어 웹 목록에서 점수가 같거나 없을 때의 보조 순서다. 처음 README는 PageRank가 순위를 낸다고 잘못 적었다.
- 발표 자료 v40의 매칭 슬라이드는 "조건 위반 −최대 40점, 피하고 싶은 것 −최대 20점"이라 감점처럼 읽히지만, 코드는 감점이 아니라 상한이다. README는 코드대로 "상한"으로 적었다. 발표 자료 수정 여부는 사용자가 정한다.
- 폴더 구조는 트리 하나와 폴더별 README 안내 표로 바꿨다.
- 폴더 README는 `apps/` 아래를 중심으로 다시 썼다. `apps/web/README.md`는 없어서 새로 만들었다. 모든 앱 README 맨 위에 배포 주소·만든 방식·AI·데이터 표를 두고, 실행 → 환경 변수(설정 값) → 배포 → 시험 → 폴더 순으로 맞췄다.
- 관리자 웹 README는 "처음 설정하는 순서" 7단계(Supabase 표 → 첫 관리자 → 환경 변수 → 로컬 → Vercel → GitHub → 팀원 초대)를 맨 앞에 두고, 환경 변수 19개를 로그인·데이터·점검 실행·한도 4묶음 표(꼭 필요한지, 값을 얻는 곳, 하는 일)로 적었다. 이름은 `apps/admin/src`가 실제로 읽는 이름과 `.env.example`을 대조했다.
- AI 서버 README에 빠져 있던 주소(`/ai/match`, `/ai/group/*`, `/ai/inquiry_digest`, `/ai/ideas`, `/ai/brand_intro`, `/ai/block_text`, `/ai/catalog`, 라인업 웹용 7개)를 `src/api/`의 실제 경로로 채웠고, 코드에 없는 `/ai/kind` 줄은 뺐다.
- `apps/README.md`는 실제와 다르던 권장 구조(`public/`, `src/`)와 "배포 전"·"서버 언어 결정 필요"를 지우고, 앱 4개 표·연결 그림·무엇을 먼저 켜나·배포 구조·키를 어디에 두나로 바꿨다.
- 라인업 웹 README의 "배포본 AI 서버는 아직 꺼져 있다"는 옛 문장을 고쳤다.
- 관리자 웹은 따로 넣는 시연 데이터가 없다고 정리했다. 두 웹에서 M-07로 돌린 실행이 기록으로 쌓이고 관리자 웹은 그것을 본다. 루트 README 관리자 웹 절에 이 설명과 `ADMIN_LOGIN=off`, 시험 계정 안내를 넣었다.
- `docs/`, `presentation/`, `logs/`, `archive/`, `api/` README는 지금 폴더와 맞아서 고치지 않았다.
- 앱 README 5개를 루트 README 형식(가운데 제목·한 줄 소개·링크·화면 그림, 짧은 표)으로 다시 줄였다. 각 앱은 주요 기능 → 실행 → (환경 변수) → 폴더만 남겼고, 관리자 웹은 환경 변수 표와 처음 한 번 5단계를 짧게 남겼다. 5개 합 239줄. 자세한 동작 설명(AI 주소별 설명, 화면 디자인 메모, 동작 메모 등)은 지웠다 (git 이력에 남음).
- 줄인 형식은 그대로 두고, 앱마다 "로컬에서 실행"(명령, 쓰고 싶은 것별 할 일 표)과 "환경 변수"(이름·필수·값 얻는 곳) 절을 다시 넣었다. 관리자 웹은 환경 변수 19개 전체를 로그인·데이터·점검 실행·한도 묶음 한 표로 넣었다. 웹 두 개는 `.env`가 없고 공개 키만 Vercel에 둔다는 것을 적었다. 앱마다 "관련 문서" 줄을 붙였다.
- AI 서버 SQL은 파일이 50개 가까이 되어 순서를 다 적지 않고, `ai_server_v1` 먼저·번호 순·파일 맨 위 안내를 따르라고만 적었다 (전체 순서 `[확인 필요]`).
- `docs/README.md`를 같은 형식(가운데 머리, 먼저 볼 문서 표, 폴더 표, 규칙)으로 다시 썼다. 파일별 긴 목록은 지웠다.
- `docs/`의 하위 폴더 7개(`agent/`, `plan/`, `spec/`, `research/`, `persona/`, `design/`, `pitch/`)에 같은 형식의 README를 새로 만들었다. 각 README는 가운데 머리(그림), 먼저 볼 문서, 묶음별 파일 표(최신 판과 이전 판 구분)로 되어 있고, 문서 설명은 각 파일 맨 위 제목에서 옮겼다. `daily/`는 일정·제출 목록 README가 이미 있어 그대로 두었다. `docs/README.md` 폴더 표에서 각 README로 잇는다.
- `presentation/`, `logs/`, `archive/` README를 같은 형식으로 다시 썼다. 규칙(발표 만드는 순서, 이미지 경로, 로그 자동 기록, 보관 방법)과 목록 표는 내용을 그대로 두고 글만 줄였다. 발표 목록은 `presentation` 브랜치가 `dev`보다 앞서 있어(최종 덱 v38, 시연 영상) 그 브랜치 기준으로 적고, `dev`에 없는 최종본은 파일 링크 대신 이름과 폴더 링크만 걸었다. 규칙상 `presentation/` 파일은 `presentation` 브랜치에도 같게 맞춰야 한다.
- 루트 README 맨 위(제목·링크 바로 아래, 화면 그림과 시연 영상보다 앞)에 "개요" 5줄(무엇·왜·어떻게·웹·팀·기간)을 넣었다. 첫 화면 그림은 개요 아래로 내렸다. 기존 "프로젝트 개요" 절은 "기획 배경"으로 이름을 바꾸고, 개요로 옮긴 기간·팀·웹 줄은 뺐다.
- 맨 위 개요를 두 절로 바꿨다. "좋은 안경을 만들어도, 팔 곳을 찾기 어렵습니다"(문제 숫자 3줄, 기획 배경의 출처 표에서 옮김)와 "EyeOn은 이렇게 풉니다"(한 줄 답, 에이전트 4개·믿을 수 있게·웹·팀). 현장의 말은 사실처럼 쓰지 않고 따옴표로 인용했다.
- 고르지 않은 것: 영상 전체 하나를 README에서 트는 방식(사용자가 3분할을 원함), 기능 상태표·실행 방법 전체를 README에 두는 방식(홍보용과 맞지 않음), git 기록 기준 PR 수로 팀원 기여를 세는 방식(발표 자료의 역할과 가이드의 대표 PR로 바꿈).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `README.md` | 프로젝트 소개용으로 다시 씀 |
| 수정 | `apps/README.md` | 앱 4개 표와 키 위치로 짧게 다시 씀 |
| 추가 | `apps/web/README.md` | 아이웨어 웹 README 새로 씀 |
| 수정 | `apps/admin/README.md` | 기능·실행·환경 변수·처음 한 번만 남기고 줄임 |
| 수정 | `apps/server/README.md` | 에이전트 표·실행·환경 변수로 줄임 |
| 수정 | `apps/optical/README.md` | 기능·실행·폴더로 줄임 (옛 "AI 꺼짐" 문장 없어짐) |
| 수정 | `docs/README.md` | 먼저 볼 문서·폴더·규칙으로 다시 씀 |
| 추가 | `docs/{agent,plan,spec,research,persona,design,pitch}/README.md` | 하위 폴더 README |
| 수정 | `presentation/README.md`, `logs/README.md`, `archive/README.md` | 같은 형식으로 줄임 |
| 수정(이전) | `docs/README.md` | `images/`, `persona/` 줄에 새 파일 설명 |
| 추가 | `docs/images/readme_demo_part1~3_v1.mp4`, `.gif` | 시연 영상 3분할과 미리보기 |
| 추가 | `docs/images/readme_feat_*.jpg` | 영상에서 뽑은 화면 6장 |
| 추가 | `docs/images/readme_shot_web_v1.jpg`, `readme_shot_optical_v1.jpg`, `readme_shot_admin_ai_v1.jpg` | 배포본 첫 화면, 관리자 웹(가짜 데이터) 캡처 |
| 추가 | `docs/images/readme_user_flow_v1.png`, `readme_service_structure_v1.png`, `readme_agents_v1.png`, `readme_agent_{read,make,match,sales}_v1.png` | 발표 자료 v40에서 뽑은 그림 |
| 추가 | `docs/images/readme_agent_flow_v1.svg` | 공통 통제 흐름도 |
| 추가 | `docs/persona/20261218_demo_data_pack_v1.zip` | 가상 브랜드 Dalion·가상 안경원 예시 자료 묶음 (17개) |
| 추가 | `logs/conversations/20261218_readme_intro.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| README 상대 경로 | 스크립트로 링크·그림 경로 44개 존재 확인 | 통과 |
| 폴더 README 링크 | README 15개(루트, docs와 하위 8개, apps 5개)의 상대 링크·제목 앵커 330개 확인 | 통과 |
| 관리자 웹 환경 변수 이름 | `apps/admin/src`가 읽는 이름과 `.env.example` 대조 | 통과 |
| 관리자 웹 테스트 | `apps/admin`에서 `pytest` | 미확인 (이번에 돌리지 않음) |
| 대표 PR 12개 | `gh pr view`로 번호·제목·작성자·병합 확인 | 통과 |
| 로컬 실행 순서 | README 순서대로 설치 후 `/health`·`/docs`·5173·5174 응답 | 통과 (200) |
| 서버 테스트 | `apps/server`에서 `pytest -q` | 통과 (547개) |
| 배포본 AI 켜짐 | `/ai/status` | 통과 (글·그림 AI 켜짐) |
| 관리자 웹 배포 주소 | 접속 응답 | 통과 (200), 로그인은 미확인 |
| GitHub에서 README 모양과 mp4 재생 | 올린 뒤 GitHub에서 보기 | 미확인 |
| 실제 AI 생성 결과 | 직접 돌리지 않음 (사용자가 "생성 다 돼"라고 확인) | 미확인 |

## 남은 일
- `presentation` 브랜치에 같은 `presentation/README.md`를 넣는 PR #507을 열었다. 두 PR이 모두 병합되면 두 브랜치가 같아진다.
- GitHub에서 README 첫 화면(가운데 정렬, 배지)과 영상 링크가 잘 열리는지 확인.
- 쓰지 않게 된 옛 그림(`docs/images/readme_hero.png`, `readme_screen_*.png`, `readme_flow.svg`, `readme_outputs.svg`, `readme_docs_*.png`)을 `archive/`로 옮길지 결정. 이 PR에서는 그대로 둠.
- 팀원 역할 표는 팀원이 한 번 읽고 고친다.

## 출처
- 발표 자료 v40 (팀 공유본, 2026-12-17)
- `docs/research/data/20261211_demo_data_v3.md`, `docs/research/data/20261211_demo_factories_v2.csv`
- `docs/research/20261217_implementation_check_v1.md`
- `apps/server/README.md`, `apps/optical/README.md`, `apps/admin/README.md`
- `apps/web/js/match.js`, `apps/server/src/agent/llm.py`
- 참고 README: `https://github.com/LLM-Academy/llm-02-p2-team03`
