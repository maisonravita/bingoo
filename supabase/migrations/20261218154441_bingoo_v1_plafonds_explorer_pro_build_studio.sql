-- V1 : les plafonds commerciaux sont centralisés. Studio est préparé mais
-- bingoo_v1_plan ne l'accorde pas tant que le paiement et les services ne sont pas raccordés.
create or replace function public.bingoo_v1_plafonds(p_formule text)
returns jsonb language sql immutable set search_path to 'pg_catalog' as $$
  select case p_formule
    when 'free' then jsonb_build_object('fiches',0,'rapports',0,'publicites',0,'publicites_par_saas',0,'projets',0,'hebergements',0,'ugc',0,'motion_autonome',0)
    when 'pro' then jsonb_build_object('fiches',50,'rapports',10,'publicites',30,'publicites_par_saas',5,'projets',2,'hebergements',0,'ugc',2,'motion_autonome',0)
    when 'build' then jsonb_build_object('fiches',200,'rapports',50,'publicites',150,'publicites_par_saas',null,'projets',4,'hebergements',1,'ugc',4,'motion_autonome',2)
    when 'studio' then jsonb_build_object('fiches',500,'rapports',100,'publicites',500,'publicites_par_saas',null,'projets',8,'hebergements',2,'ugc',12,'motion_autonome',8)
    else null end
$$;
revoke all on function public.bingoo_v1_plafonds(text) from public, anon, authenticated;
grant execute on function public.bingoo_v1_plafonds(text) to service_role;

CREATE OR REPLACE FUNCTION public.bingoo_v1_reserver(p_ws uuid, p_genre text, p_domaine text, p_item text DEFAULT ''::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  formule text;
  m date := date_trunc('month',now() at time zone 'UTC')::date;
  d text := regexp_replace(lower(btrim(coalesce(p_domaine,''))),'^www[.]','');
  item_id text := coalesce(btrim(p_item),'');
  g text;
  n integer;
  plafond integer;
  plafonds jsonb;
  par_saas integer;
  deja boolean;
begin
  if p_genre is null or p_genre not in ('fiche','rapport','publicite') or
     length(d)>120 or d !~ '^[a-z0-9.-]+[.][a-z]{2,}$' or
     (p_genre='publicite' and (item_id='' or length(item_id)>200)) or
     (p_genre<>'publicite' and item_id<>'') then
    raise exception 'Ressource invalide' using errcode='22023';
  end if;
  -- Sérialise les réservations concurrentes (y compris les changements d'offre).
  perform 1 from public.workspaces where id=p_ws for update;
  formule := public.bingoo_v1_plan(p_ws);
  if formule='legacy' then return true; end if;
  if coalesce(formule,'free') not in ('pro','build') then return false; end if;
  plafonds := public.bingoo_v1_plafonds(formule);
  par_saas := (plafonds->>'publicites_par_saas')::integer;
  -- Un rapport donne aussi accès à la fiche : vérifie les deux plafonds
  -- avant toute insertion. Un refus ne consomme aucun quota.
  foreach g in array (case when p_genre='rapport' then array['fiche','rapport'] else array[p_genre] end)
  loop
    plafond := (plafonds->>(case g when 'fiche' then 'fiches' when 'rapport' then 'rapports' else 'publicites' end))::integer;
    if plafond is null then return false; end if;
    select count(*) into n from public.bingoo_v1_usage u where u.workspace_id=p_ws and u.mois=m and u.genre=g;
      select exists(select 1 from public.bingoo_v1_usage u where u.workspace_id=p_ws and u.mois=m and u.genre=g and u.domaine=d and u.item=item_id) into deja;
      -- Après une descente Build→Pro, ne pas réexposer les ressources hors plafond.
      if n>plafond or (not deja and n>=plafond) then return false; end if;
      if g='publicite' and par_saas is not null then
        select count(*) into n from public.bingoo_v1_usage u where u.workspace_id=p_ws and u.mois=m and u.genre=g and u.domaine=d;
        if n>par_saas or (not deja and n>=par_saas) then return false; end if;
      end if;
  end loop;
  foreach g in array (case when p_genre='rapport' then array['fiche','rapport'] else array[p_genre] end)
  loop
    insert into public.bingoo_v1_usage(workspace_id,mois,genre,domaine,item)
      values(p_ws,m,g,d,item_id) on conflict do nothing;
  end loop;
  return true;
end $function$;

CREATE OR REPLACE FUNCTION public.bingoo_v1_dossier_limite()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare f text; plafond int;
begin
  perform 1 from public.workspaces where id=new.workspace_id for update;
  f := public.bingoo_v1_plan(new.workspace_id);
  if f='legacy' then return new; end if;
  if f not in ('pro','build') then raise exception 'Un abonnement Bingoo est requis pour créer un dossier.' using errcode='42501'; end if;
  plafond := (public.bingoo_v1_plafonds(f)->>'projets')::integer;
  -- Une requête INSERT rejouée avec le même identifiant (réponse réseau
  -- perdue) doit conserver le comportement de la clé primaire SQL.
  if exists(select 1 from public.dossiers_projet where id=new.id and workspace_id=new.workspace_id) then return new; end if;
  if (select count(*) from public.dossiers_projet where workspace_id=new.workspace_id)>=plafond then
    raise exception 'Ton offre permet % projets.',plafond using errcode='P0001';
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.bingoo_v1_droits(p_ws uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare f text; plafonds jsonb; m date := date_trunc('month',now() at time zone 'UTC')::date;
begin
  if not coalesce(public.is_member(p_ws),false) then raise exception 'Accès refusé' using errcode='42501'; end if;
  f := public.bingoo_v1_plan(p_ws);
  plafonds := public.bingoo_v1_plafonds(f);
  return jsonb_build_object('plan',f,'limites',plafonds - 'hebergements' - 'ugc' - 'motion_autonome',
    'plafonds_prevus',plafonds,
    'disponibilite',jsonb_build_object('ugc',false,'motion_autonome',false,'hebergements',false,'construction_ia',false),
    'utilisation',jsonb_build_object(
      'fiches',(select count(*) from public.bingoo_v1_usage where workspace_id=p_ws and mois=m and genre='fiche'),
      'rapports',(select count(*) from public.bingoo_v1_usage where workspace_id=p_ws and mois=m and genre='rapport'),
      'publicites',(select count(*) from public.bingoo_v1_usage where workspace_id=p_ws and mois=m and genre='publicite'),
      'projets',(select count(*) from public.dossiers_projet where workspace_id=p_ws)),
    'reset',(m+interval '1 month')::date);
end $function$;

CREATE OR REPLACE FUNCTION public.bingoo_v1_plan(p_ws uuid)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare w public.workspaces%rowtype;
begin
  select * into w from public.workspaces where id=p_ws;
  if not found then raise exception 'Espace introuvable' using errcode='42501'; end if;
  -- Studio n’est pas encore commercialisé. Ne jamais le confondre avec une ancienne offre.
  if w.plan='bingoo_studio' then return 'free'; end if;
  if w.bingoo_generation='legacy' and coalesce(w.plan,'') not in ('bingoo_pro','bingoo_build') then return 'legacy'; end if;
  if w.plan_status='active' and nullif(btrim(coalesce(w.stripe_subscription,'')),'') is not null
     and w.period_end::timestamptz>now() then
    if w.plan='bingoo_pro' then return 'pro'; end if;
    if w.plan='bingoo_build' then return 'build'; end if;
  end if;
  return 'free';
end $function$;

-- Les réservations sont déclenchées uniquement par les routes serveur existantes.
revoke all on function public.bingoo_v1_reserver(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.bingoo_v1_reserver(uuid,text,text,text) to service_role;
revoke all on function public.bingoo_v1_droits(uuid) from public, anon;
grant execute on function public.bingoo_v1_droits(uuid) to authenticated, service_role;
revoke all on function public.bingoo_v1_dossier_limite() from public, anon, authenticated;
