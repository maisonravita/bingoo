-- Vitrine 3D (29 nov. 2026) : les objets flottants d'un métier (ciseaux et rasoir pour un barbier…), créés une seule fois
-- (images détourées, environ 0,17 €) puis réutilisés pour toutes les vidéos de ce métier. Lus et écrits par le serveur seulement.
create table if not exists public.objets_3d (
  metier text primary key,
  libelle text not null default '',
  images jsonb not null default '[]'::jsonb,
  at timestamptz not null default now()
);
alter table public.objets_3d enable row level security;
