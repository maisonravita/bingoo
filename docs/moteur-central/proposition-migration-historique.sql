-- PROPOSITION — NON APPLIQUÉE (9 déc. 2026). À appliquer seulement après l'accord écrit de Jean.
-- Historique des opérations de l'atelier (moteur central) : annuler / rétablir une action précise, historique lisible,
-- protection contre le double clic et le rejeu. Le contrôle de version, lui, n'a besoin d'aucune migration : il utilise la
-- colonne saas_apps.version qui existe déjà.
--
-- Ce qui change : UNE nouvelle table et UN déclencheur de ménage sur cette table. Rien n'est modifié dans saas_apps,
-- saas_app_versions ni dans les autres tables ; aucun site existant n'est réécrit.

create table public.saas_app_operations (
  id              bigint generated always as identity primary key,
  app_id          uuid not null references public.saas_apps(id) on delete cascade,
  workspace_id    uuid not null references public.workspaces(id) on delete cascade,
  version_avant   integer not null,                 -- saas_apps.version avant l'opération
  version_apres   integer not null,                 -- saas_apps.version après
  auteur          text not null check (auteur in ('client', 'mingoo', 'systeme')),
  user_id         uuid references auth.users(id) on delete set null,
  resume          text not null check (char_length(resume) <= 300),   -- « Bouton Réserver agrandi sur mobile »
  ops             jsonb not null,                   -- les opérations exactes exécutées par le moteur
  cibles          text[] not null default '{}',     -- identifiants touchés (data-bx, id de partie, slug de page)
  avant           jsonb not null default '{}'::jsonb, -- état de chaque cible avant (fragment HTML, règles de style)
  apres           jsonb not null default '{}'::jsonb, -- état de chaque cible après
  cle_idempotence text,                             -- une par geste côté client : un rejeu ne s'applique qu'une fois
  annule          bigint references public.saas_app_operations(id) on delete set null, -- cette ligne annule celle-ci
  at              timestamptz not null default now(),
  constraint saas_app_operations_taille check (pg_column_size(ops) + pg_column_size(avant) + pg_column_size(apres) < 400000)
);

-- Un même geste (même clé) n'est enregistré qu'une fois par site : double clic, réseau qui renvoie, onglet rechargé
create unique index saas_app_operations_idem on public.saas_app_operations (app_id, cle_idempotence) where cle_idempotence is not null;
create index saas_app_operations_app on public.saas_app_operations (app_id, id desc);

-- Sécurité : lecture par les membres de l'espace seulement ; aucune écriture depuis le navigateur (les fonctions serveur
-- écrivent avec le rôle service, après avoir vérifié le membre, la propriété du projet et la validité des opérations)
alter table public.saas_app_operations enable row level security;
create policy saas_app_operations_lecture on public.saas_app_operations
  for select to authenticated using (public.is_member(workspace_id));
revoke insert, update, delete on public.saas_app_operations from anon, authenticated;

-- Rétention : les 500 dernières opérations de chaque site (les versions complètes restent gérées par saas_app_versions)
create or replace function public.saas_app_operations_menage() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.saas_app_operations o
  using (select id from public.saas_app_operations where app_id = new.app_id order by id desc offset 500) v
  where o.id = v.id;
  return null;
end $$;
revoke execute on function public.saas_app_operations_menage() from public, anon, authenticated;
create trigger saas_app_operations_menage after insert on public.saas_app_operations
  for each row execute function public.saas_app_operations_menage();

-- ─────────────────────────────────────────────────────────────────────────────
-- RETOUR EN ARRIÈRE (à tout moment, sans effet sur les sites) :
--   drop trigger if exists saas_app_operations_menage on public.saas_app_operations;
--   drop function if exists public.saas_app_operations_menage();
--   drop table if exists public.saas_app_operations;
-- Le code serveur écrit l'historique dans un bloc qui tolère l'absence de la table : sans elle, les modifications
-- continuent de marcher (seuls l'historique détaillé et l'annulation ciblée disparaissent, l'annulation par version reste).
