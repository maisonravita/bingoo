drop function if exists public.ia_rattacher(uuid, text, text);
drop function if exists public.ia_regler(uuid, numeric, boolean);
drop function if exists public.ia_reserver(uuid, text, numeric, numeric, text, text);
drop table if exists public.ia_engagements;
drop index if exists public.ai_usage_projet;
alter table public.ai_usage drop column if exists contexte;
