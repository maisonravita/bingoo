-- Append delivery receipts without replacing the connection list with an old snapshot.
create function public.mingoo_receipts_v1(project_id uuid, receipts jsonb)
returns void language sql security invoker set search_path = '' as $$
  update public.saas_apps as app
  set connexions = jsonb_set(app.connexions,'{journal}',(
    select coalesce(jsonb_agg(item order by pos),'[]'::jsonb)
    from jsonb_array_elements(receipts || coalesce(app.connexions->'journal','[]'::jsonb))
      with ordinality as records(item,pos)
    where pos <= 12
  ))
  where app.id = project_id and jsonb_typeof(app.connexions)='object'
    and jsonb_typeof(receipts)='array';
$$;
revoke all on function public.mingoo_receipts_v1(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mingoo_receipts_v1(uuid,jsonb) to service_role;
