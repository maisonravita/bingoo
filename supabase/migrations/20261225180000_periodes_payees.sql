-- Un client qui a payé garde son accès jusqu'au bout, même un an (Jean, 25 déc. 2026) : plus de limite à 35 jours, et rien n'est effacé avant 90 jours après la dernière période payée.
-- Achat unique (à vie) : un an d'accès depuis l'achat, et 90 jours au moins après l'arrêt du créateur.
create or replace function public.saas_fin_payee(p_ws uuid) returns timestamptz language sql stable security definer set search_path to 'public' as $f$
  select max(case when nullif(u.abonnement->>'fin_periode', '') is not null then (u.abonnement->>'fin_periode')::timestamptz
      when u.abonnement->>'unique' = 'true' then greatest(coalesce(nullif(u.abonnement->>'depuis', '')::timestamptz, u.at) + interval '1 year', coalesce(w.impaye_depuis, w.period_end, w.created_at) + interval '90 days') end)
  from workspaces w join saas_apps a on a.workspace_id = w.id join saas_app_users u on u.app_id = a.id where w.id = p_ws and u.abonnement->>'statut' = 'active';
$f$;
revoke all on function public.saas_fin_payee(uuid) from public, anon, authenticated;
grant execute on function public.saas_fin_payee(uuid) to service_role;
create or replace function public.saas_proprio_suspendu(p_ws uuid) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select saas_proprio_arrete(p_ws) and coalesce(saas_fin_payee(p_ws) <= now(), true);
$f$;
do $do$
declare d text := pg_get_functiondef('public.purge_old_data()'::regprocedure);
  a text := 'coalesce(w.period_end, w.created_at) < now() - interval ''90 days'''; b text := 'r.at > coalesce(w.period_end, w.created_at)'; f text := 'greatest(coalesce(w.period_end, w.created_at), saas_fin_payee(w.id))';
begin
  if position('saas_fin_payee' in d) = 0 then
    if position(a in d) = 0 or position(b in d) = 0 then raise exception 'purge_old_data a changé : à relire'; end if;
    execute replace(replace(d, a, f || ' < now() - interval ''90 days'''), b, 'r.at > ' || f);
  end if;
  -- Reprises de vidéos comprises, un client coûte 7,14 € au plus : le plafond global suit à 7,5 € par client
  d := pg_get_functiondef('public.ia_plafond_du_jour()'::regprocedure);
  if position('base + 7.5 * recents' in d) = 0 then
    if position('base + 6 * recents' in d) = 0 then raise exception 'ia_plafond_du_jour a changé : à relire'; end if;
    execute replace(d, 'base + 6 * recents', 'base + 7.5 * recents');
  end if;
end $do$;
