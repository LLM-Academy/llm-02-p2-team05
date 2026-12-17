# 안경원 라인업 목록이 안 뜨는 오류 수정

- 날짜: 2026-12-17
- 담당: 사용자와 Claude Code
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/optical-lineup-stale-picks` / 아직 PR 번호 없음 (PR 연 뒤 확인)

## 요청
- 안경원 라인업 웹에서 "지금 봐야 할 것"이 찾기가 안 되는 건지, 로딩이 안 되는 건지 확인해 달라. (콘솔 오류 `Cannot read properties of undefined (reading 'id')`, `mall.js:307` 첨부)
- 고치고 커밋·PR까지 올려 달라.

## 원인
- `listPage()`(mall.js 307행)가 `picks().map((x) => x.b.id)`를 부른다.
- `picks()`는 AI 추천(`REC.picks`)의 브랜드를 `brandOf(p.id)`로 찾는다. 목록에 없으면 `b`가 undefined다.
- `products_db.js`가 DB에서 브랜드·제품을 불러오면 `BRANDS`/`ITEMS`를 통째로 바꾼다. 그 전에 받아 둔 AI 추천(REC)에는 옛 id가 남아 있어, 새 목록에 없는 브랜드가 undefined가 된다.
- 결과: 브랜드·제품 목록 그리기가 중간에 멈춘다. 찾기(검색) 문제가 아니라 목록을 그리는 중의 오류다.
- 이 원인은 코드를 읽고 추적한 결론이다. 실제 로그인 화면에서 같은 순서로 재현해 확인하지는 못했다. `[확인 필요]`

## 결정
- 소비하는 쪽에서 없는 항목을 건너뛴다: `picks()`, `itemPicks()`, `setPicks()`의 AI 추천 경로에 `.filter()`를 넣었다. `itemPicks`, `setPicks`는 같은 패턴이라 함께 막았다.
- 고르지 않은 것: AI 추천(REC)을 DB 로딩 때 비우는 방법. 추천을 다시 받아야 해서 요청이 늘고 범위가 커진다. 이번에는 오류만 막는다.
- 이 브랜치에는 이 수정과 기록만 넣는다. 작업 폴더에 있던 다른 변경(`apps/web/js/auth_config.js`, 발표 자료 초안, `.claude/launch.json`)은 이번 작업과 관련 없어 뺐다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/optical/js/mall.js` | `picks`, `itemPicks`, `setPicks`에서 목록에 없는 브랜드·제품 건너뜀 |
| 추가 | `logs/conversations/20261217_optical_lineup_stale_picks.md` | 이 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 문법 | `node --check apps/optical/js/mall.js` | 통과 |
| 라인업 화면에서 목록이 뜨고 콘솔 오류가 사라짐 | 로그인 후 브랜치 화면에서 확인 | 미확인 (로그인이 필요해 브라우저로 확인하지 못함) |

## 남은 일
- 배포 뒤 라인업 화면을 새로고침해 오류가 사라졌는지 확인한다.
- 그래도 안 뜨면 새 오류 메시지로 다시 추적한다.
