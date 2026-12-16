-- 사람 확인 기록: 승인·거절·고침을 agent_runs·agent_steps에 남기고, 그 확인을 기다리던 실행(waiting_owner)을 닫습니다.
-- agent_base_v1.sql을 실행한 뒤 이 파일 전체를 한 번 실행합니다. 다시 실행해도 됩니다. 표는 바꾸지 않고 함수 하나만 더합니다.
-- 설명: docs/agent/20261215_agent_master_v7.md 3절(사람 확인 지점), 9절(agent_steps.kind = human, human_action)
--
-- 서버가 사용자 토큰으로 부릅니다 (agent_base_v1.sql의 다른 쓰기 함수와 같은 방식). 값은 담지 않고 번호·건수 요약(300자 안쪽)만.
-- 한 번 부를 때: (1) done 실행 한 줄 + human 단계 한 줄을 만들고 (2) p_closes가 있으면 같은 사람의 waiting_owner 실행 중
-- waiting_for가 그 이름인 것을 done으로 닫습니다 (서버의 run_agent(waits=...)와 같은 이름: group_approve, mail_approve).

create or replace function public.agent_human_add(
  p_agent text, p_action text, p_graph text default null, p_subject jsonb default '{}'::jsonb,
  p_closes text default null, p_summary text default '', p_actor_role text default 'maker'
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  today_start timestamptz := (((now() at time zone 'Asia/Seoul')::date)::timestamp at time zone 'Asia/Seoul');
  rid uuid := gen_random_uuid();
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'login required' using errcode = '42501';
  end if;
  if p_action not in ('approve', 'reject', 'edit') then
    raise exception 'unknown action' using errcode = '22023';
  end if;
  if p_graph is not null and p_graph not in ('g1', 'g2', 'g3', 'g4') then
    raise exception 'unknown graph' using errcode = '22023';
  end if;
  if coalesce(p_actor_role, 'maker') not in ('shop', 'maker', 'system') then
    raise exception 'unknown role' using errcode = '22023';
  end if;
  if (select count(*) from public.agent_runs r where r.user_id = me and r.started_at >= today_start) >= 300 then
    raise exception 'too many runs today' using errcode = '54000';
  end if;
  insert into public.agent_runs (id, user_id, actor_role, agent, graph, subject, status)
  values (rid, me, coalesce(p_actor_role, 'maker'), left(p_agent, 40), p_graph,
          case when jsonb_typeof(coalesce(p_subject, '{}'::jsonb)) = 'object' and char_length(coalesce(p_subject, '{}'::jsonb)::text) <= 500
               then coalesce(p_subject, '{}'::jsonb) else '{}'::jsonb end,
          'done');
  insert into public.agent_steps (run_id, n, actor_role, kind, agent, tool, input_summary, output_summary, human_action, ok)
  values (rid, 0, coalesce(p_actor_role, 'maker'), 'human', left(p_agent, 40), null, '', left(coalesce(p_summary, ''), 300), p_action, true);
  if p_closes is not null then
    update public.agent_runs r set status = 'done', updated_at = now()
    where r.user_id = me and r.status = 'waiting_owner' and r.waiting_for = left(p_closes, 80);
  end if;
  return rid;
end $$;

revoke execute on function public.agent_human_add(text, text, text, jsonb, text, text, text) from public, anon;
grant execute on function public.agent_human_add(text, text, text, jsonb, text, text, text) to authenticated;

-- 확인 (브랜드 계정으로):
--   select public.agent_human_add('group', 'approve', 'g3', '{"kind":"group_set"}'::jsonb, 'group_approve', '그룹 새 판 적용');
