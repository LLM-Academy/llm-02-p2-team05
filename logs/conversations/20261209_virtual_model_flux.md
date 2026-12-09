# 가상 모델 추천을 FLUX로 바꾸고, 명세 v2 구조도를 SVG로

- 날짜: 2026-12-09
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬, 데스크톱 앱)
- 브랜치 / PR: `docs/spec-flux-model` / #97

이 기록은 에이전트 설계 대화에서 가상 모델 · 명세 v2 그림 부분만 떼어 낸 것입니다. 에이전트 구조 설계(3층 · 결과물별 시안)는 `20261209_agent_brand_output_runs.md`(별도 PR)에 따로 적었습니다.

## 요청

- 가상 모델을 Gemini 말고, API로 부를 수 있고 무료로 시작할 수 있는 곳으로 바꿔 달라.
- 구조도는 HTML이 아니라 md 안에 SVG로 넣어 달라.

## 결정

- **가상 모델(합성 A)**: Cloudflare Workers AI의 FLUX.1 [schnell]로 바꿨다.
  - 이유: API로 부를 수 있고, 하루 10,000 Neurons까지 무료다 (2026-12-09 Cloudflare 가격 페이지 확인).
  - 막히면 Stability AI를 대신 쓴다.
  - 분위기 컷(생성 B)은 Gemini를 그대로 둔다. 같은 모델을 유지하려면 참조 이미지를 넣을 수 있어야 하기 때문이다.
- **고르지 않은 가상 모델 후보**
  - Generated Photos: API로 받은 이미지를 저장할 수 없고 장당 비용이 든다.
  - Hugging Face 무료 추론, Together: 무료 한도나 조건이 맞지 않았다.
  - 실제 사람 사진(Unsplash, Pexels, FFHQ): 얼굴이 알아볼 수 있는 사람이거나, 보증처럼 보이게 쓰면 안 되거나, 비상업용으로만 쓸 수 있다.
- **구조도 형식**: 명세 v2의 HTML 구조도 두 개를 `docs/spec/images/`의 SVG 파일로 뽑아 md에 이미지로 넣었다. HTML 파일은 그대로 둔다.
- 예전 그림(`agent_overall_v1` · `agent_orchestrator_v1` · `agent_wearing_v1`)은 구조는 그대로 두고 가상 모델 이름표만 FLUX로 바꿨다.

## 바꾼 파일

| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `docs/spec/20261209_agent_spec_v2.md` | 7-2 가상 모델 추천 표(Cloudflare FLUX 추천, Stability 대안), 2-1 · 4-1에 SVG 구조도 넣음 |
| 수정 | `docs/spec/20261209_agent_architecture_v2.html` | 가상 모델 이름표를 FLUX.1 schnell로 |
| 추가 | `docs/spec/images/agent_architecture_v2.svg`, `docs/spec/images/agent_graph_v2.svg` | 명세 v2의 HTML 구조도를 SVG 파일로 뽑음. `dev`의 `docs/daily/20261209/README.md` · `doc_alignment_v1.md`가 이미 가리키던 파일 |
| 수정 | `docs/spec/images/agent_overall_v1.svg`, `agent_orchestrator_v1.svg`, `agent_wearing_v1.svg` | 가상 모델(A) 이름표를 FLUX로 |
| 추가 | `logs/conversations/20261209_virtual_model_flux.md` | 이 기록 |

## 검증

| 확인 | 방법 | 결과 |
| --- | --- | --- |
| SVG 5개에서 글자가 칸을 넘거나 겹치지 않음 | 헤드리스 크롬으로 캡처하고, 글자 영역과 칸 영역을 스크립트로 비교 | 통과 (넘침 0, 겹침 0) |
| `agent_spec_v2.md`의 상대 링크 | 스크립트로 모든 상대 경로가 있는지 검사 | 통과 |
| GitHub에서 md와 SVG가 보이는 모습 | PR 미리보기 | 미확인 |
| FLUX로 "안경 없는 정면 얼굴"이 나오는지 | 직접 생성 | 미확인 |

## 남은 일

- `[확인 필요]` BFL(FLUX) 약관에서 결과물을 상업적으로 써도 되는 조건.
- `[확인 필요]` FLUX로 안경 없는 정면 얼굴이 나오는지 직접 생성해 보기.
- `docs/research/reference/20261209_wearing_photo_methods_v1.html`은 아직 가상 모델을 Gemini로 적고 있음. 고칠지 정하기.

## 출처

- Cloudflare Workers AI 가격 `https://developers.cloudflare.com/workers-ai/platform/pricing/`, FLUX.1 schnell `https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/` (2026-12-09 확인)
- Hugging Face `black-forest-labs/FLUX.1-schnell` 모델 카드, Apache-2.0 (2026-12-09 확인)
- Unsplash 약관 §5, Pexels 라이선스, FFHQ 라이선스 (2026-12-09 확인)
