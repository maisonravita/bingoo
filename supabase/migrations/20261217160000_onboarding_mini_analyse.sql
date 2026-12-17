-- Cache partagé de la mini-analyse publique, accessible exclusivement au serveur.
create table if not exists public.onboarding_mini_analyses (
  domaine text primary key,
  payload jsonb,
  updated_at timestamptz not null default now()
);
alter table public.onboarding_mini_analyses enable row level security;
revoke all on public.onboarding_mini_analyses from public, anon, authenticated;
grant select,insert,update on public.onboarding_mini_analyses to service_role;
