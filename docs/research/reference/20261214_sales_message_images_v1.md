# 영업 첫 연락에 사진을 넣는 방법 조사 v1

- 작성일: 2026-12-14
- 목적: 판매처에 보내는 영업 글(`/ai/message`)에 사진을 어떻게 넣을지 정합니다. 지금까지는 글만 만들었습니다.
- 표기: 링크는 2026-12-14에 조사 AI가 열어 본 주소입니다. 열지 못했거나 검색 요약만 본 것은 `[미검증]`입니다. 수치는 각 업체가 직접 낸 자료이고, 우리가 재지 않았습니다.

## 1. 결론

- 첫 연락은 **짧은 글에 사진 1~2장**을 넣습니다. 라인시트나 카탈로그는 **첨부 하나 또는 링크 하나**로 붙입니다.
- 사진이 답장률에 주는 효과는 출처마다 반대로 나옵니다(2절). 그래서 **1장부터 시작하고 2장을 넘기지 않습니다.**
- 도매 조건(최소 주문, 납기, 샘플)은 사진에만 넣지 않고 **글로도 씁니다.**
- 우리 화면에 반영한 것: 패션몰에는 착용 사진을, 안경 전문·종합몰에는 제품 정면 사진을 앞에 두고 최대 2장. 카탈로그는 PDF 첨부나 링크(`apps/web/js/market.js`의 `pitchImages`).

## 2. 근거

| 내용 | 출처 |
| --- | --- |
| 첫 메일에는 큰 첨부를 피하고 제품 사진은 본문에 넣음. 라인시트·룩북은 첫 단계에서 필요 없음 | https://enterprisenation.com/learn-something/pitch-brand-email-new-stockists |
| 반대 의견: 라인시트를 첨부하고 도매가·최소 주문·리드타임을 모두 적으라고 함. 폰으로 읽을 만큼 짧게 | https://ecommercefastlane.com/pitch-retail-buyers-wholesale/ |
| 절충: 첨부는 1~2개까지, 나머지는 웹사이트 링크 | https://aeolidia.com/approaching-store-owners/ |
| PDF 카탈로그나 사진 몇 장을 첨부하고 본문에 그 사실을 적음 | https://inventora.com/wholesale-pitching-email-get-dream-customer/ |
| 안경 라인시트 예 (Ben Sherman 2021): 한 쪽에 모델 1개, 색상별 제품컷 4~5장, 크기, 도매가, 색 코드 | https://cdn.shopify.com/s/files/1/0479/0406/3650/files/Ben_Sherman_Eyewear_Line_Sheets-_Full_Collection_2021.pdf |
| 안경 라인시트 예 (KREWE): 브랜드 소개 뒤 한 쪽에 모델 1개, 색상별 SKU, 도매가와 권장 소비자가, 치수 | https://cdn.shopify.com/s/files/1/2422/6603/files/SUN_LineSheet_3640de6c-36c7-4c1b-aede-fa3d4dd40743.pdf |
| 본문 500자 이상이면 사진 수와 상관없이 스팸 필터를 통과. 500자 미만·사진 0장은 필터 4개에 걸림, 사진 1장이면 3개 | https://www.emailonacid.com/blog/article/email-deliverability/does-text-to-image-ratio-affect-deliverability |
| Lemlist: 500자 이상에서 사진 0~3장은 도달률에 영향 없음, 사진 1장이 답장률을 약 20% 올림 (업체 자료) | https://www.lemlist.com/blog/images-cold-email-deliverability |
| Reply.io: 200만 통 넘게 본 결과 사진을 넣은 메일의 답장률 2.62%로 평균 3%보다 낮음. 사진은 25KB 이하 권장 (업체 자료) | https://reply.io/images-gifs-in-cold-emails |
| Mailchimp: 사진 1장당 1MB 이하, 너비 600~1200px | https://mailchimp.com/help/image-requirements-for-templates/ |
| 메일 크기 한도: Outlook.com·Gmail 20MB, 회사용 Exchange 기본 10MB (첨부 포함) | https://support.microsoft.com/topic/8c698842-b462-4a4c-8d53-5c5dd04f77ef |
| 인스타그램 DM: 사진은 DM 본문이 아니라 라인시트에 두고, DM 한 통에 조건과 라인시트 링크 하나, 질문 하나 | https://creatorflow.so/blog/wholesale-enquiries-instagram-dm-brands/ |
| 카카오 브랜드 메시지: 와이드 이미지형 800×600, 5MB, 76자. 채널 친구나 광고 수신 동의자에게만, 20:50~08:00 광고 금지 | https://solapi.com/guides/kakao-bms-guide |
| 왓츠앱 카탈로그 메시지: 제품 1개(사진·이름·가격) 또는 최대 30개 묶음 | https://developers.facebook.com/documentation/business-messaging/whatsapp/catalogs/share-products |

- 대구 안경 공장이 실제로 보낸 제안 메일 원문은 찾지 못했습니다 `[미검증]`.
- 위 라인시트의 사진이 착용컷인지는 확인하지 못했습니다 `[미검증]`.
- 라인(LINE) 메신저 형식은 보지 못했습니다 `[미검증]`.

## 3. 채널별 형식 (위 근거로 정한 제안)

| 채널 | 사진 | 첨부·링크 | 글 |
| --- | --- | --- | --- |
| 이메일 (안경원·편집숍·바이어) | 본문에 1~2장 (정면 제품컷, 착용 사진) | 카탈로그 PDF 1개 또는 상세페이지 링크 | 5~8줄. 조건은 글로 씀. 질문 하나로 끝냄 |
| 입점 신청서 (온라인몰) | 신청서 사진 칸에 정면 제품컷과 착용 사진 | 카탈로그 PDF | 인사 없이 소개·강점·사양·조건 4~6문장 |
| 인스타그램 DM | 0~1장 (착용 사진) | 상세페이지나 카탈로그 링크 1개 | 3~5줄, 질문 하나 |
| 카카오톡 | 와이드 1장 (4:3) | 카탈로그 버튼 | 76자 안 |

- 사진은 장당 1MB 이하, 메일 전체는 첨부를 포함해 10MB 이하로 맞춥니다.
- AI로 만든 착용 사진을 보낼 때는 받는 분께 알립니다. 화면에 안내 문구를 넣었습니다. 표시 방법은 팀이 정합니다 `[결정 필요]`.

## 4. 남은 일

- 사진을 글과 한 번에 보내는 기능은 없습니다. 지금은 사진을 따로 받아 메일에 넣어야 합니다.
- 안경원 웹으로 바로 보내는 제안(`proposals`)에는 사진이 함께 가지 않습니다.
