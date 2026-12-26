// Où en est la livraison d'un SaaS, dit une seule fois pour tout l'espace membre (Mon bureau, Mon SaaS, Analytics).
// « Tous les écrans s'ouvrent » ne suffit pas : un SaaS n'est « prêt » que si la publication est réellement possible.
import { refusDeLivraison } from "./parcours.mjs";

export const LIVRAISON = [["construction", "Construction"], ["verification", "Vérifications"], ["pret", "Prêt à publier"], ["en_ligne", "En ligne"]];
const ETATS = {
  vide: ["Pas encore de SaaS", "Bingoo le construit à partir de ton projet."],
  construction: ["En construction", "Bingoo écrit ton logiciel. Tu peux fermer la page."],
  arrete: ["Construction arrêtée", "Ce qui est déjà fait est gardé."],
  verification: ["Construit, vérifications en cours", ""],
  bloque: ["Contrôle bloquant", ""],
  pret: ["Prêt à publier", "Les contrôles bloquants sont passés. Rien n'est public tant que tu ne l'as pas publié."],
  en_ligne: ["En ligne", "Tes clients peuvent l'ouvrir et s'inscrire."],
};
const etat = (id, texte) => ({ id, titre: ETATS[id][0], texte: texte ?? ETATS[id][1] });

export function etatLivraison(app, job = null) {
  if (app?.statut === "pret" && !app.attente_validation) return etat("en_ligne");
  if (job?.statut === "en_cours" && !job.modification) return etat("construction");
  if (app?.statut === "pret") {
    const refus = refusDeLivraison(app);
    if (!refus) return etat("pret");
    // Un contrôle qui tourne encore n'est pas un défaut : les deux ne se disent pas de la même façon
    return etat(/joue encore|termine la revue/.test(refus) ? "verification" : "bloque", refus);
  }
  if (app?.statut === "erreur" || job?.statut === "erreur") return etat("arrete");
  return etat(app ? "construction" : "vide");
}
/** Stripe : non connecté, mode test ou mode réel. Un paiement de test n'est jamais une vente. */
export const etatPaiement = (app) => !app?.paiement?.actif ? { id: "absent", titre: "Stripe non connecté" } : app.paiement.test ? { id: "test", titre: "Mode test" } : { id: "reel", titre: "Mode réel" };
