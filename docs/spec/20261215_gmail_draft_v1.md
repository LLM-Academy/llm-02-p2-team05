# Gmail 임시보관함에 영업 메일 만들기 v1

- 날짜: 2026-12-15
- 상태: 웹 코드 완료. Google Cloud 등록(클라이언트 ID)은 아직 안 함 `[결정 필요]`
- 관련 코드: `apps/web/js/send_flow.js`("Gmail에 바로 만들기" 부분), `apps/web/js/auth_config.js`의 `googleClientId`

## 왜 필요한가

메일 앱이나 Gmail 작성 창을 주소(`mailto:`, `mail.google.com/mail/?view=cm`)로 열면 받는 사람, 제목, 본문 **글자**만 넣을 수 있습니다. 제품 사진, 카탈로그 QR, "상세페이지 보기" 같은 링크 글씨는 들어가지 않습니다.

그래서 Gmail을 쓰는 대표님은 버튼 한 번으로 **Gmail 임시보관함에 완성된 메일**(사진·링크 단추 포함)을 만들고, Gmail에서 확인한 뒤 직접 보내게 합니다. 저절로 보내지는 않습니다.

## 흐름

1. 보내기 3단계(보낼 글 확인)의 메일 칸에서 "Gmail 임시보관함에 바로 만들기"를 누릅니다.
2. 처음 한 번은 Google 로그인과 허락 창이 뜹니다. 허락하는 권한은 `gmail.compose`(임시 메일 만들기·보내기) 하나입니다.
3. 웹이 메일(MIME)을 만듭니다: 글자 본문, 꾸민 본문(HTML), 직접 올린 사진처럼 본문 안에 든 그림(`data:`)은 메일에 붙인 그림(`cid:`)으로 넣습니다. 제품 사진처럼 인터넷 주소인 그림은 주소 그대로 둡니다.
4. 브라우저에서 바로 Gmail API `drafts.create`를 부릅니다. 서버를 거치지 않습니다.
5. 다 되면 "Gmail에서 열기" 단추가 나옵니다.

토큰은 그 창의 메모리에만 두고 저장하지 않습니다. 탭을 닫으면 사라집니다.

## 설정 방법 (한 번만)

1. Google Cloud 콘솔에서 프로젝트를 만들거나 고르고, **Gmail API**를 켭니다.
2. "OAuth 동의 화면"(Google Auth Platform)에서 앱 이름·지원 메일을 적고, 대상은 **외부**, 게시 상태는 **테스트**로 둡니다.
3. **테스트 사용자**에 써 볼 Google 계정을 넣습니다.
4. "클라이언트" → "OAuth 클라이언트 ID 만들기" → 유형 **웹 애플리케이션**. "승인된 JavaScript 원본"에 웹 주소를 넣습니다. 예: 배포 주소(`https://…vercel.app`), 로컬 `http://localhost:5173`.
5. 만든 클라이언트 ID(`…apps.googleusercontent.com`)를 `apps/web/js/auth_config.js`의 `googleClientId`에 넣습니다. 클라이언트 ID는 공개 값이라 웹 코드에 넣어도 됩니다. **클라이언트 보안 비밀(Client Secret)은 넣지 않습니다.** 이 방식에는 필요 없습니다.

`googleClientId`가 비어 있으면 버튼이 나오지 않고, 기존 "메일 앱으로 열기", "Gmail로 열기"(글자만 넣고 꾸민 본문은 클립보드에 복사)만 나옵니다.

## 제약 (꼭 알아 둘 것)

| 항목 | 내용 | 출처 |
| --- | --- | --- |
| 권한 등급 | `gmail.compose`는 **Restricted(제한)** 권한입니다. 누구나 쓰게 공개하려면 Google의 앱 검증과 보안 평가를 받아야 합니다 | Gmail API "Choose Gmail API scopes" 페이지의 Restricted scopes 표 |
| 테스트 상태 | 테스트 사용자로 등록한 계정만 쓸 수 있고, 최대 100명입니다. 검증 전에는 "확인되지 않은 앱" 경고가 뜹니다 | Google Cloud 도움말 "Manage App Audience" (answer/15549945) |
| 허락 유효 기간 | 테스트 상태에서는 허락이 7일 뒤 끝납니다. 그 뒤에는 다시 허락 창이 뜹니다 | 같은 도움말 |
| 토큰 수명 | 액세스 토큰은 짧게 유지됩니다. 끝나면 버튼을 누를 때 다시 받습니다 (보통 한 시간 `[미검증]`) | Google Identity "Using the token model" |
| 메일 크기 | 사진을 직접 올린 제품은 사진이 메일에 그대로 붙어 커질 수 있습니다. 한도는 문서에서 찾지 못함 `[확인 필요]` | — |
| "Gmail에서 열기" 주소 | `mail.google.com/mail/?authuser=…#drafts?compose=…`는 Gmail 화면 주소라 공식 API가 아닙니다. 바뀌면 임시보관함 목록만 열립니다 `[미검증]` | — |

정리: **발표와 시범 운영(테스트 사용자 100명 이내)은 지금 방식으로 됩니다.** 일반 공개는 Google 검증을 받아야 해서 기간과 비용이 듭니다 `[확인 필요]`.

## 확인한 것 (2026-12-15)

- 버튼은 `googleClientId`가 있을 때만 나옴.
- Google 서버 대신 가짜 응답으로 시험: `drafts`와 `profile` 두 곳을 부름, `Authorization: Bearer` 머리글, 받는 사람·한글 제목(`=?UTF-8?B?…?=`)·QR 그림(`Content-ID`)·HTML 본문의 `cid:` 연결, 완료 안내와 "Gmail에서 열기" 단추.
- **실제 Google 계정으로는 아직 시험하지 않음.** 클라이언트 ID를 만든 뒤 확인합니다 `[확인 필요]`.

## 출처

- Gmail API drafts.create: `https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.drafts/create` (2026-12-15 확인). 허용 권한: `mail.google.com`, `gmail.modify`, `gmail.compose`.
- Gmail API 임시 메일 안내: `https://developers.google.com/workspace/gmail/api/guides/drafts` (2026-12-15 확인). MIME 메일을 base64url로 바꿔 `message.raw`에 넣음.
- Gmail API 권한 등급: `https://developers.google.com/workspace/gmail/api/auth/scopes` (2026-12-15 확인).
- Google Identity Services 토큰 방식: `https://developers.google.com/identity/oauth2/web/guides/use-token-model` (2026-12-15 확인). "Google APIs support CORS by default".
- 테스트 사용자·7일 만료·100명: `https://support.google.com/cloud/answer/15549945` (2026-12-15 확인).

## 화면 배치와 정한 것 (2026-12-15 고침)

- 보내기 3단계 이름을 "보낼 메일 확인"으로 바꿨습니다. 왼쪽은 받는 사람·Gmail로 열기·메일 앱으로 열기와 첨부 파일, 오른쪽은 받는 분이 볼 메일(제목·본문, 붙여 넣을 것)입니다. 왼쪽 칸은 내려도 화면에 붙어 있습니다.
- 메일에는 QR을 넣지 않습니다. 메일은 화면에서 읽으니 단추로 충분합니다. QR은 인쇄 카탈로그·상세페이지 PDF에 둡니다.
- 카탈로그·상세페이지 PDF는 "첨부 파일"로 안내합니다. 작성 창 주소로는 파일을 붙일 수 없어, 'PDF 받기'로 저장한 뒤 클립 단추로 붙이게 합니다.
- "[브랜드] … / [제품] …" 글 칸은 도매몰 안경원에게만 보입니다. 그 글이 '받은 제안'에 올라가기 때문입니다. 메일로만 보내는 판매처에는 메일과 겹쳐서 뺐습니다.
- "Gmail로 열기"는 `accounts.google.com/ServiceLogin?service=mail&continue=<작성 창 주소>`로 엽니다. 작성 창 주소를 바로 열면 로그인하지 않은 브라우저는 Gmail 소개 페이지로 갑니다 (2026-12-15 확인). 로그인한 브라우저에서 바로 작성 창이 뜨는지는 `[확인 필요]`.
