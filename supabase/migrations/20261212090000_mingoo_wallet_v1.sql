-- Separate from prospecting credits. No allocation until pricing is approved.
create schema mingoo_v1;
revoke all on schema mingoo_v1 from public, anon, authenticated;
grant usage on schema mingoo_v1 to service_role;

create table mingoo_v1.wallet (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  available bigint not null default 0 check (available >= 0)
);
create table mingoo_v1.operation (
  workspace_id uuid references mingoo_v1.wallet on delete cascade,
  request_id uuid,
  purpose text not null check(length(purpose) between 1 and 100),
  state text not null check(state in ('grant','held','paid','released')),
  amount integer not null check(amount between 1 and 1000000),
  used integer not null default 0 check(used between 0 and amount),
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now(),
  primary key(workspace_id,request_id)
);
alter table mingoo_v1.wallet enable row level security;
alter table mingoo_v1.operation enable row level security;
grant select,insert,update on all tables in schema mingoo_v1 to service_role;

create function public.mingoo_wallet_v1(w uuid, k uuid, action text, purpose_key text, units integer)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  bal bigint;
  op mingoo_v1.operation%rowtype;
begin
  if w is null or k is null or action is null or purpose_key is null or units is null
     or action not in ('grant','held','paid','released') or units not between 0 and 1000000
     or (action in ('held','grant') and units = 0) or (action='released' and units<>0)
  then raise exception 'invalid_operation'; end if;
  if action='grant' then
    insert into mingoo_v1.wallet(workspace_id) values(w) on conflict do nothing;
  end if;
  select available into bal from mingoo_v1.wallet where workspace_id=w for update;
  if not found then raise exception 'no_wallet'; end if;
  select * into op from mingoo_v1.operation where workspace_id=w and request_id=k;
  if not found then
    if action not in ('grant','held') then raise exception 'unknown_hold'; end if;
    if action='held' and units>bal then raise exception 'insufficient'; end if;
    bal := bal + case when action='held' then -units else units end;
    insert into mingoo_v1.operation(workspace_id,request_id,purpose,state,amount)
      values(w,k,purpose_key,action,units) returning * into op;
  elsif op.purpose<>purpose_key then raise exception 'key_conflict';
  elsif action=op.state and units=(case when action in ('grant','held') then op.amount else op.used end) then
    return jsonb_build_object('state',op.state,'available',bal,'replay',true);
  elsif op.state='held' and action in ('paid','released') and units<=op.amount then
    bal := bal + op.amount - units;
    update mingoo_v1.operation set state=action,used=units,changed_at=now()
      where workspace_id=w and request_id=k returning * into op;
  else raise exception 'key_conflict'; end if;
  update mingoo_v1.wallet set available=bal where workspace_id=w;
  return jsonb_build_object('state',op.state,'available',bal,'replay',false);
end $$;
revoke all on function public.mingoo_wallet_v1(uuid,uuid,text,text,integer) from public,anon,authenticated;
grant execute on function public.mingoo_wallet_v1(uuid,uuid,text,text,integer) to service_role;
