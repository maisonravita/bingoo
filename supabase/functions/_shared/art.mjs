import { imageDe } from "./motif.mjs";
// Direction artistique d'un SaaS (23 déc. 2026). La composition donnait une structure différente, mais toujours la même idée : un grand titre, une capture.
// Ici, chaque SaaS part d'un GESTE de son métier (faire valider, conclure, placer un séjour, encaisser…). Ce geste choisit la scène du haut de page, les objets
// montrés partout, le second dessin du logo ; la palette donne un rôle à chaque couleur. Déduit des données et des textes : aucune IA, aucun coût.
const liste = (x) => Array.isArray(x) ? x : [], plat = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const graine = (t) => { let h = 2166136261; for (const c of String(t ?? "").toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489917) >>> 0; return (h ^ (h >>> 16)) >>> 0; };

/** [principale, vive]. La principale porte les gestes et le texte blanc ; la vive ne porte que de l'encre et signale ce qui compte. Aucun violet de série : chaque paire vient du monde du métier. */
export const PALETTES = {
  atelier: [["#1F4B6E", "#F5B02E"], ["#8A3D14", "#A9D3E4"], ["#2F5233", "#D5E3A1"], ["#38424C", "#9FD8D0"]],
  salon: [["#8A2A4E", "#F3B9CB"], ["#3D5C4C", "#F4C8D7"], ["#1D5663", "#BFE3DD"], ["#A03A2C", "#CFE5D6"]],
  cabinet: [["#17365A", "#B9CDEB"], ["#1E4E46", "#E9CC95"], ["#6A2333", "#C5D8E2"], ["#2C3850", "#A5CCBF"]],
  clinique: [["#0B6B6C", "#FFBCA6"], ["#165F86", "#BFE9C8"], ["#2C6B4E", "#C9E3F7"], ["#2A5BA6", "#FFC6CB"]],
  terroir: [["#1F5638", "#F3BC54"], ["#7C2536", "#EFC4CD"], ["#1E4D60", "#B5DCC4"], ["#6D4A10", "#C3DBA6"]],
  studio: [["#1B4DD8", "#FF8261"], ["#17255A", "#8FE3F0"], ["#0A5D46", "#FF97BD"], ["#0E4070", "#B6E86B"]],
  campus: [["#1A5EC2", "#FFD056"], ["#0E774D", "#FFB6C4"], ["#B8430F", "#AEE2E1"], ["#14607A", "#BFD9FF"]],
  club: [["#0B4F6C", "#FF9064"], ["#0E5B3A", "#B9EE8A"], ["#1C43AD", "#7FE0EA"], ["#15234F", "#92E3AB"]],
  pilotage: [["#0E6A5B", "#B7E5F5"], ["#1C5294", "#A3E8C6"], ["#97380F", "#C1D9FF"], ["#26405A", "#FFA584"]],
  compagnon: [["#17527F", "#F9C3D2"], ["#1B6A4A", "#FFC8A8"], ["#A33C2C", "#C3E3F3"], ["#0D6877", "#CDE98F"]],
  logis: [["#1D5062", "#F5B88D"], ["#3B5B2A", "#CBE0B4"], ["#8A3D20", "#BFDFEA"], ["#2A416F", "#A9DCD4"]],
  signal: [["#12385F", "#67E3C8"], ["#0D5D4A", "#FFDA57"], ["#AC2A37", "#C2E5F9"], ["#22303F", "#FF9A9A"]],
  carnet: [["#2D4A5B", "#C7D8F0"], ["#5B3E20", "#BBDACB"], ["#782C3A", "#DAE4BC"], ["#1B4E50", "#F5C9D3"]],
};
/** La couleur vive qui va avec la principale choisie (elle a pu être nuancée d'un rien). */
export function viveDe(univers, couleur) { const L = PALETTES[univers] ?? PALETTES.pilotage, v = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), c = v(couleur); return [...L].sort((a, b) => v(a[0]).reduce((t, x, i) => t + (x - c[i]) ** 2, 0) - v(b[0]).reduce((t, x, i) => t + (x - c[i]) ** 2, 0))[0][1]; }

// Le geste de chaque famille et les mots qui le désignent dans l'accroche. L'ordre départage deux gestes également cités : le plus propre au métier d'abord
const GESTES = [
  ["accepter", "travaux", /devis|repar|retouch|atelier|restitu|remis|diagnos/],
  ["validation", "contenus", /valid|approuv|accord|relu/], ["sejour", "periode", /sejour|pension|location|reserv|box|chambre|nuit|place/], ["rendezvous", "rendezvous", /rendez-vous|agenda|seance|soin|intervention|creneau/], ["encaisser", "factures", /factur|encaiss|pay|devis/], ["seuil", "stock", /stock|rupture|manque|reserve|cave/],
  ["remplir", "sessions", /session|place|inscri|complet|rempli/], ["apprendre", "lecons", /lecon|cours|progress|appren|avanc/], ["conclure", "affaires", /prospect|affaire|candidat|signat|relance|premier appel|vente/], ["livrer", "projets", /projet|chantier|livr|remise|cles|tache/], ["publier", "contenus", /publi|ecri|contenu|semaine/], ["progresser", "mesures", /chiffre|resultat|indicateur|vaut|semaine|performance/], ["renouveler", "membres", /adher|club|cotis|renouvel|membre|a jour/],
];
export const NOMS_GESTES = GESTES.map((g) => g[0]);
const RANG = ["travaux", "contenus", "projets", "affaires", "mesures", "factures", "rendezvous", "sessions", "stock", "membres", "lecons", "devis"];
/** Le geste du SaaS et les objets montrés avec lui, du plus parlant au moins parlant. voulu : proposé par l'IA, gardé seulement si ses données existent. */
export function gesteDe(spec, voulu = null) {
  const F = spec?.metier?.familles ?? {}, a = (k, g) => k === "periode" ? !!spec?.metier?.periode : !!F[k] && (g !== "validation" || !!F[k].validation), hero = plat([liste(spec?.page?.sections)[0]?.titre, spec?.slogan].join(" ")), corps = plat([spec?.pitch, ...liste(spec?.qualite?.fonctions)].join(" "));
  const possibles = GESTES.filter(([g, k]) => a(k, g)); if (!possibles.length) return null;
  const note = ([g, , r], i) => (g === voulu ? 6 : 0) + (r.test(hero) ? 4 : 0) + Math.min(2, (corps.match(new RegExp(r.source, "g")) ?? []).length) - i * 0.1, [geste, famille] = possibles.map((x, i) => [x, note(x, i)]).sort((x, y) => y[1] - x[1])[0][0];
  const p = spec?.metier?.periode, autres = [...(famille === "periode" ? [p.sujet && "sujet", p.demandes && "demande"].filter(Boolean) : []), ...(geste === "conclure" && spec?.metier?.conversion ? ["client"] : []), ...RANG].filter((k) => k === "sujet" || k === "demande" || k === "client" || (F[k] && k !== famille && liste(spec.demo?.[F[k].col]).length)); return { geste, objets: [famille, ...autres].slice(0, 4) };
}
// Le titre porte la voix du SaaS : graisse, serrage et interligne changent avec le caractère, pas seulement la police
const VOIX = { "Archivo": [800, -0.045, 0.94], "Work Sans": [700, -0.045, 0.98], "Barlow Condensed": [700, -0.012, 0.88], "Fraunces": [420, -0.028, 1], "Playfair Display": [500, -0.022, 1.02], "Outfit": [560, -0.045, 0.97], "Newsreader": [420, -0.03, 1], "Source Sans 3": [700, -0.035, 0.99], "Figtree": [700, -0.045, 0.98], "Nunito": [800, -0.035, 1], "Plus Jakarta Sans": [700, -0.05, 1], "DM Serif Display": [400, -0.018, 0.99], "Bricolage Grotesque": [700, -0.05, 0.93], "Space Grotesk": [600, -0.055, 0.96], "Lexend": [600, -0.055, 1], "Manrope": [700, -0.055, 0.99], "Young Serif": [400, -0.02, 1.02], "Gloock": [400, -0.015, 1], "Bitter": [700, -0.035, 1], "Roboto Slab": [700, -0.03, 1.02], "Sora": [600, -0.055, 1], "Syne": [700, -0.03, 1], "Unbounded": [600, -0.045, 1.04], "Lora": [600, -0.025, 1.02], "Literata": [600, -0.03, 1.02], "Schibsted Grotesk": [800, -0.045, 0.96], "Hanken Grotesk": [700, -0.045, 0.98], "Red Hat Display": [800, -0.045, 0.98], "Epilogue": [700, -0.05, 0.98], "Familjen Grotesk": [700, -0.04, 0.96], "Onest": [700, -0.045, 0.99], "Gabarito": [700, -0.03, 0.98], "Bodoni Moda": [600, -0.02, 1], "Zilla Slab": [700, -0.025, 0.98], "Instrument Sans": [700, -0.045, 0.98] };
const SCENES = { studio: "panneau cadre plein mur fresque", atelier: "plein cadre panneau colonne fresque", salon: "fresque arche colonne panneau", cabinet: "colonne papier panneau fresque", clinique: "arche fresque panneau colonne", terroir: "cadre arche plein papier fresque", campus: "mur fresque panneau arche cadre", club: "cadre plein mur panneau", pilotage: "panneau mur fresque colonne cadre", compagnon: "arche cadre mur panneau fresque", logis: "fresque colonne arche plein cadre", signal: "plein colonne cadre panneau", carnet: "papier fresque colonne arche" };
/** Une page de vente se lit en une minute : deux sections qui disent la même chose n'en font qu'une. */
export function resserrer(sections) {
  const S = liste(sections), a = (t) => S.some((s) => s.type === t), hors = new Set(); if (S.length < 8) return S;
  if (a("probleme") && a("avant_apres")) hors.add("probleme"); if (a("journee") && a("etapes")) hors.add("etapes"); if (a("journee") && a("cas_usage")) hors.add("cas_usage");
  return S.filter((s) => !hors.has(s.type));
}
export const teinteDe = (h) => { const [r, v, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), a = Math.max(r, v, b), d = a - Math.min(r, v, b); return !d ? 0 : ((a === r ? ((v - b) / d) % 6 : a === v ? (b - r) / d + 2 : (r - v) / d + 4) * 60 + 360) % 360; };
export const proches = (a, b, ecart) => { const d = Math.abs(teinteDe(a) - teinteDe(b)); return Math.min(d, 360 - d) < ecart; };
/** Si deux des quatre derniers SaaS portent déjà cette famille de couleur vive, celui-ci reste dans sa propre teinte, en clair. */
const viveLibre = (vive, couleur, recents) => recents.slice(0, 4).filter((r) => r?.art?.vive && proches(r.art.vive, vive, 30)).length < 2 ? vive : "#" + [1, 3, 5].map((i) => Math.round(parseInt(couleur.slice(i, i + 2), 16) * 0.25 + 255 * 0.75).toString(16).padStart(2, "0")).join("").toUpperCase();
/** Tout ce que la coque a besoin de savoir pour habiller ce SaaS. recents : les derniers livrés, pour ne pas resservir la même scène. */
export function artDe(spec, { voulu = null, recents = [] } = {}) {
  const u = spec?.direction?.id, g = u && gesteDe(spec, voulu ?? spec.art?.voulu); if (!g || !spec.design?.couleurs) return null; const S = (SCENES[u] ?? "panneau colonne mur").split(" "), pris = recents.map((r) => r?.art?.scene).filter(Boolean), n = graine(spec.nom + "|scene");
  const scene = S.map((x, i) => ({ x, n: pris.filter((p) => p === x).length, r: (i + n) % S.length })).sort((a, b) => a.n - b.n || a.r - b.r)[0].x, [poids, serre, ligne] = VOIX[spec.design.polices?.titres] ?? [700, -0.035, 1];
  return { v: 2, ...g, ...imageDe(u, spec.nom, recents), scene, vive: viveLibre(viveDe(u, spec.couleur), spec.couleur, recents), titre: { poids, serre, ligne } };
}
