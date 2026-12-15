-- 안경원 매장 소개 글, 지금 들이는 안경(stock), 더 필요한 안경(want). 브랜드의 AI 안경원 매칭(apps/web/js/match.js)이 읽습니다.
-- Supabase 4sight 프로젝트의 SQL Editor에 전체를 붙여 넣고 한 번 실행합니다. 다시 실행해도 됩니다.
-- proposals_v1.sql을 먼저 실행해 둔 상태여야 합니다. shops 표는 로그인한 사람 모두가 읽으므로 연락처는 적지 않습니다.
alter table public.shops add column if not exists intro text not null default '' check (char_length(intro) <= 200);
alter table public.shops add column if not exists want jsonb not null default '{}' check (jsonb_typeof(want) = 'object' and char_length(want::text) <= 2000);
alter table public.shops add column if not exists stock jsonb not null default '{}' check (jsonb_typeof(stock) = 'object' and char_length(stock::text) <= 2000);
grant insert (intro, want, stock), update (intro, want, stock) on public.shops to authenticated;
