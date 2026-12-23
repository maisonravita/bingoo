// Coût complet d'un projet (22 déc. 2026) : chaque appel IA payé pour lui, y compris ce qui a raté, a été coupé ou refait. Fonction pure, testée dans tests/cout-projet.mjs.
// contexte (ai_usage.contexte) : { projet: id de construction ou « avant:… », phase, cible, coupe }. Sans contexte (avant cette version) : on impute par espace et par période.
const POSTE = { analyse: "analyse", conception: "conception", fondations: "generation", ecran: "generation", retouche: "corrections", reprise: "corrections", reparation: "corrections", revue: "controle" };
const legende = (f) => f === "decortiquer" ? "analyse" : f === "build/conception" ? "conception" : f === "build/v1" ? "generation" : /^construire\/reparer/.test(f) ? "corrections" : f === "saas/revue" ? "controle" : null;

/** job : { id, app_id, cree, maj } ; avant : clé de l'analyse et de la conception (cleAvant) ; usage : lignes ai_usage de l'espace, { at, feature, cost_eur, contexte }. */
export function coutProjet({ job, avant = null, usage }) {
  const debut = Date.parse(job.cree), fin = Date.parse(job.maj) + 12e4, tot = debut - 36e5, siens = usage.filter((u) => {
    const t = Date.parse(u.at), c = u.contexte;
    if (c?.projet) return c.projet === job.id || (avant && c.projet === avant && t <= fin);
    if (/^construire\/reparer/.test(u.feature)) return !!job.app_id && u.feature.endsWith(job.app_id);
    return u.feature === "build/v1" ? t >= debut && t <= fin : ["decortiquer", "build/conception"].includes(u.feature) && t >= tot && t <= debut;
  });
  const eur = (xs) => Math.round(xs.reduce((s, u) => s + Number(u.cost_eur || 0), 0) * 1e4) / 1e4, poste = (u) => POSTE[u.contexte?.phase] ?? legende(u.feature) ?? "autre";
  const vus = new Map(), refaits = siens.filter((u) => { const c = u.contexte; if (!c?.cible) return false; const k = c.phase + ":" + c.cible, n = vus.get(k) ?? 0; vus.set(k, n + 1); return n > 0 || c.phase === "reprise"; }), coupes = siens.filter((u) => u.contexte?.coupe);
  // Par écran ou étape : combien d'essais, combien d'euros, refus compris
  const par = {}; for (const u of siens) { const k = u.contexte?.cible ?? u.feature, x = (par[k] ??= { appels: 0, eur: 0 }); x.appels++; x.eur = Math.round((x.eur + Number(u.cost_eur || 0)) * 1e4) / 1e4; }
  return { par_cible: par, analyse: eur(siens.filter((u) => poste(u) === "analyse")), conception: eur(siens.filter((u) => poste(u) === "conception")), generation: eur(siens.filter((u) => poste(u) === "generation")), corrections: eur(siens.filter((u) => poste(u) === "corrections")), controle: eur(siens.filter((u) => poste(u) === "controle")),
    total: eur(siens), appels: siens.length, dont_refaits: { appels: refaits.length, eur: eur(refaits) }, dont_coupes: { appels: coupes.length, eur: eur(coupes) }, minutes: Math.round((Date.parse(job.maj) - debut) / 6e3) / 10, precis: siens.length > 0 && siens.every((u) => u.contexte?.projet || /^construire\/reparer/.test(u.feature)) };
}
