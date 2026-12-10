-- Appliquée via MCP le 9 déc. 2026 avec l'accord de Jean. Copies hors base vérifiées avant : artefacts « sauvegarde-base »
-- (exécution 48419101451 : 889 541 relevés de notoriété, 0 écart) et « sauvegarde-projets » (exécution 48410104313).
-- Base : 557 Mo → 464 Mo.
do $$ begin
  if public.saas_notoriete_ecarts() <> 0 then raise exception 'écarts de notoriété : arrêt'; end if;
end $$;
truncate public.saas_notoriete;
drop index if exists public.saas_ok_croissance;            -- doublon exact de saas_ok_croissance_idx
drop table if exists public.sauvegarde_moteur_central;
