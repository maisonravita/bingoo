-- 23 déc. 2026 : réponses de l'IA payées puis refusées par nos contrôles, gardées avec leur motif (serveur seulement).
create table if not exists public.ia_refus (
  id bigint generated always as identity primary key, at timestamptz not null default now(),
  workspace_id uuid references public.workspaces(id) on delete cascade, etape text not null, motif text not null, reponse text);
alter table public.ia_refus enable row level security;
revoke all on public.ia_refus from anon, authenticated;
-- Première version de la réserve, jamais utilisée : la caisse par projet (20261223090000) fait mieux
drop function if exists public.ia_reserver(uuid, text, text, numeric);
