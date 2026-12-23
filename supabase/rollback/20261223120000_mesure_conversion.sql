drop function if exists public.saas_app_etape(uuid, text, uuid, text, text, text);
drop table if exists public.saas_app_etapes;
alter table public.saas_app_users drop column if exists etapes;
