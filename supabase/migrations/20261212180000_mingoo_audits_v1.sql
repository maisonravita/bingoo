-- Audit visuel et fonctionnel des sites (prospects ou lien donné) : un navigateur ouvre la page sur ordinateur et mobile.
-- Additif. Le membre lit ses demandes ; le serveur et le robot les écrivent. Captures dans un seau privé.
create table public.mingoo_audits_v1 (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  prospect_id uuid,
  nom text not null default '' check(length(nom) <= 120),
  url text not null check(url ~ '^https?://' and length(url) <= 500),
  statut text not null default 'attente' check(statut in ('attente','en_cours','fait','erreur')),
  essais int not null default 0,
  resultat jsonb,
  erreur text check(length(erreur) <= 500),
  demande_at timestamptz not null default now(),
  debut_at timestamptz,
  fait_at timestamptz,
  foreign key(workspace_id,user_id) references public.members(workspace_id,user_id) on delete cascade
);
create index mingoo_audits_file on public.mingoo_audits_v1(statut, demande_at) where statut in ('attente','en_cours');
create index mingoo_audits_membre on public.mingoo_audits_v1(workspace_id, user_id, demande_at desc);
alter table public.mingoo_audits_v1 enable row level security;
revoke all on public.mingoo_audits_v1 from public, anon, authenticated;
grant select on public.mingoo_audits_v1 to authenticated;
create policy own_audits on public.mingoo_audits_v1 for select to authenticated
  using (user_id=(select auth.uid()) and exists (select 1 from public.members m where m.workspace_id=mingoo_audits_v1.workspace_id and m.user_id=(select auth.uid())));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mingoo-audits', 'mingoo-audits', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;
