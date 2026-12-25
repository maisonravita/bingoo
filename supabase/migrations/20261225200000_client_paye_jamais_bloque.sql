-- Un client qui a payé est toujours livré (Jean, 25 déc. 2026) : sa livraison peut coûter 7,14 € (vidéos et reprises comprises), plus que les 5 € de base du jour.
-- Tant qu'il n'est pas livré, le plafond du jour laisse passer ce qu'il lui reste à dépenser (7,50 € au plus en tout, jamais plus), même avant que Stripe ait confirmé l'encaissement net.
create or replace function public.ia_reste_a_livrer() returns table (clients int, eur numeric) language sql stable security definer set search_path to 'public' as $f$
  select count(*)::int, coalesce(sum(greatest(0, 7.5 - coalesce((select sum(u.cost_eur) from ai_usage u where u.workspace_id = p.workspace_id and u.at >= p.at), 0))), 0)
  from (select r.workspace_id, min(r.at) as at from saas_relances r where r.type like 'paiement-%' and r.at > now() - interval '30 days' group by 1) p join workspaces w on w.id = p.workspace_id
  where w.plan_status = 'active' and coalesce(w.profile->'onboarding_v1'->'auto'->>'etat', '') not in ('fini', 'stop', 'hors_offre');
$f$;
revoke all on function public.ia_reste_a_livrer() from public, anon, authenticated;
grant execute on function public.ia_reste_a_livrer() to service_role;
do $do$
declare d text := pg_get_functiondef('public.ia_plafond_du_jour()'::regprocedure);
  a text := 'case when base <= 0 then 0 when glob is null then base else round(least(glob, base + caisse), 2) end'; v text := 'caisse numeric := 0;';
  r text := '  return jsonb_build_object(';
begin
  if position('ia_reste_a_livrer' in d) = 0 then
    if position(a in d) = 0 or position(v in d) = 0 or position(r in d) = 0 then raise exception 'ia_plafond_du_jour a changé : à relire'; end if;
    d := replace(d, v, v || ' promis int := 0; reste numeric := 0; du_jour numeric := 0;');
    d := replace(d, r, E'  select clients, eur into promis, reste from ia_reste_a_livrer();\n  if promis > 0 then select coalesce(sum(cost_eur), 0) into du_jour from ai_usage where at >= jour; if glob is not null then glob := greatest(glob, base + 7.5 * promis); end if; end if;\n' || r || '''a_livrer'', promis, ''reste_a_livrer'', round(reste, 2), ');
    execute replace(d, a, 'case when base <= 0 then 0 else round(greatest(case when glob is null then base else least(glob, base + caisse) end, case when promis > 0 then du_jour + reste else 0 end), 2) end');
  end if;
end $do$;

-- Lectures lourdes de l'API : une requête qui relit de gros contenus à chaque passage (cause du dépassement de trafic de décembre). Total cumulé, en Mo lus en base.
create or replace function public.bingoo_lectures_lourdes() returns numeric language sql stable security definer set search_path to 'public', 'extensions' as $f$
  select coalesce(round(sum(shared_blks_hit + shared_blks_read) * 8 / 1024.0), 0) from pg_stat_statements
  where query like 'WITH pgrst_source AS ( SELECT%' and query ~ 'FROM "public"\."(saas_apps|saas_app_versions|saas_app_rows|saas_decortique|workspaces)"' and (shared_blks_hit + shared_blks_read) / greatest(calls, 1) > 100;
$f$;
revoke all on function public.bingoo_lectures_lourdes() from public, anon, authenticated;
grant execute on function public.bingoo_lectures_lourdes() to service_role;
