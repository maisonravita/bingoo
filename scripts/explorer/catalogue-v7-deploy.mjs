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
const [stat]=await sql(`select
 (select count(distinct regexp_replace(lower(domaine),'^www[.]','')) from public.saas where statut='ok' and domaine is not null) as bibliotheque_recensee,
 (select count(distinct regexp_replace(lower(r.domaine),'^www[.]','')) from public.explorer_reussites_v2 r left join public.saas s using(domaine) where r.revenu_30j>0 and r.source ~ '^https://(www[.])?trustmrr[.]com/startup/' and not coalesce(s.revenu_suspect,false) and (s.domaine is null or s.statut='ok') and public.explorer_catalogue_visible_v7(concat_ws(' ',r.nom,r.domaine,r.fait,r.pour_qui,array_to_string(r.tags,' '),s.description))) as trustmrr_verifies,
 (select max(verifie_at) from public.explorer_reussites_v2 where source ~ '^https://(www[.])?trustmrr[.]com/startup/') as dernier_releve,
 (select count(*) from pg_trigger where tgname='explorer_sync_trustmrr_v7' and not tgisinternal and tgenabled<>'D') as synchronisation_active,
 has_function_privilege('authenticated','public.explorer_catalogue_v7(uuid,jsonb)','execute') as membre_autorise,
 not has_function_privilege('anon','public.explorer_catalogue_v7(uuid,jsonb)','execute') as visiteur_refuse`);
if(!stat?.synchronisation_active||!stat?.membre_autorise||!stat?.visiteur_refuse)throw Error("Contrôle des accès ou synchronisation V7 en échec");
console.log("Catalogue V7 (sources pouvant se recouper) :",JSON.stringify(stat));
const [file]=await sql("select count(*) as fiches, count(*) filter(where statut='a_lire') as a_lire, max(at) as dernier_passage from public.saas_trustmrr");
console.log("File TrustMRR :",JSON.stringify(file));
const [cron]=await sql("select to_regclass('cron.job') is not null as presente");
if(cron?.presente){
 const jobs=await sql("select jobname,active,schedule from cron.job where jobname ilike '%trustmrr%'");
 console.log("Tâches TrustMRR :",JSON.stringify(jobs));
}
