# 안경원 웹: 문의 흐름·대화 진입·매장 저장 끊김 고치기

- 날짜: 2026-12-17
- 담당: 팀 (Claude Code 작업)
- 도구: Claude Code (로컬), 하위 에이전트 2개가 나눠 작업 후 합침
- 브랜치 / PR: `fix/optical-ask-inbox-save` / PR 번호는 PR 본문 참고

## 요청
- 제품 문의하기와 안경원 쪽 끊긴 버튼을 모두 찾아 먼저 고치기.

## 결정
- 카드로 보낸 문의를 '보낸 문의'에 보이게 하는 방법으로 "화면이 대화방의 문의 카드도 읽어 합침"을 고름. 이유: `inquiries`에 `(maker_id, shop_id, item_key)` 유일 제약이 있어, 같은 안경에 카드를 두 번 보내면 쓰기 쪽이 23505로 깨지고 권한·RLS도 다시 맞춰야 함. 읽어 합치는 쪽은 SQL 변경이 없음.
- 예시(demo) 화면은 합치지 않음 (테스트 간섭 방지).
- 옛 문의 경로·예시 안경으로 보낸 뒤에는 대화 탭이 아니라 '보낸 문의'로 보냄. 색은 `inquiries.color` 40자 제한에 맞춰 줄이고 전체는 메시지에 남김.
- `auth.js`는 계정 담당이 맡고 `mall.js`·`chat.js`는 문의 담당이 맡아 파일을 나눔.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/optical/js/mall.js`, `chat.js`, `inquiry_ai.js`, `index.html`, `css/mall.css` | 카드 문의 합치기, 진입 링크·배지, 이미지 첨부, 다시 시도, 색 반영 |
| 수정 | `apps/optical/js/auth.js`, `shop_ai.js` | 내 매장 진입 링크, 매장 저장 실패 안내, 소개글 422 안내 |
| 수정 | `apps/optical/tests/local/test_chat.py` | 바뀐 성공 화면 문구에 맞춤 |
| 수정 | `README.md` | 현재 상태 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 변경한 JS 문법 | `node --check` | 통과 |
| 대화·문의 AI 테스트 | `pytest apps/optical/tests/local/test_chat.py test_inquiry_ai.py` | 통과 (21개) |
| 안경원 화면 테스트 전체 | `pytest apps/optical/tests/local` | 12개 실패 (picks·wants·shop_ai, 수정 전 `dev`에서도 같은 이유로 실패) |
| 실제 Supabase(비데모)에서 카드→보낸 문의 | - | 미확인 |
| 브라우저에서 직접 눌러 봄 | - | 미확인 |

## 남은 일
- `chat_open`이 `members`의 maker 행이 없으면 옛 문의로 안 돌아가고 오류가 남. 시드 브랜드의 `members` 행 확인 `[확인 필요]`
- 위 12개 기존 실패의 원인 조사
- 안경원 쪽 파일 첨부 보내기 UI 없음 (의도인지 확인)

## 출처
- `docs/research/20261217_button_map_v1.md` O1~O9
