# 간편 로그인 연동 준비 v1

> 대체됨: [로그인 v1 (Supabase)](20261211_login_v1.md)

- 날짜: 2026-12-09
- 상태: 웹 쪽 준비만 끝남. 서버와 각 회사 앱 등록은 아직 없음 `[결정 필요]`
- 관련 코드: `apps/web/js/auth_config.js`(설정), `apps/web/js/auth.js`(흐름), `apps/web/js/screens.js`의 `signupHTML`(가입 화면)

## 지금 동작

- 설정 값이 비어 있으면 Google·카카오·네이버 버튼은 시안으로 동작합니다. 누르면 바로 작업실로 들어갑니다.
- 값을 넣으면 그 회사 로그인 화면으로 이동합니다. 돌아온 뒤 마무리는 서버가 있어야 됩니다.
- 이메일 가입·로그인은 아직 시안입니다. 서버가 생기면 따로 연결합니다.

## 흐름 (OAuth 2.0 인가 코드 방식, 세 회사 같음)

1. 판매자가 버튼을 누르면 웹이 `state` 값을 만들어 탭에 잠깐 보관하고, 그 회사 인가 주소로 보냅니다.
2. 판매자가 로그인하면 회사가 우리 페이지로 `?code=…&state=…`를 붙여 돌려보냅니다.
3. 웹은 `state`가 맞는지 확인하고 주소창에서 `code`를 지운 뒤, 서버로 보냅니다.
4. 서버가 `code`를 토큰으로 바꾸고(비밀 값 사용), 판매자 정보를 받아 계정을 만들거나 찾은 뒤 로그인 쿠키를 줍니다.

웹 코드에는 비밀 값과 토큰이 들어가지 않습니다 (`CLAUDE.md` "개인정보": 키는 서버 환경 변수에만).

## 웹 설정 값 (`apps/web/js/auth_config.js`)

| 항목 | 넣는 값 | 공개돼도 되나 |
| --- | --- | --- |
| `server` | 로그인 서버 주소 | 예 |
| `google.clientId` | Google Cloud 콘솔의 OAuth 클라이언트 ID | 예 |
| `kakao.restKey` | 카카오 디벨로퍼스의 REST API 키 (인가 요청의 `client_id`) | 인가 주소에 그대로 보이는 값 `[확인 필요]` |
| `naver.clientId` | 네이버 디벨로퍼스의 Client ID | 예 |

## 서버가 만들 것

웹은 아래 주소로 `POST`합니다. 본문은 JSON `{ code, state, redirect_uri }`이고, `credentials: "include"`로 쿠키를 받습니다.

| 주소 | 서버가 할 일 |
| --- | --- |
| `/auth/google` | 코드 → 토큰 교환(클라이언트 보안 비밀 사용), ID 토큰 검증, 이메일·이름 받기 |
| `/auth/kakao` | 코드 → 토큰 교환(Client Secret을 켰다면 사용), 사용자 정보 받기 |
| `/auth/naver` | 코드 → 토큰 교환(Client Secret 필수), 사용자 정보 받기 |

- 성공하면 `200`과 로그인 쿠키, 실패하면 `4xx`를 돌려줍니다. 웹은 실패하면 가입 화면에 안내 문구를 띄웁니다.
- 모든 판매자 데이터는 `seller_id`로 나눕니다 ([에이전트 구조 v1](20261209_agent_architecture_v1.md) "가입 · 로그인").
- 웹과 서버 주소가 다르면 CORS에서 웹 주소만 허용하고, 쿠키는 `SameSite`·`Secure` 설정이 필요합니다 `[확인 필요]`.

## 각 회사에 등록할 것

등록과 계정 만들기는 팀 계정으로 사람이 합니다.

| 회사 | 등록하는 곳 | 등록할 Redirect URI |
| --- | --- | --- |
| Google | Google Cloud 콘솔 → API 및 서비스 → 사용자 인증 정보 → OAuth 클라이언트 ID(웹 애플리케이션) | 배포 주소 `https://4sight-eyewear.vercel.app/`, 개발용 `http://localhost:<포트>/index.html` |
| 카카오 | 카카오 디벨로퍼스 → 내 애플리케이션 → 카카오 로그인 켜기, 플랫폼(Web) 도메인 | 위와 같음 |
| 네이버 | 네이버 디벨로퍼스 → Application 등록 → 네이버 로그인 | 위와 같음 |

- Redirect URI는 웹이 보내는 값(`location.origin + location.pathname`)과 글자 하나까지 같아야 합니다. 배포 주소가 `/`로 열리는지 `/index.html`로 열리는지 확인해서 맞춥니다 `[확인 필요]`.
- 카카오에서 이메일을 필수로 받으려면 비즈 앱 전환이 필요하다고 알려져 있습니다 `[확인 필요]`.
- 세 회사의 인가 주소(`accounts.google.com/o/oauth2/v2/auth`, `kauth.kakao.com/oauth/authorize`, `nid.naver.com/oauth2.0/authorize`)는 각 회사 개발자 문서에서 다시 확인합니다 `[확인 필요]`.

## 정할 것

- 서버를 둘지, 어떤 언어·호스팅으로 할지 (`docs/plan/spec.md` "사용자 계정" `[결정 필요]`)
- 세 회사 모두 할지, 하나만 먼저 할지
- 앱 등록 담당자
- 이용약관·개인정보 처리방침 문서 (가입 화면에 동의 칸만 있음)
