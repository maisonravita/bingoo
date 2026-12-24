-- Budget évolutif (24 déc. 2026) : le budget IA du jour grandit avec l'argent réellement encaissé (frais et remboursements déduits), sous un plafond global autorisé.
create table if not exists public.encaissements (id text primary key, workspace_id uuid references public.workspaces(id) on delete set null, net_eur numeric not null, at timestamptz not null);
alter table public.encaissements enable row level security;
revoke all on public.encaissements from anon, authenticated;
grant all on public.encaissements to service_role;
create index if not exists encaissements_at on public.encaissements (at);

-- Une seule vérité pour le moteur, la vente et l'administration.
-- ia_plafond_jour : base (visiteurs, premières ventes ; 0 = tout en pause). ia_plafond_global_jour : jamais dépassé ; absent = pas de croissance.
-- budget_depuis : début du compte des ventes. budget_part : part des ventes nettes réinvestie (0,25).
create or replace function public.ia_plafond_du_jour() returns jsonb language plpgsql stable security definer set search_path to 'public'
as $f$
declare
  lire constant text := '^\s*\d+([.,]\d+)?\s*$'; v jsonb; base numeric := 5; glob numeric; part numeric := 0.25; depuis timestamptz; net numeric := 0; avant numeric := 0; caisse numeric := 0;
  jour timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
begin
  select coalesce(jsonb_object_agg(name, value), '{}') into v from app_secrets where name in ('ia_plafond_jour', 'ia_plafond_global_jour', 'budget_part', 'budget_depuis');
  if v->>'ia_plafond_jour' ~ lire then base := replace(trim(v->>'ia_plafond_jour'), ',', '.')::numeric; end if;
  if v->>'ia_plafond_global_jour' ~ lire then glob := replace(trim(v->>'ia_plafond_global_jour'), ',', '.')::numeric; end if;
  if v->>'budget_part' ~ lire then part := least(0.6, replace(trim(v->>'budget_part'), ',', '.')::numeric); end if;
  if coalesce(v->>'budget_depuis', '') <> '' then
    depuis := (v->>'budget_depuis')::timestamptz;
    select coalesce(sum(net_eur), 0) into net from encaissements where at >= depuis;
    select coalesce(sum(cost_eur), 0) into avant from ai_usage where workspace_id is not null and at >= depuis and at < jour;
    caisse := greatest(0, part * net - avant);
  end if;
  return jsonb_build_object('base', base, 'global', glob, 'part', part, 'net', round(net, 2), 'depense_avant', round(avant, 2), 'caisse', round(caisse, 2),
    'plafond', case when base <= 0 then 0 when glob is null then base else round(least(glob, base + caisse), 2) end);
end $f$;
revoke all on function public.ia_plafond_du_jour() from public, anon, authenticated;
grant execute on function public.ia_plafond_du_jour() to service_role;

-- Dépense chez Anthropic seulement (HeyGen et les images se paient ailleurs)
create or replace function public.ia_depense_anthropic(p_since timestamptz) returns numeric language sql stable security definer set search_path to 'public'
as $f$ select coalesce(sum(cost_eur), 0) from ai_usage where at >= p_since and model <> 'heygen' and model not like 'fal-ai/%' $f$;
revoke all on function public.ia_depense_anthropic(timestamptz) from public, anon, authenticated;
grant execute on function public.ia_depense_anthropic(timestamptz) to service_role;

-- L'administration montre le plafond réellement appliqué aujourd'hui
do $do$
declare d text := pg_get_functiondef('public.admin_ia_credit()'::regprocedure); r text;
begin
  if position('budget_jour' in d) > 0 then return; end if;
  r := replace(d, $a$'reserve', ($a$, $a$'budget_jour', public.ia_plafond_du_jour(), 'reserve', ($a$);
  if r = d then raise exception 'admin_ia_credit : texte inattendu'; end if; execute r;
end $do$;
