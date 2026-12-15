-- Appliquée via MCP le 9 déc. 2026 avec l'accord de Jean (« radar etc c'est l'ancien bingoo tu peux supprimer »).
-- Copie hors base vérifiée : artefact « sauvegarde-dgfip » (exécution 48422046485, 233 622 lignes, 0 écart), une ligne JSON
-- par SCI. Restauration : recréer la table (20261108000002_dgfip_sci.sql), puis pour chaque ligne
--   insert into dgfip_sci select * from json_populate_record(null::dgfip_sci, '<ligne>'::json);
drop function if exists public.sci_a_prospecter(uuid, text[], int, int);
drop table if exists public.dgfip_sci;
