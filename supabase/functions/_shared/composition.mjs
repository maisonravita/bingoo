// Système de composition (23 déc. 2026). Avant : un univers = une page, une charpente et trois couleurs, donc douze SaaS possibles.
// Ici, chaque SaaS est un point dans un espace d'axes indépendants. Le métier dit ce qui lui va, le nom choisit, et la distance avec les
// SaaS déjà livrés écarte ce qui se ressemblerait. Aucune IA, aucun coût : même nom, même voisinage, même résultat.
const graine = (t) => { let h = 2166136261; for (const c of String(t ?? "").toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489917) >>> 0; return (h ^ (h >>> 16)) >>> 0; };

/** Chaque axe change la STRUCTURE (où sont les choses), pas seulement leur peau. poids : combien il pèse dans la ressemblance. */
export const AXES = {
  ouverture: { poids: 4, choix: ["vitrine", "bloc", "cote", "nuit", "scene", "affiche", "registre", "mosaique", "telephone", "loupe", "journal"] },
  page: { poids: 3, choix: ["classique", "marge", "pleine", "cadre", "centre"] },
  fonctions: { poids: 3, choix: ["alterne", "onglets", "collant", "mosaique", "index", "bande"] },
  cadre: { poids: 3, choix: ["registre", "rail", "bandeau", "console", "couverture"] },
  accueil: { poids: 1, choix: ["marge", "gauche", "large", "bandeau"] },
  matiere: { poids: 2, choix: ["trait", "aplat", "carte", "relief"] },
  teinte: { poids: 2, choix: ["accent", "bain", "contraste", "duo"] },
  barre: { poids: 1, choix: ["simple", "centree", "flottante", "double"] },
  etapes: { poids: 1, choix: ["chiffres", "frise", "escalier", "parcours"] },
  liste: { poids: 1, choix: ["lignes", "colonnes", "enonce", "pastilles"] },
  tarifs: { poids: 1, choix: ["cartes", "lignes", "selecteur"] },
  faq: { poids: 1, choix: ["deux", "centre", "ouverte"] },
  final: { poids: 1, choix: ["bande", "produit", "mot", "encadre"] },
  titre: { poids: 1, choix: ["calme", "ample", "affiche"] },
  rayon: { poids: 1, choix: ["vif", "net", "doux", "rond"] },
  champ: { poids: 1, choix: ["contour", "plein", "souligne"] },
};

// Ce qui convient à chaque métier, le plus juste d'abord. Un cabinet d'avocats n'a pas de titre géant sur aplat rouge, un club n'a pas de page de journal.
const G = {
  atelier: { ouverture: "bloc loupe telephone mosaique affiche vitrine", page: "pleine cadre classique", fonctions: "alterne onglets mosaique collant", cadre: "console couverture registre", matiere: "aplat trait carte", teinte: "duo contraste accent", barre: "simple double", titre: "ample affiche", rayon: "vif net", champ: "contour plein" },
  salon: { ouverture: "vitrine telephone journal loupe cote", page: "centre marge classique", fonctions: "bande alterne index onglets", cadre: "bandeau rail couverture", matiere: "aplat trait relief", teinte: "bain accent duo", barre: "centree flottante simple", titre: "ample calme", rayon: "rond doux", champ: "souligne plein" },
  cabinet: { ouverture: "registre cote journal vitrine scene", page: "marge cadre classique", fonctions: "index alterne collant", cadre: "registre console rail", matiere: "trait carte", teinte: "accent contraste bain", barre: "double simple centree", titre: "calme ample", rayon: "vif net", champ: "souligne contour" },
  clinique: { ouverture: "cote scene telephone vitrine mosaique", page: "classique centre marge", fonctions: "onglets alterne index bande", cadre: "rail registre bandeau", matiere: "aplat carte relief", teinte: "bain accent duo", barre: "simple flottante", titre: "calme ample", rayon: "doux rond", champ: "plein contour" },
  terroir: { ouverture: "journal affiche vitrine telephone bloc", page: "centre pleine marge", fonctions: "bande index alterne mosaique", cadre: "bandeau couverture rail", matiere: "aplat trait", teinte: "bain duo contraste", barre: "centree simple double", titre: "ample affiche", rayon: "rond doux vif", champ: "plein souligne" },
  studio: { ouverture: "affiche nuit mosaique scene loupe", page: "pleine cadre centre", fonctions: "onglets mosaique collant bande", cadre: "rail console bandeau", matiere: "aplat trait relief", teinte: "contraste duo bain", barre: "flottante simple", titre: "affiche ample", rayon: "doux net rond", champ: "plein contour" },
  campus: { ouverture: "scene cote telephone mosaique vitrine", page: "classique centre pleine", fonctions: "onglets alterne bande collant", cadre: "rail couverture bandeau", matiere: "aplat carte relief", teinte: "duo bain accent", barre: "simple flottante centree", titre: "ample calme", rayon: "rond doux", champ: "plein contour" },
  club: { ouverture: "affiche bloc telephone loupe mosaique", page: "pleine cadre classique", fonctions: "mosaique alterne bande onglets", cadre: "couverture console rail", matiere: "aplat trait", teinte: "contraste duo", barre: "double simple", titre: "affiche ample", rayon: "vif net", champ: "contour plein" },
  pilotage: { ouverture: "scene mosaique nuit registre loupe", page: "classique cadre pleine", fonctions: "collant onglets mosaique alterne", cadre: "console registre rail", matiere: "carte trait relief", teinte: "accent contraste duo", barre: "simple flottante double", titre: "ample calme", rayon: "net doux", champ: "contour plein" },
  compagnon: { ouverture: "mosaique scene vitrine loupe telephone", page: "classique pleine centre", fonctions: "alterne collant onglets mosaique", cadre: "rail bandeau couverture", matiere: "carte aplat relief", teinte: "duo", barre: "simple flottante", titre: "ample", rayon: "doux rond", champ: "contour plein" },
  logis: { ouverture: "bloc loupe vitrine cote mosaique registre", page: "classique marge pleine", fonctions: "alterne collant index onglets", cadre: "couverture registre bandeau", matiere: "carte aplat trait", teinte: "bain accent duo", barre: "simple centree", titre: "ample calme", rayon: "doux net rond", champ: "contour plein" },
  signal: { ouverture: "nuit registre loupe scene mosaique", page: "cadre pleine marge", fonctions: "collant index onglets mosaique", cadre: "console rail registre", matiere: "trait carte", teinte: "contraste accent", barre: "double simple", titre: "calme ample", rayon: "vif net", champ: "contour souligne" },
  carnet: { ouverture: "journal cote registre vitrine scene", page: "marge centre cadre", fonctions: "index alterne bande", cadre: "registre bandeau rail", matiere: "trait relief carte", teinte: "bain accent contraste", barre: "centree double simple", titre: "ample calme", rayon: "net doux vif", champ: "souligne plein" },
};
// Une ouverture sombre ou pleine couleur impose sa barre ; deux gros effets se gênent
const ACCORDS = (c) => {
  // Les cartes sans fond (« trait ») laissent passer la façade de couleur : leur texte y serait illisible
  if (c.cadre === "couverture" && c.matiere === "trait") c = { ...c, matiere: "aplat" };
  if (c.ouverture === "affiche") { c.titre = "affiche"; if (c.barre === "flottante") c.barre = "simple"; }
  if (c.ouverture !== "affiche" && c.titre === "affiche") c.titre = "ample";
  if (["journal", "registre", "cote", "telephone"].includes(c.ouverture) && c.page === "centre") c.page = "classique";
  if (["bloc", "nuit", "affiche"].includes(c.ouverture) && c.page === "cadre") c.page = "pleine";
  if (c.ouverture === "nuit" && c.teinte === "bain") c.teinte = "contraste";
  if (c.ouverture === "mosaique" && c.fonctions === "mosaique") c.fonctions = "onglets";
  if (c.ouverture === "scene" && c.fonctions === "onglets") c.fonctions = "alterne";
  return c;
};
export const distance = (a, b) => Object.entries(AXES).reduce((t, [k, x]) => t + (a?.[k] === b?.[k] ? 0 : x.poids), 0);
export const DISTANCE_MAX = Object.values(AXES).reduce((t, x) => t + x.poids, 0);

/** Composition d'un SaaS. recents : [{ compo }] des derniers livrés. avec : { mobile } = une vraie capture de téléphone existe. */
export function composer({ univers, nom, recents = [], avec = {}, evite = {} }) {
  const g = G[univers] ?? G.pilotage, passes = recents.map((r) => r?.compo).filter(Boolean);
  const tirer = (essai) => ACCORDS(Object.fromEntries(Object.entries(AXES).map(([k, x]) => {
    let l = g[k]?.split(" ") ?? x.choix; if (k === "ouverture" && !avec.mobile) l = l.filter((o) => o !== "telephone");
    { const ok = l.filter((o) => !evite[k]?.includes(o)); if (ok.length) l = ok; } // ce qui gênerait ce public, sauf s'il ne restait rien
    return [k, l[graine(`${nom}|${k}|${essai}`) % l.length]];
  })));
  // Le plus éloigné de ses voisins parmi 48 tirages ; sans voisin, le premier. Les plus récents comptent davantage.
  let mieux = null; for (let e = 0; e < (passes.length ? 48 : 1); e++) { const c = tirer(e), d = passes.length ? Math.min(...passes.map((p, i) => distance(c, p) + i * 0.15)) : 0; if (!mieux || d > mieux.d) mieux = { c, d }; }
  return mieux.c;
}

const hsl = (h) => { const [r, v, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), a = Math.max(r, v, b), z = Math.min(r, v, b), l = (a + z) / 2, d = a - z; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); return [((a === r ? ((v - b) / d) % 6 : a === v ? (b - r) / d + 2 : (r - v) / d + 4) * 60 + 360) % 360, s, l]; };
const versHex = ([h, s, l]) => { const f = (n) => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); }; return ("#" + f(0) + f(8) + f(4)).toUpperCase(); };
/** Sa propre nuance dans la famille de couleur du métier : 27 teintes par couleur de départ, au lieu d'une. */
export function nuancer(couleur, nom) { const g = graine("teinte|" + nom), [h, s, l] = hsl(couleur); const t = (h + (g % 9 - 4) * 1.5 + 360) % 360; return versHex([t > 34 && t < 80 ? 26 : t, /* assombri pour le texte blanc, un jaune vire à la moutarde */ Math.max(0.2, Math.min(0.92, s + ((g >>> 5) % 3 - 1) * 0.07)), l]); }
/** Seconde couleur (axe « duo ») : assez loin pour se voir, assez sombre pour porter du texte blanc après passage dans lisible(). */
export function seconde(couleur, nom) { const g = graine("duo|" + nom), [h, s] = hsl(couleur); return versHex([(h + [32, 150, 180, 210, 328][g % 5]) % 360, Math.max(0.35, Math.min(0.7, s)), 0.34]); }
/** Associations de caractères par univers : six. [titres, texte] */
export const PAIRES = {
  atelier: [["Archivo", "Archivo"], ["Work Sans", "Work Sans"], ["Barlow Condensed", "Barlow"], ["Zilla Slab", "Work Sans"], ["Red Hat Display", "Work Sans"], ["Familjen Grotesk", "Work Sans"]], salon: [["Fraunces", "DM Sans"], ["Playfair Display", "Figtree"], ["Outfit", "DM Sans"], ["Bodoni Moda", "Figtree"], ["Lora", "DM Sans"], ["Syne", "DM Sans"]],
  cabinet: [["Playfair Display", "Source Sans 3"], ["Newsreader", "Public Sans"], ["Source Sans 3", "Source Sans 3"], ["Bodoni Moda", "Public Sans"], ["Literata", "Source Sans 3"], ["Instrument Sans", "Instrument Sans"]], clinique: [["Figtree", "Figtree"], ["Nunito", "Nunito"], ["Plus Jakarta Sans", "Plus Jakarta Sans"], ["Onest", "Onest"], ["Hanken Grotesk", "Hanken Grotesk"], ["Lora", "Figtree"]],
  terroir: [["DM Serif Display", "DM Sans"], ["Fraunces", "Work Sans"], ["Bricolage Grotesque", "DM Sans"], ["Young Serif", "Work Sans"], ["Gloock", "DM Sans"], ["Bitter", "DM Sans"]], studio: [["Bricolage Grotesque", "Public Sans"], ["Space Grotesk", "DM Sans"], ["Outfit", "Outfit"], ["Syne", "DM Sans"], ["Unbounded", "Figtree"], ["Epilogue", "Public Sans"]],
  campus: [["Lexend", "Lexend"], ["Nunito", "Nunito"], ["Bricolage Grotesque", "Figtree"], ["Gabarito", "Figtree"], ["Sora", "Figtree"], ["Bitter", "Nunito"]], club: [["Barlow Condensed", "Barlow"], ["Archivo", "Archivo"], ["Space Grotesk", "Work Sans"], ["Unbounded", "Work Sans"], ["Red Hat Display", "Barlow"], ["Epilogue", "Barlow"]],
  pilotage: [["Manrope", "Manrope"], ["Plus Jakarta Sans", "Plus Jakarta Sans"], ["Figtree", "Inter"], ["Sora", "Inter"], ["Schibsted Grotesk", "Schibsted Grotesk"], ["Hanken Grotesk", "Hanken Grotesk"]], logis: [["Outfit", "Outfit"], ["Work Sans", "Work Sans"], ["Fraunces", "Public Sans"], ["Bitter", "Public Sans"], ["Familjen Grotesk", "Work Sans"], ["Literata", "Outfit"]],
  compagnon: [["Bricolage Grotesque", "Nunito"], ["Nunito", "Nunito"], ["Outfit", "Figtree"], ["Gabarito", "Nunito"], ["Young Serif", "Nunito"], ["Onest", "Nunito"]],
  signal: [["Space Grotesk", "Inter"], ["Archivo", "Inter"], ["Manrope", "Inter"], ["Schibsted Grotesk", "Inter"], ["Instrument Sans", "Inter"], ["Epilogue", "Inter"]], carnet: [["Newsreader", "Source Sans 3"], ["Fraunces", "Source Sans 3"], ["Playfair Display", "Work Sans"], ["Literata", "Source Sans 3"], ["Young Serif", "Source Sans 3"], ["Lora", "Work Sans"]],
};
/** recents : les polices des derniers SaaS livrés ; à choix égal, un titre pas encore servi passe devant. */
export const paireDe = (univers, nom, recents = []) => { const l = PAIRES[univers] ?? PAIRES.pilotage, g = graine("police|" + nom), pris = recents.slice(0, 6).map((r) => r?.police).filter(Boolean), [titres, texte] = l.map((x, i) => ({ x, n: pris.filter((p) => p === x[0]).length, r: (i + g) % l.length })).sort((a, b) => a.n - b.n || a.r - b.r)[0].x; return { titres, texte }; };

/** Calcul d'un simulateur (page de vente) : nombres, + - * / et parenthèses, sur les seules valeurs saisies par le visiteur. Rend null si la formule est douteuse. */
export function calculer(formule, v) {
  const t = String(formule ?? "").match(/[a-z_]\w*|\d+(?:\.\d+)?|[()+\-*/]|\S/gi) ?? []; let i = 0;
  const atome = () => { const x = t[i++]; if (x === "(") { const r = somme(); if (t[i++] !== ")") throw 0; return r; } if (x === "-") return -atome(); if (/^\d/.test(x ?? "")) return Number(x); if (/^[a-z_]\w*$/i.test(x ?? "") && Object.hasOwn(v, x)) return Number(v[x]); throw 0; };
  const produit = () => { let r = atome(); while (t[i] === "*" || t[i] === "/") r = t[i++] === "*" ? r * atome() : r / atome(); return r; };
  const somme = () => { let r = produit(); while (t[i] === "+" || t[i] === "-") r = t[i++] === "+" ? r + produit() : r - produit(); return r; };
  try { const r = somme(); return i === t.length && Number.isFinite(r) ? r : null; } catch { return null; }
}
/** Simulateur proposé par l'IA, gardé seulement s'il se calcule vraiment. */
export function calculSur(c) {
  const e = (Array.isArray(c?.entrees) ? c.entrees : []).slice(0, 4).map((x) => ({ cle: String(x?.cle ?? "").replace(/\W/g, "").toLowerCase().slice(0, 20), label: String(x?.label ?? "").slice(0, 70), min: Number(x?.min) || 0, max: Number(x?.max) || 100, pas: Number(x?.pas) || 1, defaut: Number(x?.defaut) || 0, unite: String(x?.unite ?? "").slice(0, 12) })).filter((x) => /^[a-z]/.test(x.cle) && x.label && x.max > x.min);
  const v = Object.fromEntries(e.map((x) => [x.cle, Math.min(x.max, Math.max(x.min, x.defaut))])), r = (Array.isArray(c?.resultats) ? c.resultats : []).slice(0, 2).map((x) => ({ label: String(x?.label ?? "").slice(0, 80), formule: String(x?.formule ?? "").toLowerCase().slice(0, 120), unite: String(x?.unite ?? "").slice(0, 12) })).filter((x) => x.label && calculer(x.formule, v) !== null);
  return e.length && r.length ? { entrees: e.map((x) => ({ ...x, defaut: v[x.cle] })), resultats: r } : null;
}
export const GRILLES = G;
