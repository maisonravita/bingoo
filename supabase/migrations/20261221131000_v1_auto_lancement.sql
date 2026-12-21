-- Une seule construction Bingoo Build en cours par espace (deux lancements simultanés ne paient jamais deux constructions)
create unique index if not exists build_v1_jobs_une_en_cours on public.build_v1_jobs (workspace_id) where statut = 'en_cours';

-- Minute : le lancement automatique après paiement (Premium) avance même page fermée
create or replace function public.cron_minute()
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  begin perform public.cron_dispatch_run(); exception when others then raise warning 'dispatch : %', sqlerrm; end;
  begin perform public.saas_apps_garde(); exception when others then raise warning 'apps_garde : %', sqlerrm; end;
  begin
    if exists (select 1 from public.saas_projets where statut in ('attente_analyse', 'en_cours'))
       or exists (select 1 from public.saas_apps where brouillon is not null and brouillon->>'type' = 'site'
                  and brouillon->'site'->'page' is null and brouillon->'site'->'page_live' is null
                  and maj < now() - interval '3 minutes' and maj > now() - interval '60 minutes') then
      perform net.http_post(
        url := 'https://fbsjbnnmzazylmquzryo.supabase.co/functions/v1/r/saas-lancement-cron',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', (select value from public.app_secrets where name = 'cron_key')),
        body := '{}'::jsonb, timeout_milliseconds := 10000);
    end if;
  exception when others then raise warning 'lancement : %', sqlerrm; end;
  -- Bingoo Build : une construction en cours dont personne ne s'occupe (verrou expiré) reprend
  begin
    if exists (select 1 from public.build_v1_jobs where statut = 'en_cours' and (verrou is null or verrou < now())) then
      perform net.http_post(
        url := 'https://fbsjbnnmzazylmquzryo.supabase.co/functions/v1/r/build-v1-tour',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', (select value from public.app_secrets where name = 'cron_key')),
        body := '{}'::jsonb, timeout_milliseconds := 10000);
    end if;
  exception when others then raise warning 'build_v1 : %', sqlerrm; end;
  -- Bingoo Premium : lancement automatique après paiement (analyse, construction, vidéos de lancement)
  begin
    if exists (select 1 from public.workspaces where profile->'onboarding_v1'->'auto'->>'demande' is not null
               and coalesce(profile->'onboarding_v1'->'auto'->>'etat','') not in ('fini','erreur','stop','hors_offre','projet_a_choisir')) then
      perform net.http_post(
        url := 'https://fbsjbnnmzazylmquzryo.supabase.co/functions/v1/r/v1-auto',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', (select value from public.app_secrets where name = 'cron_key')),
        body := '{}'::jsonb, timeout_milliseconds := 10000);
    end if;
  exception when others then raise warning 'v1_auto : %', sqlerrm; end;
end $function$;
