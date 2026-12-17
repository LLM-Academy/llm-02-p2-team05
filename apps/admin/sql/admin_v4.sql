-- admin_v4: 점검 기준 트랙을 T1~T10에서 T1~T20으로 넓힘 (T11~T20 추가, 2026-12-17).
-- 한 번 실행하면 됩니다. 여러 번 실행해도 안전합니다. check_items 표 모양은 바꾸지 않고 검사 조건만 바꿉니다.
alter table public.check_items drop constraint if exists check_items_id_check;
alter table public.check_items add constraint check_items_id_check check (id ~ '^T([1-9]|1[0-9]|20)-[0-9]{2}$');
alter table public.check_items drop constraint if exists check_items_track_check;
alter table public.check_items add constraint check_items_track_check check (track ~ '^T([1-9]|1[0-9]|20)$');
