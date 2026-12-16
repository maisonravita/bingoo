-- One free verified Explorer report per workspace. Only the server service role may read or write.
create table if not exists public.explorer_free_reports (
 workspace_id uuid primary key references public.workspaces(id) on delete cascade,
 domaine text not null,
 created_at timestamptz not null default now()
);
alter table public.explorer_free_reports enable row level security;
revoke all on public.explorer_free_reports from public, anon, authenticated;
grant select, insert on public.explorer_free_reports to service_role;
