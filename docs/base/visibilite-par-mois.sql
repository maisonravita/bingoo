-- Visibilité stockée par mois (9 déc. 2026) — NON RETENUE : mesurée sur un vrai Postgres, 13,8 Mo → 16,6 Mo (relevés hebdomadaires : trop peu de valeurs par mois pour amortir la ligne). Gardée pour mémoire.
-- Aujourd'hui : une ligne par SaaS et par relevé hebdomadaire (≈ 26 000 lignes par lundi, ≈ 9 Mo par mois).
-- Demain : une ligne par SaaS et par mois. Aucune lecture n'existe dans le code (seul le relevé écrit) : la vue
-- saas_visibilite_jours redonne les relevés jour par jour pour toute lecture future.
-- Phase 1 (cette migration) : aucune suppression. Phase 2 (après vérification) : vider l'ancienne table.

create table public.saas_visibilite_mois (
  saas_id      uuid not null references public.saas(id) on delete cascade,
  mois         date not null check (mois = date_trunc('month', mois)::date),
  presents     boolean[] not null default array_fill(false, array[31]),
  visiteurs    numeric[] not null default array_fill(null::numeric, array[31]),
  autorite     numeric[] not null default array_fill(null::numeric, array[31]),
  pubs_actives integer[] not null default array_fill(null::integer, array[31]),
  rang_web     integer[] not null default array_fill(null::integer, array[31]),
  primary key (saas_id, mois)
);
alter table public.saas_visibilite_mois enable row level security;
revoke all on public.saas_visibilite_mois from anon, authenticated;

create or replace view public.saas_visibilite_jours with (security_invoker = true) as
  select m.saas_id, (m.mois + (k - 1))::date as jour, m.visiteurs[k] as visiteurs, m.autorite[k] as autorite,
    m.pubs_actives[k] as pubs_actives, m.rang_web[k] as rang_web
  from public.saas_visibilite_mois m cross join lateral generate_series(1, 31) k
  where m.presents[k];
revoke all on public.saas_visibilite_jours from anon, authenticated;

-- Même règle qu'avant (« on conflict do nothing ») : le premier relevé d'un jour est gardé
create or replace function public.saas_visibilite_ecrire(p_saas uuid, p_jour date, p_visiteurs numeric, p_autorite numeric, p_pubs integer, p_rang integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare j integer := extract(day from p_jour)::integer; m date := date_trunc('month', p_jour)::date; n integer;
begin
  insert into public.saas_visibilite_mois (saas_id, mois) values (p_saas, m) on conflict do nothing;
  update public.saas_visibilite_mois set presents[j] = true, visiteurs[j] = p_visiteurs, autorite[j] = p_autorite,
    pubs_actives[j] = p_pubs, rang_web[j] = p_rang
  where saas_id = p_saas and mois = m and not presents[j];
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke execute on function public.saas_visibilite_ecrire(uuid, date, numeric, numeric, integer, integer) from public, anon, authenticated;

create or replace function public.saas_visibilite_rediriger() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.saas_visibilite_ecrire(new.saas_id, new.jour, new.visiteurs, new.autorite, new.pubs_actives, new.rang_web);
  return null;
end $$;
create trigger saas_visibilite_rediriger before insert on public.saas_visibilite
  for each row execute function public.saas_visibilite_rediriger();

-- Le relevé du lundi écrit directement dans la nouvelle table (et compte toujours les relevés ajoutés)
create or replace function public.saas_visibilite_releve() returns integer
language sql security definer set search_path to 'public' as $function$
  select count(*) filter (where public.saas_visibilite_ecrire(id, current_date, nullif(trustmrr->>'visiteurs_30j', '')::numeric,
      nullif(trustmrr->>'domain_rating', '')::numeric, pubs_actives, rang_web))::int
  from saas where statut = 'ok' and (trustmrr ? 'visiteurs_30j' or trustmrr ? 'domain_rating' or pubs_actives is not null or rang_web is not null);
$function$;

-- Reprise de l'existant (une seule lecture)
insert into public.saas_visibilite_mois (saas_id, mois, presents, visiteurs, autorite, pubs_actives, rang_web)
select g.saas_id, g.m,
  array(select g.o ? k::text from generate_series(1, 31) k order by k),
  array(select (g.o -> k::text ->> 0)::numeric from generate_series(1, 31) k order by k),
  array(select (g.o -> k::text ->> 1)::numeric from generate_series(1, 31) k order by k),
  array(select (g.o -> k::text ->> 2)::integer from generate_series(1, 31) k order by k),
  array(select (g.o -> k::text ->> 3)::integer from generate_series(1, 31) k order by k)
from (select saas_id, date_trunc('month', jour)::date m,
        jsonb_object_agg(extract(day from jour)::integer, jsonb_build_array(visiteurs, autorite, pubs_actives, rang_web)) o
      from public.saas_visibilite group by 1, 2) g
on conflict (saas_id, mois) do nothing;

-- Contrôle : chaque relevé de l'ancienne table se retrouve à l'identique (doit rendre 0)
create or replace function public.saas_visibilite_ecarts() returns bigint
language sql security definer set search_path = '' as $$
  select count(*) from public.saas_visibilite o
  left join public.saas_visibilite_jours n on n.saas_id = o.saas_id and n.jour = o.jour
  where n.saas_id is null or n.visiteurs is distinct from o.visiteurs or n.autorite is distinct from o.autorite
    or n.pubs_actives is distinct from o.pubs_actives or n.rang_web is distinct from o.rang_web;
$$;
revoke execute on function public.saas_visibilite_ecarts() from public, anon, authenticated;

-- PHASE 2 (après saas_visibilite_ecarts() = 0 et copie externe vérifiée) : truncate public.saas_visibilite;
-- RETOUR EN ARRIÈRE : drop trigger saas_visibilite_rediriger on public.saas_visibilite;
--   insert into public.saas_visibilite select saas_id, jour, visiteurs, autorite, pubs_actives, rang_web
--     from public.saas_visibilite_jours on conflict do nothing;
--   remettre saas_visibilite_releve d'origine (supabase/migrations/20261112000054_visibilite.sql), puis
--   drop function saas_visibilite_ecarts(), saas_visibilite_rediriger(), saas_visibilite_ecrire(...);
--   drop view saas_visibilite_jours; drop table saas_visibilite_mois;
