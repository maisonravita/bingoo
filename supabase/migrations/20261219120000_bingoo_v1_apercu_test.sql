-- 19 déc. 2026 — Mode test (avant l'ouverture du paiement) : l'offre choisie dans le parcours V1
-- ouvre les droits correspondants (Pro / Build) pour tester le produit de bout en bout.
-- UN SEUL INTERRUPTEUR côté base : bingoo_reglages.apercu_test. À passer à false au lancement payant
-- (avec APERCU_TEST dans supabase/functions/_shared/bingoo-v1-access.mjs) : tout redevient réservé aux abonnés.
create table if not exists public.bingoo_reglages (
  cle text primary key,
  valeur jsonb not null,
  maj timestamptz not null default now()
);
alter table public.bingoo_reglages enable row level security;
revoke all on public.bingoo_reglages from anon, authenticated;
insert into public.bingoo_reglages (cle, valeur) values ('apercu_test', 'true'::jsonb) on conflict (cle) do nothing;

create or replace function public.bingoo_v1_apercu_actif()
returns boolean language sql stable security definer set search_path to 'pg_catalog', 'public' as $$
  select coalesce((select valeur = 'true'::jsonb from public.bingoo_reglages where cle = 'apercu_test'), false)
$$;
revoke all on function public.bingoo_v1_apercu_actif() from public, anon, authenticated;

create or replace function public.bingoo_v1_plan(p_ws uuid)
 returns text
 language plpgsql
 stable security definer
 set search_path to 'pg_catalog', 'public'
as $function$
declare w public.workspaces%rowtype; choix text;
begin
  select * into w from public.workspaces where id=p_ws;
  if not found then raise exception 'Espace introuvable' using errcode='42501'; end if;
  -- Studio n’est pas encore commercialisé. Ne jamais le confondre avec une ancienne offre.
  if w.plan='bingoo_studio' then return 'free'; end if;
  if w.bingoo_generation='legacy' and coalesce(w.plan,'') not in ('bingoo_pro','bingoo_build') then return 'legacy'; end if;
  if w.plan_status='active' and nullif(btrim(coalesce(w.stripe_subscription,'')),'') is not null
     and w.period_end::timestamptz>now() then
    if w.plan='bingoo_pro' then return 'pro'; end if;
    if w.plan='bingoo_build' then return 'build'; end if;
  end if;
  -- Mode test : l'offre choisie dans le parcours ouvre ses droits (même calcul que regimeV1 côté code).
  if public.bingoo_v1_apercu_actif() then
    choix := w.profile->'onboarding_v1'->>'selectedPlan';
    if choix='bingoo_pro' then return 'pro'; end if;
    if choix in ('bingoo_build','bingoo_studio') then return 'build'; end if;
  end if;
  return 'free';
end $function$;
