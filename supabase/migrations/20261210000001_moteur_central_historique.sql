-- Moteur central de l'atelier : historique des opérations (version finale proposée, 9 déc. 2026) — appliquée en production le 10 déc. 2026 (accord de Jean).
-- Testée sur une base isolée (scripts/migration-historique.test.mjs) : application, fonctionnement, retour en arrière.
--
-- Ce qui change :
--   1. un index unique (id, workspace_id) sur saas_apps (aucune donnée modifiée ; il permet de garantir que l'espace d'une
--      opération est bien celui de son projet) ;
--   2. la table saas_app_operations (l'historique lisible, ménagé au-delà de 500 opérations par site) ;
--   3. la table saas_app_operation_cles (les clés anti-rejeu, JAMAIS ménagées : une vieille commande ne peut pas être rejouée) ;
--   4. la fonction atelier_enregistrer : la modification du site ET son enregistrement dans l'historique, dans UNE transaction.
-- Rien d'autre n'est modifié : ni le contenu des sites, ni saas_app_versions, ni les déclencheurs existants.

begin;

-- 1. L'espace d'une opération est forcément celui de son projet (clé étrangère composée)
create unique index if not exists saas_apps_id_workspace on public.saas_apps (id, workspace_id);

-- 2. L'historique
create table public.saas_app_operations (
  id             bigint generated always as identity primary key,
  app_id         uuid not null,
  workspace_id   uuid not null,
  version_avant  integer not null,
  version_apres  integer not null check (version_apres = version_avant + 1),
  auteur         text not null check (auteur in ('client', 'mingoo', 'systeme')),
  user_id        uuid references auth.users(id) on delete set null,
  resume         text not null check (char_length(resume) between 1 and 300),
  ops            jsonb not null,
  cibles         text[] not null default '{}' check (cardinality(cibles) <= 200),
  avant          jsonb not null default '{}'::jsonb,
  apres          jsonb not null default '{}'::jsonb,
  annule         bigint references public.saas_app_operations(id) on delete set null,
  at             timestamptz not null default now(),
  foreign key (app_id, workspace_id) references public.saas_apps (id, workspace_id) on delete cascade on update cascade,
  constraint saas_app_operations_taille check (pg_column_size(ops) + pg_column_size(avant) + pg_column_size(apres) < 400000),
  -- Dernier filet : aucune clé secrète ne peut entrer dans l'historique (le serveur les retire déjà avant d'écrire)
  constraint saas_app_operations_sans_secret check (
    (ops::text || avant::text || apres::text) !~* '(sk_(live|test)_[0-9a-z]|rk_(live|test)_[0-9a-z]|whsec_[0-9a-z]|service_role|-----begin [a-z ]*private key)')
);
create index saas_app_operations_app on public.saas_app_operations (app_id, id desc);

-- 3. Les clés anti-rejeu : une par geste (créée par le navigateur), conservées tant que le site existe
create table public.saas_app_operation_cles (
  app_id        uuid not null references public.saas_apps(id) on delete cascade,
  cle           text not null check (cle ~ '^[A-Za-z0-9_-]{8,80}$'),
  operation_id  bigint,          -- l'opération créée (elle peut avoir été ménagée depuis : la clé, elle, reste)
  version_apres integer not null,
  at            timestamptz not null default now(),
  primary key (app_id, cle)
);

-- Sécurité : lecture de l'historique par les membres de l'espace ; aucune écriture depuis le navigateur ; les clés ne sont
-- lisibles par personne côté navigateur
alter table public.saas_app_operations enable row level security;
alter table public.saas_app_operation_cles enable row level security;
create policy saas_app_operations_lecture on public.saas_app_operations for select to authenticated using (public.is_member(workspace_id));
revoke all on public.saas_app_operations from anon, authenticated;
grant select on public.saas_app_operations to authenticated;
revoke all on public.saas_app_operation_cles from anon, authenticated;

-- Ménage : au-delà des 500 dernières opérations d'un site, les plus anciennes sont supprimées (pas les clés)
create or replace function public.saas_app_operations_menage() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.saas_app_operations o
  using (select id from public.saas_app_operations where app_id = new.app_id order by id desc offset 500) v
  where o.id = v.id;
  return null;
end $$;
create trigger saas_app_operations_menage after insert on public.saas_app_operations
  for each row execute function public.saas_app_operations_menage();

-- 4. Une modification de l'atelier = UNE transaction : vérifications, écriture du site, historique, clé anti-rejeu.
--    Si une étape échoue, rien n'est écrit. Appelée seulement par le serveur (rôle service), après vérification du membre.
create or replace function public.atelier_enregistrer(
  p_app uuid, p_workspace uuid, p_version_attendue integer, p_spec jsonb,
  p_auteur text, p_user uuid, p_resume text, p_ops jsonb, p_cibles text[], p_avant jsonb, p_apres jsonb,
  p_cle text, p_paiement_modif jsonb default null, p_annule bigint default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_app record; v_cle record; v_id bigint;
begin
  -- Le verrou du projet d'abord : deux envois simultanés du même geste passent l'un après l'autre, et le second voit alors
  -- la clé enregistrée par le premier (réponse « déjà fait », jamais « conflit », jamais une seconde modification)
  select id, workspace_id, version into v_app from public.saas_apps where id = p_app for update;
  if not found then return jsonb_build_object('statut', 'introuvable'); end if;
  if v_app.workspace_id <> p_workspace then return jsonb_build_object('statut', 'espace'); end if;
  if p_cle is not null then
    select operation_id, version_apres into v_cle from public.saas_app_operation_cles where app_id = p_app and cle = p_cle;
    if found then return jsonb_build_object('statut', 'deja', 'version', v_cle.version_apres, 'operation', v_cle.operation_id); end if;
  end if;
  if v_app.version <> p_version_attendue then return jsonb_build_object('statut', 'conflit', 'version', v_app.version); end if;
  update public.saas_apps
     set spec = p_spec, version = v_app.version + 1, maj = now(), paiement_modif = coalesce(p_paiement_modif, paiement_modif)
   where id = p_app;
  insert into public.saas_app_operations (app_id, workspace_id, version_avant, version_apres, auteur, user_id, resume, ops, cibles, avant, apres, annule)
  values (p_app, p_workspace, v_app.version, v_app.version + 1, p_auteur, p_user, left(p_resume, 300), p_ops, coalesce(p_cibles, '{}'), coalesce(p_avant, '{}'), coalesce(p_apres, '{}'), p_annule)
  returning id into v_id;
  if p_cle is not null then
    insert into public.saas_app_operation_cles (app_id, cle, operation_id, version_apres) values (p_app, p_cle, v_id, v_app.version + 1);
  end if;
  return jsonb_build_object('statut', 'ok', 'version', v_app.version + 1, 'operation', v_id);
end $$;
revoke execute on function public.atelier_enregistrer(uuid, uuid, integer, jsonb, text, uuid, text, jsonb, text[], jsonb, jsonb, text, jsonb, bigint) from public, anon, authenticated;
revoke execute on function public.saas_app_operations_menage() from public, anon, authenticated;
-- Le serveur (rôle service) garde explicitement ses droits, quels que soient les réglages par défaut du projet
grant execute on function public.atelier_enregistrer(uuid, uuid, integer, jsonb, text, uuid, text, jsonb, text[], jsonb, jsonb, text, jsonb, bigint) to service_role;
grant select, insert, update, delete on public.saas_app_operations, public.saas_app_operation_cles to service_role;

commit;
