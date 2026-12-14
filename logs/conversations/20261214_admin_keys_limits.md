# 관리자 앱 키 화면: 한도만 적은 모델도 보이기

- 날짜: 2026-12-14
- 브랜치: `fix/admin-keys-limits`

## 요청

- "GEMINI_RPD 이거 어떻게 봐야 해?" → AI Studio Rate Limit 화면을 보는 법과 형식을 안내.
- 화면 캡처를 주며 "이걸 보고 넣어 줄래?" → 모델별 RPD를 관리자 앱 설정에 넣음.
- "호출이 없어도 한도를 넣은 모델은 0 / 20처럼 보이게 고칠까요?" → "네, 고쳐 줘".

## 결정

- AI Studio 무료 등급 화면(2026-12-14)의 RPD: gemini-4-hydrogen 20, gemini-3.5-flash-lite 500, gemini-3.8-flash 20, gemini-3.6-flash 20, gemini-3.1-flash-lite 500. Transcribe·Antigravity·Gemma는 서버가 안 쓰므로 뺌. 이 값을 `apps/admin/.env.example`의 `GEMINI_RPD` 기본 예시로 둠 (숫자는 Google이 바꿀 수 있어 손으로 갱신).
- `/api/keys`: `GEMINI_RPD`에 적은 모델은 오늘 호출이 없어도 Gemini 키마다 `calls 0 / limit`로 냄. 쓴 모델이 먼저, 나머지는 이름순.
- Cloudflare는 모델 이름 대신 "(그림)" 한 줄로 세고 호출이 없어도 보임 (한도가 모델이 아니라 하루 그림 장수이므로).
- 고르지 않은 것: 화면(JS)에서 한도 목록을 따로 받아 합치기 → API 한 곳에서 처리하는 게 단순.

## 바꾼 파일

| 구분 | 파일 | 내용 |
| --- | --- | --- |
| 수정 | `apps/admin/src/api/ai.py` | 한도만 있는 모델 줄 추가, Cloudflare "(그림)" |
| 수정 | `apps/admin/.env.example` | `GEMINI_RPD` 기본 예시 값 |
| 수정 | `apps/admin/tests/test_live.py` | 한도만 있는 모델·"(그림)" 테스트 |
| 수정 | `apps/admin/README.md` | 키 한도 설명 |

## 검증

| 항목 | 방법 | 결과 |
| --- | --- | --- |
| 관리자 앱 테스트 | `pytest -q` (apps/admin) | 통과 (39개) |
| 키 화면 | 실제 Supabase 키로 로컬에 띄움 (호출 기록 0건) | 통과: Gemini 키 3개 각각 모델 5개가 "0 / 한도 · 남음"으로 보임 |

## 남은 일

- 운영 관리자 프로젝트(Vercel) 환경 변수에 `GEMINI_RPD` 넣기 (사람).
- Gemini 4 Hydrogen은 무료 하루 20번이라 "똑똑한 쪽" 모델 기능이 하루 20번 뒤 막힘 → 모델 선택을 다시 볼지 `[결정 필요]`.
