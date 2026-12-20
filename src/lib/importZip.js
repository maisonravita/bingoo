// Lecture d'un ZIP dans le navigateur (Bingoo Build) : rien n'est envoyé avant le tri.
// - site : le dossier qui contient index.html (dist/, build/, out/…), envoyé tel quel
// - refaire : seulement les fichiers de code et de texte, pour que Bingoo reconstruise le projet
import { unzipSync, strFromU8 } from "fflate";

const IGNORES = /(^|\/)(node_modules|\.git|\.next|\.nuxt|\.vercel|\.cache|coverage|__MACOSX)(\/|$)|(^|\/)\.DS_Store$/;
const BUILD = /(^|\/)(dist|build|out|\.output)(\/|$)/;
const TYPES = { html: "text/html", htm: "text/html", css: "text/css", js: "application/javascript", mjs: "application/javascript", json: "application/json", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", avif: "image/avif", ico: "image/x-icon", woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf", txt: "text/plain", xml: "application/xml", webmanifest: "application/manifest+json", mp4: "video/mp4", webm: "video/webm", mp3: "audio/mpeg", wasm: "application/wasm", pdf: "application/pdf" };
const CODE = /\.(jsx?|tsx?|mjs|cjs|vue|svelte|astro|html?|css|scss|sass|less|json|md|mdx|txt|ya?ml|toml|sql|prisma|graphql|gql|py|rb|php|env\.example)$/i;
const VERROUS = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb)$/;

export const typeDe = (chemin) => TYPES[String(chemin).split(".").pop().toLowerCase()] ?? "application/octet-stream";

export function lireZip(octets) {
  let brut;
  try { brut = unzipSync(octets instanceof Uint8Array ? octets : new Uint8Array(octets)); }
  catch { throw new Error("Ce fichier n'est pas un ZIP lisible."); }
  return Object.entries(brut).filter(([c, d]) => !c.endsWith("/") && d.length >= 0 && !IGNORES.test(c)).map(([chemin, donnees]) => ({ chemin, donnees }));
}

// Le site à mettre en ligne : le dossier qui contient index.html, en préférant un dossier compilé (dist, build…)
export function trierSite(fichiers) {
  const index = fichiers.filter((f) => /(^|\/)index\.html$/i.test(f.chemin));
  if (!index.length) throw new Error("Aucun index.html dans ce ZIP. Exporte le dossier compilé de ton projet (souvent « dist » ou « build »), ou choisis « Le refaire dans Bingoo ».");
  const profondeur = (c) => c.split("/").length;
  const choisi = [...index].sort((a, b) => (BUILD.test(b.chemin) - BUILD.test(a.chemin)) || profondeur(a.chemin) - profondeur(b.chemin))[0];
  const racine = choisi.chemin.slice(0, choisi.chemin.length - "index.html".length);
  const garde = fichiers.filter((f) => f.chemin.startsWith(racine)).map((f) => ({ chemin: f.chemin.slice(racine.length), donnees: f.donnees, type: typeDe(f.chemin) }));
  const brut = garde.find((f) => f.chemin.toLowerCase() === "index.html");
  if (brut) brut.chemin = "index.html";
  // Un projet non compilé (index.html qui charge /src/main.jsx) ne marchera pas tel quel : on le dit avant d'envoyer
  const html = brut ? strFromU8(brut.donnees) : "";
  const nonCompile = /src=["']\/?src\/[^"']+\.(jsx|tsx|ts)["']/i.test(html);
  return { fichiers: garde, racine: racine || "(racine)", octets: garde.reduce((s, f) => s + f.donnees.length, 0), nonCompile };
}

// Le code à faire relire par Bingoo : fichiers texte utiles, sans dépendances ni fichiers compilés
export function trierSources(fichiers) {
  const garde = [];
  let total = 0, ignores = 0;
  const tries = fichiers.filter((f) => CODE.test(f.chemin) && !VERROUS.test(f.chemin) && !BUILD.test(f.chemin))
    .sort((a, b) => (/(^|\/)src\//.test(b.chemin) - /(^|\/)src\//.test(a.chemin)) || a.donnees.length - b.donnees.length);
  for (const f of tries) {
    if (f.donnees.length > 150_000) { ignores++; continue; }
    const contenu = strFromU8(f.donnees);
    if (total + contenu.length > 900_000 || garde.length >= 500) { ignores++; continue; }
    total += contenu.length;
    garde.push({ chemin: f.chemin, contenu });
  }
  if (!garde.length) throw new Error("Aucun fichier de code lisible dans ce ZIP.");
  return { fichiers: garde, octets: total, ignores };
}

export function nomDuZip(nom) {
  return String(nom ?? "").replace(/\.zip$/i, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "Mon projet";
}
