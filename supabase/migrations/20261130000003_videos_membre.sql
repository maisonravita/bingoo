-- Vidéos motion design gardées dans « Mes projets » (12 dernières par espace, les fichiers sont dans le stockage « apps »)
create table if not exists public.videos_membre (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  titre text not null default 'Ma vidéo',
  format text,
  chemin text not null,
  url text not null,
  created_at timestamptz not null default now()
);
create index if not exists videos_membre_ws on public.videos_membre(workspace_id, created_at desc);
alter table public.videos_membre enable row level security;
create policy videos_membre_lire on public.videos_membre for select to authenticated using (public.is_member(workspace_id));
revoke insert, update, delete on public.videos_membre from anon, authenticated;
