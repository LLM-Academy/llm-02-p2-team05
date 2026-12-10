/* 대구 안경 에이전트 기획 보드 v1 — 공통 데이터와 카드·상세 창 */
const VOC = [{"id": "V01", "quote": "OEM 위주 구조라 대형 브랜드가 나오기 어렵다", "speaker": "정병재 대표", "company": "정스옵티칼(바이코즈)", "speaker_type": "제조사", "date": "2026-03", "stage": "①", "type": "불만", "intensity": "2", "cluster": "D", "source": "영남일보", "url": "https://www.yeongnam.com/web/view.php?key=20260326028134182", "note": ""}, {"id": "V02", "quote": "일본(고가)과 중국(저가) 사이 중간 가격대가 줄고 있다", "speaker": "정병재 대표", "company": "정스옵티칼(바이코즈)", "speaker_type": "제조사", "date": "2026-03", "stage": "시장", "type": "불만", "intensity": "1", "cluster": "D", "source": "영남일보", "url": "https://www.yeongnam.com/web/view.php?key=20260326028134182", "note": ""}, {"id": "V03", "quote": "브랜드가 자리 잡는 데 30년쯤 걸리니 긴 호흡으로 키워야 한다", "speaker": "정병재 대표", "company": "정스옵티칼(바이코즈)", "speaker_type": "제조사", "date": "2026-03", "stage": "①", "type": "불만", "intensity": "1", "cluster": "D", "source": "영남일보", "url": "https://www.yeongnam.com/web/view.php?key=20260326028134182", "note": ""}, {"id": "V04", "quote": "공정의 80% 이상이 대구에서 이뤄지고, 마지막 공정은 30년 넘은 장인이 손으로 마무리한다", "speaker": "정병재 대표", "company": "정스옵티칼(바이코즈)", "speaker_type": "제조사", "date": "2026-03", "stage": "②", "type": "칭찬", "intensity": "-", "cluster": "E", "source": "영남일보", "url": "https://www.yeongnam.com/web/view.php?key=20260326028134182", "note": "홍보 소재"}, {"id": "V05", "quote": "초기에는 제품 개발 자금도 부족했는데, 마케팅비 지원이 큰 도움이 됐다", "speaker": "정병재 대표", "company": "정스옵티칼(바이코즈)", "speaker_type": "제조사", "date": "2025-01", "stage": "③", "type": "불만", "intensity": "2", "cluster": "B", "source": "아시아경제 영문", "url": "https://www.asiae.co.kr/en/article/2025012211001460994", "note": "영문 번역"}, {"id": "V06", "quote": "온라인 마케팅은 꾸준하고 전략적인 투자가 필요하다. 전시회는 적은 예산으로 성과를 낼 기회였다", "speaker": "정병재 대표", "company": "정스옵티칼(바이코즈)", "speaker_type": "제조사", "date": "2025-01", "stage": "④", "type": "요청", "intensity": "1", "cluster": "B", "source": "아시아경제 영문", "url": "https://www.asiae.co.kr/en/article/2025012211001460994", "note": "영문 번역"}, {"id": "V07", "quote": "기술력은 뛰어나지만 브랜드 홍보와 시장 진출 전략이 부족했다", "speaker": "장용찬 대표", "company": "팬텀옵티칼(플럼)", "speaker_type": "제조사", "date": "2025-01", "stage": "②", "type": "불만", "intensity": "2", "cluster": "A", "source": "세계일보", "url": "https://www.segye.com/newsView/20250123512515", "note": "원문 재확인 필요"}, {"id": "V08", "quote": "성공의 조건은 좋은 디자인, 우수한 품질, 그리고 마케팅이다", "speaker": "장용찬 대표", "company": "팬텀옵티칼(플럼)", "speaker_type": "제조사", "date": "2025-02", "stage": "①", "type": "요청", "intensity": "1", "cluster": "A", "source": "이넷뉴스", "url": "https://www.enetnews.co.kr/news/articleView.html?idxno=34480", "note": ""}, {"id": "V09", "quote": "지원사업이 끝이 아니라 새로운 도약의 시작이 되길 바란다", "speaker": "장용찬 대표", "company": "팬텀옵티칼(플럼)", "speaker_type": "제조사", "date": "2025-02", "stage": "⑥", "type": "요청", "intensity": "2", "cluster": "B", "source": "이넷뉴스", "url": "https://www.enetnews.co.kr/news/articleView.html?idxno=34480", "note": "후속 지원 희망"}, {"id": "V10", "quote": "15년 가까이 OEM을 하다 자체 브랜드로 전환했다. 해외 브랜드가 직접 생산하는 추세라 OEM에만 기댈 수 없다", "speaker": "장용찬 대표", "company": "팬텀옵티칼(플럼)", "speaker_type": "제조사", "date": "2025-03", "stage": "①", "type": "불만", "intensity": "2", "cluster": "D", "source": "매일신문", "url": "https://www.imaeil.com/page/view/2025031109551932495", "note": ""}, {"id": "V11", "quote": "방송에 나온 뒤 주문 문의가 몰려 급하게 블로그를 만들었다. 혼자 제조부터 유통까지 맡기 어려웠다", "speaker": "장용찬 대표", "company": "팬텀옵티칼(플럼)", "speaker_type": "제조사", "date": "2018-03", "stage": "⑤", "type": "불만", "intensity": "2", "cluster": "A", "source": "영남일보", "url": "https://www.yeongnam.com/web/view.php?key=20180306.010170732480001", "note": "뒷부분은 기자 정리"}, {"id": "V12", "quote": "대구시와 관련 기관이 계속 관심을 가져 주기 바란다", "speaker": "팬텀옵티칼 관계자", "company": "팬텀옵티칼(플럼)", "speaker_type": "제조사", "date": "2026-01", "stage": "⑥", "type": "요청", "intensity": "1", "cluster": "B", "source": "대구일보", "url": "https://www.idaegu.com/news/articleView.html?idxno=655213", "note": ""}, {"id": "V13", "quote": "디자인·생산·마케팅 인력이 각 분야에 1~2명뿐이라 이직하면 타격이 크고, 교육도 회사가 직접 한다", "speaker": "이름 없는 업계 관계자", "company": "대구 안경업계", "speaker_type": "업계", "date": "2025-03", "stage": "③", "type": "불만", "intensity": "2", "cluster": "A", "source": "매일신문", "url": "https://www.imaeil.com/page/view/2025031109551932495", "note": ""}, {"id": "V14", "quote": "국제 전시회와 수출 상담회 참가를 지원해야 하고, 정부 차원의 마케팅 지원도 필요하다", "speaker": "고대우 대표", "company": "투페이스옵티칼", "speaker_type": "제조사", "date": "2025-03", "stage": "④", "type": "요청", "intensity": "2", "cluster": "B", "source": "매일신문", "url": "https://www.imaeil.com/page/view/2025031109551932495", "note": ""}, {"id": "V15", "quote": "자체 브랜드를 내고 백화점 팝업스토어, TV 노출 같은 브랜드 마케팅에 힘쓰고 있다. 미국 진출이 목표다", "speaker": "이희준 대표", "company": "어반아이웨어", "speaker_type": "제조사", "date": "2025-04", "stage": "④", "type": "칭찬", "intensity": "-", "cluster": "E", "source": "매일신문", "url": "https://www.imaeil.com/page/view/2025040214070290773", "note": "2대 경영"}, {"id": "V16", "quote": "비녀, 도자기 같은 한국 요소를 안경테에 담았고, 유럽에서 인기를 얻고 있다", "speaker": "배유환 대표", "company": "월드트렌드(경산)", "speaker_type": "제조사", "date": "2025-04", "stage": "⑤", "type": "칭찬", "intensity": "-", "cluster": "E", "source": "매일신문", "url": "https://www.imaeil.com/page/view/2025040214070290773", "note": ""}, {"id": "V17", "quote": "이제는 업체마다 자기 브랜드를 키워 전문 마케팅을 해야 한다", "speaker": "배유환 대표", "company": "월드트렌드(경산)", "speaker_type": "제조사", "date": "2015-05", "stage": "①", "type": "요청", "intensity": "1", "cluster": "A", "source": "KTV", "url": "https://m.ktv.go.kr/content/view?content_id=505460", "note": ""}, {"id": "V18", "quote": "끊임없는 연구개발이 회사의 자산이 됐다", "speaker": "이상탁 대표", "company": "반도옵티칼(폴휴먼)", "speaker_type": "제조사", "date": "2017-10", "stage": "②", "type": "칭찬", "intensity": "-", "cluster": "E", "source": "매일신문", "url": "https://www.imaeil.com/page/view/2017102700124248852", "note": ""}, {"id": "V19", "quote": "자체 브랜드가 없어도 특유의 디자인으로 충분히 살아남을 수 있다", "speaker": "하경록 대표", "company": "H2C디자인", "speaker_type": "제조사", "date": "2018-12", "stage": "①", "type": "칭찬", "intensity": "-", "cluster": "E", "source": "매일신문", "url": "https://www.imaeil.com/page/view/2018121717275833458", "note": ""}, {"id": "V20", "quote": "소비 심리가 위축돼 올해 업계 전망이 밝지만은 않다", "speaker": "하경록 대표", "company": "H2C디자인", "speaker_type": "제조사", "date": "2019-03", "stage": "시장", "type": "불만", "intensity": "1", "cluster": "D", "source": "대구신문", "url": "https://www.idaegu.co.kr/news/articleView.html?idxno=271557", "note": ""}, {"id": "V21", "quote": "안경사의 영향력이 여전히 크다. 제조사의 소비자 마케팅은 현실과 이상이 다르다", "speaker": "안경원 원장", "company": "인천 서구 안경원", "speaker_type": "안경사", "date": "2021-11", "stage": "⑤", "type": "불만", "intensity": "2", "cluster": "C", "source": "한국안경신문", "url": "http://www.opticnews.co.kr/news/articleView.html?idxno=35132", "note": ""}, {"id": "V22", "quote": "국산 브랜드는 영업사원을 통해서만 따로 접할 수 있었는데, 행사에서는 한자리에서 비교할 수 있다", "speaker": "안경원 원장", "company": "경기 지역 안경원", "speaker_type": "안경사", "date": "2026-10", "stage": "⑤", "type": "불만", "intensity": "2", "cluster": "C", "source": "안경원라이프", "url": "https://www.opticallife.co.kr/news/articleView.html?idxno=2308", "note": ""}, {"id": "V23", "quote": "큰 전시회에서는 해외 브랜드에 가려 국내 브랜드가 묻히는 일이 많았다", "speaker": "국내 브랜드 대표(이름 없음)", "company": "-", "speaker_type": "제조사", "date": "2026-10", "stage": "④", "type": "불만", "intensity": "2", "cluster": "C", "source": "안경원라이프", "url": "https://www.opticallife.co.kr/news/articleView.html?idxno=2308", "note": ""}, {"id": "V24", "quote": "안경원 밖 판매처가 늘어 안경테 판매까지 빼앗길까 걱정된다", "speaker": "안경원 원장", "company": "서울 강동구 안경원", "speaker_type": "안경사", "date": "2017-11", "stage": "시장", "type": "불만", "intensity": "1", "cluster": "제외", "source": "한국안경신문", "url": "http://www.opticnews.co.kr/news/articleView.html?idxno=29435", "note": "주제와 거리가 멀어 분류에서 제외"}, {"id": "S1", "quote": "안경원 45%가 제조사 SNS 홍보를 보고 찾아온 손님은 거의 없다고 답함 (안경원 100곳)", "speaker": "한국안경신문 설문", "company": "-", "speaker_type": "통계", "date": "2021-11", "stage": "⑤", "type": "불만", "intensity": "2", "cluster": "C", "source": "한국안경신문", "url": "http://www.opticnews.co.kr/news/articleView.html?idxno=35132", "note": "조사 연도는 기사 날짜로 추정"}, {"id": "S2", "quote": "국산 하우스 브랜드의 약점: 42% 개성이 없다, 11% 안경사가 아닌 소비자 홍보에만 의존 (안경사 300명)", "speaker": "ROR 조사", "company": "-", "speaker_type": "통계", "date": "2017-11", "stage": "⑤", "type": "불만", "intensity": "2", "cluster": "C", "source": "한국안경신문", "url": "http://www.opticnews.co.kr/news/articleView.html?idxno=29435", "note": ""}, {"id": "V25", "quote": "대형 브랜드가 중국 생산을 고르는 건 가격·규모 때문이지만, 대구의 가치는 대체하지 못한다. 브랜드와 제조가 함께 성장해야 한다", "speaker": "김정민 대표", "company": "루페토", "speaker_type": "제조사", "date": "2026-08", "stage": "시장", "type": "불만", "intensity": "1", "cluster": "D", "source": "이코노미스트", "url": "https://economist.co.kr/article/view/ecn202607280001", "note": ""}, {"id": "V26", "quote": "전시회 부스 대부분이 제품만 나열한다. 볼거리와 경험을 줘야 해서 꽃으로 채웠다", "speaker": "황보종 대표", "company": "슬릭스틸", "speaker_type": "제조사", "date": "2026-04", "stage": "④", "type": "요청", "intensity": "1", "cluster": "F", "source": "MTN", "url": "https://news.mtn.co.kr/news-detail/2026040317153792705", "note": ""}, {"id": "V27", "quote": "사실상 유일하게 전 공정을 국내에서 한다", "speaker": "황보종 대표", "company": "슬릭스틸", "speaker_type": "제조사", "date": "2026-04", "stage": "②", "type": "칭찬", "intensity": "-", "cluster": "E", "source": "MTN", "url": "https://news.mtn.co.kr/news-detail/2026040317153792705", "note": ""}, {"id": "V28", "quote": "전 제조 공정을 갖춘 브랜드라 2026년 가장 중요한 프로젝트를 함께 한다", "speaker": "다비치안경 관계자", "company": "다비치안경", "speaker_type": "국내 구매자", "date": "2026-04", "stage": "⑤", "type": "칭찬", "intensity": "-", "cluster": "E", "source": "MTN", "url": "https://news.mtn.co.kr/news-detail/2026040317153792705", "note": ""}, {"id": "V29", "quote": "한국은 듣도 보도 못한 상표가 난립한다. '대구 설계·국내 생산' 스토리텔링이 필요하다", "speaker": "이석원 대구안경사회장", "company": "코리아옵티컬", "speaker_type": "안경사", "date": "2025-11", "stage": "⑤", "type": "요청", "intensity": "2", "cluster": "F, C", "source": "경북매일", "url": "https://kbmaeil.com/article/20251105500105", "note": ""}, {"id": "V30", "quote": "청년 인력 확보, 브랜드 지원, 원산지 표시, AI·로봇 연계를 건의", "speaker": "제조사 대표들", "company": "국내 안광학 제조기업", "speaker_type": "제조사", "date": "2025-10", "stage": "⑥", "type": "요청", "intensity": "2", "cluster": "A, B", "source": "경북매일", "url": "https://www.kbmaeil.com/article/20251026500522", "note": "기자 정리"}, {"id": "V31", "quote": "중국 저가 대량생산 때문에 어렵다. 입주 예정 7개 기업 지원 확대 요청", "speaker": "대구 안경 업체들", "company": "-", "speaker_type": "제조사", "date": "2025-12", "stage": "시장", "type": "불만", "intensity": "2", "cluster": "D, B", "source": "쿠키뉴스", "url": "https://www.kukinews.com/article/view/kuk202512070010", "note": "기자 정리"}, {"id": "V32", "quote": "독자 특허, 품질 일관성, 디자인에 유럽·미주·아시아 바이어가 관심을 보였다", "speaker": "MIDO 참가업체", "company": "MIDO 2026 대구공동관", "speaker_type": "해외 바이어 반응", "date": "2026-02", "stage": "⑤", "type": "칭찬", "intensity": "-", "cluster": "E", "source": "대구일보", "url": "https://www.idaegu.com/news/articleView.html?idxno=656948", "note": "기자 정리"}, {"id": "V33", "quote": "행사에서 K-아이웨어 신제품을 직접 발주했다", "speaker": "태국 도매업체 M사 대표", "company": "-", "speaker_type": "해외 바이어", "date": "2025-09", "stage": "⑤", "type": "칭찬", "intensity": "-", "cluster": "E", "source": "아시아경제 영문", "url": "https://www.asiae.co.kr/en/article/2025090215380081901", "note": "영문 번역"}, {"id": "V34", "quote": "OEM에서 브랜드로 바꿔 브랜드 매출이 70% 이상, 정부 육성사업이 브랜드 정체성에 결정적이었다", "speaker": "황윤기 대표", "company": "허브아이웨어", "speaker_type": "제조사", "date": "2025-02", "stage": "①", "type": "칭찬", "intensity": "-", "cluster": "B, E", "source": "아시아경제 영문", "url": "https://view.asiae.co.kr/en/article/2025020510174780417", "note": "영문 번역"}, {"id": "V35", "quote": "가격·품질·납기 모든 면에서 경쟁력을 잃고 있다. 지금 투자하지 않으면 위험하다", "speaker": "윤달호 전 회장", "company": "한국안경수출협회", "speaker_type": "업계", "date": "2023-03", "stage": "시장", "type": "불만", "intensity": "2", "cluster": "D", "source": "경북매일", "url": "https://kbmaeil.com/article/202303200357637", "note": ""}, {"id": "V36", "quote": "중국산이 추월하면 대구 안경테 업체가 살길을 찾아야 한다", "speaker": "김모 대표", "company": "Y안경테(북구)", "speaker_type": "제조사", "date": "2015-04", "stage": "시장", "type": "불만", "intensity": "1", "cluster": "D", "source": "매일신문", "url": "https://www.imaeil.com/page/view/2015040705485761720", "note": ""}, {"id": "V37", "quote": "약간의 지원만 있으면 작지만 경쟁력 있는 업체가 클 수 있다", "speaker": "권영덕 대표", "company": "까모패션", "speaker_type": "제조사", "date": "2008-01", "stage": "⑥", "type": "요청", "intensity": "1", "cluster": "B", "source": "주간경향", "url": "https://weekly.khan.co.kr/article/16654", "note": ""}, {"id": "V38", "quote": "지원사업 전에는 자금과 마케팅 전략이 부족했고, 브랜드 리뉴얼도 어려웠다", "speaker": "이현호 대표", "company": "이호아이티씨(프로젝트 프로덕트)", "speaker_type": "제조사", "date": "2025-01", "stage": "③", "type": "불만", "intensity": "2", "cluster": "A, B", "source": "세계일보", "url": "https://www.segye.com/newsView/20250122510749", "note": ""}, {"id": "V39", "quote": "브랜드 정체성은 지키되 현지 시장에 맞는 마케팅 전략이 필수다", "speaker": "이현호 대표", "company": "이호아이티씨(프로젝트 프로덕트)", "speaker_type": "제조사", "date": "2025-01", "stage": "④", "type": "요청", "intensity": "2", "cluster": "F", "source": "세계일보", "url": "https://www.segye.com/newsView/20250122510749", "note": ""}, {"id": "V40", "quote": "브랜드 인지도를 높이려고 지원사업에 참여했다. 단기적으로는 온라인 마케팅이 더 큰 효과, 길게 보면 전시회·해외 홍보도 중요", "speaker": "이희준 대표", "company": "어반아이웨어(나인어코드)", "speaker_type": "제조사", "date": "2025-02", "stage": "④", "type": "요청", "intensity": "1", "cluster": "B", "source": "세계일보", "url": "https://www.segye.com/newsView/20250205507266", "note": ""}, {"id": "V41", "quote": "작년 미국에 처음 수출했고, 유럽 시장의 반응이 가장 긍정적이다", "speaker": "황보종은 대표", "company": "슬릭스틸", "speaker_type": "제조사", "date": "2026-03", "stage": "⑤", "type": "칭찬", "intensity": "-", "cluster": "E", "source": "파이낸셜뉴스", "url": "https://www.fnnews.com/news/202603161907170810", "note": ""}, {"id": "V42", "quote": "국내 하우스 브랜드 대부분이 중국 생산에 의존한다. 관세·물류까지 따지면 대구 생산이 유리하고, 국내 1위 안경 체인도 국산화를 검토 중", "speaker": "백승헌 재무이사", "company": "슬릭스틸", "speaker_type": "제조사", "date": "2026-03", "stage": "시장", "type": "칭찬", "intensity": "-", "cluster": "E", "source": "파이낸셜뉴스", "url": "https://www.fnnews.com/news/202603141852493059", "note": ""}, {"id": "V43", "quote": "공장 폐업과 고령화로 대구 생산 기반이 약해졌고, 중국에는 생산 생태계가 있다", "speaker": "이름 없는 업계 관계자", "company": "대구 안경업계", "speaker_type": "업계", "date": "2026-08", "stage": "시장", "type": "불만", "intensity": "3", "cluster": "D", "source": "헤럴드경제 영문", "url": "https://mbiz.heraldcorp.com/article/10828729", "note": "영문 번역"}, {"id": "V44", "quote": "대구 안경 대부분은 서울 대형 체인에 도매로 넘겨서 큰 이익을 못 낸다. 결국 브랜드가 중요하다", "speaker": "서재열 대표", "company": "성산정공(북구 노원동)", "speaker_type": "제조사", "date": "2016-04", "stage": "①", "type": "불만", "intensity": "2", "cluster": "D", "source": "매일신문", "url": "https://www.imaeil.com/page/view/2016042019193224573", "note": ""}, {"id": "V45", "quote": "중국·일본 기업으로 오해받지 않게 회사 이름에 korea를 넣었다. 웹사이트는 영·중·일 3개 언어, 직원 10여 명 중 4명이 해외 마케팅", "speaker": "이상준 대표", "company": "코리아TMT", "speaker_type": "제조사", "date": "2013-10", "stage": "④", "type": "요청", "intensity": "1", "cluster": "F", "source": "매일신문", "url": "https://www.imaeil.com/page/view/2013101107084344733", "note": ""}, {"id": "V46", "quote": "LASH 브랜드에 해외 바이어 반응이 좋았다", "speaker": "빅스타아이엔지", "company": "빅스타아이엔지", "speaker_type": "제조사", "date": "2026-01", "stage": "⑤", "type": "칭찬", "intensity": "-", "cluster": "E", "source": "한국경제", "url": "https://www.hankyung.com/article/202601149516O", "note": "기자 정리"}];

const PAGES = {
  home:      {file:'20261208_board_home_v1.html',       name:'홈'},
  plan:      {file:'20261208_service_plan_v1.html',      name:'기획안', ext:true},
  feedback:  {file:'20261208_feedback_v1.html',          name:'피드백·확정 주제', ext:true},
  voc:       {file:'20261208_board_voc_v1.html',         name:'VOC'},
  persona:   {file:'20261208_board_persona_v1.html',     name:'페르소나'},
  journey:   {file:'20261208_board_journey_v1.html',     name:'여정 지도'},
  valuechain:{file:'20261208_board_valuechain_v1.html',  name:'가치사슬'},
  painpoint: {file:'20261208_board_painpoint_v1.html',   name:'페인포인트'}
};
/* 다른 문서의 절로 가는 링크 */
const EXT = {
  'plan-topic':  ['20261208_feedback_v1.html#s0','확정 주제','피드백'],
  'plan-offer':  ['20261208_service_plan_v1.html#offer','무엇을 해 주는가','기획안'],
  'plan-flow':   ['20261208_service_plan_v1.html#how','이용 흐름·소재 카드','기획안'],
  'plan-compete':['20261208_service_plan_v1.html#compete','경쟁 서비스와 다른 점','기획안'],
  'plan-scope':  ['20261208_service_plan_v1.html#scope','범위: 핵심과 확장','기획안'],
  'plan-verify': ['20261208_service_plan_v1.html#verify','2주 동안 검증할 것','기획안'],
  'plan-partner':['20261208_feedback_v1.html#s4','협업 업체 확보','피드백']
};

const C = [];
const add = o => C.push(o);

/* ===== 홈: 팀이 정할 것 ===== */
add({id:'dec-scope',page:'home',sec:'decide',cat:'정할 것 · 범위',title:'상세페이지 1종이냐, 넓힌 범위냐',thumb:'A or B',color:'c-amber',badges:['dec'],
 sum:'피드백 v1(상세페이지 1종)과 서비스 기획 v1(소재 + 채널 3종 + 착용 사진) 중 하나를 고릅니다.',
 body:`<table><thead><tr><th>항목</th><th>피드백 정리 v1</th><th>서비스 기획 v1</th></tr></thead><tbody>
 <tr><th>하는 일</th><td>상세페이지 생성</td><td>홍보 소재를 정리하고 채널별 홍보물 생성</td></tr>
 <tr><th>결과물</th><td>상세페이지 1종 (영어 먼저)</td><td>상세페이지, 인스타 글, 영문 브랜드 책자</td></tr>
 <tr><th>착용 사진</th><td>없음 (배경 제거·합성만)</td><td>가상 모델에 실제 제품을 씌워 보는 화면</td></tr>
 <tr><th>어울리는 톤</th><td>없음</td><td>제품마다 톤 안내</td></tr>
 <tr><th>섹션 구성</th><td>7개 섹션</td><td>소재 카드 항목을 먼저 정한 뒤</td></tr></tbody></table>
 <p class="note">피드백에서는 남은 기간(약 2주) 때문에 범위를 줄이라고 했습니다. VOC로 보면 어느 쪽이든 P1(강점을 자료로 만들지 못함)을 겨냥합니다.</p>`,
 links:['pp-P1','plan-scope','plan-topic']});
add({id:'dec-agents',page:'home',sec:'decide',cat:'정할 것 · 에이전트',title:'에이전트 6개 vs 3개',thumb:'6 / 3',color:'c-amber',badges:['dec'],
 sum:'입력·시장·카피·비주얼·검수·수정(6개)과 소재·작성·검수(3개)를 맞춰야 합니다.',
 body:`<table><thead><tr><th>피드백 정리 v1</th><th>하는 일</th></tr></thead><tbody>
 <tr><th>① 입력 정리</th><td>정보 정리, 빠진 항목 되묻기</td></tr><tr><th>② 시장 분석</th><td>관세청·KOTRA 데이터로 국가·언어별 톤 추천</td></tr>
 <tr><th>③ 카피</th><td>7개 섹션 문구, 핵심 메시지(원산지·가치·기능)</td></tr><tr><th>④ 비주얼</th><td>배경 제거·합성, 템플릿 배치</td></tr>
 <tr><th>⑤ 검수</th><td>사양·문구 일치, 과장·원산지 표현, 언어별 일치</td></tr><tr><th>⑥ 수정</th><td>해당 섹션만 다시, 수정 기록</td></tr></tbody></table>
 <table><thead><tr><th>서비스 기획 v1</th><th>맡는 일</th></tr></thead><tbody>
 <tr><th>소재</th><td>질문하기, 브랜드·제품 카드 정리</td></tr><tr><th>작성</th><td>채널별 글, 톤 문구, 수정 반영</td></tr><tr><th>검수</th><td>사실 확인, 과장·원산지 표현 확인</td></tr></tbody></table>`,
 links:['plan-flow']});
add({id:'dec-cards',page:'home',sec:'decide',cat:'정할 것 · 소재 카드',title:'브랜드·제품 카드에 무엇을 넣을까',thumb:'카드',color:'c-violet',badges:['dec'],
 sum:'모든 결과물이 읽는 카드입니다. 가치사슬의 병목(공정·사양 정보 → 홍보 자료)을 메우는 자리.',
 body:`<table><thead><tr><th>카드</th><th>들어가는 것 (초안)</th></tr></thead><tbody>
 <tr><th>브랜드 카드</th><td>공장 역사, 대구 생산 공정, 직접 하는 공정, 인증, 수출 실적, 연락처</td></tr>
 <tr><th>제품 카드</th><td>제품명, 소재, 무게, 사이즈(렌즈폭·브릿지·다리 길이), 색상, 핵심 강점, 착용 컷, 어울리는 톤, 거래 조건</td></tr></tbody></table>
 <p class="note">VOC에서 업체가 내세운 강점: 대구 공정 80% 이상·장인 마무리(V04), 전 공정 국내(V27), 독자 특허·품질 일관성(V32), 한국적 디자인(V16). 카드 항목에 넣을 후보입니다.</p>`,
 links:['mk-bottle','mk-opp','voc-V04','voc-V27','voc-V32','plan-flow']});
add({id:'dec-roles',page:'home',sec:'decide',cat:'정할 것 · 역할',title:'역할 분담과 남은 결정',thumb:'4명',color:'c-slate',badges:['dec'],
 sum:'소형 · 민지 · 소정 · 성지. 착용 사진 담당, 기술 스택, 발표일, 시연할 노출 채널이 남았습니다.',
 body:`<table><tbody>
 <tr><th>소형</th><td>소재 질문 목록, 소재 카드 항목, 평가 기준, 업체 섭외</td></tr>
 <tr><th>민지</th><td>입력 화면, 착용 사진 화면, 미리보기</td></tr>
 <tr><th>소정</th><td>소재·작성·검수 에이전트, 영문 작성</td></tr>
 <tr><th>성지</th><td>상세페이지·책자·인스타 틀, QR 연결, 시연용 데이터</td></tr></tbody></table>
 <ul><li>착용 사진 합성 담당, 배경 제거 방식</li><li>기술 스택 (웹 프레임워크, 서버를 따로 둘지)</li><li>바이어 쪽 노출 채널 중 시연할 것 1개</li><li>경쟁 서비스 2곳 이름 확인</li><li>발표일</li></ul>`,
 links:['plan-partner']});

/* ===== 홈: 다음 할 일 ===== */
add({id:'todo-interview',page:'home',sec:'todo',cat:'다음 할 일 · 1',title:'업체 인터뷰 1~2곳',thumb:'인터뷰',color:'c-green',
 sum:'팬텀옵티칼, 이호아이티씨, 슬릭스틸부터. VOC 출처를 언론 외 1종 더 확보합니다.',
 body:`<p>물을 것 4가지</p><ol><li>홍보 자료를 누가, 얼마나 걸려 만드는지</li><li>자료 때문에 바이어를 놓친 적이 있는지</li><li>시장별로 다르게 설명하는지</li><li>지원사업이 끝나면 어떻게 할지</li></ol>
 <p class="note">함께 확인: 착용 사진이 필요한지, 가장 급한 결과물이 무엇인지 (기획안 검증 항목)</p>`,
 links:['plan-verify','plan-partner','per-fiction']});
add({id:'todo-source',page:'home',sec:'todo',cat:'다음 할 일 · 2',title:'인용 원문 다시 확인',thumb:'원문',color:'c-blue',badges:['chk'],
 sum:'V07, V29, V39 인용과 업체 수(503 / 667곳), MIDO 상담액(120억 / 125억).',
 body:`<ul><li>발표에 쓸 인용: V07, V29, V39</li><li>영문 번역 VOC: V05, V06, V33, V34, V43</li><li>대구 업체 수 503곳 vs 667곳</li><li>MIDO 2026 상담액: 기사 제목 120억 원, 본문 약 125억 원</li><li>자체 브랜드 비중 통계의 시작 연도와 표본 수</li></ul>`,
 links:['voc-V07','voc-V29','voc-V39','voc-companies']});
add({id:'todo-merge',page:'home',sec:'todo',cat:'다음 할 일 · 3',title:'팀원 페인포인트 정의서와 맞추기',thumb:'통합',color:'c-amber',badges:['dec'],
 sum:'dev에 올라온 painpoint_v1.md와 이 보드의 P1~P3를 비교해 하나로 정합니다.',
 body:`<p>dev 브랜치에 팀원이 올린 <code>docs/research/customer/20261208_painpoint_v1.md</code>가 있습니다. 이 보드의 P1~P3와 비교해 하나로 정합니다.</p>`,
 links:['pp-P1','pp-P2','pp-P3']});
add({id:'todo-next',page:'home',sec:'todo',cat:'다음 할 일 · 4',title:'AI 기회·리스크 점검 → spec.md v1',thumb:'spec',color:'c-violet',
 sum:'범위가 정해지면 AI 기회·리스크를 점검하고 명세서 v1을 씁니다.',
 body:`<ul><li>AI 기회·리스크 점검 (원산지 표현, 과장, AI 생성 이미지 표시 의무)</li><li>spec.md v1: 완료 기준까지</li></ul>`,
 links:['dec-scope','dec-agents']});

/* ===== VOC ===== */
const CL={A:['홍보·시장 진출을 맡을 사람과 역량이 없다','사람·역량','c-red','기술력은 뛰어나지만 브랜드 홍보와 시장 진출 전략이 부족했다','V07','pp-P1'],
 B:['홍보를 정부 지원사업에 기댄다','지원사업','c-amber','지원사업 전에는 자금과 마케팅 전략이 부족했다','V38','pp-P2'],
 C:['알릴 길이 좁다','알릴 길','c-blue','국산 브랜드는 영업사원을 통해서만 접했다','V22','pp-P3'],
 D:['OEM 의존, 중국 저가, 공장 폐업 (시장 환경)','시장 환경','c-slate','공장 폐업과 고령화로 생산 기반이 약해졌다','V43','pp-D'],
 E:['강점: 대구 생산, 장인, 특허, 디자인, 해외 반응','강점','c-green','유럽 시장의 반응이 가장 긍정적이다','V41','mk-opp'],
 F:['강점을 이야기로, 현지에 맞게 보여 주지 못한다','이야기·현지화','c-violet',"'대구 설계·국내 생산' 스토리텔링이 필요하다",'V29','pp-P1']};
const inCl=(v,k)=>v.cluster.split(', ').includes(k);
for(const k in CL){
  const vs=VOC.filter(v=>inCl(v,k)), [t,short,col,q,qid,pp]=CL[k];
  add({id:'cl-'+k,page:'voc',sec:'cl',cat:'원인 묶음 '+k+' · '+short,title:t,thumb:k+' · '+vs.length+'건',color:col,n:vs.length,
   sum:'“'+q+'” ('+qid+')',
   body:`<blockquote>“${q}”</blockquote><p class="src">${qid}</p><p>이 묶음에 들어간 VOC ${vs.length}건 (한 발언이 두 묶음에 들어가기도 함). 아래 연결된 카드에서 하나씩 볼 수 있습니다.</p>`
     +(k==='D'?'<p class="note">건수는 많지만 회사 밖 환경이라 우리 서비스로 줄일 수 없어 페인포인트에서 뺐습니다. 발표의 배경으로만 씁니다.</p>':'')
     +(k==='E'?'<p class="note">강점은 많습니다. 문제는 이 강점이 자료로 바뀌지 않는 것(A, F)입니다.</p>':''),
   links:[pp,...vs.map(v=>'voc-'+v.id)]});
}
add({id:'voc-companies',page:'voc',sec:'vocinfo',cat:'VOC · 업체',title:'이름을 확인한 대구 안경 업체 52곳',thumb:'52곳',color:'c-slate',
 sum:'MIDO 2026 대구공동관 18곳, 방콕 사절단 13곳, 기사에 나온 곳 16곳 등',
 body:`<p><b>MIDO 2026 대구공동관 18곳</b><br>건영크리너, SA비전, 온누리옵티칼, 월드아이, 화성산업사, 대화광학, 삼원이노텍, 제일광학, 동영아이옵티칼, 뉴비젼광학, 반도옵티칼, 파이브스타, 아이토픽광학, 옵티칸아티즌앤코, 훈성산업, CMA글로벌, 진성광학, 코리아TMT</p>
 <p><b>방콕 사절단 13곳</b><br>글라스오빠마틴, 광원무역, 마치, 베르디, 어반, 옵티션찰리피플, 제이에스, 팬텀, 휴브, 파이브스타, Forever Fashion <span class="bd chk">확인 필요</span>, 한신광학, 투페이스</p>
 <p><b>기사에 나온 곳</b><br>정스옵티칼, 루페토, 월드트렌드, H2C디자인, JCS, 에스엔피, 엠엔엘옵틱, 슬릭스틸·황보정밀, 허브아이웨어, 미카엘, 까모패션, 빅스타아이엔지, 두눈, 이호아이티씨, 성산정공, 시선</p>
 <p><b>진흥원 2025 우수기업 5곳</b>: 빅스타아이엔지(LASH), 옵티션찰리피플, 두눈, 팬텀옵티칼(PLUME), 어반아이웨어(NINE ACCORD). 팬텀옵티칼 매출·어반아이웨어 온라인 매출이 30% 넘게 늘었다는 기사 (<a href="https://www.hankyung.com/article/202601149516O" target="_blank" rel="noopener">한국경제</a>)</p>
 <p class="note"><span class="bd chk">미확인</span> 대구 업체 수: 503곳(2023 윤달호 인터뷰) / 667곳(검색 결과, 원문 못 엶). 연락처는 대표 번호·공개 이메일만 씁니다.</p>`,
 links:['plan-partner','todo-interview']});
add({id:'voc-limits',page:'voc',sec:'vocinfo',cat:'VOC · 한계',title:'45건이 언론 기사, 담당자·바이어 직접 발언 0건',thumb:'한계',color:'c-amber',badges:['chk'],
 sum:'대부분 지원사업 홍보 기사라 어려움이 가볍게 그려졌을 수 있습니다. 인터뷰로 출처를 늘립니다.',
 body:`<ul><li>48건 중 45건이 언론 기사이고 대부분 지원사업 홍보 성격입니다.</li>
 <li>영문 번역(V05·V06·V33·V34·V43)과 기자 정리(V30~V32·V46)는 원문 확인 전입니다.</li>
 <li>기사 본문은 웹 가져오기 도구로 읽어 따옴표 속 인용이 원문과 조금 다를 수 있습니다.</li>
 <li>와디즈 펀딩 페이지, 호주 안경 매체 기사는 접근이 막혀(403) 읽지 못했습니다.</li>
 <li>찾지 못한 것: 홍보 담당 직원 본인의 글, 해외 바이어 직접 후기</li></ul>`,
 links:['todo-interview','todo-source']});

/* ===== 페르소나 ===== */
add({id:'per-main',page:'persona',sec:'per',cat:'페르소나 · 주',title:'OEM에서 자체 브랜드로 넘어가는 대구 공장 대표',thumb:'대표',color:'c-green',
 quote:'기술력은 뛰어나지만 브랜드 홍보와 시장 진출 전략이 부족했다',qsrc:'장용찬 대표, 팬텀옵티칼 (V07, 원문 재확인 필요)',
 flow:[['상황','10년 넘게 OEM 납품. 해외 브랜드 직접 생산·중국 저가로 물량이 줄어 자체 브랜드 시작. 직원은 분야마다 1~2명'],
  ['행동','지원사업으로 화보·셀럽 마케팅·SNS·전시회. 문의가 몰리면 급히 블로그를 만듦'],
  ['동기','OEM으로는 남는 게 없다, 결국 브랜드. 대구 생산·장인 기술은 대체 못 한다'],
  ['불만','전략 세울 사람과 돈이 없다. 지원이 끝나면 홍보가 끊긴다. 큰 전시회에서 묻힌다']],
 sum:'“기술력은 뛰어나지만 브랜드 홍보와 시장 진출 전략이 부족했다” (V07)',
 extra:'<p class="src">이런 업체: 팬텀옵티칼, 이호아이티씨, 허브아이웨어, 성산정공, 정스옵티칼 · 인구통계는 근거가 없어 비워 둠 (2대 경영자 사례도 있음, V15·V41)</p>',
 links:['voc-V07','voc-V10','voc-V44','voc-V13','voc-V38','voc-V09','jr-3','pp-P1','per-fiction']});
add({id:'per-optician',page:'persona',sec:'per',cat:'페르소나 · 보조 ①',title:'국산 안경테를 들이는 안경사',thumb:'안경사',color:'c-blue',
 quote:"'대구 설계·국내 생산' 스토리텔링이 필요하다",qsrc:'이석원 대구안경사회장 (V29)',
 flow:[['상황','손님에게 어떤 테를 권할지 안경사가 정함'],['행동','국산 브랜드는 영업사원이 가져올 때만 봄. 행사에서 한자리에 모아 비교'],
  ['불만','상표 난립, 국산 하우스 브랜드는 개성이 없음(42%), 제조사 SNS로 오는 손님은 거의 없음(45%)'],['바라는 것','"대구 설계·국내 생산" 이야기']],
 sum:'국산 브랜드는 영업사원이 가져올 때만 봅니다. 바라는 건 "대구 설계·국내 생산" 이야기.',
 links:['voc-V21','voc-V22','voc-V29','voc-S1','voc-S2','pp-P3']});
add({id:'per-buyer',page:'persona',sec:'per',cat:'페르소나 · 보조 ②',title:'해외 바이어',thumb:'바이어',color:'c-violet',badges:['hyp'],
 quote:'독자 특허, 품질 일관성, 디자인에 관심',qsrc:'MIDO 2026 참가업체 기사 (V32, 기자 정리)',
 flow:[['반응한 것','독자 특허, 품질 일관성, 디자인, 한국적 요소'],['행동','전시회·상담회에서 신제품을 직접 발주'],
  ['필요한 것','현지에 맞는 설명, "Made in Korea"가 분명히 보이는 자료'],['빈 곳','바이어 본인의 직접 발언 0건']],
 sum:'특허·품질 일관성·디자인·한국적 요소에 반응. 직접 발언은 0건이라 가설입니다.',
 links:['voc-V32','voc-V16','voc-V33','voc-V39','voc-V45']});
add({id:'per-fiction',page:'persona',sec:'perx',cat:'페르소나 · 서비스 기획의 가상 인물',title:'박정호 대표 · 김수진 대리 · Emily Carter',thumb:'3명',color:'c-slate',
 sum:'서비스 기획에서 쓰는 지어낸 인물입니다. VOC 기반 페르소나를 이야기로 옮긴 것.',
 body:`<table><thead><tr><th>인물</th><th>역할</th><th>바라는 것</th></tr></thead><tbody>
 <tr><th>박정호 대표</th><td>핵심 사용자. OEM 위주 공장 대표, 자체 브랜드 3년 차, MIDO 첫 참가</td><td>무엇을 내세울지 모르는 상태에서 바이어용 자료 만들기</td></tr>
 <tr><th>김수진 대리</th><td>보조 사용자. 수출·전시회·인스타를 혼자 맡음</td><td>사양 하나 바뀔 때 모든 자료를 다시 만들지 않기</td></tr>
 <tr><th>Emily Carter</th><td>결과물을 읽는 해외 바이어</td><td>2분 안에 소재·사이즈·첫 주문 조건 찾기</td></tr></tbody></table>
 <p class="note">이름과 숫자는 지어낸 설정입니다. 김수진 대리(혼자 다 하는 담당자)는 본인 목소리 VOC가 0건이라 인터뷰로 확인해야 합니다.</p>`,
 links:['per-main','per-buyer','todo-interview']});

/* ===== 여정 지도 ===== */
const JR=[
 {n:1,name:'자체 브랜드 결심',e:-1,act:'OEM 물량 감소, 브랜드 출범',think:'“OEM에만 기댈 수 없다”',tp:'해외 OEM 발주처, 서울 대형 체인',pain:'도매로 넘겨 이익이 적다',opp:'-',v:['V10','V44','V01','V03']},
 {n:2,name:'홍보 소재 정리',e:1,act:'공정·특허·소재 강점을 꼽음',think:'“대구의 가치는 대체할 수 없다”',tp:'공장, 장인, 특허',pain:'강점은 있는데 정리된 형태가 없다 (가설)',opp:'공정·사양을 홍보 소재로 정리',v:['V04','V27','V25','V18']},
 {n:3,name:'홍보 자료 만들기',e:-2,act:'지원사업으로 화보·영상·SNS 제작',think:'“자금과 마케팅 전략이 부족하다”',tp:'진흥원, 대행사',pain:'강점을 자료로 만들 사람·돈이 없다',opp:'소재 한 벌로 상세페이지 자동 생성',v:['V07','V13','V38','V05'],hot:true},
 {n:4,name:'알리기',e:0,act:'전시회, 온라인, 셀럽 마케팅',think:'“부스가 제품만 나열한다”',tp:'전시회, 인스타그램, 블로그',pain:'제품만 나열하는 자료, 큰 전시회에서 묻힘',opp:'이야기 중심 구성',v:['V06','V40','V26','V23','V39']},
 {n:5,name:'반응 받기',e:0,act:'문의 대응, 영업사원이 안경원 방문',think:'“현지 시장에 맞춰야 한다”',tp:'안경사, 해외 바이어, 영업사원',pain:'상표 난립 속에 차별점이 안 보임',opp:'언어·시장별 버전',v:['V11','V22','V29','V41','V32']},
 {n:6,name:'계속 이어 가기',e:0,act:'지원사업 이후 스스로 이어 감',think:'“지원이 끝이 아니라 시작이길”',tp:'진흥원, 대구시',pain:'지원 종료 후 공백',opp:'지원사업 없이도 쓰는 도구',v:['V09','V12','V30','V37']}];
const STAGE_SYM={'①':1,'②':2,'③':3,'④':4,'⑤':5,'⑥':6};
JR.forEach(j=>{
  const vs=VOC.filter(v=>STAGE_SYM[v.stage]===j.n&&v.cluster!=='제외');
  j.cnt={n:vs.length,불만:vs.filter(v=>v.type==='불만').length,칭찬:vs.filter(v=>v.type==='칭찬').length,요청:vs.filter(v=>v.type==='요청').length};
  const es=(j.e>0?'+':j.e<0?'−':'')+Math.abs(j.e);
  add({id:'jr-'+j.n,page:'journey',sec:'jr',cat:'고객 여정 · '+j.n+'단계',title:'①②③④⑤⑥'[j.n-1]+' '+j.name,thumb:'감정 '+es,color:j.e<0?'c-red':j.e>0?'c-green':'c-slate',badges:j.hot?['new']:[],
   sum:j.think+' · '+j.pain,
   body:`<table><tbody><tr><th>행동</th><td>${j.act}</td></tr><tr><th>생각</th><td>${j.think}</td></tr><tr><th>감정</th><td><b>${es}</b> (VOC ${j.cnt.n}건: 불만 ${j.cnt.불만} · 칭찬 ${j.cnt.칭찬} · 요청 ${j.cnt.요청})</td></tr>
   <tr><th>터치포인트</th><td>${j.tp}</td></tr><tr><th>페인포인트</th><td>${j.pain}</td></tr><tr><th>기회</th><td>${j.opp}</td></tr></tbody></table>`
   +(j.hot?'<p class="note">강점이 있는 ②(+1)에서 가장 나쁜 ③(−2)으로 떨어집니다. 우리 서비스가 들어갈 자리입니다.</p>':''),
   links:[...(j.n>1?['jr-'+(j.n-1)]:[]),...(j.n<6?['jr-'+(j.n+1)]:[]),...(j.hot?['pp-P1','mk-bottle','plan-flow']:[]),...(j.n===6?['pp-P2']:[]),...j.v.map(v=>'voc-'+v)]});
});

/* ===== 가치사슬 ===== */
const VC=[
 {n:1,name:'소재·부품',act:'소재·부품·도금 조달',who:'부품·도금 업체 (수집 필요)',money:'소재 대금',data:'수집 필요',l:[]},
 {n:2,name:'제조',act:'설계, 가공, 조립, 장인 마무리',who:'대구 소규모 제조사 (진흥원·대구시 지원)',money:'납품·도매 단가 (이익이 적음, V44)',data:'공정·사양·특허 정보 (제조사 보유)',l:['mk-bottle','mk-opp','voc-V04','voc-V43']},
 {n:3,name:'유통·알리기',act:'영업사원, 전시회, 수출 상담회, 온라인',who:'영업사원, 전시 주최 (KOTRA, 진흥원, 대행사)',money:'홍보·전시 비용 (지원사업이 메움, V38)',data:'상담 기록 (기관이 집계)',l:['mk-cost','cl-B','cl-C']},
 {n:4,name:'주문·구매',act:'안경원·체인·해외 바이어·OEM 발주처의 주문',who:'서울 대형 체인, 안경원, 해외 바이어',money:'주문 대금',data:'주문 기록',l:['mk-opp','voc-V42']},
 {n:5,name:'판매·착용',act:'안경원에서 피팅·판매',who:'안경사, 소비자',money:'소비자 결제',data:'소비자 반응 (제조사로 안 돌아옴, V21)',l:['per-optician','voc-V21']}];
VC.forEach(v=>add({id:'vc-'+v.n,page:'valuechain',sec:'vc',cat:'가치사슬 · '+v.n+'단계',title:v.name,thumb:String(v.n),color:v.n===2?'c-green':'c-slate',
 sum:v.act,body:`<table><tbody><tr><th>활동</th><td>${v.act}</td></tr><tr><th>이해관계자</th><td>${v.who}</td></tr><tr><th>돈</th><td>${v.money}</td></tr><tr><th>데이터</th><td>${v.data}</td></tr></tbody></table>`,
 links:[...(v.n>1?['vc-'+(v.n-1)]:[]),...(v.n<5?['vc-'+(v.n+1)]:[]),...v.l]}));
add({id:'mk-bottle',page:'valuechain',sec:'mk',cat:'가치사슬 · 병목',title:'정보가 홍보 자료로 바뀌지 않는다',thumb:'병목',color:'c-red',
 sum:'제조 → 알리기: 공정·특허 정보가 홍보 자료로 안 바뀜. 제조: 공장 폐업·고령화.',
 body:`<ul><li><b>2 → 3</b>: 제조사가 가진 공정·특허 정보가 홍보 자료로 바뀌지 않음 (V07 V13 V26 V29)</li><li><b>2</b>: 공장 폐업·고령화로 생산 기반 약화 (V43)</li></ul>`,
 links:['pp-P1','jr-3','voc-V26','voc-V43','vc-2']});
add({id:'mk-cost',page:'valuechain',sec:'mk',cat:'가치사슬 · 비용',title:'홍보비는 지원사업, 마진은 체인이',thumb:'비용',color:'c-amber',
 sum:'알리기: 홍보비를 지원사업에 의존. 제조 → 주문: 대형 체인에 도매로 넘겨 마진을 뺏김.',
 body:`<ul><li><b>3</b>: 홍보비를 지원사업에 의존 (V38 V40 V09)</li><li><b>2 → 4</b>: 서울 대형 체인에 도매로 넘겨 마진을 뺏김 (V44)</li></ul>`,
 links:['pp-P2','voc-V44','vc-3']});
add({id:'mk-opp',page:'valuechain',sec:'mk',cat:'가치사슬 · 기회',title:'이미 가진 데이터를 다국어 상세페이지로',thumb:'기회',color:'c-green',
 sum:'제조사의 사양·공정·특허 데이터를 다국어 상세페이지로. 국내 체인의 국산화 검토도 기회.',
 body:`<ul><li><b>2 → 3</b>: 제조사가 이미 가진 데이터(사양, 공정, 특허)를 다국어 상세페이지로 (V39 V45 V32)</li><li><b>4</b>: 국내 체인의 국산화 검토, 중국 생산에서 대구로 (V42 V28)</li></ul>`,
 links:['plan-topic','dec-cards','voc-V39','voc-V45','voc-V42']});

/* ===== 페인포인트 ===== */
const PP=[
 {id:'P1',name:'강점을 자료로 만들지 못함',cl:'A + F',color:'c-red',s:[4,3,5],
  st:'자체 브랜드를 시작한 대구 소규모 안경테 제조사 대표가 <b>홍보 자료를 만드는 단계에서</b>, 공정·특허·대구 생산 같은 강점을 바이어와 안경사에게 전하려다 막힌다. <b>이 일을 맡을 사람이 분야마다 1~2명뿐이고 시장별 전략을 세울 역량이 없어서</b>, 제품만 나열한 자료에 그친다.',
  v:['V07','V08','V11','V13','V17','V26','V29','V30','V38','V39','V45'],l:['cl-A','cl-F','jr-3','mk-bottle','plan-topic']},
 {id:'P2',name:'지원사업이 끝나면 홍보가 끊김',cl:'B',color:'c-amber',s:[5,3,3],
  st:'자체 브랜드 제조사가 <b>알리기와 그 이후 단계에서</b> 홍보를 계속하려다 막힌다. <b>홍보비와 방법을 정부 지원사업에 기대고 있어서</b>, 지원이 끝나면 이어 갈 수단이 없다.',
  v:['V05','V06','V09','V12','V14','V30','V31','V34','V37','V38','V40'],l:['cl-B','jr-6','mk-cost']},
 {id:'P3',name:'구매자에게 닿는 길이 좁음',cl:'C',color:'c-blue',s:[3,3,2],
  st:'국산 브랜드 제조사가 <b>알리기와 반응 받기 단계에서</b> 안경사와 해외 바이어에게 제품을 비교·확인시키려다 막힌다. <b>닿는 길이 영업사원과 큰 전시회뿐이라서</b> 해외 브랜드와 이름 모를 상표 사이에 묻힌다.',
  v:['V21','V22','V23','V29','S1','S2'],l:['cl-C','per-optician','jr-5']}];
PP.forEach(p=>{const tot=p.s[0]+p.s[1]+p.s[2];p.tot=tot;
 add({id:'pp-'+p.id,page:'painpoint',sec:'pp',cat:'페인포인트 · 묶음 '+p.cl,title:p.id+'. '+p.name,thumb:tot+'점',color:p.color,badges:p.id==='P1'?['new']:[],
  sum:'빈도 '+p.s[0]+' · 강도 '+p.s[1]+' · 해결 가능성 '+p.s[2]+' · 근거 '+p.v.length+'건',
  body:`<blockquote>${p.st}</blockquote>
  <table><thead><tr><th>빈도</th><th>강도</th><th>해결 가능성</th><th>합계</th></tr></thead><tbody><tr><td>${p.s[0]}</td><td>${p.s[1]}</td><td>${p.s[2]}</td><td><b>${tot}</b></td></tr></tbody></table>
  <p class="src">각 1~5점. 해결 가능성은 "우리 AI 서비스로 줄일 수 있는가". 근거 VOC ${p.v.length}건.</p>`
  +(p.id==='P1'?'<p class="note">1순위. 다국어 상세페이지는 P1의 "시장별 전략" 부분을 직접 겨냥하고, P2의 비용 부담도 줄입니다.</p>':'')
  +(p.id==='P3'?'<p class="note">자료는 줄 수 있어도 유통 경로 자체는 바꾸지 못해 해결 가능성이 낮습니다.</p>':''),
  links:[...p.l,...p.v.map(v=>'voc-'+v)]});});
add({id:'pp-D',page:'painpoint',sec:'ppx',cat:'페인포인트 · 제외',title:'D. 시장 압박은 뺐다',thumb:'제외',color:'c-slate',
 sum:'OEM 구조·중국 저가·공장 폐업(11건)은 회사 밖 환경이라 우리 서비스로 줄일 수 없습니다.',
 body:`<p>건수(11건)는 많지만 OEM 구조, 중국 저가, 공장 폐업·고령화는 회사 밖 환경입니다. 발표의 "배경"에만 씁니다.</p>`,
 links:['cl-D','voc-V43','voc-V35']});

/* ===== VOC 개별 ===== */
const TYC={'불만':'c-red','요청':'c-amber','칭찬':'c-green','질문':'c-blue'};
const isNewVoc=v=>v.id[0]==='V'&&+v.id.slice(1)>=25;
VOC.forEach(v=>{
  const cls=v.cluster==='제외'?[]:v.cluster.split(', ');
  add({id:'voc-'+v.id,page:'voc',sec:'vocall',cat:'VOC '+v.id+' · '+v.stage+' '+v.type,title:v.quote,thumb:v.id,color:TYC[v.type]||'c-slate',voc:v,
   body:`<blockquote>${v.quote}</blockquote>
   <table><tbody><tr><th>말한 사람</th><td>${v.speaker} · ${v.company}</td></tr><tr><th>구분</th><td>${v.speaker_type}</td></tr><tr><th>날짜</th><td>${v.date}</td></tr>
   <tr><th>단계 · 유형 · 강도</th><td>${v.stage} · ${v.type} · ${v.intensity}</td></tr><tr><th>묶음</th><td>${v.cluster}</td></tr>
   <tr><th>출처</th><td><a href="${v.url}" target="_blank" rel="noopener">${v.source}</a></td></tr>${v.note?`<tr><th>비고</th><td>${v.note}</td></tr>`:''}</tbody></table>
   <p class="src">기사 내용을 줄인 문장입니다. 발표에 그대로 쓸 때는 원문을 확인합니다.</p>`,
   links:[...cls.map(k=>'cl-'+k),...(STAGE_SYM[v.stage]?['jr-'+STAGE_SYM[v.stage]]:[])]});
});

/* ================= 화면 ================= */
const byId=Object.fromEntries(C.map(c=>[c.id,c]));
const esc=s=>String(s??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const BD={dec:'결정 필요',hyp:'가설',new:'핵심',chk:'확인 필요'};
const PAGE=document.body.dataset.page;

/* 상단 메뉴와 아래 메뉴 */
(function nav(){
  const items=Object.entries(PAGES).map(([k,p])=>`<a class="m${p.ext?' ext':''}" href="${p.file}"${k===PAGE?' aria-current="page"':''}>${p.name}</a>`).join('');
  document.body.insertAdjacentHTML('afterbegin',`<nav class="gnb" aria-label="보드 페이지"><div class="wrap"><a class="logo" href="${PAGES.home.file}">대구 안경 에이전트 <span>기획 보드</span></a>${items}</div></nav>`);
  const f=document.createElement('footer');f.className='pf wrap';
  f.innerHTML=`<nav aria-label="다른 페이지">${Object.entries(PAGES).filter(([k])=>k!==PAGE).map(([k,p])=>`<a href="${p.file}">${p.name} →</a>`).join('')}</nav>
  <p>표시: <span class="bd dec">결정 필요</span> 팀이 정할 것 · <span class="bd hyp">가설</span> 업체에 확인 전 추측 · <span class="bd chk">확인 필요</span> 원문·출처 미확인 · <span class="bd new">핵심/신규</span>. VOC 발언은 기사 내용을 줄인 것이라 발표에 그대로 옮길 때는 원문을 다시 확인합니다. 원본 데이터: <a href="../../research/voc/backup/20261208_daegu_eyewear_voc_v2.csv">VOC v2 CSV</a></p>`;
  document.body.appendChild(f);
})();

function cardHTML(c){
  const bd=(c.badges||[]).map(b=>`<span class="bd ${b}">${BD[b]}</span>`).join('');
  if(c.voc){const v=c.voc;
    const lv=/[123]/.test(v.intensity)?` <span class="lv l${v.intensity}">강도 ${v.intensity}</span>`:'';
    return `<button type="button" class="card voc ${c.color}" id="card-${c.id}" data-open="${c.id}">
     <span class="thumb"><b>${v.id}</b><span class="badges">${isNewVoc(v)?'<span class="bd new">신규</span>':''}</span><small>${esc(v.stage)} ${esc(v.type)}${lv}</small></span>
     <span class="tx"><span class="cat">묶음 ${esc(v.cluster)}</span><p>${esc(v.quote)}</p><span class="who">${esc(v.speaker)} · ${esc(v.company)} · ${v.date}</span></span></button>`;}
  return `<button type="button" class="card ${c.color}" id="card-${c.id}" data-open="${c.id}">
   <span class="thumb"><span class="badges">${bd}</span><b>${esc(c.thumb)}</b></span>
   <span class="tx"><span class="cat">${esc(c.cat)}</span><h4>${esc(c.title)}</h4><p>${esc(c.sum||'')}</p></span></button>`;
}
/* data-cards="sec" 자리에 카드 그리기 */
document.querySelectorAll('[data-cards]').forEach(el=>{
  const secs=el.dataset.cards.split(',');
  el.innerHTML=C.filter(c=>secs.includes(c.sec)).map(cardHTML).join('');
});

/* 상세 창 */
document.body.insertAdjacentHTML('beforeend',`<dialog id="dlg" aria-labelledby="dlg-t">
 <div class="dh" id="dlg-h"><span class="cat" id="dlg-c"></span><h3 id="dlg-t"></h3><button class="x" type="button" aria-label="닫기" id="dlg-x">✕</button></div>
 <div class="db" id="dlg-b"></div>
 <div class="dlinks" id="dlg-l"><h4>연결된 카드</h4><div></div></div>
 <div class="dfoot" id="dlg-f"></div></dialog>`);
const dlg=document.getElementById('dlg');let cur=null;
function linkHTML(x){
  if(EXT[x]) return `<a href="${EXT[x][0]}"><i>${EXT[x][2]} ↗</i>${esc(EXT[x][1])}</a>`;
  const t=byId[x]; if(!t) return '';
  const lab=t.voc?t.voc.id+' '+t.voc.quote.slice(0,22)+'…':t.title;
  return `<button type="button" data-open="${x}"><i>${esc(PAGES[t.page].name)}</i>${esc(lab)}</button>`;
}
function bodyOf(c){
  if(c.body) return c.body;
  let h='';
  if(c.quote) h+=`<blockquote>“${c.quote}”</blockquote><p class="src">${c.qsrc}</p>`;
  if(c.flow) h+='<table><tbody>'+c.flow.map(f=>`<tr><th>${f[0]}</th><td>${f[1]}</td></tr>`).join('')+'</tbody></table>';
  return h+(c.extra||'');
}
function openCard(id){
  if(EXT[id]){location.href=EXT[id][0];return;}
  const c=byId[id]; if(!c) return; cur=c;
  document.getElementById('dlg-h').className='dh '+c.color;
  document.getElementById('dlg-c').textContent=c.cat;
  document.getElementById('dlg-t').textContent=c.voc?c.voc.id+' · '+c.voc.speaker:c.title;
  document.getElementById('dlg-b').innerHTML=bodyOf(c);
  const ls=(c.links||[]).filter(x=>x!==id&&(byId[x]||EXT[x]));
  const L=document.getElementById('dlg-l');L.hidden=!ls.length;L.querySelector('div').innerHTML=ls.map(linkHTML).join('');
  const f=document.getElementById('dlg-f');
  f.innerHTML=c.page===PAGE?'<span></span>':`<span class="ref">이 카드는 「${PAGES[c.page].name}」 페이지에 있습니다</span><a href="${PAGES[c.page].file}#${c.id}">${PAGES[c.page].name} 페이지로 →</a>`;
  if(!dlg.open) dlg.showModal();
  dlg.scrollTop=0;
  history.replaceState(null,'','#'+id);
}
dlg.addEventListener('close',()=>{
  history.replaceState(null,'',location.pathname);
  const el=cur&&document.getElementById('card-'+cur.id);
  if(el){ if(el.hidden&&window.showAllVoc) window.showAllVoc();
    el.scrollIntoView({block:'center',inline:'center'}); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); el.focus({preventScroll:true});}
});
document.getElementById('dlg-x').onclick=()=>dlg.close();
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
document.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b){e.preventDefault();openCard(b.dataset.open);}});
document.addEventListener('keydown',e=>{const b=e.target.closest&&e.target.closest('svg [data-open]');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openCard(b.dataset.open);}});
window.addEventListener('load',()=>{const h=location.hash.slice(1);if(byId[h])openCard(h);});

/* 차트 말풍선 */
const tip=document.createElement('div');tip.className='tip';tip.setAttribute('role','tooltip');document.body.appendChild(tip);
function tipOn(e,html){tip.innerHTML=html;tip.classList.add('on');tipMove(e);}
function tipMove(e){const r=tip.getBoundingClientRect();let x=e.clientX+14,y=e.clientY+14;
  if(x+r.width>innerWidth-8)x=e.clientX-r.width-14; if(y+r.height>innerHeight-8)y=e.clientY-r.height-14; tip.style.left=x+'px';tip.style.top=y+'px';}
function tipOff(){tip.classList.remove('on');}
function bindTips(root){root.querySelectorAll('[data-tip]').forEach(el=>{
  el.addEventListener('mouseenter',e=>tipOn(e,el.dataset.tip));el.addEventListener('mousemove',tipMove);el.addEventListener('mouseleave',tipOff);
  el.addEventListener('focus',()=>{const r=el.getBoundingClientRect();tipOn({clientX:r.right,clientY:r.top},el.dataset.tip);});el.addEventListener('blur',tipOff);});}
const SVGNS='http://www.w3.org/2000/svg';
