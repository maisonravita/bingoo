-- Codes promo Bingoo! (sans Stripe) : un code ouvre une offre pendant quelques jours, une fois par espace
create table if not exists public.codes_promo (
  code text primary key check (code ~ '^[A-Z0-9-]{4,32}$'),
  plan text not null,
  jours int not null check (jours between 1 and 365),
  max_utilisations int not null default 1 check (max_utilisations >= 1),
  utilisations int not null default 0,
  actif boolean not null default true,
  note text,
  created_at timestamptz not null default now()
);
create table if not exists public.codes_promo_utilises (
  code text not null references public.codes_promo(code) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  at timestamptz not null default now(),
  primary key (code, workspace_id)
);
alter table public.codes_promo enable row level security;
alter table public.codes_promo_utilises enable row level security;
revoke all on public.codes_promo, public.codes_promo_utilises from anon, authenticated;

-- Utiliser un code : tout se fait d'un coup (pas deux espaces sur la dernière place, pas deux fois le même code)
create or replace function public.code_promo_utiliser(p_code text, p_ws uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c codes_promo; w workspaces; fin date;
begin
  select * into c from codes_promo where code = upper(trim(p_code)) for update;
  if not found or not c.actif then return jsonb_build_object('ok', false, 'erreur', 'Ce code n''existe pas ou n''est plus valable.'); end if;
  if c.utilisations >= c.max_utilisations then return jsonb_build_object('ok', false, 'erreur', 'Ce code a déjà été utilisé.'); end if;
  if exists (select 1 from codes_promo_utilises where code = c.code and workspace_id = p_ws) then return jsonb_build_object('ok', false, 'erreur', 'Tu as déjà utilisé ce code.'); end if;
  select * into w from workspaces where id = p_ws for update;
  if not found then return jsonb_build_object('ok', false, 'erreur', 'Espace introuvable.'); end if;
  -- Un abonnement payé en cours n'est jamais remplacé par un code
  if coalesce(w.stripe_subscription, '') <> '' and w.plan_status in ('active', 'trialing', 'past_due') then
    return jsonb_build_object('ok', false, 'erreur', 'Tu as déjà un abonnement en cours : le code ne peut pas le remplacer.');
  end if;
  if w.plan = 'fondateur' then return jsonb_build_object('ok', false, 'erreur', 'Ton espace a déjà tout Bingoo! (offre Fondateur).'); end if;
  fin := current_date + c.jours;
  update workspaces set plan = c.plan, plan_status = 'active', pack_ends = fin, trial_ends = null where id = p_ws;
  insert into codes_promo_utilises (code, workspace_id) values (c.code, p_ws);
  update codes_promo set utilisations = utilisations + 1 where code = c.code;
  return jsonb_build_object('ok', true, 'plan', c.plan, 'jusqu_au', fin);
end $$;
revoke all on function public.code_promo_utiliser(text, uuid) from public, anon, authenticated;
