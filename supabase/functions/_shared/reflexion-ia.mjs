// Couper la réflexion préalable (facturée comme de la sortie). Chaque génération a son réglage ; un mauvais réglage est refusé (400), et
// Bingoo repartait alors AVEC réflexion : deux demandes au lieu d'une, plus lent et plus cher (constaté le 22 déc. 2026).
// Sources : platform.claude.com, « What's new in Sonnet 5.5 » et guide de migration 5.6.
export function sansReflexion(modele) {
  const m = String(modele ?? "");
  if (/(sonnet|opus|fable|mythos)-5-[6-9]/.test(m)) return undefined; // réglage refusé : réflexion adaptative, laissée par défaut
  if (/sonnet-5-5/.test(m)) return { type: "between_tools" };
  return { type: "disabled" };
}
