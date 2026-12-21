-- Vidéos UGC : montage avec les vrais écrans du SaaS (scripts/ugc-montage.mjs)
alter table public.ugc_videos add column if not exists montage_url text, add column if not exists montage_at timestamptz, add column if not exists montage_erreur text;
