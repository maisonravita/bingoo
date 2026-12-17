begin;
create table if not exists public.bingoo_v1_checkout (
 workspace_id uuid primary key references public.workspaces(id) on delete cascade,
 token uuid not null default gen_random_uuid(),
 plan text not null check (plan in ('bingoo_pro','bingoo_build')),
 expires_at timestamptz not null,
 observed_at timestamptz
);
alter table public.bingoo_v1_checkout enable row level security;
revoke all on public.bingoo_v1_checkout from public,anon,authenticated,service_role;
grant select on public.bingoo_v1_checkout to service_role;
create or replace function public.bingoo_v1_reserve_checkout(p_ws uuid,p_plan text)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare w public.workspaces%rowtype; r public.bingoo_v1_checkout%rowtype;
begin
 select * into w from public.workspaces where id=p_ws for update;
 if not found or w.bingoo_generation<>'v1' then raise exception 'Espace V1 requis'; end if;
 if nullif(w.stripe_subscription,'') is not null and w.plan_status not in ('canceled','incomplete_expired') then raise exception 'Abonnement existant'; end if;
 select * into r from public.bingoo_v1_checkout where workspace_id=p_ws;
 if found and r.expires_at>now() then
   if r.plan<>p_plan then raise exception 'Un paiement est déjà en cours pour une autre offre'; end if;
 else
   insert into public.bingoo_v1_checkout(workspace_id,plan,expires_at) values(p_ws,p_plan,date_trunc('second',now())+interval '2 hours')
   on conflict(workspace_id) do update set token=gen_random_uuid(),plan=excluded.plan,expires_at=excluded.expires_at,observed_at=null
   returning * into r;
 end if;
 return to_jsonb(r);
end $$;
create or replace function public.bingoo_v1_apply_subscription(p_ws uuid,p_token uuid,p_observed timestamptz,p_state jsonb)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
declare w public.workspaces%rowtype; r public.bingoo_v1_checkout%rowtype;
begin
 select * into w from public.workspaces where id=p_ws for update;
 if not found or w.bingoo_generation<>'v1' then return false; end if;
 select * into r from public.bingoo_v1_checkout where workspace_id=p_ws;
 if not found or r.token<>p_token or r.plan<>p_state->>'plan' or w.stripe_customer is distinct from p_state->>'stripe_customer'
    or (r.observed_at is not null and r.observed_at>=p_observed)
    or (nullif(w.stripe_subscription,'') is not null and w.stripe_subscription<>p_state->>'stripe_subscription' and w.plan_status not in ('canceled','incomplete_expired')) then return false; end if;
 update public.workspaces set plan=r.plan,plan_status=p_state->>'plan_status',period_end=(p_state->>'period_end')::timestamptz,
 stripe_subscription=p_state->>'stripe_subscription',periode='mois',trial_ends=null,pack_ends=null where id=p_ws;
 update public.bingoo_v1_checkout set observed_at=p_observed where workspace_id=p_ws;
 return true;
end $$;
revoke all on function public.bingoo_v1_reserve_checkout(uuid,text),public.bingoo_v1_apply_subscription(uuid,uuid,timestamptz,jsonb) from public,anon,authenticated;
grant execute on function public.bingoo_v1_reserve_checkout(uuid,text),public.bingoo_v1_apply_subscription(uuid,uuid,timestamptz,jsonb) to service_role;
commit;
