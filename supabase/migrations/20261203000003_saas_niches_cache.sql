-- 3 déc. 2026 : niches et « endormis » prenaient ~6 s à l'ouverture de SaaS à succès (appliqué en production le même jour)
create index if not exists saas_ok_endormi on public.saas (endormi_score desc, rang_web) where statut = 'ok' and endormi_score >= 35;
create table if not exists public.saas_niches_cache (cat text not null default '', tag text not null, n bigint not null, primary key (cat, tag));
alter table public.saas_niches_cache enable row level security;
revoke all on public.saas_niches_cache from anon, authenticated;
create or replace function public.saas_niches_rafraichir() returns void language sql security definer set search_path = public as $$
  delete from saas_niches_cache;
  insert into saas_niches_cache (cat, tag, n)
  select '', t, count(*) from saas, unnest(tags) t
  where statut = 'ok' and not exists (select 1 from saas_tags_exclus x where x.tag = lower(t))
  group by t having count(*) >= 2 order by count(*) desc, t limit 30;
  insert into saas_niches_cache (cat, tag, n)
  select categorie, t, n from (
    select categorie, t, count(*) n, row_number() over (partition by categorie order by count(*) desc, t) r
    from saas, unnest(tags) t
    where statut = 'ok' and categorie is not null and not exists (select 1 from saas_tags_exclus x where x.tag = lower(t))
    group by categorie, t having count(*) >= 2) z where r <= 30;
$$;
revoke all on function public.saas_niches_rafraichir() from anon, authenticated;
select public.saas_niches_rafraichir();
create or replace function public.saas_niches(cat text default null)
 returns table(tag text, n bigint) language sql stable security definer set search_path to 'public' as $$
  select c.tag, c.n from saas_niches_cache c where c.cat = coalesce(saas_niches.cat, '') order by 2 desc, 1 limit 30
$$;
select cron.schedule('bingoo-niches-cache', '17 * * * *', 'select public.saas_niches_rafraichir()');
