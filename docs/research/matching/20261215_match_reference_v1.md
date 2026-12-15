# 안경원 매칭 레퍼런스 v1

- 작성일: 2026-12-15
- 질문: 판매 데이터가 없을 때 브랜드와 안경원을 어떻게 매칭하나. 연락 기록이 쌓이면 무엇을 하나.
- 확인 수준: **원문 확인** = 해당 쪽을 열어 읽음. **검색 요약** = 검색 결과의 요약만 봄, 원문은 못 읽음.

## 1. 논문과 사례

| 자료 | 핵심 | 확인 |
| --- | --- | --- |
| Palomares 외, "Reciprocal Recommender Systems: Analysis of State-of-Art Literature, Challenges and Opportunities…", Information Fusion 69, 2021 ([arXiv v1](https://arxiv.org/pdf/2007.16120v1)) | 양쪽이 모두 좋아야 하는 추천(데이팅, 채용 등)을 정리한 논문. 대표 방식 RECON은 상대의 속성에 대한 선호를 각 방향으로 계산하고 **조화평균**으로 합침. 희소한 데이터와 콜드스타트를 이 분야의 과제로 꼽음 | 원문 확인 (해당 대목) |
| Kula, "Metadata Embeddings for User and Item Cold-start Recommendations" (LightFM), 2015 ([arXiv](https://arxiv.org/abs/1507.08439)) | 사용자와 상품을 **속성의 조합**으로 표현. 초록은 콜드스타트·희소 데이터에서 협업 필터링과 내용 기반보다 낫고, 기록이 충분하면 행렬 분해와 최소한 같다고 함 | 원문 확인 (초록) |
| Eksombatchai 외, "Pixie" (Pinterest), 2017 ([arXiv](https://arxiv.org/abs/1711.07601)) | 객체를 그래프로 잇고 **랜덤 워크**로 추천. 초록의 수치: 그래프 30억 노드·170억 간선, 기존 대비 참여 최대 50% 증가 | 원문 확인 (초록) |
| Hu, Koren, Volinsky, "Collaborative Filtering for Implicit Feedback Datasets", ICDM 2008 ([서지](https://dblp1.uni-trier.de/rec/bibtex/conf/icdm/HuKV08)) | 별점이 없을 때 구매·조회 같은 **행동 기록**을 신뢰도가 다른 선호 신호로 다룸 | 검색 요약 |
| Faire(도매 마켓) 기술 블로그 ([임베딩](https://craft.faire.com/how-we-use-engagement-based-embeddings-to-improve-search-and-recommendation-on-faire-912277de4e6d), [그래프 신경망](https://craft.faire.com/graph-neural-networks-at-faire-386024e5a6d9)) | 소매점의 **과거 행동**으로 소매점·상품을 학습하고, 브랜드 사이 유사도를 씀. 우리와 가장 가까운 업종 | 검색 요약 (원문 접속 403) |
| Grbovic, Cheng, "Real-time Personalization using Embeddings for Search Ranking at Airbnb", KDD 2018 ([DOI](https://doi.org/10.1145/3219819.3219885)) | 양면 시장에서 클릭·예약 기록을 학습하고, 상대(호스트)의 거절 가능성도 순위에 반영 | 검색 요약 |

## 2. 국내 안경 도매

- [안경원라이프 2026-10-20 기사](https://www.opticallife.co.kr/news/articleView.html?idxno=2277): "안경도매몰"이 2026년 10월 첫째 주 기준 회원 3,330명 이상, 상품 약 5,600개라고 보도. 기사에서 안경원별 구매 데이터나 추천 기능 언급은 확인하지 못함. (원문 확인)
- 판매 데이터로 안경 브랜드와 안경원을 매칭하는 국내 서비스는 이번 검색에서 찾지 못함. 없다는 뜻은 아님 `[확인 필요]`.

## 3. 우리에게 주는 뜻

아래는 위 자료를 보고 낸 **제안**이며, 우리 데이터로 검증한 것이 아닙니다.

| 시점 | 할 일 | 근거 |
| --- | --- | --- |
| 지금 (판매 기록 없음) | 안경과 안경원을 **속성**으로 잇기. 안경원에게 "지금 파는 안경"을 받기 | LightFM, RECON |
| 지금 | 제안 읽음, 샘플 문의, 답장을 강도가 다른 신호로 남기기 (이미 저장됨) | Hu 외 |
| 구조 | 양방향 점수를 조화평균으로 합치기, 그래프 랜덤 워크 (지금 구현) | RECON, Pixie |
| 기록이 쌓인 뒤 | 문의·주문을 맞히도록 학습 (LightFM 같은 혼합 모델) | LightFM, Faire |

- Pinterest·Faire·Airbnb는 기록이 매우 많은 서비스입니다. 같은 성능을 기대할 근거는 없습니다.
- RECON은 데이팅 연구입니다. B2B 안경 거래에서 통하는지는 확인되지 않았습니다.
