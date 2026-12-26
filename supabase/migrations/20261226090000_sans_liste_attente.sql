-- Jean, 26 déc. 2026 : plus de liste d'attente. On vend ou on dit simplement que l'achat est en pause ; la réservation de 30 minutes pendant le paiement reste.
create or replace function public.reserver_achat(p_ws uuid, p_places int, p_email text) returns jsonb language plpgsql security definer set search_path to 'public'
as $f$
declare ouverts int;
begin
  perform pg_advisory_xact_lock(hashtext('reserver_achat'));
  select count(*) into ouverts from saas_relances where type = 'achat-ouvert' and at > now() - interval '32 minutes' and workspace_id <> p_ws;
  if ouverts < greatest(p_places, 0) then
    insert into saas_relances (workspace_id, type, at) values (p_ws, 'achat-ouvert', now()) on conflict (workspace_id, type) do update set at = excluded.at;
    return jsonb_build_object('ok', true);
  end if;
  delete from saas_relances where workspace_id = p_ws and type = 'achat-ouvert';
  return jsonb_build_object('ok', false);
end $f$;
revoke all on function public.reserver_achat(uuid, int, text) from public, anon, authenticated;
grant execute on function public.reserver_achat(uuid, int, text) to service_role;
