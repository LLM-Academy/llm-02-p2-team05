# 카탈로그 생성 "글·디자인 실패" 원인 조사와 수정

- 날짜: 2026-12-17
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/web-catalog-promo-out` / 아직 없음

## 요청
- 카탈로그를 AI로 만들 때 "글 실패, 디자인 실패"가 뜨고 전체적으로 로딩과 AI 연결이 안 된다. API를 못 부르는 것 같으니 다시 확인해 달라.

## 결정
- 원인은 API·키·서버가 아니라 화면이 서버 응답을 잘못 읽는 것이다.
  - `/ai/promo`는 `{out: {copy, design, wear, ...}, source}`로 답한다 (`apps/server/src/api/ai.py`의 `agent()`).
  - 카탈로그 화면은 `out.copy`, `out.design`을 바로 읽어서, 서버가 성공해도 비어 있는 것으로 보았다.
- 고친 방법: `callAI("promo", ...)` 결과에서 `.out`을 꺼내 돌려준다 (`apps/web/js/catalog_tpl.js`).
- 고르지 않은 것: 서버 응답 모양을 바꾸는 방법. 다른 에이전트 경로(`photo_analyze`, `frame` 등)가 모두 `{out, source}`를 쓰고 화면도 `.out`으로 읽어서, 이 화면 한 곳만 맞추는 편이 영향이 작다.
- `apps/web/js/auth_config.js`의 로컬 공개 키 변경은 이 작업과 관계가 없어 커밋하지 않았다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/web/js/catalog_tpl.js` | `/ai/promo` 응답에서 `.out`을 꺼내 글·디자인·착샷을 읽도록 수정 |
| 추가 | `logs/conversations/20261217_catalog_promo_out_fix.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 서버·키 상태 | `/health`, `/ai/status`, Supabase `ai_calls` 기록 조회 | 통과 (최근 글·디자인·착용샷 호출 성공) |
| Claude 키 | Sonnet·Haiku 각 1회 호출 | 통과 |
| 서버 단독 재현 | 로그인 검사를 끈 임시 서버에 `/ai/promo` 카탈로그 요청 | 통과 (약 44초, 글·디자인 모두 성공) |
| 응답 읽기 | 브라우저에서 같은 요청의 응답을 수정 전·후 방식으로 읽음 | 통과 (수정 전 비어 있음, 수정 후 글·디자인 있음) |
| 문법 | `node --check apps/web/js/catalog_tpl.js` | 통과 |
| 카탈로그 화면에서 "생성하기" 끝까지 | 로그인·제품 데이터가 없어 못 함 | 미확인 |

## 남은 일
- 로그인한 화면에서 카탈로그 생성이 끝까지 되는지 확인한다.
- 배포된 사이트에서 로그인이 안 되면 Vercel 환경 변수의 Supabase 공개 키를 확인한다 `[확인 필요]`.

## 출처
- `apps/server/src/api/ai.py` (`agent()`, `/promo`), `apps/web/js/catalog_tpl.js` (`catGenerate`), `apps/web/js/ai.js` (`callAI`)
