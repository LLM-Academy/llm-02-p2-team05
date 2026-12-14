# 예시 버튼을 로그인 없이 열기

- 날짜: 2026-12-14
- 담당: 소형 (요청), Claude Code (PC 클론에서 편집·커밋)
- 도구: Claude Code (PC)
- 브랜치 / PR: `claude/project-thread-mmimh6` / PR 번호는 생성 뒤 기록 [확인 필요]

## 요청
- 배포본의 "예시로 해 보기"를 누르면 로그인 화면으로 가서 중간 시제품 흐름을 끝까지 볼 수 없음.
- 결정 카드에서 "로그인 없이 열기"를 골라 `apps/web`을 고치고 PR을 올리라고 함.

## 결정
- 예시는 로그인 없이 열고, 예시 내용은 로그인한 뒤에만 저장함.
- `auth.js`에 `guestExample` 상태를 두고, 로그인하지 않은 상태에서 예시를 연 때만 로그인 벽을 건너뜀.
- 고려했지만 고르지 않은 것: Supabase 로그인 설정 변경. 배포 설정과 얽혀 범위 밖이라 이번 PR에서 다루지 않음.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/web/js/auth.js` | `guestExample` 상태 추가, `gate()`에 `guestExample && !USER` 조건 추가 |
| 수정 | `apps/web/js/screens.js` | `what === "demo"`에서 로그인 화면으로 가지 않고 `guestExample`을 세운 뒤 예시를 채움 |
| 수정 | `README.md` | "화면 시안" 문단에 예시 버튼 동작 한 문장 추가 |
| 추가 | `logs/conversations/20261214_example_no_login.md` | 이 대화 기록 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 문법 | `node --check apps/web/js/auth.js`, `node --check apps/web/js/screens.js` | 통과 |
| 예시 버튼이 로그인 화면으로 가지 않음 | 로컬 브라우저 확인 | 미확인 (이 PC에서 실행하지 않음) |
| 배포본에서 판매처 추천 → 홍보물 → 내보내기 | 병합 뒤 배포본 확인 | 미확인 |

## 남은 일
- 병합 뒤 배포본에서 입력 → 판매처 추천 → 홍보물 확인 → 내보내기까지 끝까지 확인.
- 로그인 벽을 예시에서만 여는 방식이 맞는지 팀 리뷰 확인.

## 출처
- 결정 카드 응답 (소형, 2026-12-14 00:26 UTC): "로그인 없이 열기"
- 변경 위치: `apps/web/js/auth.js` 7행, 26행; `apps/web/js/screens.js` 618행
