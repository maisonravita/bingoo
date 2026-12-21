// Bingoo V1 — garde-fous de la conception avant toute construction.
// Une conception doit montrer, fonction par fonction, comment elle répond au même besoin que le SaaS d'origine.
// Sans ça (modèle type, IA indisponible), Bingoo Build ne construit pas : il refait la conception.

const txt = (v, n) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Correspondance « fonction de l'original → ce qui la couvre chez nous ». Au moins 3 lignes distinctes, sinon null. */
export function correspondanceValide(brut) {
  const lignes = (Array.isArray(brut) ? brut : []).slice(0, 8)
    .map((l) => ({ original: txt(l?.original, 140), chez_nous: txt(l?.chez_nous, 160) }))
    .filter((l) => l.original.length >= 4 && l.chez_nous.length >= 4);
  const vues = new Set();
  const uniques = lignes.filter((l) => { const k = norm(l.original); if (vues.has(k)) return false; vues.add(k); return true; });
  return uniques.length >= 3 ? uniques : null;
}

/** Vrai si les écrans sont exactement ceux d'un modèle type (mêmes titres, quel que soit l'ordre). */
export function estModeleType(ecrans, modeles) {
  const cle = (liste) => liste.map((t) => norm(t)).filter(Boolean).sort().join("|");
  const ici = cle((Array.isArray(ecrans) ? ecrans : []).map((e) => e?.titre));
  if (!ici) return false;
  return Object.values(modeles ?? {}).some((m) => cle((m?.ecrans ?? []).map((e) => e?.[0])) === ici);
}

/** Bingoo Build ne construit que sur une conception faite par l'IA, avec sa correspondance à l'original. */
export function conceptionAReprendre(c, regime) {
  if (regime !== "build") return false;
  if (!c || !Array.isArray(c.ecrans) || !c.ecrans.length) return true;
  return c.source !== "ia" || !correspondanceValide(c.correspondance);
}
