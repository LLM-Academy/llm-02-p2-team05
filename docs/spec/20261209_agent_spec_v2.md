# 홍보물 생성 에이전트 명세 v2 (결과물 4종, LangGraph)

- 작성일: 2026-12-09
- v1과 다른 점: 상세페이지만 다루던 [v1](20261209_agent_spec_v1.md)을 결과물 4종(상세페이지, 영문 책자, 인스타 게시글, 착용 사진)으로 넓히고, **LangGraph + LangChain**으로 구현하는 방식을 정했습니다. 외부 이미지 API 조사를 7절에 붙였습니다.
- 2026-12-09 수정: 가상 모델 생성 추천을 Gemini 이미지에서 **Cloudflare Workers AI (FLUX.1 [schnell])**로 바꿨습니다. API로 부를 수 있고 매일 무료 한도가 있어서입니다 (7-2절).
- 구조도: 이 문서 안에 SVG로 넣었습니다. [2-1 전체 구조](#2-1-전체-구조) (`images/agent_architecture_v2.svg`), [4-1 단계 흐름](#4-1-연결-엣지) (`images/agent_graph_v2.svg`). 같은 그림의 이전 HTML: [전체 구조](20261209_agent_architecture_v2.html), [LangGraph 단계 흐름](20261209_agent_graph_v2.html)
- 함께 볼 문서: [서비스 명세](../plan/spec.md), [상세페이지 구성 규칙](../plan/page_structure.md), [참고 상세페이지 분석](../../archive/docs_research/reference/20261209_detail_page_reference_v1.md)
- 표기: `[결정 필요]` 팀이 정할 것, `[확인 필요]` 자료·공식 문서 확인 전, `[팀 기준]` 팀이 정한 값, `[미검증]` 직접 돌려 보지 않은 기술 가정
- LangGraph·LangChain의 함수 이름은 작성자가 알고 있는 기준입니다. 버전마다 이름이 바뀌므로 구현 전에 공식 문서로 다시 확인합니다 `[확인 필요]`.

---

## 1. 원칙 (v1과 같음)

1. **레이아웃은 고정 틀.** 에이전트는 틀을 채울 JSON만 만듭니다. HTML·PDF·PNG는 코드가 그립니다.
2. **소재 카드 한 벌.** 4종 결과물이 모두 같은 카드를 읽습니다. 카드를 바꾸는 곳은 입력 정리와 수정 두 곳뿐입니다.
3. **안경은 실물 그대로.** AI가 안경이나 공정 사진을 새로 그리지 않습니다. 모델은 AI 가상 인물입니다.
4. **사람이 확인하는 지점에서 멈춥니다.** 카드 확정, v1 확인, 공유 전.

---

## 2. 기술 구성

| 층 | 쓰는 것 | 하는 일 | 상태 |
| --- | --- | --- | --- |
| 에이전트 흐름 | **LangGraph** (`StateGraph`) | 단계 순서, 분기, 병렬, 사람 확인에서 멈추고 다시 시작 | 권장 |
| 모델 호출 | **LangChain** (`init_chat_model`, `with_structured_output`) | Claude·Gemini를 같은 코드로 부르고, 응답을 Pydantic 모델(JSON)로 받음 | 권장 |
| 상태 저장 | LangGraph checkpointer (개발: SQLite, 배포: Postgres) | 업체가 며칠 뒤 답해도 같은 자리에서 이어감 (`thread_id` = 작업 1건) | 권장 |
| 서버 | Python + FastAPI | 웹 화면 요청을 받아 그래프 실행, 진행 상황을 스트리밍(SSE) | `[결정 필요]` (CLAUDE.md) |
| 렌더 | Jinja2 템플릿 + Playwright(헤드리스 크로미움) | 상세페이지 HTML, 책자 PDF(A4), 인스타 PNG(1080×1350) | `[미검증]` |
| 이미지 처리 | Pillow + MediaPipe 얼굴 랜드마크 + 배경 제거 | 착용 사진 합성 (안경 PNG를 두 눈 위치에 맞춤) | `[미검증]` |
| 추적 | LangSmith (선택) | 노드별 입력·출력·비용 확인 | 실제 업체 대화가 남으므로 쓰면 비공개 프로젝트로만 `[결정 필요]` |
| 웹 | 지금 `apps/web` (정적 HTML) | 입력, 카드 확인, 미리보기·피드백 | 프레임워크 `[결정 필요]` |

- 서버를 Python으로 권하는 이유: LangGraph·Playwright·MediaPipe·Pillow를 한 언어로 쓸 수 있습니다. LangGraph는 JS판도 있지만 기능이 늦게 들어오는 경우가 있습니다 `[확인 필요]`.
- API 키는 서버 환경 변수에만 둡니다. `apps/web`에는 넣지 않습니다 (CLAUDE.md).

### 2-1. 전체 구조

![홍보물 에이전트 전체 구조: 업체 → 웹 화면 → 서버(LangGraph 에이전트, 소재 카드 저장, 착용 사진 합성, 렌더) → 결과물 4종. 외부 API는 Claude(문구·사진 태그)와 Cloudflare Workers AI FLUX.1 schnell(가상 모델 3명)](images/agent_architecture_v2.svg)

- AI는 모델 얼굴만 만들고, 안경은 실물 사진을 그대로 얹습니다.
- 점선은 한 번만 하는 일이거나 되돌아오는 흐름입니다.

---

## 3. 그래프 상태 (State)

모든 노드가 읽고 쓰는 한 덩어리입니다. Pydantic 또는 `TypedDict`로 정의합니다.

| 키 | 내용 | 쓰는 노드 |
| --- | --- | --- |
| `messages` | 업체와 주고받은 말 | intake, revise |
| `card` | 소재 카드 (v1 5절 JSON) | intake, revise |
| `card_version` | `card_v1`, `card_v2` … | intake, revise |
| `photos` | 사진 목록 + 각도 태그 + 대표 사진 | tag_photos |
| `tone` | 나라, 언어, 강조점, 섹션 순서 | tone |
| `copy` | `{ detail, brochure, insta }` 채널별 문구 JSON (en/ko) | copy_* |
| `wearing` | 착용 사진 파일 목록 | wearing_photo |
| `outputs` | `{ detail_html, brochure_pdf, insta_png, qr }` 파일 경로 | render_all |
| `review` | `{ status, issues[], retries }` | review |
| `feedback` | 업체 피드백 원문 | human_review |
| `change_log` | 수정 기록 (버전, 섹션, 바꾼 내용, 이유, 원문) | revise |

---

## 4. 노드 (단계)

| 노드 | 종류 | 입력 → 출력 | 구현 |
| --- | --- | --- | --- |
| `intake` | LLM | 메모·대화 → `card` 초안, 다음 질문 | `with_structured_output(Card)`. 빠진 필수 항목이 있으면 `interrupt()`로 업체에게 질문하고 멈춤 |
| `tag_photos` | LLM (이미지 읽기) | 사진 → 각도 태그, 대표 사진 | 이미지 입력 가능한 모델. 결과는 `PhotoTags` 스키마 `[미검증]` |
| `confirm_card` | 사람 | 카드 요약 → "맞습니다" / 고칠 것 | `interrupt()`. 고칠 것이 있으면 `intake`로 돌아감 |
| `tone` | 규칙표 + LLM | 카드 + 나라 → `tone` | 규칙표 우선, 문장만 LLM |
| `copy_detail` | LLM | 카드 + 톤 → 상세페이지 칸별 문구 | 7개 섹션 스키마. 글자 수는 `get_rules` 도구 |
| `copy_brochure` | LLM | 카드 + 톤 → 책자 문구 (브랜드 1쪽, 제품 1쪽) | A4 2~4쪽 스키마 |
| `copy_insta` | LLM | 카드 → 캡션 + 해시태그 | 캡션 언어 `[결정 필요]` |
| `wearing_photo` | 코드 (+ 이미지 API) | 정면 사진 + 가상 모델 → 착용 사진 | 7절. 모델 얼굴은 미리 만든 3명 |
| `render_all` | 코드 | 카드 + 문구 + 사진 → HTML, PDF, PNG, QR | Jinja2 + Playwright. 핏 그래프·mm/in 계산 포함 |
| `review` | 코드 + LLM | 결과물 데이터 → 통과 / 수정 요청 / 업체 확인 필요 | 숫자·글자 수·금지어·원산지는 코드, 문장 판단만 LLM |
| `human_review` | 사람 | v1 미리보기 → 피드백 또는 승인 | `interrupt()` |
| `revise` | LLM | 피드백 → `{section, change, reason, quote}` 목록 | 카드 변경이면 `card_version` 올림. 바뀐 채널만 다시 |
| `publish` | 코드 | 승인된 결과물 → 링크, QR, 다운로드 묶음 | - |

### 4-1. 연결 (엣지)

![LangGraph 단계 흐름: 입력 정리 → 카드 확인(사람) → 톤과 문구 3채널·착용 사진 병렬 → 렌더 → 검수 → 업체 확인(사람) → 공개. 카드 확인에서 고칠 것은 입력 정리로, 검수 수정 요청과 업체 피드백은 해당 채널로 되돌아감](images/agent_graph_v2.svg)

- 사람 확인 두 곳(`confirm_card`, `human_review`)에서 그래프가 멈춥니다 (`interrupt()`). 상태는 checkpointer에 저장되고, 업체가 답하면 그 자리에서 이어집니다.
- `review`의 수정 요청과 `revise`의 피드백은 **해당 채널의 `copy_*`만** 다시 돌립니다. 렌더만 바뀌면 `render_all`로 바로 갑니다.

- **병렬**: `Send` API로 채널마다 copy 노드를 동시에 돌립니다. 착용 사진은 카드만 있으면 되므로 copy와 동시에 돕니다.
- **재시도**: 검수에서 돌려보내는 횟수는 상태의 `retries`로 셉니다 (최대 2번 `[팀 기준]`). API 오류 재시도는 노드의 재시도 정책으로 따로 둡니다.
- **멈추고 다시 시작**: `interrupt()`에서 멈추면 checkpointer가 상태를 저장합니다. 웹 화면이 업체 답을 `Command(resume=...)`로 넘기면 그 자리에서 이어집니다.
- **부분 재생성**: `revise`는 바뀐 섹션이 속한 채널만 다시 돌립니다. 예: 브랜드 소개를 고치면 상세페이지와 책자만, 인스타는 그대로.

---

## 5. 결과물별 하위 그래프

| 결과물 | 노드 순서 | 출력 | 틀 |
| --- | --- | --- | --- |
| 상세페이지 | `copy_detail` → 핏 그래프 계산 → HTML 렌더 | HTML 1장 + 링크·QR | 데스크톱 2열 / 휴대폰 1열 (참고 분석 4절) |
| 영문 책자 | `copy_brochure` → 인쇄용 HTML → PDF | PDF A4 2~4쪽, 상세페이지 QR | `@page A4` 템플릿 |
| 인스타 게시글 | `copy_insta` → 1080×1350 HTML → PNG | 캡션 텍스트 + PNG 1장 | 대표 사진 또는 착용 컷 + 브랜드명 |
| 착용 사진 | 모델 선택 → 안경 배경 제거 → 눈 위치 맞춤 합성 | PNG (정면) | 모델 3명 고정 |

- 세 문구 노드는 같은 카드와 톤을 받지만 출력 스키마가 다릅니다. 스키마는 `apps/server/src/agent/schemas/`에 채널별로 둡니다.
- 렌더 결과(HTML·PDF·PNG)는 `review`가 숫자를 대조할 수 있도록 렌더에 쓴 데이터(JSON)도 함께 남깁니다.

---

## 6. 폴더 (CLAUDE.md 폴더 기준)

```
apps/server/
  src/
    agent/
      graph.py          그래프 조립 (노드, 엣지, checkpointer)
      state.py          3절 상태
      nodes/            intake.py, tag_photos.py, tone.py, copy_*.py, review.py, revise.py
      prompts/          노드별 시스템 프롬프트 (CLAUDE.md: 프롬프트는 모두 여기)
      tools/            get_rules, check_page, make_qr, remove_bg, fit_graph
      schemas/          Card, PhotoTags, DetailCopy, BrochureCopy, InstaCopy, ReviewResult
    render/
      templates/        detail.html.j2, brochure.html.j2, insta.html.j2
      export.py         Playwright로 PDF·PNG
    imaging/
      wearing.py        착용 사진 합성
    api.py              FastAPI: 작업 시작, 답 넘기기(resume), 진행 스트리밍
  tests/                카드 → 문구 스키마 검사, check_page 규칙 테스트
```

- 지금 `apps/web/templates/detail_page.*`(틀 v0)는 `render/templates/detail.html.j2`로 옮길 때 데이터 모양(`product`, `copy`, `images`)을 그대로 씁니다.
- 실행 중 생기는 로그와 업체 대화는 저장소에 올리지 않습니다 (CLAUDE.md).

---

## 7. 외부 이미지 API (안경 착용, 모델 생성)

2026-12-09에 각 서비스의 공식 페이지를 직접 열거나 검색해서 확인했습니다. 페이지에 없던 내용은 `[미검증]`으로 표시합니다. 가격은 그날 화면 기준이고 바뀔 수 있습니다.

**결론**: 정지 사진 위에 실물 안경을 그대로 얹어 주는 기성 API는 찾지 못했습니다. 안경 전용 서비스는 대부분 실시간 카메라 위젯입니다. 범용 이미지 생성 AI는 안경을 새로 그립니다. 그래서 **AI는 안경 없는 가상 모델 사진만 만들고, 안경은 우리 코드로 합성**합니다 (v1의 A 방식 유지).

### 7-1. 안경 전용 가상 착용

| 서비스 | 형태 | 서버에서 정지 사진을 만들 수 있나 | 가격 | 판단 |
| --- | --- | --- | --- | --- |
| Fittingbox | 웹 위젯(JS) + apiKey(고객지원으로 발급). 사진 2장으로 3D 안경 모델 제작 | `[미검증]` (문서는 실시간 얼굴 추적만 설명) | 영업 문의. Shopify 앱 월 약 $49~59 | 3D 디지털화라 형태는 유지. 2주 안에는 어려움 |
| Banuba (TINT) | 실시간 3D AR 웹 위젯·SDK | FAQ 답이 엇갈림 `[미검증]` | 월 $99(착용 1,000회)~$799, 7일 체험 | 정지 사진 지원 불확실 |
| Perfect Corp (YouCam) | 안경은 모바일 SDK·웹 모듈. 범용 착용 REST API 목록에 안경 없음 | 안경용 REST API 확인 못 함 | 30일 체험, 영업 문의 | 2주 MVP 제외 |
| Jeeliz | 웹캠 실시간 위젯. 저장소 스스로 "legacy" 표시 | 불가 | 상용 라이선스 | 제외 |
| DeepAR Web SDK | 안경 착용 지원, 도메인별 키 | `[미검증]` | 테스트 무료(워터마크), MAU 1,000명까지 월 $25 | 실시간용 |

→ 상세페이지에 "직접 써 보기" 버튼을 붙이는 **2단계 기능**으로는 볼 만합니다. 착용 사진 생성에는 쓰지 않습니다.

### 7-2. 가상 모델(인물) 생성

조건: 안경을 쓰지 않은 정면 실사 인물 3명. 한 번 만들어 파일로 저장하고, 안경은 7-4절처럼 코드로 합성합니다. 개발 중에는 무료로 여러 번 다시 만들 수 있어야 합니다.

| 서비스 | 참조 이미지 편집 | 안경 | 가격·조건 | 판단 |
| --- | --- | --- | --- | --- |
| **Cloudflare Workers AI** (FLUX.1 [schnell], `@cf/black-forest-labs/flux-1-schnell`) | 글로 생성 (REST API, 결과는 base64 이미지) | 전용 기능 없음. 프롬프트로 "안경 없음, 정면" 지정 `[미검증]` | **매일 10,000 Neurons 무료** (00:00 UTC 초기화), 넘으면 1,000 Neurons당 $0.011. 1024×1024·4단계면 하루 약 100~170장 `[추정, 단가로 계산]`. 모델은 Apache-2.0 ("상업적 목적으로 사용 가능"). 모델 페이지가 연결한 BFL 이용 약관은 읽지 못함 `[확인 필요]`. "Zero data retention" 표시 | **가상 모델 3명 만들기에 추천 (무료)** |
| Stability AI (SDXL, SD 3.5) | 글로 생성, 인페인트, 배경 교체 | 전용 기능 없음 | 가입 시 25크레딧 무료 (1크레딧 $0.01, 장당 0.9~4크레딧 → 약 6~25장). 연 매출 $1M 미만은 Community 라이선스로 상업 이용 무료, "결과물은 사용자 소유" | **예비안 (무료 크레딧)**, 배경 교체용 대안 |
| Gemini 이미지 (Nano Banana 계열) | 참조 이미지 최대 14장, 마스크 편집 | 전용 기능 없음. 문서에 "마스크 밖 원본을 지키려면 다시 블렌딩해야 한다"고 적혀 있음 = 전체를 다시 그림 | 1K 장당 $0.0336~0.134, 이미지 생성 무료 등급 없음, 출력에 SynthID 워터마크 | 유료 대안 (처음 추천에서 바꿈) |
| Generated Photos | AI 얼굴 전용 생성 | - | 장당 $9 구매(상업용, 한 프로젝트). API는 월 $250부터이고 내려받아 저장하는 것을 금지. 유료 광고 캠페인은 서면 동의 필요 | 제외 (비용, API 저장 금지) |
| Hugging Face Inference Providers | 공급사 경유 | - | 무료 계정은 월 크레딧 없음 (PRO 월 $2) | 제외 |
| Together AI | FLUX.2, SDXL | - | 이미지 모델은 크레딧 충전 필요, 무료 FLUX 없음 | 제외 |
| OpenAI 이미지 (gpt-image 계열) | 참조 이미지 여러 장. 마스크는 "프롬프트 기반이라 정확히 따르지 않을 수 있다"고 명시 | 전용 기능 없음 | 토큰 과금, 장당 가격 `[미검증]` | 대안 |
| FASHN Product to Model | 제품 사진 → 모델 착용 사진 | 지원 품목에 "액세서리"는 있으나 안경은 명시 없음 | 장당 1~5크레딧(1크레딧 $0.075), 상업 이용 포함 | 안경을 다시 그릴 위험. 시험만 |
| Photoroom Virtual Model | API(Plus) | "의류 이미지용"이라고 명시 | 장당 $0.10 | 제외 |
| Botika | 공개 API `[미검증]` | 자체 FAQ: "액세서리는 지워지거나 바뀔 수 있음" | `[미검증]` | 제외 |
| IDM-VTON (fal, Replicate 호스팅) | 사람 + 옷 사진 | 상의·하의·원피스만 | **CC BY-NC-SA 4.0 = 비상업용만** | 제외 |
| Claude API | 이미지 생성·편집 불가 (공식 Vision 문서 FAQ) | - | - | 문구 작성·사진 검수에만 사용 |

### 7-3. 배경 제거 · 눈 위치

| 서비스 | 내용 | 판단 |
| --- | --- | --- |
| remove.bg | 2026-12-01 독립 서비스 종료. API 주소가 다른 회사 문서로 넘어감 (넘어간 주소 직접 확인) | 제외 |
| Photoroom 배경 제거 API | 장당 $0.02, 샌드박스 1,000장 무료(워터마크) | **추천 (유료)** |
| rembg (오픈소스) | 코드 MIT. **기본 모델 bria-rmbg는 상업 이용에 유료 계약 필요**. 다른 모델 라이선스는 각 원 저장소 확인 `[확인 필요]` | 무료 대안, 모델 라이선스 확인 뒤 |
| MediaPipe Face Landmarker | 얼굴 점 478개 + 얼굴 기울기 행렬, 정지 사진 모드, Apache-2.0 | **추천**. 홍채 점 번호는 문서에서 확인 못 함 `[미검증]` |

### 7-4. 착용 사진 만드는 순서 (추천 조합)

1. **한 번만**: Cloudflare Workers AI(FLUX.1 [schnell])로 안경을 쓰지 않은 정면 가상 모델 3명을 만들고, MediaPipe로 두 눈 좌표를 저장합니다. 안경 사진은 이 모델에 넣지 않습니다.
2. **제품마다**: 안경 정면 사진 배경을 지웁니다 (Photoroom 또는 rembg).
3. 안경 PNG의 렌즈 중심 두 점을 모델 눈 좌표에 맞춰 크기·각도를 정하고 얹습니다 (Pillow). 안경 픽셀을 그대로 쓰므로 모양이 바뀌지 않습니다.
4. 그림자·조명을 AI로 보정하면 안경 영역은 원본 픽셀로 다시 덮습니다.
5. 실제 크기 비율이 맞는지는 `size_mm.frame_width`와 모델 얼굴 폭(가정값)으로 맞춥니다 `[미검증]`.

출처 (모두 2026-12-09 확인)
- Fittingbox `https://fittingbox.com/en/resources/documentation/advanced-solution`, Banuba `https://banuba.com/glasses-virtual-try-on`, Perfect Corp `https://www.perfectcorp.com/business/products/eye-wear`, `https://yce.perfectcorp.com/ai-api/contents/virtual-try-on-api`, Jeeliz `https://github.com/jeeliz/jeelizGlassesVTOWidget`, DeepAR `https://docs.deepar.ai/deepar-sdk/pricing`
- Gemini `https://aistudio.google.com/docs/image-generation`, `https://aistudio.google.com/docs/pricing`, OpenAI `https://developers.openai.com/api/docs/guides/image-generation`, FASHN `https://docs.fashn.ai/api-reference/product-to-model`, `https://fashn.ai/pricing`, Photoroom `https://www.photoroom.com/api/pricing`, `https://docs.photoroom.com/image-editing-api-plus-plan/virtual-model`, Stability `https://docs.stability.ai/pricing`, `https://stability.ai/license`, IDM-VTON `https://github.com/yisol/IDM-VTON`
- Cloudflare Workers AI `https://developers.cloudflare.com/workers-ai/platform/pricing/`, `https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/`, FLUX.1 [schnell] 모델 카드 `https://huggingface.co/black-forest-labs/FLUX.1-schnell`, Generated Photos `https://generated.photos/pricing`, `https://generated.photos/api`, Hugging Face `https://huggingface.co/docs/inference-providers/pricing`, Together AI `https://www.together.ai/pricing`
- remove.bg `https://www.remove.bg/api`, rembg `https://github.com/danielgatis/rembg`, MediaPipe `https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker`
- Claude `https://platform.claude.com/docs/en/build-with-claude/vision`
- Botika·Pebblely·Fittingbox 3D from Photo·Canva 공지는 검색 결과로만 확인했습니다.

---

## 8. 완료 기준

| 기준 | 목표 | 측정 |
| --- | --- | --- |
| 사양 오류 | 4종 모두 0건 | `review` 숫자 대조 |
| 입력부터 v1까지 | 30분 이내 (측정 전) | 작업 시작~`human_review` 도착 시각 |
| 부분 재생성 | 피드백 1건에 바뀐 채널만 다시 만듦 | `change_log`와 렌더 시각 |
| 멈춤·재개 | 서버를 다시 켜도 같은 단계에서 이어짐 | checkpointer 시험 |
| 업체 평가 | 피드백 2번 안에 "보내도 되겠다" | 업체 확인 |

---

## 9. 정해야 할 것

| 항목 | 상태 |
| --- | --- |
| 서버 언어·프레임워크 (권장: Python + FastAPI) | `[결정 필요]` |
| LLM (Claude / Gemini), 노드별 모델 | `[결정 필요]` |
| 착용 사진 방식: 직접 합성 / 안경 전용 API / 이미지 편집 모델 | `[결정 필요]` (7절) |
| 인스타 캡션 언어 | `[결정 필요]` |
| 핏 그래프 기준 범위 | `[결정 필요]` |
| LangSmith 사용 여부 | `[결정 필요]` |
