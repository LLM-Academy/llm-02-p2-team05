# 서버·에이전트 기술 검토와 LangGraph 기술 정리

- 날짜: 2026-12-09
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `docs/research-langgraph-tech-map` / PR 번호는 PR을 연 뒤 확인

## 요청
- 웹이 HTML·JS뿐이고 서버가 없는데, 서버 언어를 무엇으로 할지, 나중에 서버를 붙여도 되는지 보고 싶음
- 정적과 동적의 차이
- 우리 에이전트와 기능을 구현한다면 무엇으로 하는 게 좋을지
- LangGraph·LangChain만 보면 어떤지, LLM 구조화 출력에 어떤 기능이 있는지
- Claude·Gemini 등 여러 모델을 바꿔 가며 써야 할 것 같음. 다른 기술은 무엇이 있는지
- 데이터·자료 목록, 입력·처리·결과 흐름을 정리할 프롬프트 2개
- 위키독스 「LangGraph 가이드북」을 보고 LangGraph·RAG·LangChain·메모리 위주로 기술을 정리하고 우리에게 필요한 것 표시
- 책에 없는 다른 기술 추가, 저장소 `docs/research/reference/`에 넣고 커밋·PR

## 결정
- 서버를 나중에 붙여도 됨: 지금 웹은 빌드 없는 정적 파일이라 `fetch`·SSE만으로 어느 서버든 부를 수 있음. 바꿀 함수(`answerBrand`, `submit`, `revise` 등)는 아키텍처 v1에 이미 정리됨.
- 서버 언어 권장: Python + FastAPI. LangGraph·Playwright·MediaPipe·Pillow를 한 언어로 쓸 수 있어서. 웹은 Vercel, 서버는 Railway로 분리 (팀 명세와 같음, 여전히 `[결정 필요]`).
- 에이전트 흐름: LangGraph (사람 확인에서 멈췄다 이어 가기가 핵심이라 `interrupt`·checkpointer가 필요).
- 모델 호출: 처음에는 "Claude 하나면 LangChain 없이 Anthropic SDK 직접"을 권했으나, 사용자가 여러 회사 모델을 바꿔 쓴다고 해서 **LangChain 모델 층(`init_chat_model`, `with_structured_output`) + 노드별 모델 설정 파일**로 다시 정함.
- 고르지 않은 것: Node 서버(사진 합성·렌더 도구가 약함), 지금 웹 프레임워크 전환(기능 이득 없이 시간만 듦), Pydantic AI·LiteLLM(좋은 대안이지만 LangGraph와 이미 맞는 LangChain을 우선), RAG(사실 데이터가 정해진 칸의 소재 카드라 지금은 검색이 필요 없음), Functional API·Handoffs·LangSmith 배포.
- 장기 메모리(브랜드 정보 재사용)는 LangGraph Store보다 일반 DB 테이블이 단순하다고 제안 (`[결정 필요]`).
- 데이터 목록·흐름 프롬프트 2개는 저장소 밖 임시 파일로 만들어 사용자에게 전달 (이 PR에 없음).

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `docs/research/reference/20261209_langgraph_tech_map_v1.md` | LangGraph 가이드북 목차 기준 기술 정리, 필수/나중/안 씀 판정, 책에 없는 필요 기술(9절) |
| 수정 | `docs/README.md` | `research/reference/` 줄에 새 파일 추가 |
| 추가 | `logs/conversations/20261209_langgraph_tech_map.md` | 이 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 위키독스 목차 | 내장 브라우저로 페이지를 열어 목차 전체 확인 (자동 읽기는 403) | 통과 |
| 각 장 본문 내용 | 본문은 열지 않음 | 미확인 |
| 문서의 상대 링크 | 링크 대상 파일(`docs/spec/20261209_agent_spec_v2.md`, `..._agent_architecture_v1.md`) 존재 확인 | 통과 |
| LangChain 구조화 출력·LangGraph interrupt 설명 | 공식 문서 페이지 확인 (출처 참고) | 통과 |
| 9절 라이브러리 설명 | 작성자 지식 기준 | 미확인 |

## 남은 일
- 명세 v2 2절의 기술 구성 표를 이번 결정(LangChain 모델 층 + 노드별 모델 설정)으로 고칠지 `[결정 필요]`
- `apps/README.md`·`CLAUDE.md`의 서버 언어 `[결정 필요]`를 Python + FastAPI로 정할지 팀 결정
- 장기 메모리 저장 방식, LangSmith 사용 여부 `[결정 필요]`
- 웹 서버 호출을 `js/api.js` 한 파일로 모으기 (서버 연결 준비)

## 출처
- 위키독스 「LangGraph 가이드북 - 에이전트 RAG with 랭그래프 [ver 1.0+]」 `https://wikidocs.net/261576` (2026-12-09 목차 확인)
- LangChain 문서 `https://docs.langchain.com/oss/python/langchain/structured-output` (2026-12-09 확인)
- LangGraph 문서 `https://docs.langchain.com/oss/python/langgraph/interrupts` (2026-12-09 확인)
- 저장소: `docs/spec/20261209_agent_spec_v2.md`, `docs/spec/20261209_agent_architecture_v1.md`, `apps/README.md`, `apps/web/js/studio.js`
