-- Le robot part dans la minute qui suit une construction ou une modification (avant : toutes les dix minutes, un membre attendait jusqu'à un quart d'heure).
-- Au plus un lancement toutes les trois minutes ; GitHub n'en exécute qu'un à la fois.
create or replace function public.verif_a_la_demande() returns text language plpgsql security definer set search_path to 'public' as $function$
declare jeton text; dernier timestamptz; a_faire int;
begin
  select count(*) into a_faire from saas_apps
   where (statut = 'pret' and maj < now() - interval '20 seconds'
          and (verif is null or coalesce((verif->>'version')::int, -1) <> version
               or (verif->>'phase' = 'en_cours' and jsonb_array_length(coalesce(verif->'en_reparation', '[]'::jsonb)) = 0)))
      or (brouillon->'_test'->>'phase' = 'en_cours' and jsonb_array_length(coalesce(brouillon->'_test'->'en_reparation', '[]'::jsonb)) = 0
          and maj < now() - interval '20 seconds');
  if a_faire = 0 then return 'rien à vérifier'; end if;
  select value into jeton from app_secrets where name = 'github_dispatch_token';
  if jeton is null or jeton = '' then return 'pas de jeton'; end if;
  select (value)::timestamptz into dernier from app_secrets where name = 'verif_dernier_lancement';
  if dernier is not null and dernier > now() - interval '3 minutes' then return 'déjà lancé'; end if;
  insert into app_secrets(name, value) values ('verif_dernier_lancement', now()::text) on conflict (name) do update set value = excluded.value;
  perform net.http_post(
    url := 'https://api.github.com/repos/maisonravita/bingoo/actions/workflows/verif-apps.yml/dispatches',
    body := jsonb_build_object('ref', 'main'),
    headers := jsonb_build_object('Authorization', 'Bearer ' || jeton, 'Accept', 'application/vnd.github+json', 'X-GitHub-Api-Version', '2022-11-28', 'User-Agent', 'bingoo-verif', 'Content-Type', 'application/json'),
    timeout_milliseconds := 20000);
  return 'robot lancé (' || a_faire || ' à vérifier)';
end $function$;
revoke all on function public.verif_a_la_demande() from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('bingoo-verif-demande', '* * * * *', 'select public.verif_a_la_demande()'); end if; end $$;
