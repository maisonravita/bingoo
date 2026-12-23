// Icônes des SaaS livrés : tirées de Lucide (ISC ; dérivées de Feather : MIT, licence dans vendor/lucide/LICENSE), réduites à un seul tracé chacune.
// Usage : node scripts/icones-lucide.mjs → src/lib/iconesLucide.js et supabase/functions/_shared/icones.ts. Rien n'est téléchargé quand un SaaS s'ouvre.
import fs from "node:fs";
const NOMS = {
  accueil: "house", liste: "list", contacts: "users", agenda: "calendar-days", graphique: "chart-column", reglages: "settings", fichier: "file-text", boite: "package", mail: "mail", carte: "credit-card", tag: "tag", etoile: "star", horloge: "clock", panier: "shopping-cart", message: "message-square",
  personne: "user", entreprise: "building-2", maison: "warehouse", lieu: "map-pin", itineraire: "route", camion: "truck", voiture: "car", outil: "wrench", chantier: "hard-hat", marteau: "hammer", usine: "factory", feuille: "leaf",
  ecole: "graduation-cap", livre: "book-open", crayon_regle: "pencil-ruler", diplome: "award", quiz: "circle-question-mark", ampoule: "lightbulb", cible: "target",
  sante: "stethoscope", coeur: "heart", activite: "activity", ciseaux: "scissors", fleur: "flower-2", sport: "dumbbell", trophee: "trophy", assiette: "utensils", cafe: "coffee", lit: "bed", cle: "key-round",
  euro: "euro", facture: "receipt-text", portefeuille: "wallet", contrat: "file-signature", balance: "scale", calculatrice: "calculator", tendance: "trending-up", camembert: "chart-pie", jauge: "gauge",
  telephone: "phone", megaphone: "megaphone", partage: "share-2", lien: "link", globe: "globe", image: "image", video: "video", micro: "mic", pinceau: "paintbrush", plume: "pen-tool", code: "code", base: "database", eclair: "zap", robot: "bot",
  dossier: "folder", etapes: "kanban", planning: "calendar-range", mallette: "briefcase", poignee: "handshake", bouclier: "shield-check", cadenas: "lock", alerte: "triangle-alert", cloche: "bell", drapeau: "flag", oeil: "eye", filtre: "funnel", telecharger: "download", envoyer: "send",
  plus: "plus", recherche: "search", sortie: "log-out", croix: "x", menu: "menu", check: "check", poubelle: "trash-2", crayon: "pencil", chevron: "chevron-down", points: "ellipsis",
};
const r = (n) => Math.round(Number(n) * 1000) / 1000;
const EN_TRACE = {
  // Mis bout à bout, un tracé qui commence par « m » (relatif) partirait de la fin du précédent : son départ est rendu absolu
  path: (a) => a.d.replace(/^m\s*(-?[\d.]+)[ ,]?(-?[\d.]+)\s*(?=(-?[\d.])?)/, (_t, x, y, suite) => `M${x} ${y}${suite ? "l" : ""}`),
  line: (a) => `M${a.x1} ${a.y1}L${a.x2} ${a.y2}`,
  polyline: (a) => "M" + a.points.trim().split(/[\s,]+/).reduce((t, n, i) => t + (i ? (i % 2 ? " " : "L") : "") + n, ""),
  polygon: (a) => "M" + a.points.trim().split(/[\s,]+/).reduce((t, n, i) => t + (i ? (i % 2 ? " " : "L") : "") + n, "") + "z",
  circle: ({ cx, cy, r: q }) => `M${r(cx - q)} ${cy}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0`,
  ellipse: ({ cx, cy, rx, ry }) => `M${r(cx - rx)} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`,
  rect: ({ x = 0, y = 0, width: w, height: h, rx }) => { const q = Number(rx ?? 0), [X, Y, W, H] = [x, y, w, h].map(Number); return `M${X + q} ${Y}h${W - 2 * q}a${q} ${q} 0 0 1 ${q} ${q}v${H - 2 * q}a${q} ${q} 0 0 1 ${-q} ${q}h${-(W - 2 * q)}a${q} ${q} 0 0 1 ${-q} ${-q}v${-(H - 2 * q)}a${q} ${q} 0 0 1 ${q} ${-q}z`; },
};
const dir = new URL("../node_modules/lucide-react/", import.meta.url), version = JSON.parse(fs.readFileSync(new URL("package.json", dir))).version, out = {};
for (const [fr, en] of Object.entries(NOMS)) {
  let src = fs.readFileSync(new URL(`dist/esm/icons/${en}.mjs`, dir), "utf8"); const alias = /from ['"]\.\/([\w-]+)\.mjs['"]/.exec(src);
  if (alias) src = fs.readFileSync(new URL(`dist/esm/icons/${alias[1]}.mjs`, dir), "utf8");
  const m = /node:\s*(\[[\s\S]*?\])\s*(?:,\s*aliases|\n\};)/.exec(src); // tableau littéral du paquet installé (figé par package-lock)
  if (!m) throw new Error("Icône illisible : " + en);
  out[fr] = new Function("return " + m[1])().map(([t, a]) => { if (!EN_TRACE[t]) throw new Error(`Forme ${t} inconnue (${en})`); return EN_TRACE[t](a); }).join("");
}
const tete = `// Généré par scripts/icones-lucide.mjs depuis lucide-react ${version} (ISC et MIT, voir vendor/lucide/LICENSE) : ne pas modifier à la main\n`;
// Icônes d'action : dessinées par la coque, jamais proposées à l'IA comme icône de menu
const ACTIONS = ["plus", "recherche", "sortie", "croix", "menu", "check", "poubelle", "crayon", "chevron", "points", "telecharger", "envoyer", "filtre"], choix = Object.keys(NOMS).filter((n) => !ACTIONS.includes(n));
fs.writeFileSync(new URL("../src/lib/iconesLucide.js", import.meta.url), tete + `export const TRACES = ${JSON.stringify(out)};\nexport const ICONES = ${JSON.stringify(choix)};\n`);
fs.writeFileSync(new URL("../supabase/functions/_shared/icones.ts", import.meta.url), tete + `export const ICONES = ${JSON.stringify(choix)};\n`);
console.log(Object.keys(out).length, "icônes,", JSON.stringify(out).length, "octets");
