// Design Director Bingoo! — règles de direction artistique utilisables avec OU sans IA.
// L'IA peut proposer une direction ; ce moteur garde le vocabulaire, les contraintes et les critères de qualité stables.
export const DESIGN_DIRECTIONS = [
  {
    id: "editorial", nom: "Éditorial", promesse: "Typographie forte, rythme calme, composition asymétrique.",
    regles: { largeur: 1180, colonnes: 12, espace: 8, rayon: 8, densite: "aeree", hero: "typographique", contraste: "fort" }
  },
  {
    id: "premium", nom: "Premium", promesse: "Image dominante, détails sobres, beaucoup d'air et une hiérarchie luxueuse.",
    regles: { largeur: 1240, colonnes: 12, espace: 8, rayon: 12, densite: "aeree", hero: "visuel", contraste: "raffine" }
  },
  {
    id: "conversion", nom: "Conversion", promesse: "Proposition de valeur immédiate, preuve et CTA très lisibles.",
    regles: { largeur: 1200, colonnes: 12, espace: 8, rayon: 10, densite: "equilibree", hero: "split", contraste: "fort" }
  }
];

export const REGLES_DESIGN = {
  typo: { corpsMin: 16, ligneCorps: [1.45, 1.75], titreMaxLigne: 12, famillesMax: 2 },
  espace: { base: 8, sectionDesktop: [72, 144], sectionMobile: [48, 88], ecartMin: 8 },
  layout: { colonnes: 12, largeurMax: [1120, 1320], texteMax: 720 },
  responsive: { mobile: 390, tablette: 834, desktop: 1440, cibleTactileMin: 44 },
  qualite: ["hiérarchie", "alignements", "rythme", "contraste", "CTA", "cohérence", "responsive", "accessibilité"]
};

export function briefVariantes({ page = "accueil", element = null, nombre = 3 } = {}) {
  const dirs = DESIGN_DIRECTIONS.slice(0, Math.max(1, Math.min(3, nombre)));
  const cible = element ? `l'élément sélectionné « ${element} » et sa section` : `la page « ${page} »`;
  return `MODE DESIGN DIRECTOR. Analyse ${cible} avant de modifier quoi que ce soit.
Propose ${dirs.length} directions réellement différentes : ${dirs.map((d) => `${d.nom} — ${d.promesse}`).join(" | ")}.
Pour chaque direction, donne : hiérarchie, grille/composition, typographie, spacing, palette/contraste, traitement des images, CTA et comportement mobile.
Préserve tous les faits métier, liens et fonctions. N'invente aucun chiffre, avis ou client.
Ne mélange pas les directions. Je veux pouvoir comparer puis choisir avant application.`;
}

export function scoreDesign(audit = {}) {
  const notes = REGLES_DESIGN.qualite.map((k) => Number(audit[k])).filter(Number.isFinite);
  return notes.length ? Math.round(notes.reduce((a, b) => a + b, 0) / notes.length) : null;
}
