-- L'œil automatique : toutes les 10 min, Bingoo! lance le robot de vérification s'il reste des sites à regarder
-- (sans la clé GITHUB_ACTIONS_TOKEN dans les secrets, la route ne fait rien)
select cron.unschedule('bingoo-oeil-relance') where exists (select 1 from cron.job where jobname = 'bingoo-oeil-relance');
select cron.schedule('bingoo-oeil-relance', '3,13,23,33,43,53 * * * *', $$select net.http_post(url:='https://fbsjbnnmzazylmquzryo.supabase.co/functions/v1/r/oeil-relance', headers:=jsonb_build_object('content-type','application/json','x-cron-key',(select value from public.app_secrets where name='cron_key')), body:='{}'::jsonb, timeout_milliseconds:=30000)$$);
