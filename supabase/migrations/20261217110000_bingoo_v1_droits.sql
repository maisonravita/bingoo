-- Lot 2A : droits V1, distincts des abonnements historiques.
-- Aucun tarif Stripe ni crédit de construction activé dans cette migration.
begin;
alter table public.workspaces add column if not exists bingoo_generation text;
-- Lot 1 fusionné le 16/12 à 22:26 UTC. Un espace déjà sous contrat
-- historique garde celui-ci ; le marqueur de brouillon seul n'est pas un droit.
update public.workspaces
set bingoo_generation = case
  when plan in ('bingoo_pro','bingoo_build') then 'v1'
  when coalesce(plan,'essai')='essai' and
    (created_at >= '2026-12-16 22:26:35+00'::timestamptz or profile->'onboarding_v1'->>'version'='1')
    then 'v1'
  else 'legacy' end
where bingoo_generation is null;
alter table public.workspaces alter column bingoo_generation set default 'v1';
alter table public.workspaces alter column bingoo_generation set not null;
revoke insert (bingoo_generation), update (bingoo_generation) on public.workspaces from public,anon,authenticated;
-- Défense supplémentaire si un rôle a reçu un GRANT UPDATE global.
create or replace function public.bingoo_generation_proteger()
returns trigger language plpgsql set search_path=pg_catalog,public as $$
begin
  if current_user in ('authenticated','anon') then
    if tg_op='INSERT' and new.bingoo_generation is distinct from 'v1' then
      raise exception 'Régime réservé au serveur' using errcode='42501';
    elsif tg_op='UPDATE' and new.bingoo_generation is distinct from old.bingoo_generation then
      raise exception 'Régime réservé au serveur' using errcode='42501';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists bingoo_generation_proteger on public.workspaces;
create trigger bingoo_generation_proteger before insert or update on public.workspaces
for each row execute function public.bingoo_generation_proteger();

-- Le statut est relu à chaque accès, jamais déduit du choix enregistré dans profile.
-- active + contrat Stripe + fin de période future : les essais, impayés ou
-- contrats d'une ancienne formule ne déverrouillent pas les droits V1.
create or replace function public.bingoo_v1_plan(p_ws uuid)
returns text language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare w public.workspaces%rowtype;
begin
  select * into w from public.workspaces where id=p_ws;
  if not found then raise exception 'Espace introuvable' using errcode='42501'; end if;
  if w.bingoo_generation='legacy' and coalesce(w.plan,'') not in ('bingoo_pro','bingoo_build') then return 'legacy'; end if;
  if w.plan_status='active' and nullif(btrim(coalesce(w.stripe_subscription,'')),'') is not null
     and w.period_end::timestamptz>now() then
    if w.plan='bingoo_pro' then return 'pro'; end if;
    if w.plan='bingoo_build' then return 'build'; end if;
  end if;
  return 'free';
end $$;
revoke all on function public.bingoo_v1_plan(uuid) from public,anon,authenticated;
grant execute on function public.bingoo_v1_plan(uuid) to service_role;

-- Un compteur unique par espace, mois UTC, ressource et identifiant.
-- Le journal n'est pas modifiable/lisible par les clients.
create table if not exists public.bingoo_v1_usage (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  mois date not null, genre text not null check(genre in ('fiche','rapport','publicite')),
  domaine text not null, item text not null default '',
  created_at timestamptz not null default now(),
  primary key (workspace_id,mois,genre,domaine,item)
);
alter table public.bingoo_v1_usage enable row level security;
revoke all on public.bingoo_v1_usage from public,anon,authenticated;
-- Le service appelle le RPC, qui vérifie lui-même les droits.
revoke all on public.bingoo_v1_usage from service_role;

create or replace function public.bingoo_v1_reserver(p_ws uuid,p_genre text,p_domaine text,p_item text default '')
returns boolean language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare
  formule text;
  m date := date_trunc('month',now() at time zone 'UTC')::date;
  d text := regexp_replace(lower(btrim(coalesce(p_domaine,''))),'^www[.]','');
  item_id text := coalesce(btrim(p_item),'');
  g text;
  n integer;
  plafond integer;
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
  if formule='free' then return false; end if;
  -- Un rapport donne aussi accès à la fiche : vérifie les deux plafonds
  -- avant toute insertion. Un refus ne consomme aucun quota.
  foreach g in array (case when p_genre='rapport' then array['fiche','rapport'] else array[p_genre] end)
  loop
    plafond := case g when 'fiche' then 50 when 'rapport' then 10 else 30 end;
    if formule='pro' then
      select count(*) into n from public.bingoo_v1_usage u where u.workspace_id=p_ws and u.mois=m and u.genre=g;
      select exists(select 1 from public.bingoo_v1_usage u where u.workspace_id=p_ws and u.mois=m and u.genre=g and u.domaine=d and u.item=item_id) into deja;
      -- Après une descente Build→Pro, ne pas réexposer les ressources hors plafond.
      if n>plafond or (not deja and n>=plafond) then return false; end if;
      if g='publicite' then
        select count(*) into n from public.bingoo_v1_usage u where u.workspace_id=p_ws and u.mois=m and u.genre=g and u.domaine=d;
        if n>5 or (not deja and n>=5) then return false; end if;
      end if;
    end if;
  end loop;
  foreach g in array (case when p_genre='rapport' then array['fiche','rapport'] else array[p_genre] end)
  loop
    insert into public.bingoo_v1_usage(workspace_id,mois,genre,domaine,item)
      values(p_ws,m,g,d,item_id) on conflict do nothing;
  end loop;
  return true;
end $$;
revoke all on function public.bingoo_v1_reserver(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.bingoo_v1_reserver(uuid,text,text,text) to service_role;

-- Le client ne peut consulter que ses droits ; le brouillon reste modifiable.
create or replace function public.bingoo_v1_droits(p_ws uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare f text; m date := date_trunc('month',now() at time zone 'UTC')::date;
begin
  if not coalesce(public.is_member(p_ws),false) then raise exception 'Accès refusé' using errcode='42501'; end if;
  f := public.bingoo_v1_plan(p_ws);
  return jsonb_build_object('plan',f,'limites',case f
    when 'pro' then jsonb_build_object('fiches',50,'rapports',10,'publicites',30,'publicites_par_saas',5,'projets',3)
    when 'build' then jsonb_build_object('fiches',null,'rapports',null,'publicites',null,'publicites_par_saas',null,'projets',10)
    when 'free' then jsonb_build_object('fiches',0,'rapports',0,'publicites',0,'publicites_par_saas',0,'projets',0)
    else null end,
    'utilisation',jsonb_build_object(
      'fiches',(select count(*) from public.bingoo_v1_usage where workspace_id=p_ws and mois=m and genre='fiche'),
      'rapports',(select count(*) from public.bingoo_v1_usage where workspace_id=p_ws and mois=m and genre='rapport'),
      'publicites',(select count(*) from public.bingoo_v1_usage where workspace_id=p_ws and mois=m and genre='publicite'),
      'projets',(select count(*) from public.dossiers_projet where workspace_id=p_ws)),
    'reset',(m+interval '1 month')::date);
end $$;
revoke all on function public.bingoo_v1_droits(uuid) from public,anon,authenticated;
grant execute on function public.bingoo_v1_droits(uuid) to authenticated;

-- Les dossiers sont insérables directement depuis PostgREST : verrou en base.
-- Dossiers existants conservés, pas de suppression lors d'un impayé/downgrade.
create or replace function public.bingoo_v1_dossier_limite()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare f text; plafond int;
begin
  perform 1 from public.workspaces where id=new.workspace_id for update;
  f := public.bingoo_v1_plan(new.workspace_id);
  if f='legacy' then return new; end if;
  if f='free' then raise exception 'Un abonnement Bingoo est requis pour créer un dossier.' using errcode='42501'; end if;
  plafond := case f when 'pro' then 3 else 10 end;
  -- Une requête INSERT rejouée avec le même identifiant (réponse réseau
  -- perdue) doit conserver le comportement de la clé primaire SQL.
  if exists(select 1 from public.dossiers_projet where id=new.id and workspace_id=new.workspace_id) then return new; end if;
  if (select count(*) from public.dossiers_projet where workspace_id=new.workspace_id)>=plafond then
    raise exception 'Ton offre permet % projets.',plafond using errcode='P0001';
  end if;
  return new;
end $$;
drop trigger if exists bingoo_v1_dossier_limite on public.dossiers_projet;
create trigger bingoo_v1_dossier_limite before insert on public.dossiers_projet
for each row execute function public.bingoo_v1_dossier_limite();

-- L'ancien RPC permettait de faire défiler les fiches vérifiées sans le
-- paywall V1. Conserve sa logique historique, mais filtre l'espace en amont.
do $$
begin
  if to_regprocedure('public.explorer_catalogue_v7_historique(uuid,jsonb)') is null then
    alter function public.explorer_catalogue_v7(uuid,jsonb) rename to explorer_catalogue_v7_historique;
  end if;
end $$;
revoke all on function public.explorer_catalogue_v7_historique(uuid,jsonb) from public,anon,authenticated,service_role;
create or replace function public.explorer_catalogue_v7(ws uuid,p jsonb)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
begin
  if not coalesce(public.is_member(ws),false) then raise exception 'Accès refusé' using errcode='42501'; end if;
  if public.bingoo_v1_plan(ws)='free' then raise exception 'Catalogue réservé aux abonnements Bingoo.' using errcode='42501'; end if;
  return public.explorer_catalogue_v7_historique(ws,p);
end $$;
revoke all on function public.explorer_catalogue_v7(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.explorer_catalogue_v7(uuid,jsonb) to authenticated,service_role;

-- Les RPC historiques de fiche et de publicité ont été créées en production
-- avant leur transcription dans le dépôt. Conserver leur signature/retour
-- exacts (JSON ou SETOF), ainsi que les droits d'exécution des rôles existants.
-- Les nouveaux espaces utilisent exclusivement les chemins V1 à quotas.
do $$
declare r record; ancien text; args text; body text; nom text; a boolean; b boolean; c boolean;
begin
  foreach nom in array array['saas_fiche','saas_pubs_de','saas_pubs_niche','saas_notoriete_de','saas_emails_de','saas_emails_niche','saas_reussites','saas_idees']
  loop
    for r in select p.oid,p.proname,p.pronargs,p.proretset,p.prosecdef,
      pg_get_function_identity_arguments(p.oid) identite, pg_get_function_arguments(p.oid) declaration,
      pg_get_function_result(p.oid) resultat
      from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public' and p.proname=nom and p.proargtypes[0]='uuid'::regtype and p.prokind='f'
    loop
      ancien := r.proname || '_avant_bingoo_v1';
      -- Pas de nouvelle couche après une relance.
      if to_regprocedure(format('public.%I(%s)',ancien,oidvectortypes((select proargtypes from pg_proc where oid=r.oid)))) is not null then continue; end if;
      -- Ne pas transformer une fonction SECURITY INVOKER en accès privilégié.
      if not r.prosecdef then raise exception 'RPC historique % : sécurité à vérifier avant migration',r.proname; end if;
      a:=has_function_privilege('anon',r.oid,'execute');
      b:=has_function_privilege('authenticated',r.oid,'execute');
      c:=has_function_privilege('service_role',r.oid,'execute');
      select string_agg('$'||i,',' order by i) into args from generate_series(1,r.pronargs) i;
      execute format('alter function public.%I(%s) rename to %I',r.proname,r.identite,ancien);
      execute format('revoke all on function public.%I(%s) from public,anon,authenticated,service_role',ancien,r.identite);
      body:=format('begin if public.bingoo_v1_plan($1) <> ''legacy'' then raise exception ''Accès V1 : utilise le catalogue Bingoo avec ton abonnement.'' using errcode=''42501''; end if; %s public.%I(%s); end',
        case when r.proretset then 'return query select * from' else 'return' end,ancien,args);
      execute format('create function public.%I(%s) returns %s language plpgsql security definer set search_path=pg_catalog,public as %L',r.proname,r.declaration,r.resultat,body);
      execute format('revoke all on function public.%I(%s) from public,anon,authenticated,service_role',r.proname,r.identite);
      if a then execute format('grant execute on function public.%I(%s) to anon',r.proname,r.identite); end if;
      if b then execute format('grant execute on function public.%I(%s) to authenticated',r.proname,r.identite); end if;
      if c then execute format('grant execute on function public.%I(%s) to service_role',r.proname,r.identite); end if;
    end loop;
  end loop;
end $$;

-- Lecture des créations Meta réelles, par SaaS. Le serveur fixe les identifiants
-- et ne rend que les créations dont la réservation a réussi.
create or replace function public.bingoo_v1_publicites(p_ws uuid,p_domaine text,p_offset integer default 0)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public as $$
declare f text; d text := regexp_replace(lower(btrim(coalesce(p_domaine,''))),'^www[.]',''); r record; pubs jsonb := '[]'::jsonb;
begin
  if not coalesce(public.is_member(p_ws),false) then raise exception 'Accès refusé' using errcode='42501'; end if;
  if d !~ '^[a-z0-9.-]+[.][a-z]{2,}$' or length(d)>120 or p_offset is null or p_offset<0 or p_offset>100000 then
    raise exception 'Adresse ou page invalide' using errcode='22023';
  end if;
  perform 1 from public.workspaces where id=p_ws for update;
  f := public.bingoo_v1_plan(p_ws);
  if f not in ('pro','build') then raise exception 'Publicités réservées aux abonnements Bingoo.' using errcode='42501'; end if;
  for r in select a.ext_id,a.page_name,a.body,a.titre,a.snapshot_url,a.plateformes,a.started,a.stopped,a.reach,a.langues,a.last_seen,
      d domaine,s.nom,s.categorie
    from public.saas_pubs a join public.saas s on s.id=a.saas_id
    where regexp_replace(lower(s.domaine),'^www[.]','')=d and s.statut='ok' and a.ext_id is not null
    order by a.started desc nulls last,a.ext_id
    offset p_offset limit 30
  loop
    if public.bingoo_v1_reserver(p_ws,'publicite',d,r.ext_id) then pubs := pubs || jsonb_build_array(to_jsonb(r)); end if;
  end loop;
  return jsonb_build_object('pubs',pubs);
end $$;
revoke all on function public.bingoo_v1_publicites(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.bingoo_v1_publicites(uuid,text,integer) to authenticated;
commit;
