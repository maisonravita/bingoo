import { readFile } from "node:fs/promises";
// Utilise le même secret de déploiement que les fonctions existantes sans le journaliser.
const token=process.env.SUPABASE_ACCESS_TOKEN, ref=process.env.PROJECT_REF;
if(!token||!ref) { console.log("Catalogue V7 : déploiement ignoré (secret de déploiement absent).");process.exit(0); }
if(!/^[a-z0-9]{20}$/.test(ref))throw Error("Référence Supabase invalide");
async function sql(query){
 const r=await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`,{method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify({query})});
 if(!r.ok){const message=await r.json().catch(()=>({})); throw Error(`Catalogue V7 : SQL HTTP ${r.status} — ${String(message.message||message.error||"échec").slice(0,400)}`)}
 return r.json();
}
const [etat]=await sql("select to_regprocedure('public.explorer_catalogue_v7(uuid,jsonb)') is not null as installee, to_regclass('public.saas_liste') is not null as bibliotheque;");
if(!etat?.bibliotheque)throw Error("La vue protégée saas_liste n'est pas disponible : aucune permission modifiée.");
if(!etat.installee){
 const migration=await readFile(new URL("../../supabase/migrations/20261216150000_explorer_catalogue_v7.sql",import.meta.url),"utf8");
 await sql(migration);
 console.log("Migration catalogue V7 appliquée.");
}
const [freeReport]=await sql("select to_regclass('public.explorer_free_reports') is not null as installee;");
if(!freeReport?.installee){
 const migration=await readFile(new URL("../../supabase/migrations/20261216190000_explorer_one_free_report.sql",import.meta.url),"utf8");
 await sql(migration);
 console.log("Limite du rapport gratuit appliquée.");
}
// Installer la réservation de deux SaaS AVANT de publier le nouvel endpoint.
const [selection]=await sql("select to_regclass('public.onboarding_saas_previews') is not null as installee;");
if(!selection?.installee){
 const migration=await readFile(new URL("../../supabase/migrations/20261216230000_onboarding_two_saas.sql",import.meta.url),"utf8");
 await sql(migration);
 console.log("Réservation des deux fiches d'onboarding installée.");
}
const [selectionDroits]=await sql(`select
 c.relrowsecurity rls,
 not has_table_privilege('anon', c.oid, 'select,insert,update,delete') anon_refuse,
 not has_table_privilege('authenticated', c.oid, 'select,insert,update,delete') membre_refuse,
 has_table_privilege('service_role', c.oid, 'select') serveur_lit,
 has_table_privilege('service_role', c.oid, 'insert') serveur_insere
 from pg_class c where c.oid='public.onboarding_saas_previews'::regclass;`);
if(!selectionDroits?.rls||!selectionDroits.anon_refuse||!selectionDroits.membre_refuse||!selectionDroits.serveur_lit||!selectionDroits.serveur_insere)
 throw Error("Contrôle des accès à l'aperçu onboarding en échec.");
console.log("Réservation onboarding : table privée et droits service-role vérifiés.");
// Vérifie le contrat réel sans créer de compte ni réserver de fiches, sans journaliser de noms.
const [selectionSource]=await sql(`with src as materialized (select public.explorer_accueil_v3('{}'::jsonb) d),
 candidates as (select x from src cross join lateral jsonb_array_elements(d->'lignes') x)
 select count(distinct lower(regexp_replace(r.domaine,'^www[.]',''))) as verifiees
 from candidates c join public.explorer_reussites_v2 r on r.domaine=c.x->>'domaine'
 where r.verifie_at is not null and r.verifie_at<=now() and r.revenu_30j>0 and r.revenu_30j=(c.x->>'revenu_30j')::numeric;`);
if(Number(selectionSource?.verifiees)<2||!Number.isFinite(Number(selectionSource?.verifiees)))throw Error("Au moins deux vrais SaaS vérifiés requis dans la source d'onboarding.");
console.log("Source onboarding : " + selectionSource.verifiees + " candidats vérifiés dans l'échantillon global.");
// Installer l'algorithme de proximité avant la nouvelle version de v.
const [cible]=await sql("select to_regprocedure('public.onboarding_saas_cibles_v2(jsonb)') is not null and to_regprocedure('public.onboarding_saas_reservation_v2(uuid)') is not null as installee;");
if(!cible?.installee){
 const migration=await readFile(new URL("../../supabase/migrations/20261216233500_onboarding_objectif.sql",import.meta.url),"utf8");
 await sql(migration);
 console.log("Sélection par proximité d'objectif installée.");
}
const [cibleDroits]=await sql(`select
 not has_function_privilege('authenticated','public.onboarding_saas_cibles_v2(jsonb)','execute') membre_refuse,
 not has_function_privilege('anon','public.onboarding_saas_cibles_v2(jsonb)','execute') anon_refuse,
 not has_function_privilege('authenticated','public.onboarding_saas_reservation_v2(uuid)','execute') reservation_privee,
 has_function_privilege('service_role','public.onboarding_saas_cibles_v2(jsonb)','execute') serveur_autorise;`);
if(!cibleDroits?.membre_refuse||!cibleDroits?.anon_refuse||!cibleDroits?.reservation_privee||!cibleDroits?.serveur_autorise)throw Error("Droits de la sélection ciblée incorrects.");
const [controleCible]=await sql(`with d as materialized (select public.onboarding_saas_cibles_v2('{"objectif":3000,"cartes":true}'::jsonb) d),
 c as (select (x->>'revenu_30j')::numeric revenu,n from d cross join lateral jsonb_array_elements(d.d->'lignes') with ordinality t(x,n))
 select (d->>'total')::int total,(select count(*) from c) candidats,
   (select min(revenu) from c) min,(select max(revenu) from c) max,
   (select bool_and(revenu between 1500 and 4500) from c) fourchette_ok,
   (select count(*) from c a join c b on b.n=a.n+1 where abs(a.revenu-3000)>abs(b.revenu-3000)) ordre_erreurs
 from d;`);
if(Number(controleCible?.total)<2||Number(controleCible?.candidats)<2||!controleCible?.fourchette_ok||Number(controleCible?.ordre_erreurs)!==0)throw Error("Sélection cible 3 000 : contrôle réel en échec.");
console.log("Sélection cible 3 000 : ",JSON.stringify(controleCible));
// Installer la vitrine limitée sans modifier la fonction serveur centrale.
const [vitrine]=await sql("select to_regprocedure('public.onboarding_vitrine_v1(uuid)') is not null as installee;");
if(!vitrine?.installee){
 const migration=await readFile(new URL("../../supabase/migrations/20261217000000_onboarding_vitrine.sql",import.meta.url),"utf8");
 await sql(migration);
}
const [vitrineControle]=await sql(`select public.saas_compte_public() as catalogue_global,
 jsonb_array_length(public.onboarding_saas_cibles_v2('{"objectif":5000,"cartes":true}'::jsonb)->'lignes') as exemples,
 not has_function_privilege('anon','public.onboarding_vitrine_v1(uuid)','execute') as anon_refuse,
 has_function_privilege('authenticated','public.onboarding_vitrine_v1(uuid)','execute') as membre_autorise;`);
if(!Number.isFinite(Number(vitrineControle?.catalogue_global))||Number(vitrineControle?.catalogue_global)<1||Number(vitrineControle?.exemples)<1||!vitrineControle.anon_refuse||!vitrineControle.membre_autorise)
 throw Error("Compteur global ou vitrine onboarding indisponible.");
console.log("Vitrine onboarding : ",JSON.stringify(vitrineControle));
// Le choix explicite crée la réservation V3 ; une simple lecture est non mutante.
const [selectionClick]=await sql("select to_regprocedure('public.onboarding_selection_v3(uuid,jsonb,text)') is not null as installee;");
if(!selectionClick?.installee){
 const migration=await readFile(new URL("../../supabase/migrations/20261217010000_onboarding_selection_click.sql",import.meta.url),"utf8");
 await sql(migration);
}
const [selectionClickDroits]=await sql(`select
 not has_function_privilege('anon','public.onboarding_selection_v3(uuid,jsonb,text)','execute') as anon_refuse,
 has_function_privilege('authenticated','public.onboarding_selection_v3(uuid,jsonb,text)','execute') as membre_autorise,
 not has_table_privilege('authenticated','public.onboarding_saas_previews','select,insert,update,delete') as table_privee;`);
if(!selectionClickDroits?.anon_refuse||!selectionClickDroits?.membre_autorise||!selectionClickDroits?.table_privee)throw Error("Droits de la sélection au clic incorrects.");
console.log("Sélection au clic : droits vérifiés.");
// Vérifier l'ancienne vue avant de reproduire son seul prédicat d'accès dans l'index privé.
const [rapide]=await sql("select to_regclass('public.explorer_catalogue_v7_index') is not null as installee,pg_get_viewdef('public.saas_liste'::regclass,true) as definition;");
if(!rapide.installee){
  const vue=String(rapide.definition).toLowerCase().replace(/\bpublic\./g,"").replace(/\s+/g," ").trim();
  const fin=vue.slice(vue.lastIndexOf("from saas s")).replace(/[()]/g,"").replace(/\s+/g," ").trim().replace(/;$/,"");
  const attendu="from saas s left join saas_vitrine v on v.id = s.id where s.statut = 'ok'::text and select saas_acces as saas_acces or v.id is not null and select saas_liste_ok as saas_liste_ok";
  if(fin!==attendu || !vue.includes("s.domaine, s.nom, s.categorie, s.description, s.pays,")) throw Error("La définition des droits de saas_liste a changé : index non installé, droits préservés.");
  const migration=await readFile(new URL("../../supabase/migrations/20261216160000_explorer_catalogue_v7_rapide.sql",import.meta.url),"utf8");
  await sql(migration);
  console.log("Migration catalogue rapide appliquée.");
}
// Installer et contrôler les droits du lot 2 avant le nouveau code Edge.
const [v1Droits]=await sql("select to_regprocedure('public.bingoo_v1_droits(uuid)') is not null as installee;");
if(!v1Droits?.installee){
 const migration=await readFile(new URL("../../supabase/migrations/20261217110000_bingoo_v1_droits.sql",import.meta.url),"utf8");
 await sql(migration);
}
const [v1Controle]=await sql(`select
 not has_table_privilege('authenticated','public.bingoo_v1_usage','select,insert,update,delete') as journal_prive,
 not has_function_privilege('authenticated','public.bingoo_v1_reserver(uuid,text,text,text)','execute') as reservation_privee,
 has_function_privilege('service_role','public.bingoo_v1_reserver(uuid,text,text,text)','execute') as serveur_autorise,
 not has_function_privilege('authenticated','public.explorer_catalogue_v7_historique(uuid,jsonb)','execute') as ancien_catalogue_prive,
 has_function_privilege('authenticated','public.bingoo_v1_droits(uuid)','execute') as droits_membre,
 has_function_privilege('authenticated','public.bingoo_v1_publicites(uuid,text,integer)','execute') as pubs_membre;`);
if(!v1Controle || Object.values(v1Controle).some(x=>x!==true)) throw Error("Contrôle des nouveaux droits Bingoo V1 en échec.");
console.log("Bingoo V1 : journal privé et RPC contrôlées.");
// Installer la réservation Stripe avant le code de facturation; aucun encaissement
// n'est autorisé par cette migration (l'ouverture reste un choix de configuration).
const [billingV1]=await sql("select to_regclass('public.bingoo_v1_checkout') is not null and to_regclass('public.bingoo_v1_risk') is not null and to_regprocedure('public.bingoo_v1_mark_risk(uuid,uuid,text,text,text,text,boolean)') is not null and to_regprocedure('public.bingoo_v1_reserve_checkout(uuid,text)') is not null and to_regprocedure('public.bingoo_v1_apply_subscription(uuid,uuid,timestamptz,jsonb)') is not null as installee;");
if(!billingV1?.installee){
 const migration=await readFile(new URL("../../supabase/migrations/20261217120000_bingoo_v1_billing.sql",import.meta.url),"utf8");
 await sql(migration);
}
const [billingControle]=await sql(`select
 c.relrowsecurity rls,
 not has_table_privilege('anon', c.oid, 'select,insert,update,delete') anon_refuse,
 not has_table_privilege('authenticated', c.oid, 'select,insert,update,delete') membre_refuse,
 not has_function_privilege('anon','public.bingoo_v1_reserve_checkout(uuid,text)','execute') reservation_anon_refuse,
 not has_function_privilege('authenticated','public.bingoo_v1_reserve_checkout(uuid,text)','execute') reservation_membre_refuse,
 not has_function_privilege('anon','public.bingoo_v1_apply_subscription(uuid,uuid,timestamptz,jsonb)','execute') statut_anon_refuse,
 not has_function_privilege('authenticated','public.bingoo_v1_apply_subscription(uuid,uuid,timestamptz,jsonb)','execute') statut_membre_refuse,
 has_function_privilege('service_role','public.bingoo_v1_reserve_checkout(uuid,text)','execute') reservation_serveur,
 has_function_privilege('service_role','public.bingoo_v1_apply_subscription(uuid,uuid,timestamptz,jsonb)','execute') statut_serveur,
 not has_table_privilege('authenticated','public.bingoo_v1_risk','select,insert,update,delete') risque_membre_refuse,
 not has_table_privilege('anon','public.bingoo_v1_risk','select,insert,update,delete') risque_anon_refuse,
 not has_function_privilege('authenticated','public.bingoo_v1_mark_risk(uuid,uuid,text,text,text,text,boolean)','execute') risque_rpc_membre_refuse,
 not has_function_privilege('anon','public.bingoo_v1_mark_risk(uuid,uuid,text,text,text,text,boolean)','execute') risque_rpc_anon_refuse,
 has_function_privilege('service_role','public.bingoo_v1_mark_risk(uuid,uuid,text,text,text,text,boolean)','execute') risque_serveur
 from pg_class c where c.oid='public.bingoo_v1_checkout'::regclass;`);
if(!billingControle || Object.values(billingControle).some(x=>x!==true))throw Error("Contrôle des accès à la facturation V1 en échec.");
console.log("Facturation V1 : réservation et statut privés contrôlés.");

const [stat]=await sql(`select
 (select count(*) from pg_trigger where tgname='explorer_sync_trustmrr_v7' and not tgisinternal and tgenabled<>'D') as synchronisation_active,
 (select count(*) from pg_trigger where tgname in ('zz_explorer_catalogue_v7_saas','zz_explorer_catalogue_v7_reussites') and not tgisinternal and tgenabled<>'D') as index_actualise,
 has_function_privilege('authenticated','public.explorer_catalogue_v7(uuid,jsonb)','execute') as membre_autorise,
 not has_function_privilege('anon','public.explorer_catalogue_v7(uuid,jsonb)','execute') as visiteur_refuse,
 not has_table_privilege('authenticated','public.explorer_catalogue_v7_index','select') as index_prive,
 pg_size_pretty(pg_total_relation_size('public.explorer_catalogue_v7_index')) as taille_index,
 pg_size_pretty(pg_database_size(current_database())) as taille_base`);
if(!stat?.synchronisation_active||Number(stat?.index_actualise)!==2||!stat?.membre_autorise||!stat?.visiteur_refuse||!stat?.index_prive)throw Error("Contrôle des accès ou synchronisation V7 en échec");
console.log("Catalogue V7 (index et droits) :",JSON.stringify(stat));
// Test non-mutant de la RPC réelle : les identifiants restent à l'intérieur de PostgreSQL.
// Parité avec la session de contrôle fondateur, résultat agrégé uniquement.
const auth=`with membre as materialized (select m.workspace_id,m.user_id from public.members m join public.admins a using(user_id) where public.bingoo_v1_plan(m.workspace_id)='legacy' limit 1), session_test as materialized (select workspace_id,set_config('request.jwt.claims',jsonb_build_object('sub',user_id,'role','authenticated')::text,true) claims from membre)`;
const [vitrineLive]=await sql(auth+`, apercu as materialized (select public.onboarding_vitrine_v1(case when claims<>'' then workspace_id end) d from session_test)
 select jsonb_array_length(d->'cartes') cartes,
 (select count(*) from jsonb_array_elements(d->'cartes') x where (x-'domaine'-'nom'-'categorie'-'revenu_30j'-'verifie_at'-'g'-'mini')<>'{}'::jsonb) champs_inattendus,
 (select count(*) from jsonb_array_elements(d->'cartes') x where jsonb_array_length(x->'mini')>=5) courbes from apercu;`);
if(!vitrineLive||Number(vitrineLive.cartes)<1||Number(vitrineLive.cartes)>5||Number(vitrineLive.champs_inattendus)!==0)throw Error("Vitrine réelle : contrôle des champs ou des droits en échec.");
console.log("Vitrine réelle : ",JSON.stringify(vitrineLive));
const [clickLive]=await sql(auth+`, lecture as materialized (select
 public.onboarding_selection_v3(case when claims<>'' then workspace_id end,'{"objectif":1000}'::jsonb,null) a,
 public.onboarding_selection_v3(case when claims<>'' then workspace_id end,'{"objectif":3000}'::jsonb,null) b
 from session_test)
 select jsonb_array_length(a->'cartes') cartes_1000,jsonb_array_length(b->'cartes') cartes_3000,
 (a->>'verrouille')::boolean verrouille,
 (a->'filtres'->>'objectif')::numeric objectif_a,(b->'filtres'->>'objectif')::numeric objectif_b from lecture;`);
if(!clickLive||Number(clickLive.cartes_1000)>2||Number(clickLive.cartes_3000)>2||(!clickLive.verrouille&&(Number(clickLive.objectif_a)!==1000||Number(clickLive.objectif_b)!==3000)))throw Error("Sélection au clic : contrôle réel en échec.");
console.log("Sélection au clic réelle : ",JSON.stringify(clickLive));
const t=Date.now();
const [resultat]=await sql(auth+`, resultats as materialized (select public.explorer_catalogue_v7(case when claims<>'' then workspace_id end,'{}'::jsonb) d from session_test) select d->>'total' total,d->>'trustmrr' trustmrr,d->>'bingoo' bingoo,jsonb_array_length(d->'cartes') cartes from resultats;`);
const temps=Date.now()-t;
if(!resultat||Number(resultat.total)!==Number(resultat.trustmrr)+Number(resultat.bingoo)||Number(resultat.cartes)!==Math.min(12,Number(resultat.total)))throw Error("Test du catalogue en production en échec (totaux/pagination).");
console.log("Catalogue V7 (RPC en production, API de gestion incluse) :",JSON.stringify({...resultat,duree_ms:temps}));
const [file]=await sql("select count(*) as fiches, count(*) filter(where statut='a_lire') as a_lire, max(at) as dernier_passage from public.saas_trustmrr");
console.log("File TrustMRR :",JSON.stringify(file));
const [cron]=await sql("select to_regclass('cron.job') is not null as presente");
if(cron?.presente){
 const jobs=await sql("select jobname,active,schedule from cron.job where jobname ilike '%trustmrr%'");
 console.log("Tâches TrustMRR :",JSON.stringify(jobs));
}




