-- Le bilan de santé de la base n'était plus calculé depuis le 19 décembre (tâche éteinte) : l'alarme de nuit ne disait plus rien d'utile.
select cron.alter_job(jobid, active := true) from cron.job where jobname = 'bingoo-sante';
-- Il contrôlait l'ancien catalogue : il contrôle maintenant ce que voit un nouvel inscrit (deux opportunités livrables pour chaque objectif).
do $do$
declare d text := pg_get_functiondef('public.bingoo_sante_calcul()'::regprocedure); r text;
begin
  r := regexp_replace(d, 'json_build_object\(''nom'', ''Applis mobiles affichables''.*?::regclass\)\),', '');
  r := regexp_replace(r, 'json_build_object\(''nom'', ''Base Explorer.*?statut = ''ok''\)\),', '');
  r := regexp_replace(r, 'json_build_object\(''nom'', ''Trouver mon SaaS.*?> 0, ''grave'', true\)',
    'json_build_object(''nom'', ''Opportunités proposées à un nouvel inscrit'', ''ok'', (select bool_and(jsonb_array_length(onboarding_saas_cibles_v2(jsonb_build_object(''objectif'', o, ''cartes'', true))->''lignes'') >= 2) from unnest(array[1000, 5000, 20000]) o), ''grave'', true)');
  if r = d or r like '%Applis mobiles%' or r like '%Trouver mon SaaS%' or r like '%au-dessus de 60 000%' or r not like '%Validateur%' or r not like '%IA répond%' then raise exception 'bilan de santé : remplacement inattendu'; end if;
  execute r;
end $do$;
-- Appel d'une route retirée (archive TrustMRR) toutes les 15 minutes : éteint, aucune donnée touchée.
update public.cron_dispatch set actif = false where jobname = 'bingoo-explorer-trustmrr';
