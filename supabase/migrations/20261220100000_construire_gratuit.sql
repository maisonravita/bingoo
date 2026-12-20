-- Construire gratuitement, payer pour mettre en ligne (V1).
-- Offre gratuite : 1 projet et 1 SaaS construit par l'IA du membre, visible par lui seul (aperçu) ; la page publique
-- du SaaS reste fermée (« verrouille ») tant que son créateur n'a pas d'abonnement Bingoo Pro ou Build.
create or replace function public.bingoo_v1_plafonds(p_formule text)
 returns jsonb language sql immutable set search_path to 'pg_catalog' as $function$
  select case p_formule
    when 'free' then jsonb_build_object('fiches',0,'rapports',0,'publicites',0,'publicites_par_saas',0,'projets',1,'hebergements',1,'ugc',0,'motion_autonome',0)
    when 'pro' then jsonb_build_object('fiches',50,'rapports',10,'publicites',30,'publicites_par_saas',5,'projets',2,'hebergements',1,'ugc',0,'motion_autonome',0)
    when 'build' then jsonb_build_object('fiches',200,'rapports',50,'publicites',150,'publicites_par_saas',null,'projets',4,'hebergements',3,'ugc',4,'motion_autonome',2)
    when 'studio' then jsonb_build_object('fiches',500,'rapports',100,'publicites',500,'publicites_par_saas',null,'projets',8,'hebergements',6,'ugc',12,'motion_autonome',8)
    else null end
$function$;

-- SaaS dont le créateur est en offre gratuite V1 : pas encore en ligne
create or replace function public.saas_app_verrouille(p_ws uuid)
 returns boolean language sql stable security definer set search_path to 'public' as $function$
  select coalesce((select public.bingoo_v1_plan(p_ws) = 'free' from public.workspaces where id = p_ws), false);
$function$;
revoke all on function public.saas_app_verrouille(uuid) from public, anon, authenticated;
grant execute on function public.saas_app_verrouille(uuid) to service_role;

CREATE OR REPLACE FUNCTION public.saas_app_public(p_slug text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object('slug', slug, 'version', version,
    'spec', coalesce(publie, spec) || jsonb_build_object('sans_badge', saas_marque_blanche(workspace_id) and coalesce((coalesce(publie, spec)->>'sans_badge')::boolean, false)),
    'domaine', case when domaine_statut = 'ok' and saas_marque_blanche(workspace_id) then domaine end,
    'suspendu', saas_proprio_suspendu(workspace_id),
    'verrouille', saas_app_verrouille(workspace_id),
    'paiement', jsonb_build_object('actif', coalesce((paiement->>'actif')::boolean, false), 'essai_jours', coalesce((paiement->>'essai_jours')::int, 14), 'modele', coalesce(paiement->>'modele', 'abonnement')),
    'ab', jsonb_build_object('actif', coalesce((ab->>'actif')::boolean, false), 'type', coalesce(ab->>'type', 'prix'), 'ecart', coalesce((ab->>'ecart')::int, 20), 'essai_b', (ab->>'essai_b')::int),
    'icone', icones->>'u192',
    'articles', coalesce((select jsonb_agg(jsonb_build_object('slug', x->>'slug', 'titre', x->>'titre', 'resume', x->>'resume', 'at', x->>'at', 'maj', x->>'maj', 'categorie', x->>'categorie')) from jsonb_array_elements(lancement->'articles') x), '[]'::jsonb),
    'validation', case when coalesce((validation->>'actif')::boolean, false) and jsonb_array_length(coalesce(spec->'ecrans', '[]'::jsonb)) = 0 then jsonb_build_object(
        'remise', coalesce((validation->>'remise')::int, 30), 'objectif', coalesce((validation->>'objectif')::int, 10),
        'inscrits', (select count(*) from saas_app_liste l where l.app_id = saas_apps.id),
        'precommandes', (select count(*) from saas_app_liste l where l.app_id = saas_apps.id and l.precommande)) end)
  from saas_apps where slug = p_slug and statut not in ('remplace', 'retire') and (jsonb_array_length(coalesce(spec->'ecrans', '[]'::jsonb)) > 0 or coalesce((validation->>'actif')::boolean, false));
$function$;

-- Seulement les créateurs qui n'ont jamais eu d'abonnement : un ancien abonné (impayé, résilié) garde le délai de 5 jours
-- de saas_proprio_suspendu.
create or replace function public.saas_app_verrouille(p_ws uuid)
 returns boolean language sql stable security definer set search_path to 'public' as $function$
  select coalesce((select public.bingoo_v1_plan(w.id) = 'free' and nullif(btrim(coalesce(w.stripe_subscription,'')),'') is null
    from public.workspaces w where w.id = p_ws), false);
$function$;
