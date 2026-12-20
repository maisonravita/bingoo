-- 20 déc. 2026 (Jean) : plus de motion design dans les offres V1, on garde seulement les créateurs UGC.
create or replace function public.bingoo_v1_plafonds(p_formule text)
 returns jsonb language sql immutable set search_path to 'pg_catalog' as $function$
  select case p_formule
    when 'free' then jsonb_build_object('fiches',0,'rapports',0,'publicites',0,'publicites_par_saas',0,'projets',1,'hebergements',1,'ugc',0)
    when 'pro' then jsonb_build_object('fiches',50,'rapports',10,'publicites',30,'publicites_par_saas',5,'projets',2,'hebergements',1,'ugc',0)
    when 'build' then jsonb_build_object('fiches',200,'rapports',50,'publicites',150,'publicites_par_saas',null,'projets',4,'hebergements',3,'ugc',4)
    when 'studio' then jsonb_build_object('fiches',500,'rapports',100,'publicites',500,'publicites_par_saas',null,'projets',8,'hebergements',6,'ugc',12)
    else null end
$function$;

create or replace function public.bingoo_v1_droits(p_ws uuid)
 returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog', 'public' as $function$
declare f text; plafonds jsonb; m date := date_trunc('month',now() at time zone 'UTC')::date;
begin
  if not coalesce(public.is_member(p_ws),false) then raise exception 'Accès refusé' using errcode='42501'; end if;
  f := public.bingoo_v1_plan(p_ws);
  plafonds := public.bingoo_v1_plafonds(f);
  return jsonb_build_object('plan',f,'limites',plafonds - 'hebergements' - 'ugc',
    'plafonds_prevus',plafonds,
    'disponibilite',jsonb_build_object('ugc',true,'hebergements',false,'construction_ia',false),
    'utilisation',jsonb_build_object(
      'fiches',(select count(*) from public.bingoo_v1_usage where workspace_id=p_ws and mois=m and genre='fiche'),
      'rapports',(select count(*) from public.bingoo_v1_usage where workspace_id=p_ws and mois=m and genre='rapport'),
      'publicites',(select count(*) from public.bingoo_v1_usage where workspace_id=p_ws and mois=m and genre='publicite'),
      'projets',(select count(*) from public.dossiers_projet where workspace_id=p_ws)),
    'reset',(m+interval '1 month')::date);
end $function$;
