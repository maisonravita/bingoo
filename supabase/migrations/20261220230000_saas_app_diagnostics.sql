-- Boucle d'amélioration : chaque recommandation appliquée par le créateur, avec ses chiffres avant, pour mesurer l'effet après
create table if not exists public.saas_app_diagnostics (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.saas_apps(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  obstacle text not null,
  recommandation text not null,
  action jsonb not null,
  avant jsonb not null default '{}'::jsonb,
  applique_at timestamptz not null default now()
);
create index if not exists saas_app_diagnostics_app on public.saas_app_diagnostics (app_id, applique_at desc);
alter table public.saas_app_diagnostics enable row level security;
create policy saas_app_diagnostics_lecture on public.saas_app_diagnostics for select using (public.is_member(workspace_id));
