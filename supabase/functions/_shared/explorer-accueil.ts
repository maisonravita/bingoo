// Accueil de l'Explorer (13 déc. 2026) : ce qui marche, calculé sur les revenus VÉRIFIÉS (explorer_reussites_v2), sans IA.
// Entrée : le résultat de la fonction SQL explorer_accueil_v2 (lignes + catégories). Sortie : des rubriques prêtes à afficher,
// ordonnées selon l'objectif du membre. Rien n'est inventé : une rubrique sans donnée n'apparaît pas.
export type Ligne = {
  domaine: string; nom: string; categorie?: string | null; pays?: string | null; fait?: string | null; pour_qui?: string | null;
  revenu_30j: number; croissance_30j?: string | null; g?: number | null; prix?: string | null; fonde?: string | null;
  source?: string | null; verifie_at?: string | null; a_vendre?: boolean | null; vignette?: string | null; jours?: number[] | null;
};
export type Categorie = { categorie: string; n: number; en_croissance: number; part_croissance: number; revenu_total: number };
export type Carte = Omit<Ligne, "g"> & { croissance: number | null; fragile: boolean };
export type Rubrique = { id: "pour_toi" | "montent" | "gros" | "a_vendre" | "jeunes"; titre: string; aide: string; cartes: Carte[] };

const ORDRE: Record<string, (keyof typeof TITRES)[]> = {
  idee: ["montent", "jeunes", "a_vendre", "gros"],
  creer: ["jeunes", "montent", "gros", "a_vendre"],
  vendre: ["gros", "montent", "jeunes", "a_vendre"],
  diriger: ["a_vendre", "gros", "montent", "jeunes"],
};
const TITRES: Record<Exclude<Rubrique["id"], "pour_toi">, [string, string]> = {
  montent: ["Ça décolle en ce moment", "La plus forte croissance sur 30 jours, parmi ceux qui encaissent au moins 500 $ par mois."],
  gros: ["Ceux qui encaissent le plus", "Revenus des 30 derniers jours, vérifiés chez leur outil de paiement."],
  a_vendre: ["À vendre", "Entreprises que leurs fondateurs proposent à la vente, avec leurs revenus vérifiés (pas leurs bénéfices)."],
  jeunes: ["Jeunes et déjà performantes", "Lancées il y a moins d'un an, au moins 1 000 $ encaissés sur 30 jours (un revenu n'est pas un bénéfice)."],
};
export const FRAGILE_SOUS = 2000;

// Médicaments sur ordonnance et produits apparentés (13 déc. 2026, décision de Jean) : hors de l'Explorer, comme les contenus
// adultes et les jeux d'argent. Mots entiers seulement (« spécialistes » ne doit pas tomber sur « cialis »).
const MEDICAMENTS = /(?<!\p{L})(semaglutid\p{L}*|tirzepatid\p{L}*|ozempic|wegovy|mounjaro|zepbound|viagra|cialis|sildenafil|tadalafil|finasterid\p{L}*|modafinil|peptides?|online pharmacy|pharmacie en ligne)(?!\p{L})/iu;
export function horsExplorer(l: { nom?: string | null; domaine?: string | null; fait?: string | null; pour_qui?: string | null }): boolean {
  return MEDICAMENTS.test([l.nom, l.domaine, l.fait, l.pour_qui].filter(Boolean).join(" "));
} // une forte croissance sur un petit revenu est fragile

export function carte(l: Ligne): Carte {
  const { g, ...reste } = l as Ligne & { recherche?: unknown };
  delete (reste as { recherche?: unknown }).recherche;
  const croissance = typeof g === "number" && Number.isFinite(g) ? g : null;
  return { ...reste, revenu_30j: Number(l.revenu_30j) || 0, croissance, fragile: croissance != null && croissance >= 50 && Number(l.revenu_30j) < FRAGILE_SOUS };
}

// « Sélectionné pour toi » : entreprises proches de l'activité du membre (recherche sur son métier), jamais vide de sens :
// sans métier connu, la rubrique n'existe pas.
export function pourToi(lignes: Ligne[], max = 12): Rubrique | null {
  const vues = new Map<string, Carte>();
  for (const l of lignes ?? []) if (l?.domaine && Number(l.revenu_30j) > 0 && !vues.has(l.domaine) && !horsExplorer(l)) vues.set(l.domaine, carte(l));
  const cartes = [...vues.values()].slice(0, max);
  return cartes.length >= 3 ? { id: "pour_toi", titre: "Sélectionné pour toi", aide: "Des entreprises proches de ton activité, aux revenus vérifiés.", cartes } : null;
}

export function rubriques(lignes: Ligne[], objectif: string | null | undefined, now: Date, parRubrique = 12): Rubrique[] {
  const vues = new Map<string, Carte>();
  for (const l of lignes ?? []) if (l?.domaine && Number(l.revenu_30j) > 0 && !vues.has(l.domaine) && !horsExplorer(l)) vues.set(l.domaine, carte(l));
  const tout = [...vues.values()];
  const unAn = now.getTime() - 365 * 864e5;
  const listes: Record<keyof typeof TITRES, Carte[]> = {
    montent: tout.filter((c) => c.croissance != null && c.croissance >= 10 && c.croissance <= 500 && c.revenu_30j >= 500).sort((a, b) => b.croissance! - a.croissance!),
    gros: [...tout].sort((a, b) => b.revenu_30j - a.revenu_30j),
    a_vendre: tout.filter((c) => c.a_vendre).sort((a, b) => b.revenu_30j - a.revenu_30j),
    jeunes: tout.filter((c) => c.fonde && new Date(c.fonde).getTime() >= unAn && c.revenu_30j >= 1000).sort((a, b) => b.revenu_30j - a.revenu_30j),
  };
  return (ORDRE[objectif ?? ""] ?? ORDRE.idee)
    .map((id) => ({ id, titre: TITRES[id as keyof typeof TITRES][0], aide: TITRES[id as keyof typeof TITRES][1], cartes: listes[id as keyof typeof listes].slice(0, parRubrique) }))
    .filter((r) => r.cartes.length > 0);
}

export function marches(categories: Categorie[], max = 8): Categorie[] {
  return (categories ?? []).filter((c) => c?.categorie && c.n >= 15).sort((a, b) => b.part_croissance - a.part_croissance || b.n - a.n).slice(0, max);
}

// Requête « pour toi » : les mots du métier et du pitch du projet, nettoyés (pas de données personnelles)
export function motsProjet(metier?: string | null, pitch?: string | null): string | null {
  // Les accents sont gardés : l'index de recherche les conserve (« réservation »)
  const t = `${metier ?? ""} ${pitch ?? ""}`.toLowerCase().replace(/[^a-z0-9à-ÿ ]/g, " ");
  const vides = new Set(["pour", "avec", "dans", "les", "des", "une", "qui", "sans", "leur", "leurs", "votre", "vous", "notre", "plus", "tout", "tous", "cette", "entre", "chez", "semaine", "jours", "livrés", "livrées", "affiche", "vrais", "seuls", "simple", "faire", "très"]);
  const mots = [...new Set(t.split(/\s+/).filter((w) => w.length > 3 && !vides.has(w)))].slice(0, 8);
  return mots.length ? mots.join(" ") : null;
}
