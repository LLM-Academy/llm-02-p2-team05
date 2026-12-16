# 브랜드 이야기 글머리 목록이 화면 위로 겹치던 문제 고침

- 날짜: 2026-12-16
- 담당: seongjihan19
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/optical-brand-bullets` / (PR 열린 뒤 기록)

## 요청
- 안경원 도매몰 `#brand/D13` 화면에서 공장 설비 목록 글이 사이드바와 제품 카드 위로 떠서 겹침. 같은 문제가 있는 곳을 모두 찾고, 원인과 해결을 설명하고, 고친 뒤 테스트 화면을 먼저 보여 달라고 요청.
- 테스트 화면 확인 후 "커밋해 줘"(커밋과 PR 올리기까지 승인).

## 결정
- 원인: `apps/optical/css/mall.css`의 `.dots`는 홈 배너 점 표시용으로 `position: absolute; display: flex`입니다. 브랜드 이야기(`story()`)의 글머리 목록도 `class="dots"`를 써서 이 스타일을 같이 받습니다. `.bstory .dots` 규칙은 여백과 점만 바꿔서 위치와 배치는 되돌리지 못했습니다.
- 고른 방법: 글머리 목록에 전용 클래스 `bullets`를 주고 `.bstory .bullets` 선택자로 바꿈. 공통 `.dots`는 그대로 둬서 홈 배너에 영향이 없음.
- 고르지 않은 방법: `.bstory .dots`에 `position: static; display: block`을 덧붙이는 방법. 동작은 같지만, 점 표시용 스타일과 목록용 스타일이 한 클래스에 섞여 나중에 같은 문제가 다시 생길 수 있어 채택하지 않음.
- 같은 문제 확인: `apps/` 전체에서 `.dots` 사용처를 찾음. 목록 2곳(공장 설비, 품질 기준)만 문제. 홈 배너 점(`mall.js`)은 의도된 사용이라 그대로 둠. `apps/web`의 `.dots`는 스타일이 없는 다른 앱이라 해당 없음.
- 커밋 범위: 작업 중 `apps/optical/js/mall.js`에 이번 작업과 무관한 미커밋 변경(홈 버튼 문구, 추천 섹션 순서, 링크 클릭 리스너)이 있었음. 이 변경은 커밋에서 뺌. 이번 작업 두 줄만 `HEAD` 기준으로 스테이징.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/optical/js/mall.js` | 공장 설비 목록(35행), 품질 기준 목록(38행)의 `class="dots"`를 `class="bullets"`로 바꿈 |
| 수정 | `apps/optical/css/mall.css` | `.bstory .dots` 선택자 3곳(969, 973, 974행)을 `.bstory .bullets`로 바꿈 |
| 추가 | `logs/conversations/20261216_optical_brand_bullets.md` | 이 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 수정 전 재현 | 로컬 `localhost:8767`에서 `#brand/D13`에 샘플 데이터(tidewater.json 핵심 값)를 넣고 확인 | 목록 `position: absolute`, 사이드바·카드와 겹침 (재현됨) |
| 수정 후 위치 | 같은 방법으로 다시 확인 | 목록 `position: static`, `display: block`, 항목 `list-item`, 겹침 0건 |
| 수정 후 화면 | 공장·품질 목록 스크린샷 | 세로 글머리 목록으로 정상 표시 |
| 콘솔 오류 | 브라우저 콘솔 오류 확인 | 없음 |
| 라이브 사이트 | 4sight-optical.vercel.app 배포 후 확인 | 미확인 (병합·배포 뒤 확인 필요) |

## 남은 일
- `apps/optical/js/mall.js`의 다른 미커밋 변경(홈 버튼 문구 "AI 추천 보기", 추천 섹션 순서, 링크 클릭 리스너)은 주인이 따로 정해야 함 [확인 필요].
- 병합 후 배포 사이트에서 D13 화면 확인 (미확인).

## 출처
- `apps/optical/js/mall.js` 35, 38, 321행 (직접 확인)
- `apps/optical/css/mall.css` 486, 969, 973-974행 (직접 확인)
- `apps/server/sql/mock/data/brands_v3/tidewater.json` (`factory.equipment`, `quality.internal_standards` 값을 테스트 데이터로 사용)
