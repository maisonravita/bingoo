// Un seul projet actif pour tous les modules. Jamais la dernière app d'un autre projet.
export async function projetActif(admin, wsId, draft) {
  const domaine = String(draft?.inspiration?.domaine ?? "").replace(/\s+/g," ").trim().slice(0,120).toLowerCase();
  if (!domaine && !String(draft?.idea??"").trim()) return { dossier:null, app:null, job:null };
  const {data:dossier,error:de} = await admin.from("dossiers_projet").select("id, app_id, brouillon, reference").eq("workspace_id",wsId).eq("origine","explorer").eq("reference",domaine).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if (de) throw new Error("Dossier du projet indisponible");
  if (!dossier) return { dossier:null, app:null, job:null };
  const {data:job,error:je} = await admin.from("build_v1_jobs").select("id, statut, etape, erreur, app_id, dossier_id, reprises, alerte_at").eq("workspace_id",wsId).eq("dossier_id",dossier.id).order("cree",{ascending:false}).limit(1).maybeSingle();
  if (je) throw new Error("Construction du projet indisponible");
  const appId = dossier.app_id ?? job?.app_id;
  if (!appId) return {dossier,app:null,job};
  const {data:app,error:ae} = await admin.from("saas_apps").select("id, slug, statut, public, attente_validation, paiement, spec, brouillon, verif, version").eq("workspace_id",wsId).eq("id",appId).not("statut","in","(remplace,retire)").maybeSingle();
  if (ae) throw new Error("SaaS du projet indisponible");
  return {dossier,app:app??null,job:job??null};
}
export function qualiteProjet(app, etatResultats) {
  const v=app?.verif;
  if (!app || !v || v.version!==app.version || (v.phase && v.phase!=="fini")) return "attente";
  return etatResultats((app.spec??app.brouillon)?.ecrans,v.resultats).etat;
}
