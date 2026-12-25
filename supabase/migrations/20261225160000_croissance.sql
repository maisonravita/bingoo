-- Accompagner un pic de demande (25 déc. 2026) : plafond qui suit les ventes, réservation atomique avant paiement, liste d'attente, SaaS arrêtés sans prélever leurs clients, préavis avant effacement.

-- 1. ia_plafond_global_jour n'est plus qu'un départ : chaque client payant des trois derniers jours l'élève de 6 € (coût maximal d'une livraison). La dépense reste bornée par l'argent encaissé (caisse).
create or replace function public.ia_plafond_du_jour() returns jsonb language plpgsql stable security definer set search_path to 'public'
as $f$
declare
  lire constant text := '^\s*\d+([.,]\d+)?\s*$'; v jsonb; base numeric := 5; glob numeric; part numeric := 0.25; depuis timestamptz; net numeric := 0; avant numeric := 0; caisse numeric := 0; recents int := 0;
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
    select count(*) into recents from (select workspace_id from encaissements where at >= greatest(depuis, now() - interval '3 days') and workspace_id is not null group by 1 having sum(net_eur) > 0) x;
    if glob is not null then glob := greatest(glob, base + 6 * recents); end if;
  end if;
  return jsonb_build_object('base', base, 'global', glob, 'part', part, 'net', round(net, 2), 'depense_avant', round(avant, 2), 'caisse', round(caisse, 2), 'clients_recents', recents,
    'plafond', case when base <= 0 then 0 when glob is null then base else round(least(glob, base + caisse), 2) end);
end $f$;
revoke all on function public.ia_plafond_du_jour() from public, anon, authenticated;
grant execute on function public.ia_plafond_du_jour() to service_role;

-- 2. Liste d'attente gratuite. invite_at : prévenu qu'une place est gardée pour lui pendant 24 heures.
create table if not exists public.attente_premium (workspace_id uuid primary key references public.workspaces(id) on delete cascade, email text not null, at timestamptz not null default now(), invite_at timestamptz);
alter table public.attente_premium enable row level security;
revoke all on public.attente_premium from anon, authenticated;
grant all on public.attente_premium to service_role;
create index if not exists attente_premium_at on public.attente_premium (at) where invite_at is null;

-- 3. Une place est prise avant d'ouvrir le paiement, un membre à la fois : 500 clics au même instant ne peuvent pas prendre 4 places à 500.
-- p_places : clients que Bingoo peut encore livrer et payer (capacite.mjs), paiements déjà ouverts compris. Refusé : inscrit sur la liste, avec son rang.
create or replace function public.reserver_achat(p_ws uuid, p_places int, p_email text) returns jsonb language plpgsql security definer set search_path to 'public'
as $f$
declare ouverts int; invites int; devant int; moi attente_premium; invite boolean;
begin
  perform pg_advisory_xact_lock(hashtext('reserver_achat'));
  select * into moi from attente_premium where workspace_id = p_ws;
  invite := coalesce(moi.invite_at > now() - interval '24 hours', false);
  select count(*) into ouverts from saas_relances where type = 'achat-ouvert' and at > now() - interval '32 minutes' and workspace_id <> p_ws;
  select count(*) into invites from attente_premium a where a.invite_at > now() - interval '24 hours' and a.workspace_id <> p_ws
    and not exists (select 1 from saas_relances r where r.workspace_id = a.workspace_id and r.type = 'achat-ouvert' and r.at > now() - interval '32 minutes');
  select count(*) into devant from attente_premium a where a.invite_at is null and a.workspace_id <> p_ws and (moi.at is null or moi.invite_at is not null or a.at < moi.at);
  if ouverts + (case when invite then 0 else invites + devant end) < greatest(p_places, 0) then
    insert into saas_relances (workspace_id, type, at) values (p_ws, 'achat-ouvert', now()) on conflict (workspace_id, type) do update set at = excluded.at;
    return jsonb_build_object('ok', true);
  end if;
  delete from saas_relances where workspace_id = p_ws and type = 'achat-ouvert';
  insert into attente_premium (workspace_id, email) values (p_ws, p_email)
    on conflict (workspace_id) do update set email = excluded.email, at = case when attente_premium.invite_at is null then attente_premium.at else now() end, invite_at = case when invite then attente_premium.invite_at else null end;
  return jsonb_build_object('ok', false, 'rang', devant + 1);
end $f$;
revoke all on function public.reserver_achat(uuid, int, text) from public, anon, authenticated;
grant execute on function public.reserver_achat(uuid, int, text) to service_role;

-- Les premiers de la liste, dans l'ordre d'arrivée, autant que de places vraiment libres
create or replace function public.inviter_attente(p_places int) returns setof public.attente_premium language plpgsql security definer set search_path to 'public'
as $f$
declare libres int;
begin
  perform pg_advisory_xact_lock(hashtext('reserver_achat'));
  select greatest(p_places, 0)
    - (select count(*) from saas_relances where type = 'achat-ouvert' and at > now() - interval '32 minutes')
    - (select count(*) from attente_premium a where a.invite_at > now() - interval '24 hours' and not exists (select 1 from saas_relances r where r.workspace_id = a.workspace_id and r.type = 'achat-ouvert' and r.at > now() - interval '32 minutes')) into libres;
  return query update attente_premium set invite_at = now() where workspace_id in (select workspace_id from attente_premium where invite_at is null order by at limit least(greatest(libres, 0), 50)) returning *;
end $f$;
revoke all on function public.inviter_attente(int) from public, anon, authenticated;
grant execute on function public.inviter_attente(int) to service_role;

-- 4. Place prise par les fichiers (vidéos surtout)
create or replace function public.bingoo_stockage_mo() returns numeric language sql stable security definer set search_path to 'public', 'storage'
as $f$ select coalesce(round(sum((metadata->>'size')::bigint) / 1048576.0, 1), 0) from storage.objects $f$;
revoke all on function public.bingoo_stockage_mo() from public, anon, authenticated;
grant execute on function public.bingoo_stockage_mo() to service_role;

-- 5. Créateur dont l'abonnement est arrêté ou impayé depuis plus de 5 jours : ses clients ne sont plus prélevés (clients-suspendus.ts)…
create or replace function public.saas_proprio_arrete(p_ws uuid) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select exists (select 1 from workspaces w where w.id = p_ws and coalesce(w.plan,'') <> 'fondateur' and (
    (w.plan_status in ('past_due','unpaid') and w.impaye_depuis < now() - interval '5 days')
    or (w.plan_status in ('canceled','incomplete_expired') and coalesce(w.period_end, w.created_at) < now() - interval '5 days')));
$f$;
-- … et son SaaS reste ouvert tant qu'un de ses clients a payé la période en cours, 35 jours au plus.
create or replace function public.saas_proprio_suspendu(p_ws uuid) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select saas_proprio_arrete(p_ws) and not exists (select 1 from workspaces w join saas_apps a on a.workspace_id = w.id join saas_app_users u on u.app_id = a.id
    where w.id = p_ws and coalesce(w.impaye_depuis, w.period_end, w.created_at) > now() - interval '35 days'
      and u.abonnement->>'statut' = 'active' and nullif(u.abonnement->>'fin_periode', '')::timestamptz > now());
$f$;
revoke all on function public.saas_proprio_arrete(uuid) from public, anon, authenticated;
revoke all on function public.saas_proprio_suspendu(uuid) from public, anon, authenticated;
grant execute on function public.saas_proprio_arrete(uuid), public.saas_proprio_suspendu(uuid) to service_role;

-- 6. Rien n'est effacé sans préavis : le dernier avis (« effacement-7 ») doit être parti depuis six jours au moins.
do $do$
declare d text := pg_get_functiondef('public.purge_old_data()'::regprocedure); a text := 'coalesce(w.period_end, w.created_at) < now() - interval ''90 days'')';
begin
  if position('effacement-7' in d) = 0 then
    if position(a in d) = 0 then raise exception 'purge_old_data a changé : à relire'; end if;
    execute replace(d, a, left(a, -1) || E'\n         and exists (select 1 from saas_relances r where r.workspace_id = w.id and r.type = ''effacement-7'' and r.at < now() - interval ''6 days'' and r.at > coalesce(w.period_end, w.created_at)))');
  end if;
end $do$;
