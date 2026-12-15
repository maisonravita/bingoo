-- Inspirations enregistrées pendant la navigation (extension) : réutilisables plus tard dans Bingoo! et le Studio.
-- Additif. Lecture et suppression par le membre ; écriture par le serveur seulement.
create table public.mingoo_inspirations_v1 (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  url text not null check(url ~ '^https?://' and length(url) <= 500),
  titre text not null default '' check(length(titre) <= 200),
  note text not null default '' check(length(note) <= 2000),
  extrait text not null default '' check(length(extrait) <= 4000),
  created_at timestamptz not null default now(),
  foreign key(workspace_id,user_id) references public.members(workspace_id,user_id) on delete cascade
);
create index mingoo_inspi_member on public.mingoo_inspirations_v1(workspace_id,user_id,created_at desc);
alter table public.mingoo_inspirations_v1 enable row level security;
revoke all on public.mingoo_inspirations_v1 from public, anon, authenticated;
grant select, delete on public.mingoo_inspirations_v1 to authenticated;
create policy own_inspirations on public.mingoo_inspirations_v1 for all to authenticated
  using (user_id=(select auth.uid()) and exists (select 1 from public.members m where m.workspace_id=mingoo_inspirations_v1.workspace_id and m.user_id=(select auth.uid())))
  with check (user_id=(select auth.uid()) and exists (select 1 from public.members m where m.workspace_id=mingoo_inspirations_v1.workspace_id and m.user_id=(select auth.uid())));
