-- Onboarding corrigé : chercher dans toutes les lignes vérifiées, pas dans
-- l'échantillon des plus grosses entreprises de l'Explorer.
-- Objectif en EUR utilisé comme repère numérique (les recettes sont en USD).
create or replace function public.onboarding_saas_cibles_v2(p jsonb default '{}'::jsonb)
returns jsonb language sql stable security definer set search_path = public as $$
  with prm as (
    select nullif(p->>'categorie','') cat,
      greatest(500,least(1000000,coalesce(nullif(p->>'objectif','')::numeric,10000))) cible,
      coalesce(p->>'jeune','false')='true' jeune,
      coalesce(p->>'cartes','false')='true' cartes
  ), base as materialized (
    select lower(regexp_replace(r.domaine,'^www[.]','','i')) domaine,r.domaine domaine_brut,
      r.nom,r.categorie,r.pays,r.fait,r.pour_qui,r.revenu_30j,
      explorer_croissance_num(r.croissance_30j) g,r.fonde,r.verifie_at
    from public.explorer_reussites_v2 r
    left join public.saas s on s.domaine=r.domaine cross join prm
    where r.revenu_30j between prm.cible*0.5 and prm.cible*1.5
      and r.verifie_at is not null and r.verifie_at<=now()
      and nullif(btrim(r.nom),'') is not null
      and lower(regexp_replace(r.domaine,'^www[.]','','i')) ~ '^[a-z0-9.-]+[.][a-z]{2,}$'
      and length(r.domaine)<=120
      and coalesce(s.revenu_suspect,false)=false
      and (prm.cat is null or r.categorie=prm.cat)
      and (not prm.jeune or (
        r.fonde>=current_date-interval '1 year' and r.fonde<=current_date
        and explorer_croissance_num(r.croissance_30j)>0))
      and concat_ws(' ',r.nom,r.domaine,r.fait,r.pour_qui,array_to_string(r.tags,' ')) !~*
        '(onlyfans|nsfw|porn|xxx|adult|escort|erotic|érotique|sexe|\msex\M|casino|betting|paris sportifs|compagnon|companion|romantasy|girlfriend|soulmate|\m(semaglutid\w*|tirzepatid\w*|ozempic|wegovy|mounjaro|zepbound|viagra|cialis|sildenafil|tadalafil|finasterid\w*|modafinil|peptides?)\M|online pharmacy|pharmacie en ligne)'
  ), uniques as materialized (
    select distinct on (b.domaine) b.*,abs(b.revenu_30j-prm.cible) distance
    from base b cross join prm
    order by b.domaine,abs(b.revenu_30j-prm.cible),b.verifie_at desc,b.domaine_brut
  ), selection as (
    select u.*,
      case when s.vignette_sombre then nullif(s.image,s.trustmrr->'captures'->0->>'url')
        else coalesce(s.trustmrr->'captures'->0->>'url',s.image) end vignette
    from uniques u left join public.saas s on s.domaine=u.domaine_brut
    where (select cartes from prm)
    order by u.distance,u.domaine limit 8
  )
  select jsonb_build_object(
    'total',(select count(*) from uniques),
    'filtres',jsonb_build_object('categories',coalesce((select jsonb_agg(categorie order by n desc,categorie)
      from (select categorie,count(*) n from public.explorer_reussites_v2
        where revenu_30j>0 and verifie_at is not null and categorie is not null and categorie<>'Autre'
        group by categorie) categories),'[]'::jsonb)),
    'lignes',coalesce((select jsonb_agg(to_jsonb(sel)-'distance'-'domaine_brut' order by sel.distance,sel.domaine)
      from selection sel),'[]'::jsonb)
  )
$$;
revoke all on function public.onboarding_saas_cibles_v2(jsonb) from public,anon,authenticated;
grant execute on function public.onboarding_saas_cibles_v2(jsonb) to service_role;
-- Réparer uniquement une réservation V1 hors fourchette, à sa prochaine lecture.
-- Même durant un déploiement progressif, une ancienne réponse erronée ne
-- restera pas bloquée ; une réservation V2 (ou une V1 cohérente) est immuable.
create or replace function public.onboarding_saas_reservation_v2(ws uuid)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare resultat jsonb;
begin
  delete from public.onboarding_saas_previews p
  where p.workspace_id=ws and coalesce(p.snapshot->>'version','1')='1'
    and (case when p.snapshot->'filtres'->>'revenu_min' ~ '^[0-9]+([.][0-9]+)?$'
      then exists(select 1 from jsonb_array_elements(p.snapshot->'cartes') c
        where (c->>'revenu_30j')::numeric < (p.snapshot->'filtres'->>'revenu_min')::numeric*0.5
          or (c->>'revenu_30j')::numeric > (p.snapshot->'filtres'->>'revenu_min')::numeric*1.5)
      else true end);
  select snapshot into resultat from public.onboarding_saas_previews where workspace_id=ws;
  return resultat;
end
$$;
revoke all on function public.onboarding_saas_reservation_v2(uuid) from public,anon,authenticated;
grant execute on function public.onboarding_saas_reservation_v2(uuid) to service_role;
