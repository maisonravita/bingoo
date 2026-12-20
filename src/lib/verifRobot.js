// Ce que le robot de Bingoo! a trouvé en ouvrant chaque écran de la version en ligne (saas_apps.verif).
// « attente » tant que la version vérifiée n'est pas celle en ligne.
export function etatVerif(app) {
  const v = app?.verif, ecrans = (app?.spec ?? app?.brouillon)?.ecrans ?? [];
  if (!v || v.version !== app.version || (v.phase && v.phase !== "fini")) return { etat: "attente", a_corriger: [] };
  const a = (v.resultats ?? []).filter((r) => !r.ok).map((r) => ({ id: r.id, titre: ecrans.find((e) => e.id === r.id)?.titre ?? r.id, probleme: r.erreur ?? "" }));
  return { etat: a.length ? "a_corriger" : "ok", a_corriger: a };
}
