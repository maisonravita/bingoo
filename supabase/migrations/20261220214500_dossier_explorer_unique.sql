-- Un seul dossier par SaaS d'inspiration et par espace : deux appels simultanés créaient un doublon (qui comptait comme un 2e projet).
delete from public.dossiers_projet d
 where d.origine='explorer' and d.app_id is null
   and not exists (select 1 from public.dossier_decisions x where x.dossier_id=d.id)
   and exists (select 1 from public.dossiers_projet o where o.workspace_id=d.workspace_id and o.origine='explorer' and o.reference=d.reference and (o.created_at, o.id) < (d.created_at, d.id));
create unique index if not exists dossiers_projet_explorer_unique on public.dossiers_projet (workspace_id, reference) where origine='explorer';
