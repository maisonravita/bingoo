-- Coût et plafond par projet (additif, sans effet sur l'existant)
-- 1. À quel projet, quelle étape et quel écran chaque appel IA a servi
alter table public.ai_usage add column if not exists contexte jsonb;
create index if not exists ai_usage_projet on public.ai_usage ((contexte->>'projet')) where contexte is not null;
-- 2. Caisse : chaque requête réserve son prix maximal avant de partir
create table if not exists public.ia_engagements (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid, projet text not null, phase text, cible text,
  reserve_eur numeric not null check (reserve_eur >= 0),
  cout_eur numeric check (cout_eur >= 0), -- null : pas encore réglé, compté au maximum
  coupe boolean not null default false,
  at timestamptz not null default now(), regle_at timestamptz
);
create index if not exists ia_engagements_projet on public.ia_engagements (projet);
alter table public.ia_engagements enable row level security;
revoke all on public.ia_engagements from anon, authenticated;

create or replace function public.ia_reserver(p_ws uuid, p_projet text, p_montant numeric, p_plafond numeric, p_phase text, p_cible text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_projet, 7)); -- une seule réservation à la fois par projet
  if p_plafond is not null and (select coalesce(sum(coalesce(cout_eur, reserve_eur)), 0) from public.ia_engagements where projet = p_projet) + p_montant > p_plafond then
    return null;
  end if;
  insert into public.ia_engagements (workspace_id, projet, phase, cible, reserve_eur) values (p_ws, p_projet, p_phase, p_cible, p_montant) returning id into v_id;
  return v_id;
end $$;

create or replace function public.ia_regler(p_id uuid, p_cout numeric, p_coupe boolean default false)
returns void language sql security definer set search_path = '' as $$
  update public.ia_engagements set cout_eur = p_cout, coupe = p_coupe, regle_at = now() where id = p_id and regle_at is null;
$$;

-- L'analyse et la conception ont lieu avant la construction : au démarrage, leur dépense entre dans celle du projet construit
create or replace function public.ia_rattacher(p_ws uuid, p_de text, p_vers text)
returns numeric language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_vers, 7));
  update public.ia_engagements set projet = p_vers where projet = p_de and workspace_id = p_ws;
  return (select coalesce(sum(coalesce(cout_eur, reserve_eur)), 0) from public.ia_engagements where projet = p_vers);
end $$;

revoke all on function public.ia_reserver(uuid, text, numeric, numeric, text, text), public.ia_regler(uuid, numeric, boolean), public.ia_rattacher(uuid, text, text) from public, anon, authenticated;
grant execute on function public.ia_reserver(uuid, text, numeric, numeric, text, text), public.ia_regler(uuid, numeric, boolean), public.ia_rattacher(uuid, text, text) to service_role;
