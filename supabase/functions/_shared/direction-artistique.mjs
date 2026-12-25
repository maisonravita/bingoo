// Direction artistique d'un SaaS, décidée AVANT la construction (22 déc. 2026). Avant : une couleur et la même coque blanche pour tous.
// Chaque univers règle palette complète, polices, menu, formes, page de vente et ton. L'IA en choisit un parmi quatre adaptés au métier ;
// Bingoo l'applique partout, sans qu'aucun écran ait à s'en occuper.
import { signe } from "./signe.mjs";
import { PALETTES, proches } from "./art.mjs";
import { composer, nuancer, paireDe, seconde } from "./composition.mjs";
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const melange = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** Couleur principale assombrie juste assez pour porter du texte blanc. */
export function lisible(h) { let c = h; for (let k = 0; k < 40 && contraste(c, "#FFFFFF") < 4.6; k++) c = melange(c, "#000000", 0.05); return c; }

/** Palette complète à partir de la couleur principale, d'un fond et d'une encre. */
function palette(primaire, fond, encre) {
  const p = lisible(primaire);
  return { primary: p, on_primary: "#FFFFFF", background: fond, foreground: encre, card: "#FFFFFF", muted: melange(fond, encre, 0.045), muted_foreground: melange(encre, fond, 0.29), border: melange(fond, encre, 0.12), ring: p };
}

const D = (o) => o;
export const DIRECTIONS = [
  D({ id: "atelier", nom: "Atelier", pour: /artisan|b[âa]timent|chantier|r[ée]novation|btp|terrain|maintenance|menuis|[ée]lectric|plomb|stock|inventaire|r[ée]serve\b|entrep[ôo]t/i, couleurs: ["#1D4E89", "#8A5A00", "#9A3412"], fond: "#F3F5F6", encre: "#1B2329", titres: "Archivo", texte: "Work Sans", style: "nature", forme: "carre", hero: 0, ton: "direct et concret, des mots de chantier, aucune formule marketing" }),
  D({ id: "salon", nom: "Salon", pour: /beaut|coiff|esth[ée]ti|bien-?[êe]tre|\bspa\b|massage|institut|\bmode\b|mariage/i, couleurs: ["#9D174D", "#7E3F5E", "#86486B"], fond: "#F8F5F9", encre: "#2A1826", titres: "Fraunces", texte: "DM Sans", style: "elegant", forme: "pilule", hero: 1, ton: "chaleureux et soigné, comme un accueil en salon" }),
  D({ id: "cabinet", nom: "Cabinet", pour: /avocat|notaire|comptab|juridi|conseil|assurance|finance|audit|conformit|contrat|cabinet/i, couleurs: ["#1E3A5F", "#234E52", "#3B2F63"], fond: "#F5F7F8", encre: "#161D26", titres: "Playfair Display", texte: "Source Sans 3", style: "elegant", forme: "carre", hero: 0, ton: "sobre, précis, rassurant ; phrases courtes" }),
  D({ id: "clinique", nom: "Clinique", pour: /sant[ée]|m[ée]dic|patient|praticien|th[ée]rap|kin[ée]|psy|dentaire|soin|qualit[ée]/i, couleurs: ["#0F766E", "#0E7490", "#1D6F8A"], fond: "#F3F9F9", encre: "#0F2A2E", titres: "Figtree", texte: "Figtree", style: "doux", forme: "arrondi", hero: 1, ton: "calme et clair, sans jargon" }),
  D({ id: "terroir", nom: "Table", pour: /restaurant|\btables?\b(?! de bord)|cuisine|traiteur|caf[ée]|food|boulang|h[ôo]tel|g[îi]te|\bcaves?\b|\bvins?\b|cavist|r[ée]servation de table/i, couleurs: ["#14532D", "#6B2737", "#7A4B00"], fond: "#F5F8F2", encre: "#1C2A1E", titres: "DM Serif Display", texte: "DM Sans", style: "editorial", forme: "arrondi", hero: 0, ton: "gourmand et simple, l'accueil d'une bonne maison" }),
  D({ id: "studio", nom: "Studio", pour: /reddit|discussions?|marketing|publicit|audience|cr[ée]ateur|vid[ée]o|youtube|contenu|r[ée]seaux sociaux|podcast|design|photo|script|[ée]criture/i, couleurs: ["#5B21B6", "#BE123C", "#1D4ED8"], fond: "#F7F8F9", encre: "#14171F", titres: "Bricolage Grotesque", texte: "Public Sans", style: "vif", forme: "arrondi", hero: 2, ton: "vif et complice, une idée par phrase" }),
  D({ id: "campus", nom: "Campus", pour: /formation|[ée]cole|cours|[ée]l[èe]ve|stagiaire|apprenti|[ée]tudiant|p[ée]dagog/i, couleurs: ["#1D4ED8", "#15803D", "#7E22CE"], fond: "#F6F8FD", encre: "#141B2D", titres: "Lexend", texte: "Lexend", style: "rond", forme: "arrondi", hero: 1, ton: "encourageant et limpide" }),
  D({ id: "club", nom: "Club", pour: /sport|club|association|adh[ée]rent|licenci|\bmatchs?\b|fitness|b[ée]n[ée]vole/i, couleurs: ["#B91C1C", "#166534", "#1E40AF"], fond: "#F7F8F8", encre: "#14181B", titres: "Barlow Condensed", texte: "Barlow", style: "sport", forme: "carre", hero: 2, ton: "énergique et collectif, on parle à une équipe" }),
  D({ id: "pilotage", nom: "Pilotage", pour: /crm|vente|prospect|commercial|recrut|candidat|agence|consultant|rh\b|paie|cong[ée]|factur|devis/i, couleurs: ["#3730A3", "#0F766E", "#9D174D"], fond: "#F6F6F9", encre: "#15162B", titres: "Manrope", texte: "Manrope", style: "geometrique", forme: "arrondi", hero: 0, ton: "efficace et orienté résultat, sans superlatif" }),
  D({ id: "compagnon", nom: "Compagnon", pour: /chiens?\b|chats?\b|canin|f[ée]lin|anima(?:l|ux)|toilett|v[ée]t[ée]rinaire|[ée]levage|cheva(?:l|ux)|[ée]questre|cr[èe]che|garde d.enfants|nounou|pension/i, couleurs: ["#155E75", "#7C2D5E", "#1E4E8C"], seconde: "#B45F06", fond: "#F5F8FA", encre: "#14222B", titres: "Bricolage Grotesque", texte: "Nunito", style: "doux", forme: "arrondi", hero: 1, ton: "chaleureux et attentif, comme quelqu'un à qui on confie un proche" }),
  D({ id: "logis", nom: "Logis", pour: /immobil|loyer|locati|bailleur|propri[ée]taire|logement|syndic|conciergerie/i, couleurs: ["#1F5F4A", "#9A3412", "#334E68"], fond: "#F4F7F5", encre: "#1C2420", titres: "Outfit", texte: "Outfit", style: "nature", forme: "arrondi", hero: 0, ton: "posé et pratique, on tranquillise" }),
  D({ id: "signal", nom: "Signal", pour: /chiffres?\b|indicateur|relev[ée]s?\b|tableau de bord|donn[ée]e|analy|statist|surveill|s[ée]curit|risque|technique|d[ée]velopp|\bapi\b|automat|machine|industri/i, couleurs: ["#0369A1", "#4338CA", "#047857"], fond: "#F4F6F8", encre: "#0E1720", titres: "Space Grotesk", texte: "Inter", style: "tech", forme: "carre", hero: 2, ton: "factuel, chiffré quand c'est vrai, jamais bavard" }),
  D({ id: "carnet", nom: "Carnet", pour: /note|journal|[ée]crire|connaissance|document|wiki|lecture|habitude|question|formulaire|sondage|avis/i, couleurs: ["#1F3A5F", "#7A4E00", "#3F5B3A"], fond: "#F5F7FA", encre: "#1A2433", titres: "Newsreader", texte: "Source Sans 3", style: "editorial", forme: "arrondi", hero: 1, ton: "calme et personnel, peu de mots" }),
];
/** À qui l'outil s'adresse, d'après la clientèle décrite : ce qui la gênerait est écarté avant tout choix esthétique. */
for (const d of DIRECTIONS) d.couleurs = PALETTES[d.id]?.map(([c]) => c) ?? d.couleurs; // une seule source : les paires de art.mjs
const PUBLICS = [
  { id: "terrain", dit: "mains prises, souvent debout ou au téléphone", r: /ind[ée]pendant|artisan|petite (?:structure|entreprise|[ée]quipe)|seule? |1 [àa] [2-5] personnes|terrain|chantier|commer[çc]ant/i, evite: { cadre: ["console", "registre"], matiere: ["trait"], ouverture: ["journal", "registre", "nuit"], titre: ["calme"] } },
  { id: "public", dit: "particuliers, usage occasionnel", r: /particulier|famille|parents?\b|[ée]l[èe]ves?|grand public|adh[ée]rents?|passionn/i, evite: { cadre: ["console"], matiere: ["trait"], ouverture: ["registre", "nuit"] } },
  { id: "expert", dit: "au bureau, toute la journée, beaucoup de données", r: /cabinet|direction|analyste|juriste|comptab|financi|responsable|ing[ée]nieur|d[ée]veloppeur|consultant/i, evite: { rayon: ["rond"], ouverture: ["telephone", "affiche"], champ: ["souligne"] } },
];
export const publicDe = (texte) => PUBLICS.map((p) => ({ p, n: (String(texte ?? "").match(new RegExp(p.r.source, "gi")) ?? []).length })).filter((x) => x.n).sort((a, b) => b.n - a.n)[0]?.p ?? { id: "tous", dit: "", evite: {} };
const graine = (t) => { let h = 7; for (const c of String(t ?? "")) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/** Les quatre univers proposés à l'IA : les plus proches du métier d'abord, puis d'autres pour garder un vrai choix. */
/** recents : [{ id, couleur }] des derniers SaaS construits ; un univers déjà servi recule, pour que deux membres n'aient pas le même. */
export function candidats(texte, nom, recents = []) {
  const t = String(texte ?? ""), g = graine(nom);
  const note = (d) => (t.match(new RegExp(d.pour.source, "gi")) ?? []).length;
  return DIRECTIONS.map((d, i) => ({ d, n: note(d) - 1.5 * recents.filter((x) => x?.id === d.id).length, r: (g + i * 7) % DIRECTIONS.length })).sort((a, b) => b.n - a.n || a.r - b.r).slice(0, 4).map((x) => x.d);
}
/** Univers retenu (celui de l'IA s'il est dans la liste, sinon le premier) et sa couleur, différente d'un membre à l'autre. */
export function choisir({ texte, nom, id, couleur, recents = [] }) {
  const liste = candidats(texte, nom, recents), force = (x) => (String(texte ?? "").match(new RegExp(x.pour.source, "gi")) ?? []).length;
  // L'IA choisit parmi les univers proches ; un univers deux fois moins parlant que le premier n'est pas le métier (Pensio avait reçu celui des loueurs)
  const voulu = liste.find((x) => x.id === id), d = voulu && force(voulu) * 2 >= force(liste[0]) ? voulu : liste[0];
  // La même couleur dans le même univers n'est resservie que si les autres l'ont déjà été autant
  const servie = (x) => recents.filter((y) => y?.id === d.id && y?.couleur === lisible(x)).length, voulue = String(couleur ?? "").toUpperCase(), g = graine(nom);
  const c = d.couleurs.map((x, i) => ({ x, n: servie(x) + 0.4 * recents.slice(0, 4).filter((y) => /^#[0-9a-f]{6}$/i.test(y?.couleur ?? "") && proches(y.couleur, x, 25)).length - (x === voulue ? 0.5 : 0), r: (i - g % d.couleurs.length + d.couleurs.length) % d.couleurs.length })).sort((a, b) => a.n - b.n || a.r - b.r)[0].x;
  return { direction: d, couleur: c };
}
/** Charpente de l'espace connecté : un salon, un outil d'écriture et un parc locatif ne s'ouvrent pas sur le même menu. */
export const CADRES = { compagnon: "rail", cabinet: "registre", carnet: "registre", studio: "rail", campus: "rail", clinique: "rail", salon: "bandeau", terroir: "bandeau", pilotage: "console", signal: "console", logis: "couverture", club: "couverture" };
/** Pose l'univers sur le SaaS : la coque, les composants et la page de vente en héritent. */
export function appliquer(spec, { direction: d, couleur, recents = [] }) {
  const compo = composer({ univers: d.id, nom: spec.nom, recents, avec: { mobile: true }, evite: publicDe([spec.pitch, spec.cible].join(" ")).evite }), teinte = nuancer(couleur, spec.nom);
  // Le fond et l'encre prennent un soupçon de la couleur propre au SaaS : la page entière lui appartient, pas seulement ses boutons
  const couleurs = { ...palette(teinte, melange(d.fond, teinte, compo.teinte === "bain" ? 0.05 : 0.015), melange(d.encre, teinte, 0.12)), seconde: lisible(d.seconde ?? seconde(teinte, spec.nom)) };
  return { ...spec, couleur: couleurs.primary, style: d.style, forme: { vif: "carre", net: "carre", doux: "arrondi", rond: "pilule" }[compo.rayon], fond: "gris", direction: { id: d.id, nom: d.nom }, cadre: compo.cadre, compo, signe: signe(d.id, spec.nom, [spec.pitch, spec.cible].join(" ")),
    design: { mode: "light", couleurs, polices: paireDe(d.id, spec.nom, recents) },
    ...(spec.page?.sections?.length ? { page: { ...spec.page, sections: spec.page.sections.map((s, i) => i === 0 ? { ...s, variante: d.hero } : s) } } : {}) };
}

/** Le membre choisit sa couleur : la palette entière suit (boutons, liens, anneaux), le fond, l'encre et les polices restent. Un ton trop clair pour un texte blanc est assombri. */
export function recolorer(spec, couleur) {
  const c = spec.design?.couleurs; if (!c) return { ...spec, couleur };
  const couleurs = { ...c, ...palette(couleur, c.background, c.foreground) };
  return { ...spec, couleur: couleurs.primary, design: { ...spec.design, couleurs } };
}

/** Emblème du logo : l'icône du métier, quand l'architecte n'en a pas choisi. */
const EMBLEMES = [[/recrut|candidat/i, "personne"], [/r[ée]serv|rendez-vous|agenda/i, "agenda"], [/formation|cours|[ée]l[èe]ve|stagiaire/i, "ecole"], [/villa|immobil|loyer|locati|logement|conciergerie/i, "cle"], [/reddit|discussion|communaut|avis|support/i, "message"], [/chantier|b[âa]timent|artisan/i, "chantier"], [/restaurant|cuisine|traiteur/i, "assiette"], [/coiff|beaut|salon/i, "ciseaux"], [/sport|club|fitness/i, "sport"], [/sant[ée]|patient|soin/i, "sante"], [/facture|devis|comptab/i, "facture"], [/contrat|juridi|avocat/i, "contrat"], [/vid[ée]o|youtube/i, "video"], [/vente|prospect|crm/i, "poignee"], [/stock|produit|colis/i, "boite"], [/donn[ée]e|statist|analy|rapport|indicateur/i, "tendance"], [/projet|t[âa]che/i, "etapes"], [/document|note|[ée]cri/i, "plume"]];
export const emblemeDe = (texte) => EMBLEMES.map(([r, n], i) => ({ n, k: (String(texte ?? "").match(new RegExp(r.source, "gi")) ?? []).length, i })).sort((a, b) => b.k - a.k || a.i - b.i).find((x) => x.k)?.n ?? null;

/** Principes tirés du plugin Frontend Design d'Anthropic (Apache 2.0, vendor/frontend-design), réécrits pour nos SaaS. Lus par l'IA à la direction et à l'écriture. */
export const PRINCIPES_VITRINE = `Principes de design :
- Pars du monde de cette clientèle : ses objets, ses mots, son geste quotidien. Si une phrase convient aussi à un autre logiciel, réécris-la.
- Une seule audace par page, le reste est calme. Un numéro seulement si l'ordre compte (étapes), jamais pour décorer.
- Le haut de page montre la chose la plus parlante du produit. Le titre dit ce qui change pour la personne, d'une seule couleur, sans mot isolé en italique.
- Un bouton dit exactement ce qui se passe : « Essayer Kelvo », « Voir mon planning ». Jamais « En savoir plus » ni « Soumettre ». Pas de flèche dans un bouton.
- Pas de petite étiquette au-dessus des titres, pas de suite « A · B · C », pas de « Mot — fragment ».`;
export const PRINCIPES_ECRANS = `PRINCIPES DE DESIGN :
- La structure informe : un cadre, un trait ou une étiquette seulement s'il sépare ou nomme vraiment quelque chose. Tout mettre dans des cartes identiques n'est pas une hiérarchie.
- Le même geste garde le même nom partout : « Publier » donne le message « Publié ». Les mots de l'utilisateur, jamais ceux du système.
- Une erreur dit ce qui s'est passé et quoi faire. Un écran vide invite à la première action, avec son bouton.
- Le mouvement répond à un geste (ouvrir, valider, déplacer). Rien ne bouge tout seul.`;
/** Même règles, appliquées sans IA aux textes de la page de vente : ce qui se corrige tout seul ne se repaie pas. */
export function epurer(sections) {
  const t = (x) => typeof x !== "string" ? x : x.replace(/\s*(?:→|➜|↗)\s*$/u, "").replace(/\s+—\s+/g, " : ").replace(/^([^a-zà-ÿ]{12,})$/, (m) => m.charAt(0) + m.slice(1).toLowerCase()).trim();
  return (Array.isArray(sections) ? sections : []).map(({ surtitre: _s, ...s }) => ({ ...s, ...Object.fromEntries(["titre", "texte", "bouton"].filter((k) => s[k]).map((k) => [k, t(s[k])])), ...(s.items ? { items: s.items.map((x) => ({ ...x, titre: t(x?.titre), texte: t(x?.texte) })) } : {}) }));
}
/** Page de vente bâtie sur ce que le SaaS dit déjà de lui (atouts, écrans, questions), quand il n'en a pas. Aucun texte inventé. */
export function pageDepuis(spec) {
  const pareil = (a, b) => String(a).replace(/\W/g, "").toLowerCase() === String(b).replace(/\W/g, "").toLowerCase(), l = (x) => Array.isArray(x) ? x : [], prives = l(spec.ecrans).filter((e) => !e.public && e.but), f = l(spec.atouts).filter((a) => a?.titre && a?.texte);
  return { sections: epurer([{ type: "hero", titre: spec.slogan || spec.pitch, texte: pareil(spec.slogan || spec.pitch, spec.pitch) ? l(spec.fonctions).slice(0, 3).map((x) => String(x?.titre ?? x)).join(", ") : spec.pitch, bouton: "Essayer " + spec.nom },
    ...(f.length ? [{ type: "fonctions", titre: "Ce que " + spec.nom + " fait pour vous", items: f }] : []),
    ...(prives.length > 2 ? [{ type: "cas_usage", titre: "Dans votre espace", items: prives.slice(0, 6).map((e) => ({ titre: e.titre, texte: String(e.but).replace(/\.?$/, ".") })) }] : []),
    { type: "tarifs", titre: "Tarifs" }, ...(l(spec.faq).length ? [{ type: "faq", titre: "Vos questions" }] : []), { type: "cta", titre: "Essayez " + spec.nom, texte: spec.slogan && spec.slogan !== spec.pitch ? spec.pitch : "" }]) };
}
/** Petites fautes de finition que l'IA refait d'un écran à l'autre, corrigées sans la repayer : « 14 dé » (date coupée), « 1 leçon(s) ». */
export const soignerCode = (code) => String(code ?? "")
  .replace(/\bfmt\.date\(((?:[^()]|\([^()]*\))*)\)\.slice\(0, ?[5-7]\)/g, "fmt.jour($1)")
  .replace(/\$\{([\w.?[\]]+)\}((?: [a-zà-ÿ]+(?:\(s\))?){1,3})/gi, (tout, n, mots) => mots.includes("(s)") ? "${" + n + "}" + mots.replace(/\(s\)/g, () => "${" + n + ' > 1 ? "s" : ""}') : tout);
