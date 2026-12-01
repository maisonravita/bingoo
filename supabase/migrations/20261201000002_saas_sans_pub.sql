-- Explorer (plan partie 5) : filtres pour débutants. Nouvelle raison « Clients trouvés sans pub payante » quand les canaux
-- d'acquisition déclarés (TrustMRR) n'ont aucune publicité payante (Google Ads, Meta Ads, X Ads…).
CREATE OR REPLACE FUNCTION public.saas_copiabilite_maj()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n int;
begin
  perform saas_succes_depuis_histoires();
  with b as (
    select s.id, s.pays, s.categorie, s.tags, s.prix_entree_eur p, s.sur_devis, coalesce(s.postes, 0) postes,
      (s.succes->>'montant')::numeric rev, s.succes->>'type' t, s.succes,
      nullif(replace(replace(s.succes->>'croissance_30j', '%', ''), ',', '.'), '')::numeric crois,
      coalesce((s.succes->>'fonde')::date, make_date(nullif(h.annee_creation, 0), 1, 1), (s.entreprise->>'creation')::date) fonde,
      (s.entreprise->'effectif'->>'max')::int eff,
      jsonb_array_length(coalesce(s.succes->'fondateurs', '[]')) nb_fond,
      (select max((x->>'valeur')::int) from jsonb_array_elements(coalesce(h.chiffres, '[]')) x where x->>'type' = 'salaries') sal,
      case when jsonb_typeof(s.trustmrr->'canaux') = 'array' then s.trustmrr->'canaux' end canaux
    from saas s left join saas_histoires h on h.saas_id = s.id and h.statut = 'ok'
    where s.statut = 'ok'
  ), sc as (
    select b.id, array_remove(array[
      case when rev between 60000 and 6000000 then 'Revenu prouvé et taille atteignable' when rev >= 12000 and rev < 60000 then 'Revenu prouvé, encore petit : marché accessible' when rev >= 1200 and rev < 12000 then 'En décollage (100 à 999 $ par mois)' when rev > 6000000 and rev <= 60000000 then 'Revenu prouvé, déjà gros' when rev > 60000000 then 'Géant : copie une niche, pas tout le produit' end,
      case when t = 'revenu_verifie' and rev >= 1200 then 'Revenu vérifié par Stripe' when t = 'revenu_verifie' and rev > 0 then 'Revenu encore très faible (moins de 100 $ par mois)' when t = 'revenu_verifie' then 'Pas encore de revenu' end,
      case when coalesce(eff, sal, 999) <= 19 or (t = 'revenu_verifie' and postes < 5) then 'Petite équipe' when postes >= 30 or coalesce(eff, sal, 0) >= 200 then 'Grosse équipe' end,
      case when sur_devis and p is null then 'Vente sur devis (cycle long)' when p between 5 and 150 then 'Prix simple, ' || p || ' €/mois' end,
      case when crois > 5 then 'En croissance (+' || round(crois) || ' % en 30 jours)' end,
      case when fonde > now() - interval '4 years' then 'Créé en ' || extract(year from fonde) || ' : marché récent' end,
      case when coalesce(pays, '') <> 'FR' and coalesce(array_length(tags, 1), 0) >= 2 and not exists (
        select 1 from saas f where f.statut = 'ok' and f.pays = 'FR' and f.categorie = b.categorie and f.id <> b.id
          and (select count(*) from unnest(f.tags) t1 where t1 = any(b.tags)) >= 2) then 'Pas d''équivalent français repéré' end,
      case when jsonb_array_length(coalesce(canaux, '[]')) > 0 and not exists (select 1 from jsonb_array_elements_text(canaux) c where c ~* '(\mads\M|paid|sponsor)') then 'Clients trouvés sans pub payante' end
    ], null) raisons,
    greatest(0, least(100,
        case when rev between 60000 and 6000000 then 35 when rev >= 12000 and rev < 60000 then 25 when rev >= 1200 and rev < 12000 then 12 when rev > 6000000 and rev <= 60000000 then 20 else 0 end
      + case when t = 'revenu_verifie' and rev >= 1200 then 5 when t = 'revenu_verifie' then -30 else 0 end
      + case when coalesce(eff, sal, 999) <= 19 or (t = 'revenu_verifie' and postes < 5) then 20 when postes >= 30 or coalesce(eff, sal, 0) >= 200 then -20 when postes >= 10 then -10 else 0 end
      + case when sur_devis and p is null then -10 when p between 5 and 150 then 10 else 0 end
      + case when crois > 5 then 10 else 0 end
      + case when fonde > now() - interval '4 years' then 10 else 0 end
      + case when coalesce(pays, '') <> 'FR' and coalesce(array_length(tags, 1), 0) >= 2 and not exists (
          select 1 from saas f where f.statut = 'ok' and f.pays = 'FR' and f.categorie = b.categorie and f.id <> b.id
            and (select count(*) from unnest(f.tags) t1 where t1 = any(b.tags)) >= 2) then 15 else 0 end
    )) score, rev
    from b
  )
  update saas s set copiable = case when sc.rev is null then null else sc.score end, copiable_raisons = sc.raisons from sc where sc.id = s.id;
  get diagnostics n = row_count;
  return n;
end $function$;
