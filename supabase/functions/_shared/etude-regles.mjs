// Règles sans réseau de l'étude d'un SaaS depuis son adresse (tests/etude.mjs).
import { lireVerdict } from "./faisabilite-regles.mjs";
const texte = (v, n) => typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "";
const INTERDITS = /(^|\.)(bingoo\.fr|google\.[a-z.]+|facebook\.com|instagram\.com|tiktok\.com|youtube\.com|linkedin\.com|x\.com|twitter\.com|wikipedia\.org|trustmrr\.com|localhost)$/;

/** Adresse publique d'un site, sans www ; "" si ce n'est pas l'adresse d'un SaaS. */
export function domaineEtude(v) {
  let s = texte(v, 500).toLowerCase(); if (!s) return "";
  if (!/^https?:\/\//.test(s)) { if (/^[a-z][a-z0-9+.-]*:/.test(s)) return ""; s = "https://" + s; }
  let u; try { u = new URL(s); } catch { return ""; }
  if (u.username || u.password || (u.port && !["80", "443"].includes(u.port))) return "";
  const d = u.hostname.replace(/^www\./, "");
  return /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/.test(d) && d.length <= 120 && !INTERDITS.test(d) ? d : "";
}
/** Ce que la page dit d'elle-même : titre et description. */
export function lireEntete(html) {
  const h = String(html ?? "").slice(0, 300_000);
  const net = (t) => texte(String(t ?? "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#0?39;|&rsquo;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, " "), 400);
  const meta = (k) => { for (const m of h.matchAll(/<meta\b[^>]*>/gi)) if (new RegExp(`(?:name|property)=["']${k}["']`, "i").test(m[0])) { const c = /content="([^"]*)"|content='([^']*)'/i.exec(m[0]); if (c) return net(c[1] ?? c[2]); } return ""; };
  const image = meta("og:image");
  return { titre: net(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(h)?.[1]), description: meta("description") || meta("og:description"), image: /^https:\/\/[^\s"'<>]{5,1500}$/.test(image) ? image : null };
}
/** Réponse de l'IA contrôlée ; null si elle est inexploitable. */
export function lireEtude(r, categories) {
  if (!r || typeof r !== "object") return null;
  if (r.est_saas === false) return { est_saas: false };
  const v = lireVerdict(r), fait = texte(r.fait, 280), pour_qui = texte(r.pour_qui, 180);
  if (!v || fait.length < 10) return null;
  const liste = (x, n) => (Array.isArray(x) ? x : []).map((t) => texte(t, 200)).filter((t) => t.length > 5).slice(0, n);
  return { est_saas: true, nom: texte(r.nom, 60), fait, pour_qui, categorie: categories.includes(r.categorie) ? r.categorie : "Autre", probleme: texte(r.probleme, 240), modele: texte(r.modele, 200), differenciation: liste(r.differenciation, 3), risques: liste(r.risques, 2), ...v };
}
/** Traductions rendues par l'IA : numéro connu, une fois, texte propre et court. */
export function lireTraductions(r, n) {
  const vus = new Set(), l = [];
  for (const x of Array.isArray(r?.textes) ? r.textes : []) {
    const i = Number(x?.i), fait = texte(x?.fait, 280);
    if (!Number.isInteger(i) || i < 0 || i >= n || vus.has(i) || fait.length < 10 || /[<>]|https?:/i.test(fait)) continue;
    vus.add(i); l.push({ i, fait });
  }
  return l;
}
