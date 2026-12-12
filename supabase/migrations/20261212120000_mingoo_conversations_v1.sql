-- Conversations de Mingoo : persistantes, par membre et par espace, synchronisées entre appareils.
-- Additif : aucune table existante n'est modifiée.
create table public.mingoo_conversations_v1 (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null default auth.uid(),
  title text not null default 'Nouvelle conversation' check(length(title) between 1 and 120),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key(workspace_id,user_id) references public.members(workspace_id,user_id) on delete cascade
);
create index mingoo_conv_member on public.mingoo_conversations_v1(workspace_id,user_id,archived,updated_at desc);

create table public.mingoo_messages_v1 (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.mingoo_conversations_v1(id) on delete cascade,
  role text not null check(role in ('user','assistant')),
  content text not null default '' check(length(content) <= 60000),
  status text not null default 'done' check(status in ('done','stopped','error')),
  meta jsonb not null default '{}'::jsonb check(pg_column_size(meta) <= 65536),
  created_at timestamptz not null default clock_timestamp()
);
create index mingoo_msg_conv on public.mingoo_messages_v1(conversation_id,created_at);

alter table public.mingoo_conversations_v1 enable row level security;
alter table public.mingoo_messages_v1 enable row level security;
revoke all on public.mingoo_conversations_v1, public.mingoo_messages_v1 from public, anon, authenticated;
-- Le membre lit, renomme, archive et supprime ses conversations ; les messages sont écrits par le serveur seulement
grant select, delete on public.mingoo_conversations_v1 to authenticated;
grant update(title,archived) on public.mingoo_conversations_v1 to authenticated;
grant select on public.mingoo_messages_v1 to authenticated;

create policy own_conversations on public.mingoo_conversations_v1 for all to authenticated
  using (user_id=(select auth.uid()) and exists (
    select 1 from public.members m where m.workspace_id=mingoo_conversations_v1.workspace_id and m.user_id=(select auth.uid())))
  with check (user_id=(select auth.uid()) and exists (
    select 1 from public.members m where m.workspace_id=mingoo_conversations_v1.workspace_id and m.user_id=(select auth.uid())));
create policy own_messages on public.mingoo_messages_v1 for select to authenticated
  using (exists (select 1 from public.mingoo_conversations_v1 c where c.id=mingoo_messages_v1.conversation_id
    and c.user_id=(select auth.uid()) and exists (
      select 1 from public.members m where m.workspace_id=c.workspace_id and m.user_id=(select auth.uid()))));

-- Recherche dans les titres et les messages, limitée aux conversations du membre (RLS appliquée : security invoker)
create function public.mingoo_search_v1(ws uuid, q text) returns table(id uuid, title text, updated_at timestamptz, extrait text)
  language sql stable security invoker set search_path='' as $$
  select c.id, c.title, c.updated_at,
    (select substr(m.content, greatest(1, position(lower(q) in lower(m.content)) - 40), 160)
       from public.mingoo_messages_v1 m where m.conversation_id=c.id and m.content ilike '%'||q||'%' order by m.created_at desc limit 1)
  from public.mingoo_conversations_v1 c
  where c.workspace_id=ws and length(btrim(q)) between 2 and 100
    and (c.title ilike '%'||q||'%' or exists (select 1 from public.mingoo_messages_v1 m where m.conversation_id=c.id and m.content ilike '%'||q||'%'))
  order by c.updated_at desc limit 30
$$;
revoke all on function public.mingoo_search_v1(uuid,text) from public, anon;
grant execute on function public.mingoo_search_v1(uuid,text) to authenticated;
