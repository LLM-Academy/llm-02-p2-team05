-- 가입하지 않은 실제 안경원 후보(shop_candidates)에 조사 자료 칸을 더하고, 읽기를 브랜드 회원으로 좁힙니다.
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- 먼저 실행해 둘 것: shops_guard_v1.sql (has_role 함수).
-- 값 넣기: 이 파일을 실행한 뒤 load_shop_candidates.py
-- 자료: docs/research/data/20261215_optical_shops_enriched_v1.csv, 설명은 같은 폴더의 20261215_optical_shops_enrichment_report_v1.md
-- 주의: 고객층·브랜드 스타일·가격대(ages, price 포함)는 리뷰·소개 글에서 뽑은 [추정] 값입니다. confidence와 함께 씁니다.

-- 1. 칸 더하기
alter table public.shop_candidates
  add column if not exists license_no text,
  add column if not exists sido text not null default '',
  add column if not exists sigungu text not null default '',
  add column if not exists lat double precision check (lat between 33 and 39),
  add column if not exists lng double precision check (lng between 124 and 132),
  add column if not exists customer_main text not null default '',
  add column if not exists customer_sub text not null default '',
  add column if not exists customer_basis text not null default '',
  add column if not exists brand_styles text[] not null default '{}',
  add column if not exists brand_names text[] not null default '{}',
  add column if not exists brand_raw text not null default '',
  add column if not exists price_raw text not null default '',
  add column if not exists price_basis text not null default '',
  add column if not exists traits text not null default '',
  add column if not exists confidence text not null default '' check (confidence in ('', '상', '중', '하')),
  add column if not exists data_source text not null default '',
  add column if not exists kakao_match text not null default '',
  add column if not exists kakao_place_id text not null default '',
  add column if not exists kakao_blog_count integer check (kakao_blog_count >= 0),
  add column if not exists naver_match text not null default '',
  add column if not exists naver_place_id text not null default '',
  add column if not exists naver_rating numeric check (naver_rating between 0 and 5),
  add column if not exists naver_review_count integer check (naver_review_count >= 0),
  add column if not exists naver_blog_count integer check (naver_blog_count >= 0);

comment on table public.shop_candidates is '가입하지 않은 실제 안경원 후보. 로그인 계정이 있는 안경원은 shops. 고객층·스타일·가격대는 [추정] 값.';
comment on column public.shop_candidates.license_no is '인허가 관리번호. 같은 안경원을 두 번 넣지 않게 하는 기준';
comment on column public.shop_candidates.ages is '[추정] customer_main·customer_sub를 나이대 코드(young middle senior kids)로 바꾼 값';
comment on column public.shop_candidates.price is '[추정] price_raw를 low mid high로 바꾼 값. 저가·중저가 low, 중가 mid, 중고가·고가 high';
comment on column public.shop_candidates.customer_main is '[추정] 주고객층 1순위 원문. 빈 값은 미확인';
comment on column public.shop_candidates.brand_styles is '[추정] 입점 브랜드 구성으로 본 스타일 원문. 빈 값은 정보부족';
comment on column public.shop_candidates.brand_names is '온라인 글·메뉴에서 찾은 브랜드 이름. 숫자가 든 항목(가격·용량 문구)은 뺐지만 브랜드가 아닌 말이 남아 있을 수 있음. 원문은 brand_raw';
comment on column public.shop_candidates.price_raw is '[추정] 가격대 원문. 빈 값은 정보부족';
comment on column public.shop_candidates.confidence is '추정값의 신뢰도 상·중·하';

-- 2. 먼저 있던 5곳(2026-12-14 직접 확인)에 관리번호 붙이기
update public.shop_candidates c set license_no = v.no
from (values
  ('구름안경원 괴정점', 'PHMB220263660023082200002'),
  ('다비치안경 경주중앙로점', 'PHMB220165050041082200001'),
  ('렌즈뷰 으뜸안경 남포점', 'PHMB220263250021082200002'),
  ('무실안경', 'PHMB220264191050082200004'),
  ('으뜸플러스안경 서울개포점', 'PHMB220263220033082200008')
) as v(name, no)
where c.name = v.name and c.license_no is null;

create unique index if not exists shop_candidates_license_no_key on public.shop_candidates (license_no);
create index if not exists shop_candidates_area_idx on public.shop_candidates (sido, sigungu);

-- 3. 읽기: 로그인한 모두 → 브랜드 회원만. 쓰기는 비밀 키로만 합니다.
alter table public.shop_candidates enable row level security;
drop policy if exists "shop_candidates: read" on public.shop_candidates;
create policy "shop_candidates: read" on public.shop_candidates for select to authenticated
  using ((select public.has_role('maker')));
