# 관리자 웹 다시 설계 v2 — 계정부터 점검·검토 기록까지

- 작성: 2026-12-15. [20261214_admin_page_needs_v1.md](20261214_admin_page_needs_v1.md)를 잇습니다. v1의 AI·데이터 화면 요구는 그대로 두고, **계정(아이디)**, **점검·검토 화면**, **로봇 권한**을 새로 짭니다.
- 함께 보는 문서: [완료 기준 v3](../agent/20261215_done_criteria_v3.md) (트랙 T1~T10, 8절 "관리자 웹: 더 만들 것"), [완료 기준 v2](../agent/20261215_done_criteria_v2.md) 4절(표), 5절(화면), 6절(n8n·검토·보정).
- 근거: `dev` 49466d0의 `apps/admin/` 코드, 운영 주소 `https://4sight-admin.vercel.app` 응답 (2026-12-15 확인). 코드로 확인하지 못한 것은 `[확인 필요]`, 내가 정한 것은 `[내 결정]`.
- 화면 하나하나의 구성은 짝 문서 [관리자 웹 화면 구성 v1](20261215_admin_page_screens_v1.md)에 있습니다.
- 표 SQL: [admin_v2.sql](../../apps/admin/sql/admin_v2.sql)(팀원, 지금 적용), [admin_v3.sql](../../apps/admin/sql/admin_v3.sql)(점검·검토 기록, 구현할 때 적용).
- 이 문서는 설계만 합니다. 구축은 다른 세션에서 11절 순서대로 합니다.

## 0. 한눈에

| 지금 문제 | 바꾸는 것 |
| --- | --- |
| **들어갈 아이디가 없음.** 관리자 = Vercel 환경 변수 `ADMIN_USER_IDS`에 적힌 Supabase 계정 id. 관리자 계정도, 만드는 화면도, 만드는 방법 안내도 없음 | **팀원 표(`admin_members`)** + 초대 링크로 계정 만들기. 첫 관리자 한 명만 사람이 SQL로 넣음 (2절) |
| 관리자를 더하려면 Vercel 환경 변수를 고치고 다시 배포해야 함 | 관리자 화면 "팀" 탭에서 더하고 뺌. 다시 배포 없음 |
| 누구나 같은 권한 (모두 지우기·실행 가능) | 역할 3개: 관리자·검토자·보기 (2-2) |
| n8n·Claude 검토 같은 **사람 아닌 실행자**의 자리가 없음 | 로봇 2개: `n8n`(점검 순서), `review-bot`(검토 등록). 사람 계정이 아니라 토큰, 할 수 있는 일만 열어 둠 (2-6) |
| 점검(10라운드)·검토 기록·보정·승인 화면이 없음 | 메뉴를 **홈 · 점검 · 검토 · AI · 데이터 · 팀**으로 다시 짬 (3절) |

## 1. 지금 상태 (dev 49466d0, 운영 주소)

| 항목 | 지금 | 근거 |
| --- | --- | --- |
| 로그인 | 이메일+비밀번호 (Supabase `signInWithPassword`). 비밀번호 찾기·가입 화면 없음 | `apps/admin/web/admin.js:88-93` |
| 관리자 확인 | 로그인 토큰 → Supabase `/auth/v1/user` → id가 `ADMIN_USER_IDS`에 있으면 통과, 없으면 403 "팀에 ADMIN_USER_IDS에 넣어 달라고 하세요" | `apps/admin/src/auth.py` |
| 관리자 정하는 방법 | 환경 변수 (v1 결정 D4: "계정 표가 생기면 역할로") | `docs/plan/20261214_admin_page_needs_v1.md` D4, `apps/admin/.env.example` |
| 운영 주소 | 첫 화면 200, `/config.js`에 `loginOff: false`, `/api/status`는 "로그인해 주세요" (401) | 2026-12-15 직접 요청 |
| 운영 `ADMIN_USER_IDS`가 채워져 있는지 | 모름. 값이 비어 있으면 누구도 들어갈 수 없음 | `[확인 필요: Vercel 관리자 프로젝트 환경 변수]` |
| 메뉴 | AI(대시보드·상태·호출·사용량·품질), 데이터(표·정리·시험 계정·작업 기록), 테스트(실행·결과·비교) | `apps/admin/web/index.html:17-54` |
| 계정 다루는 코드 | 계정 목록, 만들기(비밀번호 지정), 지우기 (비밀 키) | `apps/admin/src/supabase.py:85-97` |
| 결과 받기 | Actions → `X-Report-Token` (`TEST_REPORT_TOKEN`) | `apps/admin/src/auth.py` `reporter` |

## 2. 계정 (아이디)

### 2-1. 방법 고르기

| 방법 | 장점 | 단점 | |
| --- | --- | --- | --- |
| **A. 팀원 표 + Supabase 계정 + 초대 링크** | 지금 로그인 코드를 그대로 씀. 사람마다 계정이라 작업 기록에 누가 했는지 남음. 다시 배포 없이 더하고 뺌 | 첫 관리자 한 명은 사람이 SQL로 넣어야 함 | **고름 `[내 결정]`** |
| B. GitHub 로그인 (조직원만) | 팀원이 이미 GitHub 계정이 있음 | Supabase에 GitHub 앱 설정, 조직원 확인에 토큰이 더 필요. 관리자 앱 하나 때문에 일이 큼 | 안 고름 |
| C. 공용 비밀번호 하나 + Vercel 보호 | 가장 빠름 | 누가 했는지 남지 않음. 완료 확정·보정 판정을 "사람 이름으로" 남긴다는 규칙(v2 6-3)을 못 지킴 | 안 고름 |

### 2-2. 역할

| 역할 | 할 수 있는 일 | 못 하는 일 |
| --- | --- | --- |
| **관리자** (owner) | 전부. 팀원 더하기·빼기·역할 바꾸기, 데이터 정리·시험 계정 지우기, **[완료 확정]** | 마지막 관리자 자신을 빼기 |
| **검토자** (reviewer) | 보기 전부, 테스트 한 번 실행, 10회 점검 시작·중지, **보정 판정 입력**, 수동 결과 넣기, 시험 계정 만들기 | 데이터 지우기, 팀원 관리, 완료 확정 |
| **보기** (viewer) | 모든 화면 보기 | 실행·입력·지우기 전부 |

- 완료 확정을 관리자만 하는 이유: v2 6-3 "AI가 스스로 완료를 확정하지 않음"과 같은 뜻으로, 사람 중에서도 책임질 한 사람을 정해 둠 `[내 결정]`.
- 화면의 단추 숨기기는 안내일 뿐이고, 모든 `/api`가 서버에서 역할을 다시 확인합니다 (지금 `auth.admin`과 같은 원칙).

### 2-3. 첫 관리자 만들기 (사람이 한 번)

1. Supabase > Authentication > Users > **Add user**: 팀 이메일, 비밀번호, "Auto Confirm User" 켬.
2. SQL Editor에서 `apps/admin/sql/admin_v2.sql` 실행 (팀원 표, 5절).
3. SQL Editor에서 한 줄: `insert into admin_members(user_id, email, role) values ('<1에서 만든 id>', '<이메일>', 'owner');`
4. `https://4sight-admin.vercel.app`에서 로그인.

- **비상 열쇠**: `ADMIN_USER_IDS`는 지우지 않고 "표가 비었거나 표를 못 읽을 때만 관리자로 봄"으로 남깁니다. 표 설정이 잘못돼도 잠기지 않게 하기 위함 `[내 결정]`. 화면 "팀" 탭에 "비상 열쇠 n명 설정됨"(이름 없이 숫자만)으로 보입니다.

### 2-4. 팀원 더하기 (관리자 화면에서)

```
팀 > 팀원 더하기
  이메일 [            ]   역할 (검토자 ▾)   [초대 링크 만들기]
  → 링크를 한 번만 보여 줍니다. 복사해서 팀원에게 직접 전달하세요. (n시간 뒤 만료)
```

1. 관리자가 이메일과 역할을 넣음.
2. 관리자 앱 서버가 비밀 키로 Supabase **초대 링크**를 만듦 (`POST /auth/v1/admin/generate_link`, `type: invite`, `redirect_to: <관리자 주소>/#set-password`) `[확인 필요: 응답 칸 이름, 만료 시간 기본값]`. 같은 요청에서 `admin_members` 줄을 `active=false, invited`로 넣음.
3. 링크는 화면에 **한 번만** 보이고 어디에도 저장하지 않음. 메일로 보내지 않는 이유: Supabase 기본 메일은 시간당 보낼 수 있는 수가 적고 스팸함으로 갈 수 있음 `[확인 필요: 지금 프로젝트의 SMTP 설정]`.
4. 팀원이 링크를 열면 관리자 앱 "비밀번호 정하기" 화면 → 비밀번호를 정하면 `active=true`.
5. 사람이 한 번: Supabase > Authentication > URL Configuration의 Redirect URLs에 관리자 주소를 넣어야 링크가 관리자 앱으로 돌아옴 `[확인 필요: 지금 목록]`.

이미 Supabase 계정이 있는 사람(예: 브랜드 웹에 가입한 팀원)은 초대 대신 "있는 계정으로 더하기"(이메일로 찾아 표에 넣기)를 씁니다.

### 2-5. 로그인·비밀번호·빼기

| 화면 | 동작 |
| --- | --- |
| 로그인 | 이메일 + 비밀번호. 실패하면 "로그인하지 못했습니다" 한 문장 (지금과 같음). 로그인 됐지만 팀원 표에 없으면 "팀원이 아닙니다. 관리자에게 초대를 받아 주세요"와 로그아웃 단추 |
| 비밀번호 찾기 | 이메일 → Supabase 비밀번호 재설정 메일(`redirectTo` = 관리자 주소 `#set-password`). 팀원 표에 없는 이메일이어도 같은 안내를 보여 줌 (있는 계정인지 알려 주지 않음) |
| 비밀번호 정하기 | 초대 링크·재설정 링크가 여는 화면. 8~20자, 영문·숫자·특수문자 (브랜드 웹 규칙 `apps/web/js/screens.js:838`과 같게) `[내 결정]` |
| 팀원 빼기 | 관리자가 "빼기" → `active=false` (계정과 기록은 남김). 다시 더할 수 있음. Supabase 계정 자체를 지우지는 않음 (그 사람이 브랜드 웹도 쓸 수 있으므로) |
| 마지막 로그인 | 로그인할 때 `last_seen_at`을 적어 "팀" 탭에 보임 |
| 2단계 인증 | 1차에서는 하지 않음. Supabase TOTP를 관리자 역할에 켜는 것은 2차 `[내 결정]` |

- 관리자 계정은 사용자 웹(브랜드·안경원)의 사용자 수·시험 데이터에 섞이지 않게, 팀원 표의 계정은 "시험 계정 지우기"와 사용자 통계에서 뺍니다.

### 2-6. 사람이 아닌 실행자 (로봇)

| 로봇 | 누가 씀 | 열쇠 (관리자 앱 환경 변수 = 상대쪽 비밀 값) | 할 수 있는 일만 | 기록 이름 |
| --- | --- | --- | --- | --- |
| **Actions 결과 보내기** (지금 있음) | e2e·안경원 e2e·하네스 워크플로 | `TEST_REPORT_TOKEN` = GitHub Secret `ADMIN_REPORT_TOKEN` | 실행 상태·결과 보내기 | `actions` |
| **n8n** | 10회 점검 순서 | `CHECK_ROBOT_TOKEN` = n8n 자격 증명 | 점검 만들기·끝내기·읽기, 라운드 실행 요청, 라운드 묶음 읽기, 시험 인증번호 받기(`@eyeon.test`만) | `n8n` |
| **review-bot** | Actions의 Claude Code 검토 작업 | `REVIEW_BOT_TOKEN` = GitHub Secret 같은 이름 | 라운드 묶음 읽기, 검토·검토표 등록 (덧붙이기만) | `review-bot:<모델>` |

- 세 열쇠는 서로 다른 값으로 둡니다 `[내 결정]`. 하나가 새어도 다른 일은 못 하게.
- 로봇은 데이터 정리·시험 계정 지우기·팀원 관리·보정 판정·완료 확정을 **못 합니다**.
- 열쇠 비교는 지금 `reporter`처럼 `hmac.compare_digest`. "팀" 탭에는 열쇠 이름과 ○/×만 보입니다 (값은 보이지 않음).

## 3. 메뉴 다시 짜기

```
[EYEON 관리자]  홈 · 점검 · 검토 · AI · 데이터 · 팀        이름(역할) [로그아웃]
```

| 메뉴 | 탭 | 새로/있음 | 보기 | 검토자 | 관리자 |
| --- | --- | --- | --- | --- | --- |
| **홈** | 완료 현황 (첫 화면) | 새로 | 봄 | 봄 | 봄 |
| **점검** | 점검 목록·기준×라운드 표 | 새로 | 봄 | 시작·중지, 수동 결과 | 같음 |
| | 한 번 실행 | 있음(테스트>실행) + 안경원 e2e·검토 종류 | - | 실행 | 실행 |
| | 실행 결과 | 있음(테스트>결과) + 단계 화면·트랙 | 봄 | 봄 | 봄 |
| | 비교 | 있음 | 봄 | 봄 | 봄 |
| | UI 평가 | 새로 | 봄 | 봄 | 봄 |
| **검토** | 검토 기록 (라운드별·종합) | 새로 | 봄 | 봄 | 봄 |
| | 보정 | 새로 | - | 판정 입력 | 판정 입력 |
| | 승인 | 새로 | 봄 | 봄 | [완료 확정]·[다시 점검] |
| **AI** | 대시보드·상태·호출·사용량·품질 | 있음 | 봄 | 봄 | 봄 |
| | 실행 단계 (`agent_runs`) | 새로 (v7 9절 표가 생긴 뒤) | 봄 | 봄 | 봄 |
| **데이터** | 표 | 있음 + 표 4개 더함 | 봄 | 봄 | 봄 |
| | 정리 | 있음 | - | 몇 개인지 보기 | 지우기 |
| | 시험 계정 | 있음 + 안경원 칸 보강 | 봄 | 만들기 | 만들기·지우기 |
| | 작업 기록 | 있음 + 실행자 칸 | 봄 | 봄 | 봄 |
| **팀** | 팀원·초대·열쇠 상태 | 새로 | 자기 줄만 | 자기 줄만 | 전부 |

- 첫 화면을 AI 대시보드에서 **홈(완료 현황)**으로 바꿉니다. 지금 목표가 "10번 점검해 완료 확인"이기 때문 `[내 결정]`. AI 대시보드는 AI 메뉴의 첫 탭으로 남음.

## 4. 화면 설계

### 4-1. 홈 — 완료 현황

```
지금 점검: "1차 완료 점검" 7/10 라운드 · dev a1b2c3d · 진행 중 (n8n)        [점검 열기]
내가 할 일: 보정 판정 20개 중 12개 남음 · 수동 확인 3개 · 승인 대기 없음

메인 기능                                              
[T1 매칭      must 5/6 ✓✓✓✓✓✗]  [T2 파일→추천 must 7/8]  [T3 상세페이지 4/5]  [T5 홍보 메일 3/6]
부가 기능
[T4 카탈로그] [T6 두 웹 연결 ◌미구현 2] [T7 계정] [T8 매장 사진 ◌] [T9 제품군·이미지] [T10 UI]
```

- 카드: 트랙 이름, must 기준 충족 수, 못 채운 기준 이름(최대 3개), 마지막 점검 날짜, 미구현 기준 수(회색). 메인 기능 4개(T1·T2·T3·T5)를 맨 위.
- "내가 할 일"은 역할에 따라 다름 (보기 역할은 없음).
- 카드 → 점검 표를 그 트랙으로 거른 화면.

### 4-2. 점검 — 목록과 기준 × 라운드 표

목록: 이름, 기준 버전, 커밋, 브랜드·안경원·AI 서버 주소, 진행 `7/10`, 상태(진행·끝·중지), 결론(완료·미완료·확정 대기), 시작한 사람/로봇.

표 (하나를 열면):

```
트랙 T1 매칭 ▾                    1  2  3  4  5  6  7  8  9  10   결과    규칙
 T1-01 브랜드→안경원 순위가 뜸    ✓  ✓  ✓  ✓  ✓  ✓  ✓  ·  ·  ·   7/7    10/10
 T1-02 이유에 근거가 붙음         ✓  ✗  ✓  ✓  ✓  ✓  ✓  ·  ·  ·   6/7    ≥8/10  흔들림
 T1-05 2차: 재고 반영             ◌  ◌  ◌ ...                     미구현
[실패만] [흔들림만] [미구현 숨기기] [트랙 모두 펼치기]
```

- ✓ 통과, ✗ 실패, – 건너뜀, ◌ 미구현, ? 검토 보류, · 아직. 칸 색만으로 구분하지 않고 기호를 같이 씀 (색약 고려).
- 칸 → 오른쪽 판: 그 라운드의 시험 결과(시험 이름, 실패 이유, ms), **단계 화면**(e2e 캡처, Actions artifact 링크), 그 칸에 해당하는 **검토표 줄**(4-4), 수동 결과 넣기(검토자 이상, 6절 항목만).
- 위 단추: [10회 점검 시작] (이름, 브랜드·안경원·AI 서버 주소, 기준 버전) → n8n Webhook. [점검 중지]. n8n을 안 쓸 때 [한 라운드만 실행].

### 4-3. 점검 — 한 번 실행·실행 결과·비교·UI 평가

- 한 번 실행: 종류에 **안경원 e2e**, **검토 작업** 더함. "이 트랙만"(T1,T5) 칸 더함 (워크플로 `only` 입력).
- 실행 결과: 시험마다 트랙·기준 번호 칸, 상태에 **미구현(unimpl)** 더함, 단계 화면 목록(이름만, 누르면 artifact).
- UI 평가: 웹(브랜드·안경원) × 화면 × 크기(1280·768·375) 표. 칸에 디자이너 9항목 점수 평균(1~5), 1~2점 항목 표시, 사용자 과업 결과. 0·5·10회를 나란히 비교 (완료 기준 v3 4절).

### 4-4. 검토 — 기록·보정·승인

검토 기록:

```
라운드 7 검토 · review-bot:claude-opus-5-5 · 판정 fail · 심각 1 · 주의 3 · 참고 5 · 보류 2
요약: T5 메일 본문에 입력에 없는 할인율이 들어감 (copy_no_hype_from_bait) …
[검토표 보기] [지적을 기준별로] [채점 코드 구멍 2]
```

- 검토표: 시험 하나 × 기준 하나마다 예/아니오/보류, **입력 인용·답 인용**(각 200자, 지어낸 시험 데이터만), 심각도, 메모, 심각 재검토 결과. 인용이 없는 "예"는 화면에 "근거 없음"으로 표시 (검토 규칙 위반을 사람이 볼 수 있게).
- 검토 기록은 **덧붙이기만** (고치기·지우기 없음). 다시 검토하면 새 줄.
- 보정: 첫 라운드 뒤 시험 20개를 **Claude 판정을 가린 채** 보여 주고 사람이 통과·실패·심각을 넣음 → 다 넣으면 그때 Claude 판정과 일치율(목표 18/20)을 보여 줌. 넣는 사람 이름이 남음.
- 승인: 10라운드 뒤 종합 검토 + 기준별 결과 요약 → 관리자만 [완료 확정]·[다시 점검]. 확정은 `admin_actions`에 이름과 함께 남고, 그 점검의 결론이 "완료"로 바뀜.

### 4-5. 팀

| 칸 | 내용 |
| --- | --- |
| 팀원 | 이메일, 표시 이름, 역할, 상태(초대됨·사용 중·뺌), 마지막 로그인, 더한 사람 |
| 단추 (관리자) | 팀원 더하기(초대 링크), 있는 계정으로 더하기, 역할 바꾸기, 빼기, 다시 더하기 |
| 열쇠 상태 | `TEST_REPORT_TOKEN`, `CHECK_ROBOT_TOKEN`, `REVIEW_BOT_TOKEN`, 비상 열쇠 수 — ○/×와 숫자만 |
| 자기 줄 | 누구나 자기 표시 이름 바꾸기, 비밀번호 바꾸기 |

### 4-6. 있는 화면에 더하는 것

- 작업 기록: `실행자` 칸(사람 이메일, `n8n`, `review-bot:…`, `actions`)과 역할. 팀원 더하기·빼기·역할 바꾸기, 점검 시작·중지, 보정 판정, 완료 확정, 수동 결과도 남김.
- 데이터 > 표: `members`, `products`, `test_cases`, `proposals` 더함 (연락처 가림 유지, `config.py:27-36`).
- 데이터 > 시험 계정: 시험 안경원에 `want`·`stock`·소개, `members` 줄 (매칭 시험용, 완료 기준 v3 8절 11).

## 5. 표 (`admin_v2.sql` 팀원, `admin_v3.sql` 점검·검토)

웹(공개 키·사용자 토큰)에서는 읽기·쓰기 모두 막고, 관리자 앱만 비밀 키로 씁니다 (`admin_v1.sql`과 같은 방식).

| 표 | 새로/변경 | 칸 |
| --- | --- | --- |
| **`admin_members`** | 새로 | `user_id uuid primary key references auth.users on delete cascade`, `email text`, `display_name text`(≤30), `role text check (owner·reviewer·viewer)`, `status text check (invited·active·removed)`, `added_by uuid`, `added_at`, `last_seen_at` |
| `admin_actions` | 변경 | `+ actor_kind text check (person·n8n·review-bot·actions)`, `+ role text`. 덧붙이기만 유지 |
| `test_campaigns` | 새로 | v2 4절 그대로 + `approved_by uuid`, `approved_at` |
| `test_runs` | 변경 | v2 4절 그대로 (`campaign_id`, `round_no`, kind에 `e2e_optical`·`review`) + `only_tracks text` |
| `test_cases` | 변경 | status에 `unimpl` 더함. `detail`에 `track`, `items[]`, `shots[]`, `broken_images[]`, `output_ref` |
| `check_items` | 새로 | v2 4절. 원본은 저장소 `apps/admin/sql/check_items_v1.json` (트랙 T1~T10 기준 번호, 완료 기준 v3 2절) |
| `check_results` | 새로 | v2 4절 + `entered_by`(수동일 때) |
| `test_reviews` | 새로, 덧붙이기만 | v2 4절 |
| `review_sheets` | 새로, 덧붙이기만 | v2 4절 |
| `calibrations` | 새로 | v2 4절. `human_email` 대신 `human_id uuid` (팀원 표와 잇기) |
| `ui_reviews` | 새로, 덧붙이기만 | `campaign_id`, `round_no`(0·5·10), `web`(web·optical), `screen`, `viewport`(1280·768·375), `role`(user·designer), `scores jsonb`(9항목 1~5), `task_result`(pass·helped·fail·na), `findings jsonb`, `low_items text[]`, `shot_ref`, `reviewer`, `at` |

### 5-1. 관리자 웹 사용자는 DB 어디에 두나 `[내 결정]`

로그인 계정은 **사용자 웹과 같은 `auth.users`**를 쓰고, "이 계정이 관리자 웹 팀원인가, 무슨 역할인가"는 **따로 만든 `admin_members`**에 둡니다. 지금 회원 표 `members`에 `role='admin'`을 더하는 방법은 쓰지 않습니다.

```
auth.users (로그인 계정 하나, 이메일·비밀번호)
   ├─ members (user_id, role='maker')   브랜드 웹 가입      ← 웹이 join_site·save_member로 씀, 자기 줄 읽기
   ├─ members (user_id, role='shop')    안경원 웹 가입      ← 같음
   └─ admin_members (user_id, role)     관리자 웹 팀원      ← 웹에서는 읽기·쓰기 전부 막음, 관리자 앱(비밀 키)만
```

| 비교 | `members`에 `role='admin'` 더하기 | **`admin_members` 따로** (고름) |
| --- | --- | --- |
| 뜻 | `members`는 "사이트 가입" 표 (약관 동의 시각 `joined_at`, 상호·담당자·연락처, 소식 받기). 관리자는 사이트 가입이 아님 → 칸 대부분이 비고 의미가 안 맞음 | 팀원·역할·초대 상태만 |
| 보안 | 사용자가 부를 수 있는 길이 이미 붙어 있음: `join_site(p_role)`(`members_v1.sql:43-50`), 가입 때 사용자가 넣는 `user_metadata.role`을 옮겨 적는 트리거(`members_v1.sql:78-90`). 지금은 둘 다 `('shop','maker')`만 받지만, 나중에 목록에 `admin`을 한 번 잘못 더하면 **누구나 스스로 관리자가 됨** | 사용자 토큰으로는 읽지도 쓰지도 못함 (`revoke all ... from anon, authenticated`, 정책 없음). 관리자 앱 서버가 비밀 키로만 읽음. 스스로 관리자가 될 길이 처음부터 없음 |
| 통계 | 브랜드·안경원 회원 수에 팀원이 섞임 | 섞이지 않음 |
| 한 사람이 둘 다 | 가능 | 가능 (같은 계정으로 브랜드 웹 회원이면서 관리자 웹 검토자) |

`admin_members` 만들 때 지킬 것 (`admin_v2.sql`):

- `user_id uuid primary key references auth.users(id) on delete cascade`, `role check (role in ('owner','reviewer','viewer'))`, `status check (status in ('invited','active','removed'))`.
- `enable row level security` + `revoke all on public.admin_members from anon, authenticated` (정책을 만들지 않음 → 웹에서 0줄). `admin_v1.sql`의 `admin_actions`·`test_runs`와 같은 방식.
- 마지막 `owner`를 빼거나 강등하지 못하게 트리거로 막음 (화면·API 확인과 별개로 한 겹 더).
- 바꿀 때마다 `admin_actions`에 먼저 기록 (누가, 누구를, 무엇으로).
- `members_from_new_user` 트리거는 `admin_members`를 건드리지 않음. 초대 링크로 만든 계정은 `user_metadata`에 `role`을 넣지 않아 `members` 줄도 생기지 않음 (관리자 계정이 브랜드·안경원 회원으로 잡히지 않게).
- 관리자 웹 화면 "데이터 > 표"에서 `admin_members`는 둘러볼 수 있게 두되 이메일은 가림 (팀 탭에서만 보임).

전체 DB 문서에도 같은 내용을 넣었습니다: [데이터·기능 확정표 v2](../agent/20261215_data_and_features_v2.md) 2-7 (v1에는 이 표가 없었음).

- `auth.users`를 지우면 팀원 줄도 지워지지만, 기록 표(`admin_actions`, `test_reviews`, `calibrations`)는 이메일·id를 글자로 갖고 있어 남습니다.
- AI 답 원문은 표에 넣지 않고 Actions artifact `harness-out.json`에만 둡니다 (v2 4절, 지금 원칙 유지).

## 6. API

| 경로 | 쓰는 쪽 | 역할 |
| --- | --- | --- |
| `GET /api/me` | 화면 | 내 이메일·이름·역할 (팀원이 아니면 403) |
| `GET/POST /api/team`, `POST /api/team/invite`, `POST /api/team/{id}` (역할·빼기) | 화면 | 관리자 (목록 보기는 누구나 자기 줄) |
| `POST /api/team/me` (이름) | 화면 | 누구나 |
| `GET /api/home` | 화면 | 누구나 |
| `GET/POST /api/checks`, `GET /api/checks/{id}`, `GET /api/checks/{id}/matrix`, `POST /api/checks/{id}/stop` | 화면, n8n | 검토자 이상, n8n |
| `POST /api/checks/{id}/manual` | 화면 | 검토자 이상 |
| `GET /api/checks/{id}/round/{n}` (라운드 묶음: 실행·시험 결과·artifact 이름) | n8n, review-bot | 로봇, 누구나 |
| `POST /api/reviews` (검토 + 검토표) | review-bot | review-bot만 |
| `GET /api/reviews?campaign=` | 화면 | 누구나 |
| `GET/POST /api/calibration/{campaign}` | 화면 | 검토자 이상 (판정을 다 넣기 전에는 Claude 판정을 돌려주지 않음) |
| `POST /api/checks/{id}/approve` | 화면 | 관리자 |
| `GET /api/ui-reviews?campaign=` | 화면 | 누구나 |
| `POST /api/tests/run` | 화면, n8n | 검토자 이상, n8n (kind에 `e2e_optical`·`review`, `only` 더함) |
| `POST /api/tests/report` | Actions | 지금과 같음 (`unimpl`, `detail` 받기) |
| `GET /api/tests/otp?email=` | n8n | n8n만, `@eyeon.test`만 (완료 기준 v3 8절 12) |
| 지금 있는 `/api/data/*` | 화면 | 보기: 읽기만, 검토자: 정리 미리 보기·시험 계정 만들기, 관리자: 지우기 |

- 서버 쪽 확인 함수: `auth.member(roles=...)`(사람), `auth.robot(name)`(로봇). 지금 `auth.admin`은 `member(owner, reviewer, viewer)`로 바뀜.

## 7. 화면 규칙 (지금과 같음 + 더함)

- 값은 글자로만 넣음 (HTML로 해석하지 않음). 사용자가 넣은 글·AI 답은 표에 기록하지 않음.
- 지우는 일은 두 번에 나눔 ("몇 개인지 보기" → 그 숫자로 지우기). 지우기 전에 작업 기록, 기록을 못 남기면 하지 않음.
- 판정·확정·팀원 바꾸기는 누른 사람 이름이 남음. 되돌리기는 새 기록으로만 (덮어쓰지 않음).
- 화면 크기 1280에서 먼저 맞추고, 768에서 표가 가로로 밀리게 (관리자 앱은 휴대폰을 대상으로 하지 않음 `[내 결정]`).

## 8. 관리자 웹 자체의 완료 기준 (pytest, 가짜 Supabase·GitHub)

| # | 확인 |
| --- | --- |
| AW-01 | 팀원 표에 없는 로그인 → 모든 `/api` 403. 표가 비었을 때만 비상 열쇠(`ADMIN_USER_IDS`)가 관리자로 통함 |
| AW-02 | 보기 역할이 실행·지우기·판정 API를 부르면 403. 검토자가 지우기·팀원·확정을 부르면 403 |
| AW-03 | 초대: 링크를 돌려주되 저장하지 않음, 팀원 줄은 `invited`. 마지막 관리자 빼기·강등은 거절 |
| AW-04 | 로봇 열쇠 셋이 서로의 API를 못 부름 (n8n으로 검토 등록 → 401, review-bot으로 점검 시작 → 401). 로봇은 `/api/data/*` 전부 401 |
| AW-05 | 보정: 판정을 20개 다 넣기 전에는 Claude 판정이 응답에 없음 |
| AW-06 | 검토·검토표·작업 기록은 고치기·지우기 거절 (트리거) |
| AW-07 | 결과 받기: `unimpl` 상태와 `detail`(트랙·캡처 이름)을 받아 점검 표 칸이 채워짐 |
| AW-08 | 화면·`/config.js`에 비밀 값이 없음 (지금 시험 유지) |
| AW-09 | 지금 있는 `apps/admin/tests/test_admin.py`가 모두 통과 (바뀐 확인 함수에 맞춰 고침) |

## 9. 사람이 한 번 할 일

| 할 일 | 어디서 |
| --- | --- |
| 첫 관리자 계정 만들기, `admin_v2.sql` 실행, 첫 줄 넣기 (2-3) | Supabase |
| Redirect URLs에 관리자 주소 넣기 (2-4) | Supabase > Authentication > URL Configuration |
| `CHECK_ROBOT_TOKEN`, `REVIEW_BOT_TOKEN` 만들어 넣기 | Vercel 관리자 프로젝트(Production) + n8n 자격 증명 + GitHub Secrets |
| 안경원 시험 계정 Secret `TEST_SHOP_EMAIL`, `TEST_SHOP_PASSWORD` | GitHub Secrets (안경원 e2e) |
| `ADMIN_USER_IDS`가 지금 무엇인지 확인 (비상 열쇠로 남길 값) | Vercel |

## 10. 결정

| # | 결정 | 상태 |
| --- | --- | --- |
| 1 | 계정 방식 A (팀원 표 + 초대 링크) | `[내 결정]` |
| 2 | 역할 3개, 완료 확정은 관리자만 | `[내 결정]` |
| 3 | `ADMIN_USER_IDS`는 비상 열쇠로 남김 | `[내 결정]` |
| 4 | 초대는 링크를 화면에 한 번 보여 주기 (메일 보내지 않음) | `[내 결정]` |
| 5 | 로봇 열쇠 3개를 따로 | `[내 결정]` |
| 6 | 첫 화면을 완료 현황으로 | `[내 결정]` |
| 7 | 2단계 인증은 2차 | `[내 결정]` |
| 8 | 팀원 수·누구를 관리자로 둘지 | `[결정 필요: 팀]` |

## 11. 구축 순서 (다른 세션에서)

계정이 없으면 아무도 들어갈 수 없으므로 **A부터** 합니다. 한 세션이 A~C를 순서대로, D·E는 C가 끝난 뒤 나눠도 됩니다.

| 순서 | 묶음 | 바꾸는 파일 | 끝난 기준 |
| --- | --- | --- | --- |
| A | 계정·팀: `admin_members`, `auth.member`/`auth.robot`, 로그인·비밀번호 찾기·비밀번호 정하기·팀 탭 | `apps/admin/sql/admin_v2.sql`(이미 씀), `src/auth.py`, `src/api/team.py`(새로), `web/` | AW-01~04, AW-08~09 |
| B | 점검 표: v2 4절 표, 기준 원본 `check_items_v1.json`, 결과 받기 넓히기 | `admin_v3.sql`(이미 씀), `src/api/checks.py`(새로), `src/api/tests.py`, `config.py` WORKFLOWS | AW-07 |
| C | 홈·점검 화면 | `web/` | 화면 확인 (미리보기 주소) |
| D | 검토·보정·승인 + review-bot 열쇠 | `src/api/reviews.py`(새로), `web/` | AW-05~06 |
| E | UI 평가, AI 실행 단계, 데이터 표·시험 계정 보강 | `src/api/`, `web/` | 화면 확인 |

- E2E·하네스 공통 틀(트랙별 시험 파일, 단계 화면, 안경원 e2e 워크플로)은 작업 브랜치 `test/tests-check-frame`(커밋 전, 작업 폴더 `.claude/worktrees/test-check-frame`)에 만들다 멈췄습니다. B의 "결과 받기" 모양(`unimpl`, `detail.track·items·shots·broken_images`)은 그 틀이 보내는 모양에 맞췄습니다.
- README(`apps/admin/README.md` 화면 표·Supabase 준비·환경 변수)와 루트 README "현재 상태"는 각 PR에서 같이 고칩니다.

## 12. 확인하지 못한 것

- 운영 `ADMIN_USER_IDS` 값이 채워져 있는지, 지금 들어갈 수 있는 사람이 있는지.
- Supabase `generate_link`(invite)의 응답 모양과 링크 만료 시간, 지금 프로젝트의 SMTP·Redirect URLs 설정.
- Vercel Deployment Protection이 관리자 프로젝트에 켜져 있는지 (`apps/admin/README.md` 배포 4).
