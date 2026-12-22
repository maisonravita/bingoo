-- Les chiffres et fiches TrustMRR recopiés dans public.saas partent dans une archive fermée (aucun accès public), réversible.
create table public.saas_trustmrr_archive (saas_id uuid primary key, succes jsonb, trustmrr jsonb, image text, at timestamptz not null default now());
alter table public.saas_trustmrr_archive enable row level security;
revoke all on public.saas_trustmrr_archive from anon, authenticated;
insert into public.saas_trustmrr_archive (saas_id, succes, trustmrr, image)
  select id, case when succes->>'source' ~* 'trustmrr' then succes end, trustmrr, case when image ~* 'trustmrr' then image end
  from public.saas where trustmrr is not null or succes->>'source' ~* 'trustmrr' or image ~* 'trustmrr';
update public.saas s set trustmrr = null, succes = case when s.succes->>'source' ~* 'trustmrr' then null else s.succes end, image = case when s.image ~* 'trustmrr' then null else s.image end
  from public.saas_trustmrr_archive a where a.saas_id = s.id;
revoke all on public.saas_trustmrr from anon, authenticated;
select cron.unschedule(jobname) from cron.job where jobname in ('bingoo-explorer-trustmrr','bingoo-explorer-trustmrr-plan','bingoo-explorer-trustmrr-relecture','bingoo-explorer-trustmrr-erreurs');
delete from public.accueil_cache; delete from public.saas_decouvrir_cache; delete from public.saas_niches_cache;
