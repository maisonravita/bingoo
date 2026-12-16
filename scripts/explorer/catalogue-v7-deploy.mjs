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
const auth=`with membre as materialized (select m.workspace_id,m.user_id from public.members m join public.admins a using(user_id) limit 1), session_test as materialized (select workspace_id,set_config('request.jwt.claims',jsonb_build_object('sub',user_id,'role','authenticated')::text,true) claims from membre)`;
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

