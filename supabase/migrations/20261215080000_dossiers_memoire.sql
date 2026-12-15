-- 15 déc. 2026 (vision V7, tâches 1 et 2) : le dossier partagé relié au SaaS construit, et la mémoire des décisions
-- prises avec l'IA du membre (Claude, ChatGPT…), relue par n'importe quelle IA via ouvrir_dossier.
-- Aucune donnée existante modifiée : une colonne facultative ajoutée, une table nouvelle.

alter table public.dossiers_projet
  add column if not exists app_id uuid references public.saas_apps(id) on delete set null,
  add column if not exists maj timestamptz;
create index if not exists dossiers_projet_app_idx on public.dossiers_projet (app_id);

create table if not exists public.dossier_decisions (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references public.dossiers_projet(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  texte text not null check (char_length(texte) between 3 and 1000),
  auteur text not null default 'ia' check (auteur in ('ia', 'membre')),
  created_at timestamptz not null default now()
);
create index if not exists dossier_decisions_dossier_idx on public.dossier_decisions (dossier_id, created_at desc);

alter table public.dossier_decisions enable row level security;
drop policy if exists dossier_decisions_select on public.dossier_decisions;
create policy dossier_decisions_select on public.dossier_decisions for select to authenticated using (public.is_member(workspace_id));
drop policy if exists dossier_decisions_insert on public.dossier_decisions;
create policy dossier_decisions_insert on public.dossier_decisions for insert to authenticated
  with check (public.is_member(workspace_id) and auteur = 'membre'
    and exists (select 1 from public.dossiers_projet d where d.id = dossier_id and d.workspace_id = dossier_decisions.workspace_id));
revoke all on public.dossier_decisions from anon;
grant select, insert on public.dossier_decisions to authenticated;
