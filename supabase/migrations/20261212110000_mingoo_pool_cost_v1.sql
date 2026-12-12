create function public.mingoo_pool_cost_v1(pool_key text, since_at timestamptz)
returns numeric language sql stable security invoker set search_path = '' as $$
  select case when pool_key in ('apps','verify','explorer','free','previews') and since_at is not null
    then coalesce(sum(cost_eur),0) end
  from public.ai_usage
  where at>=since_at and case pool_key
    when 'apps' then workspace_id is null and feature like 'app/%'
    when 'verify' then workspace_id is null and feature='explorer/verif'
    when 'explorer' then workspace_id is null and feature like 'explorer/%' and feature<>'explorer/verif'
    when 'free' then workspace_id is null and feature not like 'explorer/%'
    when 'previews' then feature='explorer/idee-apercu'
    else false end;
$$;
revoke all on function public.mingoo_pool_cost_v1(text,timestamptz) from public,anon,authenticated;
grant execute on function public.mingoo_pool_cost_v1(text,timestamptz) to service_role;
