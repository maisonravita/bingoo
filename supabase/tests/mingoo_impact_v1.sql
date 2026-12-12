begin;
create temp table saas_apps(id int,workspace_id uuid);
create temp table saas_app_liste(app_id int,session text,paye_at timestamptz,precommande boolean,montant numeric);
create temp table prospects(workspace_id uuid,created_at timestamptz,won_at timestamptz);
create temp table meetings(workspace_id uuid,status text,starts_at timestamptz);
create temp table quotes(workspace_id uuid,status text,signed_at timestamptz);
create function pg_temp.mingoo_impact_v1(space_id uuid, days_count integer)
returns jsonb language sql stable security invoker set search_path='' as $$
with periods as (
  select n,now()-make_interval(days=>days_count*(n+1)) as lo,
    now()-make_interval(days=>days_count*n) as hi
  from generate_series(0,1) n where days_count in (7,30,90)
), payments as (
  select l.session,min(l.paye_at) as paid,min(l.montant) as amount,
    count(l.montant)=count(*) and min(l.montant)=max(l.montant) and min(l.montant)>=0 as consistent
  from pg_temp.saas_app_liste l join pg_temp.saas_apps a on a.id=l.app_id
  where a.workspace_id=space_id and l.precommande is true and l.paye_at is not null
    and nullif(l.session,'') is not null
  group by l.session
)
select jsonb_agg(jsonb_build_object(
  'du',lo,'au_exclu',hi,
  'prospects_crees',(select count(*) from pg_temp.prospects where workspace_id=space_id and created_at>=lo and created_at<hi),
  'fiches_client_gagnees',(select count(*) from pg_temp.prospects where workspace_id=space_id and won_at>=lo and won_at<hi),
  'rdv_tenus',(select count(*) from pg_temp.meetings where workspace_id=space_id and status='tenu' and starts_at>=lo and starts_at<hi),
  'devis_signes',(select count(*) from pg_temp.quotes where workspace_id=space_id and status='signe' and signed_at>=lo and signed_at<hi),
  'precommandes_payees',(select count(*) from payments where paid>=lo and paid<hi),
  'brut_precommandes_eur',(select case when bool_and(consistent) then sum(amount) end from payments where paid>=lo and paid<hi)
) order by n) from periods;
$$;
revoke all on function pg_temp.mingoo_impact_v1(uuid,integer) from public,anon,authenticated;
grant execute on function pg_temp.mingoo_impact_v1(uuid,integer) to service_role;

do $test$
declare w uuid:=gen_random_uuid(); report jsonb;
begin
insert into saas_apps values (1,w),(2,gen_random_uuid());
insert into saas_app_liste values (1,'one',now()-interval '1 day',true,9),(1,'one',now()-interval '2 days',true,9),(1,'old',now()-interval '30 days',true,5),(2,'foreign',now()-interval '1 day',true,300),(1,'prior',now()-interval '31 days',true,4);
insert into meetings values(w,'annule',now()-interval '1 hour'),(w,'tenu',now()-interval '1 hour');
insert into quotes values(w,'signe',now()-interval '1 hour');
report:=pg_temp.mingoo_impact_v1(w,30);
if report#>>'{0,brut_precommandes_eur}' is distinct from '14' or report#>>'{1,brut_precommandes_eur}' is distinct from '4' or report#>>'{0,rdv_tenus}' is distinct from '1' or report#>>'{0,devis_signes}' is distinct from '1' then raise exception 'incorrect report'; end if;
insert into saas_app_liste values (1,'one',now()-interval '1 day',true,10);
if pg_temp.mingoo_impact_v1(w,30)#>>'{0,brut_precommandes_eur}' is not null then raise exception 'conflicting payment'; end if;
end $test$;
select 'ok' as impact;
rollback;