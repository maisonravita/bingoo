import { etatResultats } from "../../supabase/functions/_shared/qualite-v1.mjs";
export function etatVerif(app, mobile = false) {
  const v = app?.verif, ecrans = (app?.spec ?? app?.brouillon)?.ecrans ?? [];
  if (!v || v.version !== app.version || (mobile && v.mobile_version !== app.version) || (v.phase && v.phase !== "fini")) return { etat: "attente", a_corriger: [], testes: 0, total: ecrans.length };
  const r = etatResultats(ecrans, mobile ? v.mobile : v.resultats);
  return { ...r, a_corriger: r.echecs.map(x => ({ id: x.id, titre: ecrans.find(e => e.id === x.id)?.titre ?? x.id, probleme: x.erreur ?? "" })) };
}
