// Accueil de l'Explorer (13 déc. 2026) : ce qui marche, calculé sur les revenus VÉRIFIÉS (explorer_reussites_v2), sans IA.
// Entrée : le résultat de la fonction SQL explorer_accueil_v2 (lignes + catégories). Sortie : des rubriques prêtes à afficher,
// ordonnées selon l'objectif du membre. Rien n'est inventé : une rubrique sans donnée n'apparaît pas.
export type Ligne = {
  domaine: string; nom: string; categorie?: string | null; pays?: string | null; fait?: string | null; pour_qui?: string | null;
  revenu_30j: number; croissance_30j?: string | null; g?: number | null; prix?: string | null; fonde?: string | null;
  source?: string | null; verifie_at?: string | null; a_vendre?: boolean | null;
};
export type Categorie = { categorie: string; n: number; en_croissance: number; part_croissance: number; revenu_total: number };
export type Carte = Omit<Ligne, "g"> & { croissance: number | null; fragile: boolean };
export type Rubrique = { id: "montent" | "gros" | "a_vendre" | "jeunes"; titre: string; aide: string; cartes: Carte[] };

const ORDRE: Record<string, Rubrique["id"][]> = {
  idee: ["montent", "jeunes", "a_vendre", "gros"],
  creer: ["jeunes", "montent", "gros", "a_vendre"],
  vendre: ["gros", "montent", "jeunes", "a_vendre"],
  diriger: ["a_vendre", "gros", "montent", "jeunes"],
};
const TITRES: Record<Rubrique["id"], [string, string]> = {
  montent: ["Ça décolle en ce moment", "La plus forte croissance sur 30 jours, parmi ceux qui encaissent au moins 500 $ par mois."],
  gros: ["Ceux qui encaissent le plus", "Revenus des 30 derniers jours, vérifiés chez leur outil de paiement."],
  a_vendre: ["À vendre", "Entreprises rentables que leurs fondateurs proposent à la vente."],
  jeunes: ["Jeunes et déjà rentables", "Lancées il y a moins d'un an, au moins 1 000 $ encaissés sur 30 jours."],
};
export const FRAGILE_SOUS = 2000; // une forte croissance sur un petit revenu est fragile

export function carte(l: Ligne): Carte {
  const { g, ...reste } = l;
  const croissance = typeof g === "number" && Number.isFinite(g) ? g : null;
  return { ...reste, revenu_30j: Number(l.revenu_30j) || 0, croissance, fragile: croissance != null && croissance >= 50 && Number(l.revenu_30j) < FRAGILE_SOUS };
}

export function rubriques(lignes: Ligne[], objectif: string | null | undefined, now: Date, parRubrique = 12): Rubrique[] {
  const vues = new Map<string, Carte>();
  for (const l of lignes ?? []) if (l?.domaine && Number(l.revenu_30j) > 0 && !vues.has(l.domaine)) vues.set(l.domaine, carte(l));
  const tout = [...vues.values()];
  const unAn = now.getTime() - 365 * 864e5;
  const listes: Record<Rubrique["id"], Carte[]> = {
    montent: tout.filter((c) => c.croissance != null && c.croissance >= 10 && c.croissance <= 500 && c.revenu_30j >= 500).sort((a, b) => b.croissance! - a.croissance!),
    gros: [...tout].sort((a, b) => b.revenu_30j - a.revenu_30j),
    a_vendre: tout.filter((c) => c.a_vendre).sort((a, b) => b.revenu_30j - a.revenu_30j),
    jeunes: tout.filter((c) => c.fonde && new Date(c.fonde).getTime() >= unAn && c.revenu_30j >= 1000).sort((a, b) => b.revenu_30j - a.revenu_30j),
  };
  return (ORDRE[objectif ?? ""] ?? ORDRE.idee)
    .map((id) => ({ id, titre: TITRES[id][0], aide: TITRES[id][1], cartes: listes[id].slice(0, parRubrique) }))
    .filter((r) => r.cartes.length > 0);
}

export function marches(categories: Categorie[], max = 8): Categorie[] {
  return (categories ?? []).filter((c) => c?.categorie && c.n >= 15).sort((a, b) => b.part_croissance - a.part_croissance || b.n - a.n).slice(0, max);
}
