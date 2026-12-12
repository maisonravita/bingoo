-- Explorer v2 (lot C4), appliquée en base le 12 déc. 2026.
-- 1) Entreprises aux revenus vérifiés (TrustMRR) copiées depuis la bibliothèque `saas` : 10 569 lignes, 13 Mo.
--    Elles survivent au ménage de la bibliothèque (décision de Jean : garder TrustMRR comme source complémentaire).
-- 2) Cache partagé des recherches actualisées (informations publiques du web), 7 jours.
create table public.explorer_reussites_v2 (
  domaine text primary key,
  nom text, categorie text, pays text, tags text[],
  fait text, pour_qui text, probleme text,
  revenu_30j numeric, croissance_30j text, prix text, fonde date,
  source text, verifie_at timestamptz, a_vendre boolean default false,
  recherche tsvector
);
insert into public.explorer_reussites_v2 (domaine, nom, categorie, pays, tags, fait, pour_qui, probleme, revenu_30j, croissance_30j, prix, fonde, source, verifie_at, a_vendre)
select distinct on (s.domaine) s.domaine, s.nom, s.categorie, coalesce(s.pays, s.succes->>'pays'), s.tags,
  s.pitch_fr->>'fait', s.pitch_fr->>'pour_qui', s.succes->>'probleme',
  case when s.succes->>'revenu_30j' ~ '^[0-9.]+$' then (s.succes->>'revenu_30j')::numeric end, s.succes->>'croissance_30j', left(s.succes->>'prix', 200),
  case when s.succes->>'fonde' ~ '^\d{4}-\d{2}-\d{2}$' then (s.succes->>'fonde')::date end,
  s.succes->>'source', case when s.succes->>'verifie_at' ~ '^\d{4}-\d{2}-\d{2}T' then (s.succes->>'verifie_at')::timestamptz end,
  coalesce((s.trustmrr->'vente'->>'a_vendre')::boolean, false)
from public.saas s
where s.domaine is not null and s.succes->>'type' = 'revenu_verifie'
order by s.domaine, (s.succes->>'verifie_at') desc nulls last;
update public.explorer_reussites_v2 set recherche = to_tsvector('simple', coalesce(nom,'') || ' ' || coalesce(categorie,'') || ' ' || coalesce(array_to_string(tags,' '),'') || ' ' || coalesce(fait,'') || ' ' || coalesce(pour_qui,'') || ' ' || coalesce(probleme,''));
create index explorer_reussites_v2_recherche on public.explorer_reussites_v2 using gin (recherche);
create index explorer_reussites_v2_revenu on public.explorer_reussites_v2 (revenu_30j desc nulls last);
alter table public.explorer_reussites_v2 enable row level security;
revoke all on public.explorer_reussites_v2 from public, anon, authenticated;
grant all on public.explorer_reussites_v2 to service_role;

create table public.explorer_cache_v2 (
  cle text primary key,
  type text not null check (type in ('idees','marches','fournisseurs','tendances')),
  q text not null, resultats jsonb not null default '[]', simule boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.explorer_cache_v2 enable row level security;
revoke all on public.explorer_cache_v2 from public, anon, authenticated;
grant all on public.explorer_cache_v2 to service_role;
