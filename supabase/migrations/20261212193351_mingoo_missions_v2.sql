-- Missions Mingoo v2 : objectifs menés par étapes pendant l'absence du membre (fournisseurs, opportunités, publicités).
-- Plafonds de durée, de coût et d'étapes ; confirmation explicite par code ; aucun envoi ni engagement automatique.
create table public.mingoo_missions_v2 (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null,
  kind text not null check (kind in ('fournisseurs','opportunites','publicites')),
  objective text not null check (length(objective) between 8 and 600),
  state text not null default 'proposee' check (state in ('proposee','active','pause','terminee','arretee','echec')),
  params jsonb not null default '{}',
  steps_done int not null default 0,
  spent_eur numeric not null default 0,
  max_steps int not null check (max_steps between 1 and 20),
  max_eur numeric not null check (max_eur >= 0 and max_eur <= 20),
  ends_at timestamptz not null,
  journal jsonb not null default '[]',
  results jsonb not null default '{}',
  simulated boolean not null default false,
  code text, code_until timestamptz,
  next_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index mingoo_missions_v2_dues on public.mingoo_missions_v2(next_at) where state = 'active';
create index mingoo_missions_v2_espace on public.mingoo_missions_v2(workspace_id, created_at desc);

alter table public.mingoo_missions_v2 enable row level security;
revoke all on public.mingoo_missions_v2 from public, anon, authenticated;
grant select on public.mingoo_missions_v2 to authenticated;
grant all on public.mingoo_missions_v2 to service_role;
create policy mingoo_missions_v2_lecture on public.mingoo_missions_v2 for select to authenticated
  using (exists (select 1 from public.members m where m.workspace_id = mingoo_missions_v2.workspace_id and m.user_id = auth.uid()));

create function public.mingoo_missions_v2_proposer(w uuid, u uuid, k text, obj text, p jsonb, eur numeric, etapes int, fin timestamptz, actives int, simule boolean default false)
returns text language plpgsql set search_path = '' as $$
declare c text := left(replace(gen_random_uuid()::text, '-', ''), 8);
begin
  if not exists (select 1 from public.members where workspace_id = w and user_id = u) then raise exception 'membership'; end if;
  delete from public.mingoo_missions_v2 where workspace_id = w and state = 'proposee' and code_until < now();
  if (select count(*) from public.mingoo_missions_v2 where workspace_id = w and state in ('active','pause')) >= actives then raise exception 'limite'; end if;
  insert into public.mingoo_missions_v2 (workspace_id, user_id, kind, objective, params, max_eur, max_steps, ends_at, simulated, code, code_until)
  values (w, u, k, obj, coalesce(p, '{}'), eur, etapes, fin, simule, c, now() + interval '15 minutes');
  return c;
end $$;

create function public.mingoo_missions_v2_confirmer(w uuid, u uuid, code text)
returns boolean language plpgsql set search_path = '' as $$
begin
  update public.mingoo_missions_v2 set state = 'active', code = null, code_until = null, next_at = now(), updated_at = now(),
    ends_at = now() + make_interval(hours => greatest(1, coalesce((params->>'heures')::int, 24)))
  where workspace_id = w and user_id = u and state = 'proposee' and mingoo_missions_v2.code = mingoo_missions_v2_confirmer.code and code_until > now();
  return found;
end $$;

create function public.mingoo_missions_v2_piloter(w uuid, u uuid, op text)
returns boolean language plpgsql set search_path = '' as $$
declare cible uuid;
begin
  if not exists (select 1 from public.members where workspace_id = w and user_id = u) then raise exception 'membership'; end if;
  select id into cible from public.mingoo_missions_v2 where workspace_id = w
    and state = any (case op when 'reprendre' then array['pause'] when 'pause' then array['active'] else array['active','pause'] end)
    order by created_at desc limit 1 for update;
  if cible is null then return false; end if;
  update public.mingoo_missions_v2 set updated_at = now(),
    state = case op when 'pause' then 'pause' when 'reprendre' then 'active' else 'arretee' end,
    next_at = case when op = 'reprendre' then now() else null end
  where id = cible;
  return true;
end $$;

-- Réserve les missions dues pour 15 minutes (deux passages ne prennent jamais la même mission).
create function public.mingoo_missions_v2_reserver(lim int default 5)
returns setof public.mingoo_missions_v2 language sql set search_path = '' as $$
  update public.mingoo_missions_v2 set next_at = now() + interval '15 minutes'
  where id in (select id from public.mingoo_missions_v2 where state = 'active' and next_at <= now() order by next_at limit least(lim, 20) for update skip locked)
  returning *;
$$;

revoke execute on function public.mingoo_missions_v2_proposer(uuid,uuid,text,text,jsonb,numeric,int,timestamptz,int,boolean),
  public.mingoo_missions_v2_confirmer(uuid,uuid,text), public.mingoo_missions_v2_piloter(uuid,uuid,text), public.mingoo_missions_v2_reserver(int)
  from public, anon, authenticated;
grant execute on function public.mingoo_missions_v2_proposer(uuid,uuid,text,text,jsonb,numeric,int,timestamptz,int,boolean),
  public.mingoo_missions_v2_confirmer(uuid,uuid,text), public.mingoo_missions_v2_piloter(uuid,uuid,text), public.mingoo_missions_v2_reserver(int)
  to service_role;

select cron.schedule('mingoo-missions-v2', '*/10 * * * *',
  $$select net.http_post(url := 'https://fbsjbnnmzazylmquzryo.supabase.co/functions/v1/v/tick',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-key', (select value from public.app_secrets where name = 'cron_key')),
    body := '{}'::jsonb, timeout_milliseconds := 60000)$$);
