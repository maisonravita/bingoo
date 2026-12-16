-- Two actual preview cards per workspace, reserved by the service-role endpoint.
-- A client cannot reset this reservation to reveal more businesses.
create table if not exists public.onboarding_saas_previews (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  snapshot jsonb not null check (
    snapshot ? 'cartes' and jsonb_typeof(snapshot->'cartes') = 'array'
    and jsonb_array_length(snapshot->'cartes') between 1 and 2
  ),
  created_at timestamptz not null default now()
);
alter table public.onboarding_saas_previews enable row level security;
revoke all on public.onboarding_saas_previews from public, anon, authenticated;
grant select, insert on public.onboarding_saas_previews to service_role;
