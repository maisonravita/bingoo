-- « Pubs qui marchent » (Bingoo Pro/Build) : les publicités Meta des SaaS aux revenus vérifiés, les plus durables d'abord.
-- La durée de diffusion est le seul indice public de rentabilité (Meta ne publie ni budget ni résultats des pubs commerciales).
-- Chaque publicité montrée compte dans le quota « publicités » de l'offre (bingoo_v1_reserver), une fois par mois.
create or replace function public.bingoo_v1_pubs_marche(p_ws uuid, p_categorie text default null, p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog','public' as $function$
declare f text; r record; pubs jsonb := '[]'::jsonb; cat text := nullif(left(btrim(coalesce(p_categorie,'')),80),''); total integer;
begin
  if not coalesce(public.is_member(p_ws),false) then raise exception 'Accès refusé' using errcode='42501'; end if;
  if p_offset is null or p_offset<0 or p_offset>100000 then raise exception 'Page invalide' using errcode='22023'; end if;
  f := public.bingoo_v1_plan(p_ws);
  if f not in ('pro','build') then raise exception 'Publicités réservées aux abonnements Bingoo.' using errcode='42501'; end if;
  select count(*) into total from public.saas_pubs a join public.saas s on s.id=a.saas_id
    join public.explorer_reussites_v2 v on v.domaine=s.domaine
    where s.statut='ok' and a.ext_id is not null and a.started is not null and (cat is null or v.categorie=cat);
  perform 1 from public.workspaces where id=p_ws for update;
  for r in select a.ext_id,a.page_name,a.body,a.titre,a.snapshot_url,a.plateformes,a.started,a.stopped,a.reach,
      regexp_replace(lower(s.domaine),'^www[.]','') domaine, coalesce(v.nom,s.nom) nom, v.categorie, v.revenu_30j,
      (coalesce(a.stopped,current_date)-a.started) jours, (a.stopped is null) active
    from public.saas_pubs a join public.saas s on s.id=a.saas_id
    join public.explorer_reussites_v2 v on v.domaine=s.domaine
    where s.statut='ok' and a.ext_id is not null and a.started is not null and (cat is null or v.categorie=cat)
    order by (coalesce(a.stopped,current_date)-a.started) desc, (a.stopped is null) desc, a.ext_id
    offset p_offset limit 12
  loop
    if public.bingoo_v1_reserver(p_ws,'publicite',r.domaine,r.ext_id) then pubs := pubs || jsonb_build_array(to_jsonb(r)); end if;
  end loop;
  return jsonb_build_object('pubs',pubs,'total',total);
end $function$;
revoke all on function public.bingoo_v1_pubs_marche(uuid,text,integer) from public, anon;
grant execute on function public.bingoo_v1_pubs_marche(uuid,text,integer) to authenticated;
