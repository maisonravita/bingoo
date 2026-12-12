// Plafonds IA unifiés (lot C3). Une seule source : l'enveloppe IA du mois de l'espace (PLANS.ai, LIMITES.ia ou le réglage
// propre à l'espace ai_budget_eur), déjà appliquée à chaque appel par aiGuard dans core.ts.
// Ce module en déduit les plafonds des missions, sans second barème à tenir à jour. Pur : testable sans base.

export type PlafondsMission = { eur: number; heures: number; actives: number };

const arrondi = (n: number) => Math.round(n * 100) / 100;

/** Plafonds d'une mission pour une enveloppe mensuelle donnée. null = missions non comprises (offre gratuite). */
export function plafondsMission(plan: string | null | undefined, budgetMois: number): PlafondsMission | null {
  if (!plan || plan === "essai" || !(budgetMois >= 1)) return null;
  return {
    // Une mission ne prend jamais plus d'un cinquième de l'enveloppe du mois (entre 0,50 € et 5 €)
    eur: arrondi(Math.min(5, Math.max(0.5, budgetMois * 0.2))),
    heures: budgetMois >= 10 ? 168 : budgetMois >= 5 ? 72 : 48,
    actives: budgetMois >= 25 ? 10 : budgetMois >= 10 ? 5 : budgetMois >= 5 ? 3 : 1,
  };
}

// Coût estimé d'une étape, pour ne jamais commencer une étape qui ferait dépasser le plafond de la mission.
// Les étapes avec recherche web coûtent le plus (modèle rapide, 4 recherches au plus) ; les autres sont du texte court.
export const COUT_ETAPE: Record<string, number> = { rechercher: 0.15, analyser: 0.15, demandes: 0.06, creer: 0.08, cadrer: 0.02, comparer: 0, evaluer: 0, bilan: 0, lire: 0, classer: 0, changements: 0, collecter: 0, besoins: 0, tarifer: 0, propositions: 0.1 };
export const coutEtape = (step: string | null) => (step ? COUT_ETAPE[step] ?? 0.05 : 0);

/** Message clair quand l'enveloppe ou un plafond bloque (affiché tel quel au membre). */
export const MESSAGES = {
  gratuit: "Les missions de Mingoo font partie des offres payantes : choisis une offre dans Abonnement pour que Mingoo travaille pendant ton absence.",
  enveloppe: "Enveloppe IA du mois atteinte : mission en pause. Elle reprendra après une recharge dans Abonnement, ou le 1er du mois.",
  actives: (n: number) => `Tu as déjà ${n} mission${n > 1 ? "s" : ""} en cours, le maximum de ton offre. Arrête-en une ou attends qu'elle se termine.`,
};
