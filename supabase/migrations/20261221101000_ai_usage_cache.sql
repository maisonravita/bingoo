alter table public.ai_usage add column if not exists cache_lu integer not null default 0, add column if not exists cache_ecrit integer not null default 0;
