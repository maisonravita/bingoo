-- Méthode de construction v2 : direction artistique, références et essais de chaque écran, gardés entre deux passages
alter table public.build_v1_jobs add column if not exists plan jsonb;
