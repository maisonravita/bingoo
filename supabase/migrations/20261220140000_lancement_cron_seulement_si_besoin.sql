-- Appliquée via MCP le 20 déc. 2026 (lancement_cron_seulement_si_besoin) : cron_minute() n'appelle r/saas-lancement-cron
-- que s'il y a un projet en attente ou en cours, ou une page de site bloquée ; la tâche 75 (chaque minute) est en pause.
-- Rétablir l'ancienne tâche : select cron.alter_job(75, active := true);
select 1;
