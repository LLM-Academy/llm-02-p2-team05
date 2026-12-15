// 로그인 설정 (Supabase). 값이 비어 있으면 로그인 화면은 시안으로 동작합니다(바로 작업실로 들어감).
// 여기에는 브라우저에 보여도 되는 "공개 값"만 넣습니다.
// 비밀 값(Supabase secret·service_role 키, 카카오·Google의 Client Secret)은 절대 넣지 않습니다.
// 카카오·Google 버튼은 Supabase에서 켠 것만 자동으로 나옵니다.
// key는 여기 적지 않고 Vercel 환경 변수 SUPABASE_PUBLISHABLE_KEY에 넣습니다. 배포할 때 자동으로 채워집니다.
// 설명: docs/spec/20261211_login_v1.md
const AUTH_CONFIG = {
  url: "https://yrxcpyiyzucprbswqwnz.supabase.co", // Supabase 프로젝트 주소 (4sight)
  key: "", // Supabase 공개 키 (sb_publishable_...)
  // Gmail 임시보관함에 영업 메일 만들기 (send_flow.js). Google Cloud의 OAuth 클라이언트 ID(웹 애플리케이션). 공개 값입니다.
  // 비워 두면 "Gmail에 바로 만들기" 버튼이 꺼집니다. 설정 방법: docs/spec/20261215_gmail_draft_v1.md
  googleClientId: "",
};
