-- Recherche dans les revenus vérifiés : préfixes des mots (3 lettres et plus), classés par pertinence puis par revenu.
create or replace function public.explorer_reussites_chercher_v2(q text, lim int default 8)
returns setof public.explorer_reussites_v2 language sql stable set search_path = '' as $$
  with t as (select to_tsquery('simple', coalesce(nullif(array_to_string(array(select w || ':*' from unnest(regexp_split_to_array(lower(regexp_replace(coalesce(q,''), '[^[:alnum:] ]', ' ', 'g')), '\s+')) w where length(w) > 2), ' | '), ''), 'zzzzzz')) tq)
  select r.* from public.explorer_reussites_v2 r, t
  where coalesce(q,'') = '' or r.recherche @@ t.tq
  order by case when coalesce(q,'') = '' then 0 else ts_rank_cd(r.recherche, t.tq) end desc, r.revenu_30j desc nulls last
  limit least(lim, 20);
$$;
revoke execute on function public.explorer_reussites_chercher_v2(text,int) from public, anon, authenticated;
grant execute on function public.explorer_reussites_chercher_v2(text,int) to service_role;
