-- Fiabilité (1er déc. 2026, plan validé par Jean : « Fiabilité 5,5 → 10 ») :
-- 1) ménage de nuit, pour que la base reste sous sa limite (500 Mo) ; rien ne touche aux sites des membres, aux modèles ni à dgfip_sci
-- 2) taille de la base lisible par la route r/limites (alerte avant d'atteindre la limite)

create or replace function public.bingoo_taille_base() returns bigint
language sql stable security definer set search_path to 'public' as $$ select pg_database_size(current_database()) $$;
revoke all on function public.bingoo_taille_base() from public, anon, authenticated;

create or replace function public.bingoo_menage() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare n_sites int; n_versions int; n_versions_trop int; n_candidats int; n_cron int; n_http int;
begin
  -- Sites de test des robots de plus de 3 jours (jamais les modèles de la bibliothèque), avec leurs versions
  with cibles as (select a.id from saas_apps a join workspaces w on w.id = a.workspace_id
    where w.name ilike 'robot%' and a.slug not like '%-modele' and a.maj < now() - interval '3 days'),
  v as (delete from saas_app_versions where app_id in (select id from cibles) returning 1),
  a as (delete from saas_apps where id in (select id from cibles) returning 1)
  select (select count(*) from a), (select count(*) from v) into n_sites, n_versions;
  -- Au plus 10 versions gardées par site ou SaaS (les retours en arrière se font sur les dernières)
  with d as (delete from saas_app_versions v using (select app_id, version, row_number() over (partition by app_id order by version desc) r from saas_app_versions) x
    where v.app_id = x.app_id and v.version = x.version and x.r > 10 returning 1)
  select count(*) into n_versions_trop from d;
  -- Domaines que la collecte n'a pas pu lire, depuis plus de 7 jours (ils seront retentés)
  with d as (delete from saas_candidats where statut = 'erreur' and at < now() - interval '7 days' returning 1) select count(*) into n_candidats from d;
  -- (Classements de notoriété : réduction à un relevé par semaine au-delà de 7 jours en attente de l'accord de Jean)
  -- Journaux techniques
  with d as (delete from cron.job_run_details where start_time < now() - interval '7 days' returning 1) select count(*) into n_cron from d;
  with d as (delete from net._http_response where created < now() - interval '1 day' returning 1) select count(*) into n_http from d;
  return jsonb_build_object('sites_de_test', n_sites, 'versions_de_test', n_versions, 'versions_en_trop', n_versions_trop,
    'domaines_en_erreur', n_candidats, 'journaux_cron', n_cron, 'reponses_http', n_http, 'taille_base', pg_size_pretty(pg_database_size(current_database())));
end $$;
revoke all on function public.bingoo_menage() from public, anon, authenticated;

select cron.unschedule('bingoo-menage') where exists (select 1 from cron.job where jobname = 'bingoo-menage');
select cron.schedule('bingoo-menage', '17 3 * * *', $$select public.bingoo_menage()$$);

-- Alerte avant les limites : toutes les heures (base de données, dépenses d'IA du jour)
select cron.unschedule('bingoo-limites') where exists (select 1 from cron.job where jobname = 'bingoo-limites');
select cron.schedule('bingoo-limites', '41 * * * *', $$select net.http_post(url:='https://fbsjbnnmzazylmquzryo.supabase.co/functions/v1/r/limites-base', headers:=jsonb_build_object('content-type','application/json','x-cron-key',(select value from public.app_secrets where name='cron_key')), body:='{}'::jsonb, timeout_milliseconds:=30000)$$);
