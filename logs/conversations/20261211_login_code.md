# 이메일 인증번호와 비밀번호 찾기

- 날짜: 2026-12-11
- 담당: LEE SOJUNG
- 도구: Claude Code (로컬)
- 브랜치 / PR: `feat/web-account-recovery` / (PR 번호는 열린 뒤 기록)
- 이전 기록: [20261211_web_login.md](20261211_web_login.md)

## 요청
- 아이디 찾기, 비밀번호 찾기, 이메일 인증을 모두 넣는다. 카카오 등은 간편 로그인으로 쓴다.
- 이메일 인증은 인증번호로 한다. 메일 문구를 만들고, TREAGENT는 어떻게 했는지 확인한다.
- Supabase 공개 키는 Vercel에 지정해서 쓴다.

## 결정
- 메일의 링크 대신 인증번호를 씁니다. TREAGENT와 같고, 메일을 연 브라우저가 달라도 됩니다.
- 카카오·Google로 가입하면 인증번호를 받지 않습니다. TREAGENT는 아이디 로그인도 쓰게 하려고 아이디·비밀번호까지 받았지만, EyeOn은 아이디가 곧 이메일이라 뺐습니다.
- 아이디 찾기 메일은 따로 만들지 않습니다. 가입한 이메일에만 인증번호가 오므로 그것으로 확인합니다.
- 공개 키는 저장소에 적지 않고 Vercel 환경 변수에 둡니다. 배포 워크플로가 이미 환경 변수를 받아오므로 그 값을 `auth_config.js`에 넣습니다.
  - 고르지 않은 것: `auth_config.js`에 직접 적기(공개해도 되는 값이지만 사용자가 Vercel을 골랐음), 웹 빌드 도구 도입(키 하나 때문에 쓰기에는 과함).
- 네이버 버튼은 이번에 넣지 않았습니다. Supabase 설정이 끝나지 않았기 때문입니다.

## 바꾼 파일
| 구분 | 경로 | 내용 |
| --- | --- | --- |
| 추가 | `.github/scripts/set_login_key.py` | 공개 키를 로그인 설정에 넣음 |
| 추가 | `docs/spec/20261211_email_templates_v1.html` | 메일 문구 2개와 복사 버튼 |
| 추가 | `logs/conversations/20261211_login_code.md` | 이 기록 |
| 수정 | `.github/workflows/deploy-vercel.yml` | 빌드 전에 공개 키 넣는 단계 |
| 수정 | `apps/web/js/auth.js`, `screens.js`, `auth_config.js`, `apps/web/css/studio.css` | 인증번호, 아이디·비밀번호 찾기 화면 |
| 수정 | `docs/spec/20261211_login_v1.md`, `README.md` | 바뀐 동작 |

## 검증
| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 가입 인증번호, 비밀번호 찾기, 틀린 번호 안내 | 실제 supabase-js와 가짜 로그인 서버로 브라우저에서 확인 | 통과 |
| 키가 있을 때, 없을 때, 비밀 키일 때 | `set_login_key.py`를 세 경우로 실행 | 통과 |
| 카카오·Google 로그인 시작 | Supabase 로그인 주소가 각 회사 로그인 창으로 넘어가는지 확인 | 통과 |
| 실제 메일 발송, 카카오·Google 로그인 완료 | 배포 뒤 직접 로그인 | 미확인 |
| Vercel 환경 변수로 배포 | 환경 변수를 넣고 배포 | 미확인 |

## 남은 일
- Vercel에 `SUPABASE_PUBLISHABLE_KEY` 넣기
- Supabase가 카카오에 이메일도 요청하므로 비즈 앱이 아니면 `KOE205` 오류가 날 수 있음 `[확인 필요]`
- 네이버 로그인 버튼
- 메일 문구 팀 확인

## 출처
- TREAGENT `dev/social_login_setup_v1.md`, `dev/app/src/app/signup.tsx`, `forgot_password.tsx` (로컬 클론본, 2026-12-11 확인)
- Supabase 문서 "Email Templates": <https://supabase.com/docs/guides/auth/auth-email-templates> (2026-12-11 확인)
