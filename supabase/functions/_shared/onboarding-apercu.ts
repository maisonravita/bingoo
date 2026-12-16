// Ne renvoyer que des agrégats, jamais les fiches (noms, domaines, montants, sources, images, courbes).
type Data = {
  total?: unknown;
  filtres?: { categories?: unknown };
  lignes?: unknown;
};
export function apercuOnboarding(data: Data | null | undefined, jeune: boolean, now = Date.now()) {
  const valid = Array.isArray(data?.filtres?.categories) ? data.filtres.categories.filter(
    (v: unknown): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= 60,
  ) : [];
  const categories = [...new Set(valid)].slice(0, 100);
  if (!jeune) {
    const total = data?.total;
    return { categories, total: typeof total === "number" && Number.isSafeInteger(total) && total >= 0 ? total : null };
  }
  // Le SQL applique l'ancienneté ; la croissance positive est vérifiée dans son
  // échantillon de lignes, pas extrapolée à toute la base.
  const lines = Array.isArray(data?.lignes) ? data.lignes : [];
  const domaines = new Set<string>();
  for (const l of lines) {
    if (!l || typeof l.domaine !== "string" || !l.domaine || !Number.isFinite(l.g) || l.g <= 0 ||
      !Number.isFinite(Number(l.revenu_30j)) || Number(l.revenu_30j) <= 0) continue;
    const date = Date.parse(l.fonde);
    if (!Number.isFinite(date) || date > now || date < now - 365 * 864e5) continue;
    domaines.add(l.domaine.toLowerCase().replace(/^www\./, ""));
  }
  return { categories, total: domaines.size };
}
