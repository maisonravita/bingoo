create table public.mingoo_agents_v1 (
 workspace_id uuid not null, user_id uuid not null,
 primary key(workspace_id,user_id),
 foreign key(workspace_id,user_id) references public.members(workspace_id,user_id) on delete cascade,
 state text not null default 'stopped' check(state in ('active','paused','stopped')),
 cadence text check(cadence in ('daily','weekly')),
 pending text check(pending in ('daily','weekly')),
 code text, valid_until timestamptz, due timestamptz,
 history jsonb not null default '[]', picks uuid[] not null default '{}'
);
alter table public.mingoo_agents_v1 enable row level security;
revoke all on public.mingoo_agents_v1 from public,anon,authenticated;
grant select,insert,update on public.mingoo_agents_v1 to service_role;
create index mingoo_agent_due_v1 on public.mingoo_agents_v1(due) where state='active';

create function public.mingoo_next_v1(at_time timestamptz, freq text)
returns timestamptz language sql stable set search_path='' as $$
 select min(d at time zone 'Europe/Paris')
 from generate_series(date_trunc('day',at_time at time zone 'Europe/Paris')+interval '8 hours',
 (at_time at time zone 'Europe/Paris')+interval '8 days', interval '1 day') d
 where (d at time zone 'Europe/Paris')>at_time and (freq='daily' or extract(isodow from d)=1)
$$;

create function public.mingoo_ready_v1() returns boolean language sql security definer set search_path='' as $$
 select exists(select from cron.job where jobname='mingoo-agents-v1' and active
 and schedule='*/10 * * * *' and command='select public.mingoo_tick_v1()' and database=current_database() and username=current_user)
$$;
revoke execute on function public.mingoo_ready_v1() from public,anon,authenticated;
grant execute on function public.mingoo_ready_v1() to service_role;
create function public.mingoo_agent_v1(w uuid,u uuid,op text,token text default '')
returns jsonb language plpgsql set search_path='' as $$
declare a public.mingoo_agents_v1; ready boolean;
begin
 if not exists(select from public.members where workspace_id=w and user_id=u) then raise exception 'membership'; end if;
 if op in ('daily','weekly') then
   insert into public.mingoo_agents_v1(workspace_id,user_id,pending,code,valid_until)
   values(w,u,op,left(gen_random_uuid()::text,8),now()+interval '15 minutes')
   on conflict(workspace_id,user_id) do update set pending=excluded.pending,code=excluded.code,valid_until=excluded.valid_until;
 end if;
 select * into a from public.mingoo_agents_v1 where workspace_id=w and user_id=u for update;
 if not found then return jsonb_build_object('state','absent'); end if;
 ready:=public.mingoo_ready_v1();
 if op='confirm' then
   if a.code is null or token is distinct from a.code or a.valid_until<=now() then return '{"state":"invalid"}'; end if;
   if not ready then return '{"state":"offline"}'; end if;
   update public.mingoo_agents_v1 set state='active',cadence=pending,due=public.mingoo_next_v1(now(),pending),
     pending=null,code=null,valid_until=null where workspace_id=w and user_id=u returning * into a;
 elsif op in ('pause','stop') then
   update public.mingoo_agents_v1 set state=case when op='pause' and cadence is not null then 'paused' else 'stopped' end,
   pending=null,code=null,valid_until=null,due=null where workspace_id=w and user_id=u returning * into a;
 end if;
 return jsonb_build_object('state',a.state,'cadence',a.cadence,'due',a.due,'ready',ready,
 'code',case when op in ('daily','weekly') then a.code end,
 'history',a.history,'picks',case when op='show' then a.picks end);
end $$;

create function public.mingoo_tick_v1() returns integer language plpgsql set search_path='' as $$
declare a public.mingoo_agents_v1; ids uuid[]; failed boolean; n integer:=0;
begin
 for a in select * from public.mingoo_agents_v1 where state='active' and due<=now() order by due limit 100 for update skip locked loop
   failed:=false;
   begin
     ids:=array(select id from public.radar_opps where workspace_id=a.workspace_id and status='nouveau'
       and kind<>'difficulte' and feedback is distinct from 'pas_pertinent' and created_at between now()-interval '60 days' and now()
       and (deadline is null or deadline>now()) and (expires_at is null or expires_at>now())
       order by score desc nulls last,created_at desc,id limit 200);
   exception when others then failed:=true; ids:='{}';
   end;
   update public.mingoo_agents_v1 set due=public.mingoo_next_v1(now(),a.cadence),
     history=(jsonb_build_array(jsonb_build_object('at',now(),'failed',failed,'count',cardinality(ids)))||a.history)-7,
     picks=case when failed then a.picks else ids end
   where workspace_id=a.workspace_id and user_id=a.user_id;
   n:=n+1;
 end loop;
 return n;
end $$;
revoke execute on function public.mingoo_next_v1(timestamptz,text),public.mingoo_agent_v1(uuid,uuid,text,text),public.mingoo_tick_v1() from public,anon,authenticated;
grant execute on function public.mingoo_next_v1(timestamptz,text),public.mingoo_agent_v1(uuid,uuid,text,text) to service_role;
select cron.schedule('mingoo-agents-v1','*/10 * * * *','select public.mingoo_tick_v1()');
