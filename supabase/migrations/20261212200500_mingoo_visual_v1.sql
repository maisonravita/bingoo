create table public.mingoo_visual_v1 (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null, user_id uuid not null,
 foreign key(workspace_id,user_id) references public.members(workspace_id,user_id) on delete cascade,
 origin text not null check(length(origin)<=260),
 state text not null default 'queued' check(state in ('queued','running','done','failed')),
 created_at timestamptz not null default now(), started_at timestamptz, finished_at timestamptz,
 report jsonb, attempts int not null default 0
);
alter table public.mingoo_visual_v1 enable row level security;
revoke all on public.mingoo_visual_v1 from public,anon,authenticated;
grant select,insert,update on public.mingoo_visual_v1 to service_role;
create unique index mingoo_visual_pending on public.mingoo_visual_v1(workspace_id,user_id,origin) where state in ('queued','running');
create index mingoo_visual_history on public.mingoo_visual_v1(workspace_id,user_id,created_at desc);
create index mingoo_visual_queue on public.mingoo_visual_v1(state,created_at);