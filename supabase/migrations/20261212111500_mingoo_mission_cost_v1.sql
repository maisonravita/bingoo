alter table public.ai_usage add column mission_id uuid;
create function public.mingoo_mission_cost_v1(space_id uuid, mission_key uuid)
returns table(model_name text, calls bigint, recorded_eur numeric)
language sql stable security invoker set search_path='' as $$
  select u.model::text,count(*),sum(u.cost_eur)::numeric
  from public.ai_usage u where u.workspace_id=space_id and u.mission_id=mission_key
  group by u.model order by 3 desc;
$$;
revoke all on function public.mingoo_mission_cost_v1(uuid,uuid) from public,anon,authenticated;
grant execute on function public.mingoo_mission_cost_v1(uuid,uuid) to service_role;
