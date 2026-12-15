# 가상 브랜드 소개 JSON 작성 지침 (시연용 가안)

대상: 가상 안경테 제조·도매 브랜드. 모든 이름·숫자·인증·거래처는 지어낸 것이며 실제 회사와 무관한 가안이다 (JSON에 따로 표시하지 않아도 됨).
말투: 한국어, 안경원(구매자)에게 말하는 제조사 소개문. 광고 문구만 늘어놓지 말고 구체적인 공정·숫자·사례·약점까지 적는다. 숫자(월 생산량, 검사 단계, 연혁 연도 등)는 브랜드 정보와 서로 어긋나지 않게 한다.
형식 기준 파일: D:/CJ_AX/team05_mockdb/apps/server/sql/mock/data/brands/haeon.json (키와 구조는 이 파일과 똑같이 맞춘다. 길이는 그 파일의 약 40%: story_long 700~900자, 나머지 절은 각각 200~450자 안팎, faq 3개, history 3~4개).
키: slug, motto, quote, story_short(300자 안팎), story_long, philosophy, strengths(문자열 5~6개, 각 25자 이내), history(리스트), factory(dict), process(리스트), materials_policy, quality(dict), design_team, signature_lineup, ideal_shop(dict), trade_terms(dict), faq(리스트 {q,a}), voice.
- haeon.json과 같은 하위 키·자료형을 쓴다 (factory/quality/ideal_shop/trade_terms는 dict, history/process는 리스트). 먼저 haeon.json을 읽고 구조를 그대로 따른다.
- voice (신규 브랜드만 필수): opening_lines 6개, craft_lines 6개, checkpoints 6개({title, body}), warranty_text, return_text, reorder_text, package_text, sample_text, care_extra. 제품 상세글에 끼워 쓰이는 문장이므로 특정 모델명·특정 소재 하나만 언급하지 말고 이 브랜드가 만드는 소재 범위 안에서 일반적으로 적는다. 숫자는 trade_terms와 일치.
- 기존 브랜드(brands_v1) 작업 대상은 voice를 생략해도 된다.
- 브랜드마다 문체와 강조점이 분명히 달라야 한다 (같은 문장 틀 반복 금지). 브랜드 정보에 없는 소재를 주력인 것처럼 쓰지 않는다.
- 금지: 실제 브랜드·인물·회사 이름, 의료적 효능 주장, 과장된 최상급, 영어 번역투. 특수문자(이모지)는 쓰지 않는다.
- 결과는 JSON 파일로 저장 (UTF-8, ensure_ascii 아님). 저장 후 python으로 json.load 해 보고, 키 누락이 없는지 확인한다. 한 브랜드에 파일 하나.
