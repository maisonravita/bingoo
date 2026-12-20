-- Appliquée via MCP le 20 déc. 2026 (create_workspace_sans_doublon) : create_workspace prend un verrou par membre et rend
-- l'espace qu'il a créé il y a moins de 2 minutes au lieu d'en créer un autre (bug : 4 espaces en 0,4 s à l'inscription).
select 1;
