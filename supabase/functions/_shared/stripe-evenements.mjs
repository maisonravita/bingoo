// Webhook Stripe : lecture des événements, sans accès réseau (testée dans tests/stripe-evenements.mjs).

/** Abonnement d'une facture : l'ancien champ « subscription », ou « parent.subscription_details » (versions d'API depuis 2025). */
export function abonnementFacture(o) {
  const s = o?.subscription ?? o?.parent?.subscription_details?.subscription ?? null;
  return typeof s === "string" ? s : s?.id ?? null;
}
/** Espace Bingoo visé par l'événement, d'après les métadonnées. */
export const espaceEvenement = (o) => o?.metadata?.workspace_id ?? o?.subscription_details?.metadata?.workspace_id ?? o?.parent?.subscription_details?.metadata?.workspace_id ?? "";

const VIVANTS = ["active", "trialing", "past_due"];
/**
 * L'événement concerne-t-il un AUTRE abonnement que celui en cours ? Alors on l'ignore : la fin d'un ancien abonnement
 * (ou une facture en retard dessus) ne doit jamais couper l'offre que le membre paie aujourd'hui.
 */
export function autreAbonnement({ courant, statut, recu }) {
  return !!recu && !!courant && courant !== recu && VIVANTS.includes(String(statut ?? ""));
}
// Abonnement mis en pause par Bingoo : Stripe avance la date sans rien encaisser, seule la période vraiment payée compte (clients-suspendus.ts)
export const finPeriode = (sub) => { if (sub?.pause_collection && sub.metadata?.bingoo_fin) return sub.metadata.bingoo_fin; const f = sub?.current_period_end ?? sub?.items?.data?.[0]?.current_period_end; return f ? new Date(f * 1000).toISOString() : null; };

// ---- Mode test de Stripe : un abonnement payé avec une fausse carte est rangé « test_active », « test_past_due »… Tout ce qui compte l'argent, les abonnés ou les alertes
// cherche « active » : il l'ignore donc sans exception (25 déc. 2026 : les paiements de test gonflaient le revenu affiché). Le SaaS, lui, ouvre l'accès tant qu'il est en mode test.
export const cleDeTest = (cle) => /^(sk|rk)_test_/.test(String(cle ?? ""));
export const ranger = (ab, test) => ab && test && !/^test_/.test(ab.statut ?? "") ? { ...ab, statut: "test_" + ab.statut } : ab;
/** L'abonnement tel que le SaaS doit le comprendre : un abonnement de test ne vaut plus rien dès que la vraie clé est branchée. */
export const relire = (ab, test) => !/^test_/.test(ab?.statut ?? "") ? ab ?? null : test ? { ...ab, statut: ab.statut.slice(5) } : null;
/** Une nouvelle clé change-t-elle de monde (test ou réel, autre compte) ? Les identifiants clients de l'ancien n'existent pas dans le nouveau. */
export const changeDeMonde = (avant, apres) => !!avant && (avant.test !== apres.test || (!!avant.id && !!apres.id && avant.id !== apres.id));
