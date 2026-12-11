# 착샷 프롬프트·모델·구도 개선

- 날짜: 2026-12-11
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/web-wear-shot-prompts` / PR 생성 전

## 요청
- 착샷의 손 모양·크기가 이상하니 프롬프트를 더 다듬고, 구도와 상황에 맞는 옷을 다양하게 한다.
- 잘생기고 예쁜 모델과 10대 모델을 넣고, 사람이 직접 적어서도 만들게 한다.
- 상세페이지를 만들 때 사진이 자연스럽게 만들어져 들어가게 한다.
- 브랜드 화보처럼 바꾼다. 조사 자료(`docs/research/reference/images`)와 젠틀몬스터·블루엘리펀트 사이트를 기준으로 모델과 구도를 정한다.

## 결정
- 구도를 프롬프트 맨 앞에 쓰고, 손은 크기·손목·팔 방향·쓰지 않는 손의 위치까지 적는다. 검수에서 손이 어색하면 "다를 수 있음"으로 표시한다.
- 상세페이지 5장: 대표 화보, 정면, 비스듬히, 얼굴 크게, 다른 성별 모델. 전신은 안경이 작게 보여 기본에서 뺐다.
- 배경은 화보용 단색(연회색·베이지·하늘색·검정·흰색)과 생활 장소(카페·거리·사무실)로 나눴다. 단색은 차분한 표정, 장소와 10대는 웃는 얼굴.
- 10대는 늘 학생다운 옷만 입는다. 직접 적은 글이 실존 인물을 닮게 하거나 10대에게 맞지 않으면 만들지 않는다.
- 고르지 않은 것: 실존 연예인 얼굴 따라 하기(초상권), 더 비싼 9B 모델(손이 나아지지 않음).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/server/src/agent/wearing.py`, `llm.py`, `src/api/ai.py` | 구도·배경·옷·손 프롬프트, 직접 입력, 재시도 |
| 추가 | `apps/server/src/agent/prompts/wearing_plan.md` | 직접 적은 글 해석과 금지 기준 |
| 수정 | `apps/server/src/agent/prompts/wearing_check.md` | 손 검수 기준 |
| 수정 | `apps/server/tests/test_ai.py` | 테스트 추가 |
| 수정 | `apps/web/js/` (`ai.js`, `detail.js`, `editor.js`, `screens.js`, `studio.js`), `apps/web/css/studio.css` | 착샷 화면, 상세페이지 자동 삽입과 배치 |
| 추가·수정 | `apps/web/assets/models/model_1.jpg`~`model_8.jpg` | AI로 만든 모델 얼굴 8명 |
| 수정 | `README.md` | 착샷 설명 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버 테스트 | `python -m pytest -q` | 통과 (70개) |
| 5장 요청과 상세페이지 삽입 | 브라우저에서 AI 응답을 예시 사진으로 바꿔 확인 | 통과 |
| 카페 배경 착샷과 손 | 실제 생성 | 통과 |
| 새 단색 화보 5장의 실제 모습 | 무료 한도를 다 써서 만들지 못함 | 미확인 |
| 버튼부터 생성까지 한 번에 | 실제 서버 연결 | 미확인 |

## 남은 일
- 새 모델 얼굴(도시적인 여성, 청순한 여성, 곱슬머리 여성, 아이돌 느낌 남성, 웨이브 머리 남성, 은발 여성) 만들기. 다른 곳에서 만든 얼굴을 넣어도 된다.
- 단색 화보 실제 생성 확인. 턱 괴기의 손을 먼저 본다.
- `결정 필요`: 착샷을 상세페이지에 자동으로 넣는 것. 기존 설계는 대표님이 고른 착샷만 넣기였다.

## 출처
- `docs/research/reference/images/`, `docs/research/reference/20261209_wearing_photo_methods_v1.html`
- https://www.gentlemonster.com/kr/ko/category/intelligent-eyewear/shop-all , https://blueelephant.co/ (2026-12-11 확인)
