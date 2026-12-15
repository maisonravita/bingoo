-- Explorer v3 (appliquée le 13 déc. 2026) : miniatures et courbes 30 j (table saas / TrustMRR), revenus suspects exclus,
-- filtres (catégorie, pays, ancienneté, revenu), « Sélectionné pour toi » (mots du projet), et fiche d'une entreprise.
-- Captures voilées (saas.vignette_sombre, robot explorer-vignettes) : remplacées par l'image de partage si différente, sinon carte de remplacement.
alter table public.saas add column if not exists vignette_sombre boolean, add column if not exists vignette_lue_at timestamptz;
create or replace function public.explorer_accueil_v3(p jsonb default '{}'::jsonb) returns jsonb
language sql stable security definer set search_path = public as $$
  with prm as (
    select nullif(p->>'categorie','') cat, nullif(p->>'pays','') pays, nullif(p->>'anciennete','') anc,
           coalesce(nullif(p->>'revenu_min','')::numeric, 0) rmin, nullif(p->>'q','') q
  ), tq as (
    select to_tsquery('simple', coalesce(nullif(array_to_string(array(select w || ':*' from unnest(regexp_split_to_array(lower(regexp_replace(coalesce((select q from prm),''), '[^[:alnum:] ]', ' ', 'g')), '\s+')) w where length(w) > 3), ' | '), ''), 'zzzzzz')) t
  ), mots as (
    select distinct w from unnest(regexp_split_to_array(lower(regexp_replace(coalesce((select q from prm),''), '[^[:alnum:] ]', ' ', 'g')), '\s+')) w where length(w) > 3
  ), base as (
    select r.domaine, r.nom, r.categorie, r.pays, r.fait, r.pour_qui, r.revenu_30j, r.croissance_30j, explorer_croissance_num(r.croissance_30j) g,
           r.fonde, r.a_vendre, r.recherche,
           case when s.vignette_sombre then nullif(s.image, s.trustmrr->'captures'->0->>'url') else coalesce(s.trustmrr->'captures'->0->>'url', s.image) end vignette,
           (select jsonb_agg(round((e->>'v')::numeric) order by e->>'d') from jsonb_array_elements(case when jsonb_typeof(s.trustmrr->'jours')='array' then s.trustmrr->'jours' else '[]'::jsonb end) e) jours
    from explorer_reussites_v2 r left join saas s using (domaine), prm
    where r.revenu_30j > 0 and coalesce(s.revenu_suspect, false) = false
      and (prm.cat is null or r.categorie = prm.cat)
      and (prm.pays is null or r.pays = prm.pays)
      and r.revenu_30j >= prm.rmin
      and (prm.anc is null or (prm.anc = 'moins1' and r.fonde >= now() - interval '1 year') or (prm.anc = '1a3' and r.fonde < now() - interval '1 year' and r.fonde >= now() - interval '3 years') or (prm.anc = 'plus3' and r.fonde < now() - interval '3 years'))
      and concat_ws(' ', r.nom, r.domaine, r.fait, r.pour_qui, array_to_string(r.tags, ' ')) !~* '(onlyfans|nsfw|porn|xxx|adult|escort|erotic|érotique|sexe|\msex\M|casino|betting|paris sportifs|compagnon|companion|romantasy|girlfriend|soulmate)'
  )
  select jsonb_build_object(
    'lignes', coalesce((select jsonb_agg(to_jsonb(x) - 'recherche') from (
        select * from (select * from base where revenu_30j >= 500 and g between 10 and 500 order by g desc limit 60) a
        union select * from (select * from base order by revenu_30j desc limit 40) b
        union select * from (select * from base where a_vendre order by revenu_30j desc limit 30) c
        union select * from (select * from base where fonde >= now() - interval '12 months' and revenu_30j >= 1000 order by revenu_30j desc limit 30) d
      ) x), '[]'::jsonb),
    -- « Pour toi » : au moins 2 mots du projet en commun, entreprise active (pas de chute de 90 % ni de 30 jours à zéro)
    'pour_toi', coalesce((select jsonb_agg(to_jsonb(y) - 'recherche' - 'm') from (
        select * from (
          select b.*, (select count(*) from mots where b.recherche @@ to_tsquery('simple', mots.w || ':*')) m
          from base b, tq where (select q from prm) is not null and b.recherche @@ tq.t and b.revenu_30j >= 300 and coalesce(b.g, 0) > -90
            and exists (select 1 from jsonb_array_elements(coalesce(b.jours, '[1]'::jsonb)) v where (v #>> '{}')::numeric > 0)
        ) c where c.m >= least(2, (select count(*) from mots)) order by c.m desc, c.revenu_30j desc limit 12) y), '[]'::jsonb),
    'categories', coalesce((select jsonb_agg(to_jsonb(c) order by c.part_croissance desc) from (
        select categorie, count(*) n, count(*) filter (where g >= 10) en_croissance,
               round(100.0 * count(*) filter (where g >= 10) / count(*)) part_croissance, round(sum(revenu_30j)) revenu_total
        from base where categorie is not null and categorie <> 'Autre' and g is not null and revenu_30j >= 500
        group by categorie having count(*) >= 15) c), '[]'::jsonb),
    'filtres', jsonb_build_object(
        'categories', (select jsonb_agg(categorie order by n desc) from (select categorie, count(*) n from explorer_reussites_v2 where revenu_30j > 0 and categorie is not null and categorie <> 'Autre' group by 1 having count(*) >= 10) z),
        'pays', (select jsonb_agg(pays order by n desc) from (select pays, count(*) n from explorer_reussites_v2 where revenu_30j > 0 and pays is not null group by 1 having count(*) >= 20) z)),
    'verifie_le', (select max(verifie_at) from explorer_reussites_v2),
    'total', (select count(*) from base)
  ) $$;
revoke all on function public.explorer_accueil_v3(jsonb) from public, anon, authenticated;
grant execute on function public.explorer_accueil_v3(jsonb) to service_role;

create or replace function public.explorer_fiche_v2(d text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'domaine', r.domaine, 'nom', r.nom, 'categorie', r.categorie, 'pays', r.pays, 'fait', r.fait, 'pour_qui', r.pour_qui, 'probleme', r.probleme,
    'revenu_30j', r.revenu_30j, 'croissance_30j', r.croissance_30j, 'g', explorer_croissance_num(r.croissance_30j), 'prix', coalesce(s.prix_affiche, r.prix),
    'fonde', r.fonde, 'a_vendre', r.a_vendre, 'source', r.source, 'verifie_at', r.verifie_at,
    'vignette', case when s.vignette_sombre then nullif(s.image, s.trustmrr->'captures'->0->>'url') else coalesce(s.trustmrr->'captures'->0->>'url', s.image) end,
    'captures', coalesce((select jsonb_agg(x.v->>'url' order by x.n) from jsonb_array_elements(case when jsonb_typeof(s.trustmrr->'captures')='array' then s.trustmrr->'captures' else '[]'::jsonb end) with ordinality x(v, n) where not (n = 1 and coalesce(s.vignette_sombre, false))), '[]'::jsonb),
    'jours', (select jsonb_agg(jsonb_build_object('d', e->>'d', 'v', round((e->>'v')::numeric)) order by e->>'d') from jsonb_array_elements(case when jsonb_typeof(s.trustmrr->'jours')='array' then s.trustmrr->'jours' else '[]'::jsonb end) e),
    'revenus', s.trustmrr->'revenus', 'proposition', s.trustmrr->>'proposition', 'persona', coalesce(s.trustmrr->>'persona', s.cible), 'audience', s.trustmrr->>'audience',
    'canaux', s.trustmrr->'canaux', 'equipe', s.trustmrr->>'equipe', 'financement', s.trustmrr->>'financement', 'paiement', s.trustmrr->>'paiement',
    'abonnements', s.trustmrr->'abonnements', 'visiteurs_30j', s.trustmrr->'visiteurs_30j', 'description', coalesce(s.description, s.trustmrr->>'description'),
    'suspect', coalesce(s.revenu_suspect, false),
    'decortique', (select jsonb_build_object('statut', dc.statut, 'fait_at', dc.fait_at) from saas_decortique dc where dc.domaine = r.domaine)
  )
  from explorer_reussites_v2 r left join saas s using (domaine) where r.domaine = d $$;
revoke all on function public.explorer_fiche_v2(text) from public, anon, authenticated;
grant execute on function public.explorer_fiche_v2(text) to service_role;
