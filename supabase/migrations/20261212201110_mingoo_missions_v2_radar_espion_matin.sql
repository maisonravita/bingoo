-- Missions v2 : types radar et espion (données déjà collectées, lues sans IA) + bilan du matin par e-mail (8 h 05 Paris en hiver).
alter table public.mingoo_missions_v2 drop constraint mingoo_missions_v2_kind_check;
alter table public.mingoo_missions_v2 add constraint mingoo_missions_v2_kind_check check (kind in ('fournisseurs','opportunites','publicites','radar','espion'));
select cron.schedule('mingoo-missions-v2-matin', '5 7 * * *',
  $$select net.http_post(url := 'https://fbsjbnnmzazylmquzryo.supabase.co/functions/v1/v/matin',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-key', (select value from public.app_secrets where name = 'cron_key')),
    body := '{}'::jsonb, timeout_milliseconds := 60000)$$);
