-- C8 (appliquée en base le 12 déc. 2026) : fermer les fonctions à accès élevé qui n'ont pas besoin d'être ouvertes, sans rien casser.
-- Méthode : chaque fonction cherchée dans tout le code client (src, qg, extension, public, api, scripts) et serveur ;
-- les pages qui exigent une session (comptes et invités, rôle authenticated) distinguées des pages publiques (rôle anon).
-- Résultat vérifié : fonctions ouvertes aux visiteurs sans session 58 → 10 (toutes utilisées par des pages publiques),
-- ouvertes aux comptes 94 → 81. Test : visiteur refusé sur saas_ile et radar_roi, compte accepté sur saas_ile, page publique intacte.
do $$
declare r record;
begin
  -- A) Appelées seulement par le serveur (rôle service) ou par personne
  for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef and p.proname = any (array['attrey_stats','bench_signaux','pro_stats','radar_roi','saas_libre','saas_marches_niche','saas_marque_blanche','saas_niche_detail','saas_notoriete_rediriger','saas_paye','saas_pour_moi','saas_pour_moi2','site_stats'])
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.f);
    execute format('grant execute on function %s to service_role', r.f);
  end loop;
  -- B) Appelées seulement depuis des pages avec session
  for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef and p.proname = any (array['ai_month','ai_overview','duree_construction','saas_a_copier','saas_a_vendre','saas_acces','saas_apercu','saas_api_cle_creer','saas_app_sources','saas_apps_monde','saas_bourse_fils','saas_bourse_liste','saas_canaux_tendance','saas_carte','saas_ce_qui_marche','saas_classement','saas_decouvrir','saas_demandes_liste','saas_email_body','saas_emails_de','saas_emails_niche','saas_endormi_de','saas_endormis','saas_idees','saas_ile','saas_leaders','saas_micro_detail','saas_micro_stats','saas_notoriete_de','saas_pour_moi3','saas_pour_moi_apercu','saas_pour_moi_floute','saas_pubs_de','saas_pubs_niche','saas_recherche','saas_reussites','saas_secteurs_stats','saas_stats_entete','saas_tiktok_marche'])
  loop
    execute format('revoke execute on function %s from public, anon', r.f);
    execute format('grant execute on function %s to authenticated, service_role', r.f);
  end loop;
end $$;
