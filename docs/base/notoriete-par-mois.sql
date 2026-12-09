-- Notoriété de l'Explorer stockée par mois (proposition du 9 déc. 2026, NON APPLIQUÉE) — sans perte de donnée.
-- Aujourd'hui : une ligne par SaaS et par jour (≈ 30 000 lignes par jour, ≈ 95 Mo par mois). Demain : une ligne par SaaS et
-- par mois, avec les rangs du mois dans un tableau (≈ 7,5 Mo par mois). Mesuré sur un vrai Postgres avec le même volume :
-- 94 Mo → 15 Mo pour les 30 jours actuels.
-- Phase 1 (cette migration) : aucune suppression. La nouvelle table est remplie, les lectures passent par elle, les nouveaux
-- relevés y vont directement (le collecteur n'a pas besoin de changer : un déclencheur les redirige). L'ancienne table
-- reste intacte pour la vérification. Phase 2 (après accord) : vider l'ancienne table.

create table public.saas_notoriete_mois (
  saas_id      uuid not null,
  mois         date not null check (mois = date_trunc('month', mois)::date),
  rangs        integer[] not null default array_fill(null::integer, array[31]),
  sous_reseaux integer[] not null default array_fill(null::integer, array[31]),
  primary key (saas_id, mois)
);
alter table public.saas_notoriete_mois enable row level security;
revoke all on public.saas_notoriete_mois from anon, authenticated;

-- Les relevés jour par jour, comme avant (lecture seulement) : pour les fonctions et toute requête future
create or replace view public.saas_notoriete_jours with (security_invoker = true) as
  select m.saas_id, (m.mois + (k - 1))::date as jour, m.rangs[k] as rang, m.sous_reseaux[k] as sous_reseaux
  from public.saas_notoriete_mois m cross join lateral generate_series(1, 31) k
  where m.rangs[k] is not null and extract(month from m.mois + (k - 1)) = extract(month from m.mois);
revoke all on public.saas_notoriete_jours from anon, authenticated;

-- Écrire un relevé (même règle qu'avant : le dernier relevé du jour remplace le précédent)
create or replace function public.saas_notoriete_ecrire(p_saas uuid, p_jour date, p_rang integer, p_sous integer) returns void
language plpgsql security definer set search_path = '' as $$
declare j integer := extract(day from p_jour)::integer; m date := date_trunc('month', p_jour)::date;
begin
  insert into public.saas_notoriete_mois (saas_id, mois) values (p_saas, m) on conflict do nothing;
  update public.saas_notoriete_mois set rangs[j] = p_rang, sous_reseaux[j] = p_sous where saas_id = p_saas and mois = m;
end $$;
revoke execute on function public.saas_notoriete_ecrire(uuid, date, integer, integer) from public, anon, authenticated;

-- Le collecteur actuel continue d'écrire « insert into saas_notoriete … » : le relevé part dans la nouvelle table et
-- l'ancienne ne grossit plus
create or replace function public.saas_notoriete_rediriger() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.saas_notoriete_ecrire(new.saas_id, new.jour, new.rang, new.sous_reseaux);
  return null;
end $$;
create trigger saas_notoriete_rediriger before insert on public.saas_notoriete
  for each row execute function public.saas_notoriete_rediriger();

-- Reprise de l'existant (sans rien supprimer)
insert into public.saas_notoriete_mois (saas_id, mois, rangs, sous_reseaux)
select s.saas_id, s.m,
  array(select n.rang from generate_series(0, 30) k left join public.saas_notoriete n on n.saas_id = s.saas_id and n.jour = s.m + k and extract(month from s.m + k) = extract(month from s.m) order by k),
  array(select n.sous_reseaux from generate_series(0, 30) k left join public.saas_notoriete n on n.saas_id = s.saas_id and n.jour = s.m + k and extract(month from s.m + k) = extract(month from s.m) order by k)
from (select distinct saas_id, date_trunc('month', jour)::date m from public.saas_notoriete) s
on conflict (saas_id, mois) do nothing;

-- Les deux lectures existantes, à l'identique, sur la nouvelle table
create or replace function public.saas_notoriete_de(ws uuid, d text) returns json
language plpgsql security definer set search_path to 'public' as $function$
begin
  if not public.is_member(ws) then raise exception 'Accès refusé' using errcode = '42501'; end if;
  if not public.saas_acces() then return '[]'; end if;
  return coalesce((select json_agg(x order by x.jour) from (select n.jour, n.rang, n.sous_reseaux from public.saas_notoriete_jours n join public.saas s on s.id = n.saas_id where s.domaine = lower(d) and n.jour > current_date - 365) x), '[]');
end $function$;

create or replace function public.saas_notoriete_maj() returns integer
language plpgsql security definer set search_path to 'public' as $function$
declare n int;
begin
  update public.saas s set rang_web = d.rang, rang_web_avant = a.rang
  from (select distinct on (saas_id) saas_id, rang, jour from public.saas_notoriete_jours order by saas_id, jour desc) d
  left join lateral (select rang from public.saas_notoriete_jours o where o.saas_id = d.saas_id and o.jour <= d.jour - 25 order by o.jour desc limit 1) a on true
  where s.id = d.saas_id;
  get diagnostics n = row_count;
  update public.saas s set rang_web = null where rang_web is not null
    and not exists (select 1 from public.saas_notoriete_jours o where o.saas_id = s.id and o.jour >= current_date - 3);
  return n;
end $function$;

-- Contrôle : chaque relevé de l'ancienne table se retrouve à l'identique dans la nouvelle (doit rendre 0)
create or replace function public.saas_notoriete_ecarts() returns bigint
language sql security definer set search_path = '' as $$
  select count(*) from public.saas_notoriete o
  left join public.saas_notoriete_jours n on n.saas_id = o.saas_id and n.jour = o.jour
  where n.rang is distinct from o.rang or n.sous_reseaux is distinct from o.sous_reseaux;
$$;
revoke execute on function public.saas_notoriete_ecarts() from public, anon, authenticated;

-- PHASE 2 (seulement après accord, une fois saas_notoriete_ecarts() = 0) :
--   truncate public.saas_notoriete;            -- libère ≈ 99 Mo ; le déclencheur garde la table vide
-- RETOUR EN ARRIÈRE de la phase 1 (les relevés arrivés entre-temps sont d'abord recopiés dans l'ancienne table) :
--   drop trigger saas_notoriete_rediriger on public.saas_notoriete; drop function public.saas_notoriete_rediriger();
--   insert into public.saas_notoriete (saas_id, jour, rang, sous_reseaux) select saas_id, jour, rang, sous_reseaux
--     from public.saas_notoriete_jours on conflict (saas_id, jour) do nothing;
--   (remettre les deux fonctions de lecture d'origine : supabase/migrations/20261110000013_explorer_notoriete.sql)
--   drop function public.saas_notoriete_ecarts(); drop function public.saas_notoriete_ecrire(uuid, date, integer, integer);
--   drop view public.saas_notoriete_jours; drop table public.saas_notoriete_mois;
