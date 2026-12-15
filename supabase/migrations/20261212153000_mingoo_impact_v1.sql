create function public.mingoo_impact_v1(space_id uuid, days_count integer)
returns jsonb language sql stable security invoker set search_path='' as $$
with periods as (
  select n,now()-make_interval(days=>days_count*(n+1)) as lo,
    now()-make_interval(days=>days_count*n) as hi
  from generate_series(0,1) n where days_count in (7,30,90)
), payments as (
  select l.session,min(l.paye_at) as paid,min(l.montant) as amount,
    count(l.montant)=count(*) and min(l.montant)=max(l.montant) and min(l.montant)>=0 as consistent
  from public.saas_app_liste l join public.saas_apps a on a.id=l.app_id
  where a.workspace_id=space_id and l.precommande is true and l.paye_at is not null
    and nullif(l.session,'') is not null
  group by l.session
)
select jsonb_agg(jsonb_build_object(
  'du',lo,'au_exclu',hi,
  'prospects_crees',(select count(*) from public.prospects where workspace_id=space_id and created_at>=lo and created_at<hi),
  'fiches_client_gagnees',(select count(*) from public.prospects where workspace_id=space_id and won_at>=lo and won_at<hi),
  'rdv_tenus',(select count(*) from public.meetings where workspace_id=space_id and status='tenu' and starts_at>=lo and starts_at<hi),
  'devis_signes',(select count(*) from public.quotes where workspace_id=space_id and status='signe' and signed_at>=lo and signed_at<hi),
  'precommandes_payees',(select count(*) from payments where paid>=lo and paid<hi),
  'brut_precommandes_eur',(select case when bool_and(consistent) then sum(amount) end from payments where paid>=lo and paid<hi)
) order by n) from periods;
$$;
revoke all on function public.mingoo_impact_v1(uuid,integer) from public,anon,authenticated;
grant execute on function public.mingoo_impact_v1(uuid,integer) to service_role;
