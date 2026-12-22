-- Offre gratuite : 1 projet (plafond déjà prévu), refusé à tort par le déclencheur : la conception échouait.
do $d$ declare def text := pg_get_functiondef('public.bingoo_v1_dossier_limite'::regproc); neuf text; begin
  neuf := replace(def, 'if f not in (''pro'',''build'') then', 'if f not in (''free'',''pro'',''build'') then');
  if neuf = def then raise exception 'dossier_limite inchangé'; end if;
  execute neuf;
  -- Une niche choisie : fourchette élargie (de 5 fois moins à 5 fois plus que l'objectif), les plus proches d'abord
  def := pg_get_functiondef('public.onboarding_saas_cibles_v2'::regproc);
  neuf := replace(def, 'where r.revenu_30j between prm.cible*0.5 and prm.cible*1.5', 'where r.revenu_30j between prm.cible*(case when prm.cat is null then 0.5 else 0.2 end) and prm.cible*(case when prm.cat is null then 1.5 else 5 end)');
  if neuf = def then raise exception 'cibles_v2 inchangé'; end if;
  execute neuf;
end $d$;
