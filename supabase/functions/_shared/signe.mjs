// Le signe d'un SaaS (23 déc. 2026) : un dessin propre à chaque nom, construit sur l'univers de son métier. Avant : une icône de bibliothèque dans un carré.
// Aucune IA, aucun coût : le nom choisit la variante et ses proportions, donc le même SaaS garde toujours le même signe.
const graine = (t) => { let h = 2166136261; for (const c of String(t ?? "").toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
const n = (v) => Math.round(v * 100) / 100;
const p = (d, o = 1) => `<path d="${d}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
const r = (x, y, w, h, a = 0, o = 1) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${a ? ` rx="${n(a)}"` : ""}${o < 1 ? ` opacity="${o}"` : ""}/>`;
const c = (x, y, a, o = 1) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(a)}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
const autour = (nb, d, o = () => 1, depart = 0) => Array.from({ length: nb }, (_, i) => `<g transform="rotate(${n(depart + i * 360 / nb)} 24 24)">${p(d, o(i))}</g>`).join("");
const P = 0.45; // second ton : la même couleur, moins dense

/** Trois constructions par univers. v = nombre entre 0 et 1 tiré du nom, pour les proportions. Dessin dans un carré de 48. */
const SIGNES = {
  // L'équerre, l'assemblage, la charpente
  atelier: [(v) => p("M8 8h11v21h21v11H8z") + r(25, 8, 15, 15, v > 0.5 ? 7.5 : 0, P), () => p("M8 8h20v12H20v8H8z") + p("M40 40H20V28h8v-8h12z", P), (v) => p("M8 40V22L24 8v11L17 25v15z") + p("M40 40V22L24 8v11l7 6v15z", P) + r(21, 31 - v * 3, 6, 9 + v * 3)],
  // Le pétale, la mèche, le miroir
  salon: [(v) => autour(v > 0.5 ? 6 : 5, "M24 23C17 18 18 9 24 5c6 4 7 13 0 18z", (i) => i % 2 ? P : 1), () => p("M24 6c10 6 14 14 14 20a14 14 0 0 1-14 14z") + p("M24 6C14 12 10 20 10 26a14 14 0 0 0 14 14z", P), () => p("M12 8c0 18 24 14 24 32h-9C27 26 12 26 12 8z") + p("M36 8c0 18-24 14-24 32h9c0-14 15-14 15-32z", P)],
  // Le registre, le sceau, la colonne
  cabinet: [(v) => r(8, 8, 32, 6) + r(11, 18, 6, 14, 0, P) + r(21, 18, 6, 14) + r(31, 18, 6, 14, 0, P) + r(8, 36, 32, 4 + v), () => p("M24 6 40 15v18L24 42 8 33V15zm0 10-7 4v8l7 4 7-4v-8z", 1) + c(24, 24, 3.4, P), () => p("M9 8h17v32H9z") + p("M29 8h10v14H29zM29 26h10v14H29z", P)],
  // La croix adoucie, le battement, l'enveloppe
  clinique: [() => r(18, 7, 12, 34, 6) + r(7, 18, 34, 12, 6, P), () => p("M23 41C12 33 7 27 7 19.500A9.500 9.500 0 0 1 23 13z") + p("M26 40c10-8 15-14 15-20.500A9.500 9.500 0 0 0 26 13z", P), () => p("M24 8a16 16 0 0 0 0 32z") + p("M24 14a10 10 0 0 1 0 20z", P) + c(36, 12, 4)],
  // L'assiette, la feuille, le feu
  terroir: [(v) => p("M24 7a17 17 0 1 0 17 17H24z") + p("M28 7.500A17 17 0 0 1 40.500 20H28z", P) + (v > 0.6 ? c(17, 28, 0) : ""), () => p("M9 39C7 20 18 8 39 8c1 20-10 32-24 27z") + p("M9 39C15 28 21 22 30 17", P), () => p("M8 26h32a16 16 0 0 1-32 0z") + p("M14 21c0-8 5-9 5-14 5 3 6 8 4 14zM27 21c0-6 4-7 4-11 4 3 5 7 3 11z", P)],
  // La lecture, le cadrage, l'onde
  studio: [(v) => [14, 26, 34, 20].map((h, i) => r(7 + i * 9.2, 24 - (h * (0.85 + v * 0.15)) / 2, 6.400, h * (0.85 + v * 0.15), 3.2, i % 2 ? 1 : P)).join(""), () => p("M8 8h20v7H15v13H8zM40 40H20v-7h13V20h7z") + p("M20 18l10 6-10 6z", P), () => p("M10 9l18 15-18 15z") + p("M24 9l18 15-18 15 6-15z", P)],
  // Le livre ouvert, les marches, la graine qui pousse
  campus: [() => p("M23 13C19 9 13 8 7 8v26c6 0 12 1 16 5z") + p("M25 13c4-4 10-5 16-5v26c-6 0-12 1-16 5z", P), (v) => r(8, 30, 10, 10, 1.5 + v, P) + r(19, 20, 10, 20, 1.5 + v, 0.72) + r(30, 8, 10, 32, 1.5 + v), () => p("M24 7l18 9-18 9L6 16z") + p("M13 24l11 5.500L35 24v10c-6 6-16 6-22 0z", P)],
  // Le chevron, l'écusson, l'élan
  club: [() => p("M8 12h10l12 12-12 12H8l12-12z") + p("M24 12h6l12 12-12 12h-6l12-12z", P), () => p("M24 6l16 5v13c0 9-7 14-16 18z") + p("M24 6L8 11v13c0 9 7 14 16 18z", P), (v) => autour(3, "M24 21C20 14 24 6 34 7c-1 8-4 13-10 14z", (i) => [1, 0.7, P][i], v * 60)],
  // La trajectoire, la rencontre, l'étape suivante
  pilotage: [() => p("M6 8h36l-5 10H11z") + p("M13 21h22l-5 10H18z", P) + p("M20 34h8v8h-8z"), () => p("M8 8a16 16 0 0 1 16 16v16A16 16 0 0 1 8 24z") + p("M40 8a16 16 0 0 0-16 16v16a16 16 0 0 0 16-16z", P), () => p("M8 8h14a18 18 0 0 1 18 18v14H28V28a8 8 0 0 0-8-8H8z") + c(14, 34, 6, P)],
  // La médaille et son anneau, deux qui marchent ensemble, la main qui tient
  compagnon: [(v) => c(24, 28, 14) + c(24, 8.500, 4.500 + v, P), () => p("M8 40V24a10 10 0 0 1 20 0v16z") + p("M28 40V28a6 6 0 0 1 12 0v12z", P) + c(34, 14, 4.500, P), () => p("M24 41C12 33 7 27 7 20a9 9 0 0 1 17-4 9 9 0 0 1 17 4c0 7-5 13-17 21z", P) + c(24, 23, 6.500)],
  // Le toit, la fenêtre, la clé
  logis: [() => p("M8 40V21L24 8l16 13v19H28V29a4 4 0 0 0-8 0v11z"), (v) => p("M8 40V20A12 12 0 0 1 23 9v31z") + r(26, 9 + v * 3, 14, 13, 0, P) + r(26, 26 + v * 2, 14, 14 - v * 2), () => p("M24 6 41 20v7L24 14 7 27v-7z") + p("M13 27l11-9 11 9v13H13z", P)],
  // Le radar, la grille, le relais
  signal: [(v) => c(24, 24, 6.500) + autour(3, "M24 3a5.500 5.500 0 0 1 2.300 10.500V18h-4.600v-4.500A5.500 5.500 0 0 1 24 3z", () => P, v * 60), (v) => [0, 1, 2].map((y) => [0, 1, 2].map((x) => { const k = (x + y * 3 + Math.floor(v * 9)) % 9; return c(12 + x * 12, 12 + y * 12, k % 4 === 0 ? 5.200 : 3.200, k % 4 === 0 ? 1 : P); }).join("")).join(""), () => p("M5 21h10l5-14h6l5 24 2-7h10v6h-6l-4 12h-6L22 19l-3 8H5z") + c(39, 13, 4.500, P)],
  // La page cornée, la citation, le fil
  carnet: [() => p("M10 7h17v12h11v22H10z") + p("M30 7l8 9h-8z", P), () => p("M8 12h14v14c0 6-4 10-11 11v-6c3-1 5-3 5-5H8z") + p("M26 12h14v14c0 6-4 10-11 11v-6c3-1 5-3 5-5h-8z", P), (v) => r(8, 9, 32, 6.500) + r(8, 20.800, 20 + v * 8, 6.500, 0, P) + r(8, 32.500, 12 + v * 5, 6.500)],
};
/** Le boîtier, le diaphragme, le cadre : des dessins liés à un métier précis, au-delà de l'univers. */
const PROPRES = { photo: [() => p("M17 13l3-6h8l3 6z") + r(5, 13, 38, 27, 5, P) + c(24, 26.5, 8.5), () => autour(6, "M24 5a19 19 0 0 1 16.45 9.5L27.5 22z", (i) => i % 2 ? P : 1), () => p("M7 7h12v6h-6v6H7zM41 41H29v-6h6v-6h6zM41 7v12h-6v-6h-6V7zM7 41V29h6v6h6v6z") + c(24, 24, 6.5, P)] };
const SENS_FIXE = new Set(["campus", "club", "studio", "carnet"]); // des marches ou une flèche retournées diraient le contraire
const inverser = (x) => x.includes(` opacity="${P}"`) ? x.replace(/<(?:path|rect|circle)[^>]*\/>/g, (e) => e.includes(` opacity="${P}"`) ? e.replace(` opacity="${P}"`, "") : / opacity=/.test(e) ? e : e.replace("/>", ` opacity="${P}"/>`)) : x;
// Lettres taillées dans une forme : l'initiale appartient au nom, la forme au métier. Tracés dessinés ici (20 x 24), jamais une police.
const LETTRES = { A: "M7 0h6l7 24h-6.3l-1.2-4.6h-5L6.300 24H0zM10 7.500L8.400 14.600h3.200z", B: "M0 0h11a6.600 6.600 0 0 1 4.600 11.400A7 7 0 0 1 12 24H0zM6 5v4.600h4.400a2.300 2.300 0 0 0 0-4.600zM6 14.200V19h5.200a2.400 2.400 0 0 0 0-4.800z", C: "M12 0h7v6h-7a6 6 0 0 0 0 12h7v6h-7a12 12 0 0 1 0-24z", D: "M0 0h8a12 12 0 0 1 0 24H0zM6 6v12h2a6 6 0 0 0 0-12z", E: "M0 0h18v6H6v3.200h10v5.600H6V18h12v6H0z", F: "M0 0h18v6H6v4h10v6H6v8H0z", G: "M12 0h7v6h-7a6 6 0 0 0 0 12h1.500v-3.500H11V9.500h8.500V24H12a12 12 0 0 1 0-24z", H: "M0 0h6v9h8V0h6v24h-6v-9H6v9H0z", I: "M7 0h6v24H7z", J: "M12 0h6v15a9 9 0 0 1-18 0v-1h6v1a3 3 0 0 0 6 0z", K: "M0 0h6v9l6.500-9H20l-8.500 11.600L20.500 24H13l-5.600-8L6 17.800V24H0z", L: "M0 0h6v18h12v6H0z", M: "M0 24V0h5.500L11 9.500 16.500 0H22v24h-6V11l-5 8.500L6 11v13z", N: "M0 24V0h5.500L14 13V0h6v24h-5.500L6 11v13z", O: "M10 0a12 12 0 1 1 0 24a12 12 0 1 1 0-24zM10 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12z", P: "M0 0h11a8 8 0 0 1 0 16H6v8H0zM6 5.500v5h4.800a2.500 2.500 0 0 0 0-5z", Q: "M10 0a12 12 0 1 1 0 24a12 12 0 1 1 0-24zM10 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12zM14 15.500l7.500 7.500-3 3-7.500-7.500z", R: "M0 0h11a7.800 7.800 0 0 1 3.600 14.700L20 24h-7l-4.500-8.300H6V24H0zM6 5.500v5h4.800a2.500 2.500 0 0 0 0-5z", S: "M6.800 0H18v6H7a1.800 1.800 0 0 0 0 3.500h5a7.200 7.200 0 0 1 0 14.500H.5v-6H12a1.800 1.800 0 0 0 0-3.500H6.800A7.200 7.200 0 0 1 6.800 0z", T: "M0 0h20v6h-7v18H7V6H0z", U: "M0 0h6v14a4 4 0 0 0 8 0V0h6v14a10 10 0 0 1-20 0z", V: "M0 0h6.500L10 14.500 13.500 0H20l-7 24H7z", W: "M0 0h6l2.500 13L11.500 3h4l3 10L21 0h6l-5.500 24H16l-2.500-9.500L11 24H5.500z", X: "M0 0h7l3.500 7L14 0h7l-7 12 7 12h-7l-3.500-7L7 24H0l7-12z", Y: "M0 0h6.500L10 8.500 13.500 0H20l-7 15v9H7v-9z", Z: "M0 0h19v5.500L7.500 18H19v6H0v-5.500L11.500 6H0z" }, LARGE = { M: 22, W: 27, X: 21, C: 19, G: 19.5, E: 18, F: 18, L: 18, S: 18, J: 18, Z: 19, P: 19 };
const FORMES = { cercle: "M24 4a20 20 0 1 1 0 40a20 20 0 1 1 0-40z", galet: "M16 4h16a12 12 0 0 1 12 12v16a12 12 0 0 1-12 12H16A12 12 0 0 1 4 32V16A12 12 0 0 1 16 4z", carre: "M7 4h34a3 3 0 0 1 3 3v34a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z", coupe: "M4 4h28l12 12v28H4z", arche: "M24 4a20 20 0 0 1 20 20v20H4V24A20 20 0 0 1 24 4z", feuille: "M4 4h22a18 18 0 0 1 18 18v22H22A18 18 0 0 1 4 26z", ecu: "M4 4h40v22c0 10-9 15-20 19C13 41 4 36 4 26z", hexa: "M24 3l19 10.500v21L24 45 5 34.500v-21z", bulle: "M16 4h16a12 12 0 0 1 12 12v16a12 12 0 0 1-12 12H4V16A12 12 0 0 1 16 4z" };
const FORME_DE = { atelier: "coupe hexa carre", salon: "cercle arche feuille", cabinet: "carre ecu cercle", clinique: "galet feuille cercle", terroir: "arche cercle ecu", studio: "bulle coupe galet", campus: "galet arche bulle", club: "ecu hexa coupe", pilotage: "galet coupe cercle", compagnon: "cercle feuille galet", logis: "arche carre galet", signal: "hexa coupe carre", carnet: "carre feuille bulle" };
/** Déplace un tracé : seules les coordonnées absolues bougent. */
const deplacer = (d, dx, dy) => d.replace(/([A-Za-z])([^A-Za-z]*)/g, (_, c, a) => { const v = a.match(/-?(?:\d*\.\d+|\d+)/g)?.map(Number) ?? []; if (c === c.toLowerCase()) return c + v.map(n).join(" "); return c + v.map((x, i) => n(c === "H" ? x + dx : c === "V" ? x + dy : c === "A" ? (i % 7 === 5 ? x + dx : i % 7 === 6 ? x + dy : x) : i % 2 ? x + dy : x + dx)).join(" "); });
export function monogramme(univers, nom) {
  const L = String(nom ?? "").normalize("NFD").replace(/[^A-Za-z]/g, "")[0]?.toUpperCase(), g = graine(nom + "|forme"), F = (FORME_DE[univers] ?? "galet").split(" "), f = F[g % F.length]; if (!LETTRES[L]) return null;
  return `<path fill-rule="evenodd" d="${FORMES[f]}${deplacer(LETTRES[L], 24 - (LARGE[L] ?? 20) / 2, f === "ecu" ? 10 : f === "arche" ? 14 : 12)}"/>`;
}
/** Contenu SVG du signe (viewBox 0 0 48 48, couleur : currentColor), ou null si l'univers est inconnu. */
/** Dessins qu'un membre peut demander par leur nom. */
export const SIGNES_CHOIX = Object.fromEntries(["appareil_photo", "objectif", "cadre_photo"].map((k, i) => [k, PROPRES.photo[i](0)]));
/** Un métier dont le geste a son dessin : l'univers seul donnait un entonnoir à un photographe. */
export const METIER_SIGNE = [[/photograph/i, "photo"]];
export function signe(univers, nom, texte = "") {
  const propre = METIER_SIGNE.find(([m]) => m.test(texte))?.[1]; if (propre) return PROPRES[propre][graine(nom) % PROPRES[propre].length](0);
  const l = SIGNES[univers]; if (!l) return null;
  const g = graine(nom); if (g % 5 < 2) { const m = monogramme(univers, nom); if (m) return m; } // deux SaaS sur cinq portent leur initiale
  let x = l[g % l.length]((g >>> 8) % 101 / 100);
  if (g >>> 17 & 1) x = inverser(x);
  return g >>> 19 & 1 && !SENS_FIXE.has(univers) ? `<g transform="translate(48 0) scale(-1 1)">${x}</g>` : x;
}
export const VARIANTES = SIGNES; // planche de contrôle et test
/** Le signe voyage dans la fiche du SaaS, que son créateur peut modifier : seules ces formes simples passent, jamais un script ni un lien. */
export const signeSur = (x) => typeof x === "string" && x.length < 6000 && /^(?:<(?:path|rect|circle|g)(?: (?:d|x|y|cx|cy|r|rx|width|height|opacity|transform|fill|fill-rule)="[\w\s.,()#-]*")*\/?>|<\/g>)+$/.test(x) ? x : null;
