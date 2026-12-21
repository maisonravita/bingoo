-- Bingoo Premium (29,99 €/mois) : une seule offre payante qui réunit Pro et Build (droits « build » : construction par Bingoo
-- ET connecteur pour sa propre IA). Les abonnements Pro et Build existants gardent leurs droits et leur facturation.
create or replace function public.bingoo_v1_plan(p_ws uuid)
 returns text
 language plpgsql
 stable security definer
 set search_path to 'pg_catalog', 'public'
as $function$
declare w public.workspaces%rowtype; choix text;
begin
  select * into w from public.workspaces where id=p_ws;
  if not found then raise exception 'Espace introuvable' using errcode='42501'; end if;
  if w.plan='bingoo_studio' then return 'free'; end if;
  if w.bingoo_generation='legacy' and coalesce(w.plan,'') not in ('bingoo_pro','bingoo_build','bingoo_premium') then return 'legacy'; end if;
  if w.plan_status='active' and nullif(btrim(coalesce(w.stripe_subscription,'')),'') is not null
     and w.period_end::timestamptz>now() then
    if w.plan='bingoo_pro' then return 'pro'; end if;
    if w.plan in ('bingoo_build','bingoo_premium') then return 'build'; end if;
  end if;
  if public.bingoo_v1_apercu_actif() then
    choix := w.profile->'onboarding_v1'->>'selectedPlan';
    if choix='bingoo_pro' then return 'pro'; end if;
    if choix in ('bingoo_build','bingoo_studio','bingoo_premium') then return 'build'; end if;
  end if;
  return 'free';
end $function$;

-- Constructions complètes par mois (coût IA réel ≈ 1,65 € chacune) : 3 pour Premium / Build
create or replace function public.bingoo_v1_plafonds(p_formule text)
 returns jsonb
 language sql
 immutable
 set search_path to 'pg_catalog'
as $function$
  select case p_formule
    when 'free' then jsonb_build_object('fiches',0,'rapports',0,'publicites',0,'publicites_par_saas',0,'projets',1,'hebergements',1,'ugc',0,'constructions',0)
    when 'pro' then jsonb_build_object('fiches',50,'rapports',10,'publicites',30,'publicites_par_saas',5,'projets',2,'hebergements',1,'ugc',0,'constructions',0)
    when 'build' then jsonb_build_object('fiches',200,'rapports',50,'publicites',150,'publicites_par_saas',null,'projets',4,'hebergements',3,'ugc',4,'constructions',3)
    when 'studio' then jsonb_build_object('fiches',500,'rapports',100,'publicites',500,'publicites_par_saas',null,'projets',8,'hebergements',6,'ugc',12,'constructions',6)
    else null end
$function$;
