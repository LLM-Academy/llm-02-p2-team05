// 간편 로그인 설정. 값이 비어 있으면 로그인 버튼은 지금처럼 시안으로 동작합니다(바로 작업실로 들어감).
// 여기에는 브라우저에 보여도 되는 "공개 ID"만 넣습니다.
// 비밀 값(Google 클라이언트 보안 비밀, 카카오 Client Secret, 네이버 Client Secret)은 절대 넣지 않고 서버 환경 변수에 둡니다.
// 설명: docs/spec/20261209_social_login_v1.md
const AUTH_CONFIG = {
  // 로그인 마무리(코드 → 토큰 교환, 판매자 계정 만들기)를 맡는 서버 주소. 예: "https://api.example.com"
  server: "",
  google: { clientId: "" }, // Google Cloud 콘솔 > OAuth 클라이언트 ID
  kakao: { restKey: "" }, // 카카오 디벨로퍼스 > 앱 키 > REST API 키 (인가 요청의 client_id로 쓰임)
  naver: { clientId: "" }, // 네이버 디벨로퍼스 > 애플리케이션 > Client ID
};
