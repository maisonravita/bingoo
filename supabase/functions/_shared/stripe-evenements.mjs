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
export const finPeriode = (sub) => { const f = sub?.current_period_end ?? sub?.items?.data?.[0]?.current_period_end; return f ? new Date(f * 1000).toISOString() : null; };
