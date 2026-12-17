# 작업 사진 저장 400 반복과 AI 횟수 한도

- 날짜: 2026-12-17
- 담당: 이소정
- 도구: Claude Code (로컬)
- 브랜치 / PR: `fix/web-photo-save-upsert` / dev로 PR

## 요청
- 배포된 브랜드 웹(Vercel)에서 "AI 한도를 다 썼다"는 메시지가 뜸. 키를 바꿔 쓰게 해 두지 않았는지 다시 봐 달라.
- 서버와 연결이 안 된다는 메시지가 계속 뜸. 콘솔에 `work-photos/...webp` 400이 수십 번, `/ai/match` 429가 찍힘.

## 확인한 것
- Gemini 키 교체는 동작함: 배포 서버 `/ai/status`가 키 3개를 알려 주고, `ai_calls`에 1번 키 429 직후 2번 키 성공 기록이 있음.
- `/ai/match` 429는 Google 키 한도가 아니라 앱 자체 한도 `use_ai()` (test 모드 1인 하루 100번). 한 계정이 오늘 109번을 써서 막힘.
- AI가 실패한 호출도 횟수에 들어감. 오늘 17시(KST) 전 1번 키가 잘못된 키라 400이 69번 났고, 이것도 횟수를 깎음.
- 사진 400: 자동 저장(`cloud_save.js`)이 사진을 `upsert: true`로 올림. `work-photos` 상자에는 보기·올리기·지우기 권한만 있고 수정 권한이 없어, 이미 있는 사진을 다시 올리면 400. 사진 하나가 실패하면 저장 전체가 실패하고 몇 초 뒤 다시 시도해 같은 주소가 반복됨. "서버에 저장하지 못했습니다" 메시지가 계속 뜬 원인으로 봄 `[추정]`.

## 결정
- 사진 이름이 내용으로 만든 값이므로, 같은 이름이면 같은 사진. 덮어쓰지 않고(`upsert: false`) "이미 있음" 응답은 성공으로 처리.
- 고르지 않은 것: 상자에 수정(update) 권한을 추가. 같은 사진을 덮어쓸 이유가 없어 권한을 늘리지 않음.
- Supabase `ai_limits`의 test 모드 1인 하루 한도를 100 → 300으로 바꿈 (사용자 요청, DB에 직접 적용). 관리자 앱 표시 값(`PER_USER`)도 300으로 맞춤. 전체 하루 500번은 그대로.
- 고르지 않은 것: 오늘 사용 횟수를 0으로 되돌리기.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 수정 | `apps/web/js/cloud_save.js` | 사진 올리기를 덮어쓰기 없이, "이미 있음"은 성공 처리 |
| 수정 | `apps/admin/src/config.py` | 관리자 화면의 1인 한도 표시 100 → 300 |
| 추가 | `logs/conversations/20261217_web_photo_save_ai_limit.md` | 이번 대화 기록 |
| DB | Supabase `public.ai_limits` (test 모드 2줄) | `per_user_day` 100 → 300 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 문법 | `node --check apps/web/js/cloud_save.js` | 통과 |
| 사진 파일이 실제로 있음 | `storage.objects` 조회 | 있음 |
| 상자 권한 | `pg_policies` 조회 | select·insert·delete만 있음 (update 없음) |
| 한도 변경 | `ai_limits` update 결과 | maker·shop 모두 300 |
| 배포 후 사진 저장 | 병합·배포 뒤 로그인해 확인 | 미확인 |

## 남은 일
- 배포 뒤 로그인해 "저장됨"이 뜨는지 확인 (`미확인`).
- AI가 실패한 호출은 횟수를 되돌려 주기 (서버 코드 수정 필요).
- 작은 모델이 503(붐빔)이면 다른 모델로 넘기기 (지금은 429만 다음 키로 넘김).
- `apps/server/sql/agent_base_v1.sql`의 처음 값(100)은 그대로 둠. 새로 설치하면 100으로 들어감.

## 출처
- `apps/server/src/agent/llm.py`, `apps/server/src/supabase.py`, `apps/web/js/cloud_save.js`, `apps/server/sql/brand_works_v1.sql` — 직접 읽음
- Supabase 프로젝트의 `ai_calls`, `ai_usage`, `ai_limits`, `storage.buckets`, `pg_policies` — 직접 조회
- 배포 서버 `https://4sight-eyewear.vercel.app/ai/status`, `/health` — 직접 호출
