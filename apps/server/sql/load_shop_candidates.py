"""안경원 조사 CSV를 Supabase shop_candidates에 넣습니다 (REST, 비밀 키 사용).

먼저 shop_candidates_v1.sql을 실행합니다. 저장소 맨 위에서:
  python apps/server/sql/load_shop_candidates.py --env apps/server/.env [--dry] [--skipped <csv>]
- 비밀 키(SUPABASE_SECRET_KEY)는 --env 파일에서 읽기만 하고 출력하지 않습니다.
- 다시 실행해도 됩니다: 관리번호(license_no)가 같으면 덮어씁니다.
- 직접 확인한 곳(hours가 채워진 줄)은 상호·주소·출처·카카오 별점·리뷰수를 바꾸지 않습니다.
- 도로명주소가 빈 곳은 넣지 않고 --skipped 파일에 적습니다. 매장 사진 주소도 넣지 않습니다 (만료·저작권).
"""
import argparse, csv, json, re, sys, urllib.error, urllib.parse, urllib.request

CSV = "docs/research/data/20261215_optical_shops_enriched_v1.csv"
SOURCE = "20261215_optical_shops_enriched_v1.csv (고객층·스타일·가격대는 [추정])"
AGES = {"중장년·시니어": ["middle", "senior"], "20·30대 여성(패션·트렌디)": ["young"],
        "유아·초등 자녀 동반 가족": ["kids"], "10대·20대 학생": ["kids", "young"]}
PRICE = {"저가(가성비형)": "low", "중저가": "low", "중가": "mid", "중고가": "high", "고가(프리미엄)": "high"}
KEEP = ("name", "region", "address", "source", "kakao_review_count", "kakao_rating")
METRO = ("서울", "부산", "대구", "인천", "대전", "울산", "세종")


def known(v):
    v = v.strip()
    return "" if v in ("미확인", "정보부족") else v


def num(v, kind):
    v = v.strip()
    return kind(v) if v else None


def region(sido, sigungu):
    parts = sigungu.split()
    if sido in METRO or len(parts) < 2:
        return sido
    city = parts[1]
    return f"{sido} {city[:-1] if city[-1] in '시군' and len(city) > 2 else city}"


def to_row(x):
    main, sub = known(x["주고객층"]), known(x["주고객층_2순위"])
    picked = AGES.get(main, []) + AGES.get(sub, [])
    return {
        "license_no": x["관리번호"].strip(), "name": x["상호"].strip(), "address": x["도로명주소"].strip(),
        "region": region(x["시도"], x["시군구"]), "sido": x["시도"], "sigungu": x["시군구"],
        "lat": num(x["위도"], float), "lng": num(x["경도"], float), "source": SOURCE,
        "ages": [a for a in ("young", "middle", "senior", "kids") if a in picked],
        "price": PRICE[known(x["가격대"])] if known(x["가격대"]) else "",
        "customer_main": main, "customer_sub": sub, "customer_basis": x["주고객층_근거"].strip() if main else "",
        "brand_styles": [s.strip() for s in known(x["브랜드_스타일"]).split(" + ") if s.strip()],
        # 메뉴의 가격·용량·행사 문구가 섞여 있어 숫자가 든 항목은 뺍니다 (브랜드 999.9는 남김). 원문은 brand_raw
        "brand_names": [s.strip() for s in x["대표브랜드"].split(",") if s.strip() and (s.strip() == "999.9" or not re.search(r"\d", s))],
        "brand_raw": x["대표브랜드"].strip(),
        "price_raw": known(x["가격대"]), "price_basis": x["가격대_근거"].strip(), "traits": x["매장특성_추정"].strip(),
        "confidence": x["판단신뢰도"], "data_source": x["데이터출처"],
        "kakao_match": x["카카오_매칭품질"], "kakao_place_id": x["카카오_장소ID"].strip(),
        # 별점 0은 평가가 없다는 뜻이라 빈 값으로 둡니다
        "kakao_rating": num(x["카카오_별점"], float) or None, "kakao_review_count": num(x["카카오_리뷰수"], int) or 0,
        "kakao_blog_count": num(x["카카오_블로그리뷰수"], int),
        "naver_match": x["네이버_매칭품질"], "naver_place_id": x["네이버_장소ID"].strip(),
        "naver_rating": num(x["네이버_평점"], float) or None, "naver_review_count": num(x["네이버_방문자리뷰수"], int),
        "naver_blog_count": num(x["네이버_블로그리뷰수"], int),
    }


def read_env(path):
    with open(path, encoding="utf-8") as f:
        pairs = [line.strip().split("=", 1) for line in f if "=" in line and not line.lstrip().startswith("#")]
    return {k.strip(): v.strip().strip("\"'") for k, v in pairs}


def call(env, method, path, body=None, prefer="return=minimal"):
    key = env["SUPABASE_SECRET_KEY"]
    req = urllib.request.Request(env["SUPABASE_URL"].rstrip("/") + "/rest/v1/shop_candidates" + path, method=method,
                                 data=None if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8"),
                                 headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json", "Prefer": prefer})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        sys.exit(f"{method} 실패 {e.code}: {e.read()[:400].decode('utf-8', 'replace')}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default=CSV); ap.add_argument("--env"); ap.add_argument("--skipped"); ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    with open(a.csv, encoding="utf-8-sig", newline="") as f:
        src = list(csv.DictReader(f))
    skipped = [x for x in src if not x["도로명주소"].strip()]
    rows = [to_row(x) for x in src if x["도로명주소"].strip()]
    print("CSV", len(src), "넣을 곳", len(rows), "주소 없어 뺀 곳", len(skipped))
    if a.skipped:
        with open(a.skipped, "w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f)
            w.writerow(["관리번호", "상호", "시도", "시군구", "뺀 이유"])
            w.writerows([x["관리번호"], x["상호"], x["시도"], x["시군구"], "도로명주소 없음"] for x in skipped)
    if a.dry:
        print(json.dumps(rows[4], ensure_ascii=False, indent=1))
        return
    env = read_env(a.env)
    checked = {r["license_no"] for r in json.loads(call(env, "GET", "?select=license_no&hours=neq.&license_no=not.is.null"))}
    for r in (r for r in rows if r["license_no"] in checked):
        call(env, "PATCH", "?license_no=eq." + urllib.parse.quote(r["license_no"]), {k: v for k, v in r.items() if k not in KEEP})
    new = [r for r in rows if r["license_no"] not in checked]
    for i in range(0, len(new), 500):
        call(env, "POST", "?on_conflict=license_no", new[i:i + 500], "resolution=merge-duplicates,return=minimal")
    print("직접 확인한 곳 보강", len(rows) - len(new), "새로 넣거나 덮어쓴 곳", len(new))


if __name__ == "__main__":
    main()
