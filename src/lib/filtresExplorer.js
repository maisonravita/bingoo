// Tranches d'encaissements sur 30 jours (min inclus, max exclu). Un simple minimum affichait toujours les mêmes géants en tête.
export const REVENUS = [["", "Tous les revenus"], ["1-1000", "Moins de 1 000 par mois"], ["1000-10000", "1 000 à 10 000 par mois"], ["10000-50000", "10 000 à 50 000 par mois"], ["50000-", "50 000 et plus par mois"]];
export function paramsRevenu(revenu, verifies) {
  const [min, max] = String(revenu || "").split("-");
  if (min) return { revenu_min: min, ...(max ? { revenu_max: max } : {}) };
  return verifies ? { revenu_min: "1" } : {};
}
