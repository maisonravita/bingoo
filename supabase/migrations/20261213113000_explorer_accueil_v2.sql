-- Accueil de l'Explorer : rubriques calculées sur les revenus vérifiés (appliquée le 13 déc. 2026)
create or replace function public.explorer_croissance_num(t text) returns numeric language sql immutable as $$
  select case when t ~ '^[+-]?[0-9]+(\.[0-9]+)?%$' then replace(t,'%','')::numeric end $$;

create or replace function public.explorer_accueil_v2(cat text default null) returns jsonb
language sql stable security definer set search_path = public as $$
  with base as (
    select domaine, nom, categorie, pays, fait, pour_qui, revenu_30j, croissance_30j, explorer_croissance_num(croissance_30j) g, prix, fonde, source, verifie_at, a_vendre
    from explorer_reussites_v2
    where revenu_30j > 0 and (cat is null or categorie = cat)
      and concat_ws(' ', nom, domaine, fait, pour_qui, array_to_string(tags, ' ')) !~* '(onlyfans|nsfw|porn|xxx|adult|escort|erotic|érotique|sexe|\msex\M|casino|betting|paris sportifs|compagnon|companion|romantasy|girlfriend|soulmate)'
  )
  select jsonb_build_object(
    'lignes', coalesce((select jsonb_agg(to_jsonb(x)) from (
        select * from (select * from base where revenu_30j >= 500 and g between 10 and 500 order by g desc limit 60) a
        union select * from (select * from base order by revenu_30j desc limit 40) b
        union select * from (select * from base where a_vendre order by revenu_30j desc limit 30) c
        union select * from (select * from base where fonde >= now() - interval '12 months' and revenu_30j >= 1000 order by revenu_30j desc limit 30) d
      ) x), '[]'::jsonb),
    'categories', coalesce((select jsonb_agg(to_jsonb(c) order by c.part_croissance desc) from (
        select categorie, count(*) n, count(*) filter (where g >= 10) en_croissance,
               round(100.0 * count(*) filter (where g >= 10) / count(*)) part_croissance, round(sum(revenu_30j)) revenu_total
        from base where categorie is not null and categorie <> 'Autre' and g is not null and revenu_30j >= 500
        group by categorie having count(*) >= 15) c), '[]'::jsonb),
    'verifie_le', (select max(verifie_at) from explorer_reussites_v2),
    'total', (select count(*) from base)
  ) $$;
revoke all on function public.explorer_accueil_v2(text) from public, anon, authenticated;
grant execute on function public.explorer_accueil_v2(text) to service_role;
