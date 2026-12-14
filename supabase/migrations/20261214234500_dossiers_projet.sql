-- Dossier de projet commun (V7) : rempli depuis Explorer ou Business Lens, relu par Claude/ChatGPT via le connecteur.
create table if not exists public.dossiers_projet (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  origine text not null check (origine in ('explorer','lens')),
  reference text not null default '' check (length(reference) <= 300),
  concept text not null check (length(concept) between 10 and 8000),
  clientele text not null default '' check (length(clientele) <= 4000),
  fonctionnalites text not null default '' check (length(fonctionnalites) <= 4000),
  ecrans text not null default '' check (length(ecrans) <= 4000),
  tarifs text not null default '' check (length(tarifs) <= 4000),
  differenciation text not null default '' check (length(differenciation) <= 4000),
  created_at timestamptz not null default now()
);
create index if not exists dossiers_projet_ws_idx on public.dossiers_projet(workspace_id, created_at desc);
alter table public.dossiers_projet enable row level security;
drop policy if exists dossier_lecture on public.dossiers_projet;
create policy dossier_lecture on public.dossiers_projet for select to authenticated using (public.is_member(workspace_id));
drop policy if exists dossier_creation on public.dossiers_projet;
create policy dossier_creation on public.dossiers_projet for insert to authenticated with check (public.is_member(workspace_id));
revoke all on public.dossiers_projet from anon;
grant select, insert on public.dossiers_projet to authenticated;
