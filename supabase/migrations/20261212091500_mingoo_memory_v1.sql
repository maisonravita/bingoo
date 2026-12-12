create table public.mingoo_memory_v1 (
  workspace_id uuid not null,
  user_id uuid not null default auth.uid(),
  project_key text not null check(length(project_key) <= 100 and btrim(project_key) <> ''),
  topic text not null check(length(topic) <= 100 and btrim(topic) <> ''),
  kind text not null check(kind in ('fact','hypothesis','preference','decision')),
  content text not null check(length(content) <= 4000 and btrim(content) <> ''),
  obsolete boolean not null default false,
  revision uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now(),
  primary key(user_id,workspace_id,project_key,topic,kind),
  foreign key(workspace_id,user_id) references public.members(workspace_id,user_id) on delete cascade
);
create index mingoo_memory_member on public.mingoo_memory_v1(workspace_id,user_id,updated_at desc);
alter table public.mingoo_memory_v1 enable row level security;
revoke all on public.mingoo_memory_v1 from public, anon, authenticated;
grant select, delete on public.mingoo_memory_v1 to authenticated;
grant insert(workspace_id,project_key,topic,kind,content), update(content,obsolete)
  on public.mingoo_memory_v1 to authenticated;
create policy personal_workspace on public.mingoo_memory_v1 for all to authenticated
  using (user_id=(select auth.uid()) and exists (
    select 1 from public.members m where m.workspace_id=mingoo_memory_v1.workspace_id
      and m.user_id=(select auth.uid())
  ))
  with check (user_id=(select auth.uid()) and exists (
    select 1 from public.members m where m.workspace_id=mingoo_memory_v1.workspace_id
      and m.user_id=(select auth.uid())
  ));
create function mingoo_v1.memory_revision() returns trigger language plpgsql
  security invoker set search_path='' as $$
begin
  new.revision:=gen_random_uuid();
  new.updated_at:=clock_timestamp();
  return new;
end $$;
create trigger memory_revision before update on public.mingoo_memory_v1
  for each row execute function mingoo_v1.memory_revision();
