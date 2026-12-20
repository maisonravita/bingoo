-- Appliquée via MCP le 20 déc. 2026 : saas_copiabilite_maj() n'écrit plus que les fiches dont la note ou les raisons
-- changent (avant : toutes les fiches chaque nuit, dépassement de temps chaque nuit depuis le 17 déc.).
-- Tâche de nuit bingoo-explorer-copiabilite : statement_timeout porté à 20 min (cron.alter_job).
-- Corps complet de la fonction : voir l'historique des migrations Supabase (copiabilite_seulement_si_change).
select 1;
