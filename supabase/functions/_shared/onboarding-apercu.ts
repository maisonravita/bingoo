// L’aperçu ordinaire ne renvoie que des agrégats. La sélection finale expose deux cartes explicitement autorisées.
import { horsExplorer } from "./explorer-accueil.ts";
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

const court = (v: unknown, n: number) => typeof v === "string" ? v.trim().slice(0, n) : "";
const https = (v: unknown) => {
  if (typeof v !== "string" || v.length > 2000) return null;
  try { const u = new URL(v); return u.protocol === "https:" && !u.username && !u.password ? u.href : null; }
  catch { return null; }
};
// Aucun rapport, historique, contact ni données d'autres lignes ne sort de ce contrat.
// Les lignes proviennent du RPC vérifié, et sont revalidées avant la réservation.
type FiltresCible = { categorie: string | null; jeune: boolean; objectif: number };
export function apercuCible(data: Data | null | undefined) {
  // Le nouveau RPC calcule le total exact sur toute la bande, croissance incluse.
  return apercuOnboarding(data, false);
}
export function selectionOnboarding(data: Data | null | undefined, filtres: FiltresCible, now = Date.now()) {
  const aggregate = apercuCible(data);
  const cartes = [];
  const vus = new Set<string>();
  // L'ordre vient du SQL : secteur choisi, puis ce que Bingoo livre en entier, puis taille la plus proche de l'objectif.
  const lignes=Array.isArray(data?.lignes)?data.lignes:[];
  for (const l of lignes) {
    if (!l || typeof l !== "object") continue;
    const domaine = court(l.domaine, 120).toLowerCase().replace(/^www\./, "");
    const nom = court(l.nom, 100);
    const revenu = Number(l.revenu_30j);
    const date = Date.parse(l.verifie_at);
    if (!nom || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domaine) || vus.has(domaine) ||
        !Number.isFinite(revenu) || revenu <= 0 || !Number.isFinite(date) || date > now ||
        horsExplorer(l) || !court(l.montant_affiche, 60)) continue;
    vus.add(domaine);
    cartes.push({ domaine, nom, categorie: court(l.categorie, 60), pays: court(l.pays, 3),
      fait: court(l.fait, 280), pour_qui: court(l.pour_qui, 180), revenu_30j: revenu, g: null,
      montant_affiche: court(l.montant_affiche, 60), preuve: court(l.preuve, 20), date_chiffre: court(l.date_chiffre, 30), source: https(l.source),
      vignette: https(l.vignette), verifie_at: new Date(date).toISOString() });
    if (cartes.length === 2) break;
  }
  return { version:2, cartes, total: aggregate.total, filtres:{...filtres,revenu_min:filtres.objectif} };
}
