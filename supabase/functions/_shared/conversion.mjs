// Lecture de l'entonnoir d'un SaaS (Conversion Engine, lot 1), sans IA et sans conclusion hâtive : sous MINIMUM personnes, on affiche, on ne juge pas.
export const ETAPES = [["visite", "Visites"], ["inscription", "Inscriptions"], ["accueil_termine", "Accueil terminé"], ["premiere_valeur", "Première valeur"], ["offre_vue", "Offre vue"], ["paiement_ouvert", "Paiement ouvert"], ["abonnement", "Abonnements"]];
export const MINIMUM = 30;
const CONSEIL = { inscription: "La page de vente ne convainc pas : retravaille la promesse et le premier écran montré.", accueil_termine: "L'accueil est abandonné : raccourcis-le.", premiere_valeur: "Les inscrits n'arrivent pas au premier résultat : guide leur première action.", offre_vue: "L'offre n'est pas vue : présente-la juste après le premier résultat.", paiement_ouvert: "L'offre est vue mais n'attire pas : revois ce que chaque formule apporte.", abonnement: "Le paiement est abandonné : vérifie le prix affiché et les moyens de paiement." };
/** lignes : [{ etape, source, essai, variante, n }] de saas_app_etapes. */
export function entonnoir(lignes, minimum = MINIMUM) {
  const somme = (f) => { const t = {}; for (const l of lignes ?? []) if (f(l)) t[l.etape] = (t[l.etape] ?? 0) + Number(l.n); return t; };
  const lire = (t) => ETAPES.map(([etape, label], i) => { const n = t[etape] ?? 0, avant = i ? t[ETAPES[i - 1][0]] ?? 0 : 0; return { etape, label, n, taux: i && avant ? Math.round((n / avant) * 1000) / 10 : null }; });
  const tout = somme(() => true), etapes = lire(tout);
  // Le frein : la plus forte perte, seulement là où assez de monde est passé. Une étape jamais mesurée (0 partout ensuite) n'est pas un frein, c'est un manque de mesure.
  const juges = etapes.filter((e, i) => i && etapes[i - 1].n >= minimum && e.taux !== null), frein = juges.sort((a, b) => a.taux - b.taux)[0] ?? null;
  const essais = [...new Set((lignes ?? []).map((l) => l.essai).filter(Boolean))].map((essai) => ({ essai, A: lire(somme((l) => l.essai === essai && l.variante !== "B")), B: lire(somme((l) => l.essai === essai && l.variante === "B")) }));
  const sources = [...new Set((lignes ?? []).map((l) => l.source))].map((source) => { const t = somme((l) => l.source === source); return { source, visites: t.visite ?? 0, inscriptions: t.inscription ?? 0, abonnements: t.abonnement ?? 0 }; }).sort((a, b) => b.visites - a.visites).slice(0, 6);
  const part = (k) => (tout.inscription ?? 0) >= minimum ? Math.round(((tout[k] ?? 0) / tout.inscription) * 1000) / 10 : null;
  return { etapes, frein: frein && { etape: frein.etape, label: frein.label, taux: frein.taux, conseil: CONSEIL[frein.etape] }, suffisant: juges.length > 0, minimum, sources, essais, fidelite: { retour_1: part("retour_1"), retour_7: part("retour_7"), retour_30: part("retour_30"), renouvellements: tout.renouvellement ?? 0, resiliations: tout.resiliation ?? 0 } };
}
/** Étapes franchies entre deux lectures de l'abonnement chez Stripe : [[etape, clé]]. */
export function etapesAbonnement(avant, apres) {
  const actif = (a) => ["active", "past_due"].includes(a?.statut), r = []; if (apres?.precommande) return r;
  if (apres?.statut === "active" && !actif(avant)) r.push(["abonnement", null]);
  else if (apres?.statut === "active" && actif(avant) && avant?.fin_periode && apres.fin_periode && Date.parse(apres.fin_periode) - Date.parse(avant.fin_periode) > 864e5) r.push(["renouvellement", "renouvellement:" + String(apres.fin_periode).slice(0, 10)]);
  if (actif(avant) && !avant.annule && (apres?.annule || !actif(apres))) r.push(["resiliation", "resiliation:" + String(avant.fin_periode ?? "").slice(0, 10)]);
  return r;
}
