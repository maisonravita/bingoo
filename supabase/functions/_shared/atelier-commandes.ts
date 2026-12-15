// Atelier sans IA (5 déc. 2026) : exécute, en une seule fois, les opérations structurées produites par le moteur de commandes
// de l'atelier (src/lib/commandes.js). Tout réussit ou rien ne change : la moindre opération impossible lève une erreur claire
// et le projet reste intact. Le résultat est enregistré comme UNE version (l'historique permet de l'annuler d'un coup).
//
// Cibles d'élément : { page, section, tag, index, texte?, src? } — page « accueil » ou le slug d'une page en plus ; section =
// l'id de la section ; tag + index = le n-ième élément de ce genre dans la section (dans l'ordre du HTML) ; texte/src servent
// à vérifier qu'on vise le bon (et à le retrouver si l'ordre a bougé).

import { idPaiement } from "./paiement-site.ts";
import { poserIdsSpec, balises, moteurCentral } from "../../../src/lib/atelierIds.js";
export class ErreurCommande extends Error {}
type Cible = { page?: string; section: string; tag: string; index: number; texte?: string; src?: string; bx?: string };

const sansAcc = (t: string) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const echapHtml = (t: string) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const echapAttr = (t: string) => echapHtml(t).replace(/"/g, "&quot;");
const VIDES = new Set(["img", "input", "br", "hr", "source", "meta", "link"]);
const clairHex = (hex: string) => { const n = parseInt(String(hex).slice(1), 16); return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) > 170; };
const slugDe = (t: string) => sansAcc(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "page";

function pages(spec: any): { slug: string; titre: string; sections: any[]; ref: any }[] {
  const s = spec.site ?? {};
  return [{ slug: "accueil", titre: "Accueil", sections: s.page?.sections ?? [], ref: s.page }, ...((s.pages ?? []) as any[]).map((p) => ({ slug: p.slug, titre: p.titre, sections: p.sections ?? [], ref: p }))];
}
/** La section visée : sur sa page, sinon sur l'accueil (le menu et le pied de page sont ceux de l'accueil sur toutes les pages) */
function section(spec: any, page: string | undefined, id: string) {
  const P = pages(spec), pg = P.find((p) => p.slug === (page || "accueil")) ?? P[0];
  const s = pg.sections.find((x: any) => x.id === id) ?? P[0].sections.find((x: any) => x.id === id);
  if (!s || typeof s.html !== "string") throw new ErreurCommande(`La partie « ${id} » est introuvable (la page a peut-être changé : recharge l'aperçu).`);
  return s;
}
/** Ouvertures de balise d'un genre, hors <style> et <script> */
function ouvertures(html: string, tag: string) {
  const masque = html.replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, (x) => " ".repeat(x.length));
  const re = new RegExp(`<${tag}\\b[^>]*>`, "gi"), out: { debut: number; fin: number; tag: string }[] = []; let m: RegExpExecArray | null;
  while ((m = re.exec(masque))) out.push({ debut: m.index, fin: m.index + m[0].length, tag: html.slice(m.index, m.index + m[0].length) });
  return out;
}
/** Fin de l'élément qui s'ouvre à « o » (en comptant les éléments du même nom imbriqués) */
function finElement(html: string, o: { debut: number; fin: number; tag: string }) {
  const nom = (o.tag.match(/^<([a-z0-9]+)/i) ?? [])[1].toLowerCase();
  if (VIDES.has(nom) || /\/>$/.test(o.tag)) return o.fin;
  const re = new RegExp(`<${nom}\\b[^>]*>|</${nom}\\s*>`, "gi"); re.lastIndex = o.fin; let prof = 1, m: RegExpExecArray | null;
  while ((m = re.exec(html))) { prof += m[0][1] === "/" ? -1 : 1; if (!prof) return m.index + m[0].length; }
  throw new ErreurCommande("Cet élément n'a pas pu être lu correctement.");
}
const texteDe = (h: string) => sansAcc(h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&"));
/** Trouve l'élément visé dans le HTML de sa section */
function localiser(spec: any, c: Cible) {
  // Identifiant stable (data-bx) : l'élément est désigné sans ambiguïté, même si l'ordre ou les textes ont changé
  if (c?.bx && /^[a-z0-9]{1,20}$/i.test(String(c.bx))) {
    for (const p of pages(spec)) for (const s of p.sections) {
      if (typeof s?.html !== "string") continue;
      const b = balises(s.html).find((x: any) => x.bx === c.bx);
      if (b) { const o = { debut: b.debut, fin: b.fin, tag: s.html.slice(b.debut, b.fin) }; return { s, o, fin: finElement(s.html, o) }; }
    }
    throw new ErreurCommande("Cet élément n'existe plus sur la page (recharge l'aperçu et réessaie).");
  }
  const s = section(spec, c.page, c.section), L = ouvertures(s.html, c.tag);
  const ok = (o: typeof L[number]) => {
    if (c.src) { const src = (o.tag.match(/\ssrc="([^"]*)"/i) ?? [])[1] ?? "";
      // Les photos d'un modèle ont une référence interne (IMG_3) que la page remplace par l'adresse réelle : on compare alors le texte alternatif
      if (/^IMG_\d+$/i.test(src)) { const alt = sansAcc((o.tag.match(/\salt="([^"]*)"/i) ?? [])[1] ?? ""), v = sansAcc(c.texte ?? ""); return !v || !alt || alt === v || alt.includes(v) || v.includes(alt); }
      return !src || c.src.includes(src) || src.includes(c.src.split("/").pop() ?? "#"); }
    if (!c.texte) return true;
    if (/^<img\b/i.test(o.tag)) { const alt = sansAcc((o.tag.match(/\salt="([^"]*)"/i) ?? [])[1] ?? ""), v = sansAcc(c.texte); return !v || !alt || alt === v || alt.includes(v) || v.includes(alt); }
    const t = texteDe(s.html.slice(o.debut, finElement(s.html, o))), v = sansAcc(c.texte);
    return !v || t === v || t.includes(v) || v.includes(t) && t.length > 2;
  };
  let o = L[c.index] && ok(L[c.index]) ? L[c.index] : null;
  if (!o) { const memes = L.filter(ok); if (memes.length === 1 || (memes.length && c.texte)) o = memes[0]; }
  if (!o) throw new ErreurCommande(`L'élément${c.texte ? ` « ${c.texte.slice(0, 40)} »` : ""} est introuvable (recharge l'aperçu et réessaie).`);
  return { s, o, fin: finElement(s.html, o) };
}
/** Pose (ou relit) l'identifiant stable data-bx de l'élément, qui porte ses styles */
function marquer(spec: any, c: Cible): string {
  const { s, o } = localiser(spec, c);
  const deja = (o.tag.match(/\sdata-bx="([a-z0-9]+)"/i) ?? [])[1]; if (deja) return deja;
  const bx = Math.random().toString(36).slice(2, 8);
  s.html = s.html.slice(0, o.debut) + o.tag.replace(/^(<[a-z0-9]+)/i, `$1 data-bx="${bx}"`) + s.html.slice(o.fin);
  return bx;
}
const CLES_CSS = new Set(["couleur", "fond", "taille", "poids", "italique", "majuscules", "align", "padding", "marge_haut", "marge_bas", "marge_gauche", "marge_droite", "arrondi", "bordure", "ombre", "largeur", "hauteur", "cache", "espacement", "egaliser", "ordre", "cadrage"]);
function cssPropre(css: any): Record<string, string | number | boolean> {
  const o: Record<string, any> = {};
  for (const [k, v] of Object.entries(css ?? {})) {
    if (!CLES_CSS.has(k)) continue;
    if (v === null || v === "") { o[k] = null; continue; }
    if (["couleur", "fond"].includes(k) && /^#[0-9a-f]{6}$/i.test(String(v))) o[k] = String(v);
    else if (["taille", "arrondi", "marge_haut", "marge_bas", "marge_gauche", "marge_droite", "espacement"].includes(k) && Number.isFinite(Number(v))) o[k] = Math.max(-20, Math.min(400, Math.round(Number(v) * 10) / 10));
    else if (k === "padding" && /^\d{1,3}(\.\d)?px( \d{1,3}(\.\d)?px){0,3}$/.test(String(v))) o[k] = String(v);
    else if (["largeur", "hauteur"].includes(k) && /^(\d{1,4}(\.\d)?(px|%)|auto)$/.test(String(v))) o[k] = String(v);
    else if (k === "poids" && [300, 400, 500, 600, 700, 800, 900].includes(Number(v))) o[k] = Number(v);
    else if (k === "align" && ["left", "center", "right"].includes(String(v))) o[k] = String(v);
    else if (k === "bordure" && /^(\d{1,2})px #[0-9a-f]{6}$/i.test(String(v)) || (k === "bordure" && v === "aucune")) o[k] = String(v);
    else if (k === "ombre" && ["aucune", "douce", "forte"].includes(String(v))) o[k] = String(v);
    else if (["italique", "majuscules", "cache", "egaliser"].includes(k)) o[k] = v === true;
    else if (k === "ordre" && Number.isInteger(Number(v)) && Math.abs(Number(v)) <= 20) o[k] = Number(v);
    else if (k === "cadrage" && /^\d{1,3}% \d{1,3}%$/.test(String(v))) o[k] = String(v);
  }
  return o;
}
function regle(spec: any, cle: { bx?: string; global?: string; page?: string | null }, media: string, css: any) {
  const m = ["mobile", "ordi"].includes(media) ? media : "tout";
  spec.site.styles = Array.isArray(spec.site.styles) ? spec.site.styles : [];
  const meme = (r: any) => (cle.bx ? r.bx === cle.bx : r.global === cle.global && (r.page ?? null) === (cle.page ?? null)) && r.media === m;
  let r = spec.site.styles.find(meme);
  if (!r) { r = { ...(cle.bx ? { bx: cle.bx } : { global: cle.global, page: cle.page ?? null }), media: m, css: {} }; spec.site.styles.push(r); }
  for (const [k, v] of Object.entries(cssPropre(css))) { if (v === null || v === false) delete r.css[k]; else r.css[k] = v; }
  spec.site.styles = spec.site.styles.filter((x: any) => Object.keys(x.css ?? {}).length).slice(-400);
}
function inserer(spec: any, pos: any, html: string) {
  if (pos?.cible) { const { s, o, fin } = localiser(spec, pos.cible); s.html = pos.ou === "avant" ? s.html.slice(0, o.debut) + html + s.html.slice(o.debut) : s.html.slice(0, fin) + html + s.html.slice(fin); return; }
  if (pos?.section) {
    const s = section(spec, pos.page, pos.section);
    // Au début ou à la fin du contenu de la section (dans son bloc intérieur .wrap / .fb-in s'il existe)
    const int = s.html.match(/<div\b[^>]*class="[^"]*\b(wrap|container|fb-in)\b[^"]*"[^>]*>/i);
    if (int) { const o = { debut: int.index!, fin: int.index! + int[0].length, tag: int[0] }, f = finElement(s.html, o); s.html = pos.ou === "debut" ? s.html.slice(0, o.fin) + html + s.html.slice(o.fin) : s.html.slice(0, f - 6) + html + s.html.slice(f - 6); }
    else { const ferme = s.html.lastIndexOf("</"); s.html = s.html.slice(0, ferme) + html + s.html.slice(ferme); }
    return;
  }
  throw new ErreurCommande("Je n'ai pas trouvé où placer cet élément.");
}
function pageDe(spec: any, slug: string) {
  const p = (spec.site.pages ?? []).find((x: any) => x.slug === slug);
  if (!p) throw new ErreurCommande(`La page « ${slug} » est introuvable.`);
  return p;
}
/** Les liens internes qui mènent à une page (pour prévenir avant de la supprimer) */

const couleurOk = (c: any, d: string) => /^#[0-9a-f]{6}$/i.test(String(c ?? "")) ? String(c) : d;
const policeOk = (p: any) => String(p ?? "").replace(/[^A-Za-z0-9 ,"'-]/g, "").slice(0, 120);
const lumi = (h: string) => { const n = parseInt(h.slice(1), 16); return 0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255); };
/** HTML d'une partie ajoutée par l'atelier. Tout le texte est échappé ; le style vient de la mesure du site (op.theme). */
function partieHtml(spec: any, op: any): string {
  const T = op.theme ?? {}, c = op.contenu ?? {}, g = String(op.genre ?? "");
  const GENRES = ["contact", "apropos", "services", "tarifs", "faq", "galerie", "infos", "equipe", "chiffres", "avis", "texte"];
  if (!GENRES.includes(g)) throw new ErreurCommande("Ce genre de partie ne peut pas être ajouté.");
  const tous = JSON.stringify(spec.site ?? {});
  let id = slugDe(g); const ids = new Set(pages(spec).flatMap((p) => p.sections.map((x: any) => x.id))); { let n = 2; const b = id; while (ids.has(id)) id = `${b}-${n++}`; }
  const fond = couleurOk(T.fond, "#ffffff"), texte = couleurOk(T.texte, lumi(fond) > 140 ? "#141414" : "#ffffff"), accent = couleurOk(T.accent, texte), sur = couleurOk(T.surAccent, lumi(accent) > 150 ? "#111111" : "#ffffff");
  const accentTxt = Math.abs(lumi(accent) - lumi(fond)) > 60 ? accent : texte, R = Math.max(0, Math.min(40, Number(T.rayon) || 8));
  const tf = policeOk(T.titrePolice) || "inherit", bf = policeOk(T.textePolice) || "inherit", tw = [300, 400, 500, 600, 700, 800, 900].includes(Number(T.titrePoids)) ? Number(T.titrePoids) : 600;
  const ligne = lumi(fond) > 140 ? "rgba(0,0,0,.1)" : "rgba(255,255,255,.14)", carte = lumi(fond) > 140 ? "rgba(0,0,0,.035)" : "rgba(255,255,255,.06)";
  const e = (t: any, n = 400) => echapHtml(String(t ?? "").slice(0, n));
  const items: any[] = (Array.isArray(c.items) ? c.items : []).slice(0, 12).map((x: any) => (Array.isArray(x) ? x : [x]).map((y: any) => String(y ?? "")));
  let corps = "", css = "";
  if (g === "contact") { corps = `<div class="bx-form" data-bingoo="contact"></div>`; css = `#${id} .bx-form{margin-top:34px;max-width:680px}`; }
  else if (g === "services" || g === "equipe") { corps = `<div class="bx-g">${items.map(([t, d]) => `<article><h3>${e(t, 80)}</h3>${d ? `<p>${e(d)}</p>` : ""}</article>`).join("")}</div>`;
    css = `#${id} .bx-g{display:grid;grid-template-columns:repeat(${Math.min(3, Math.max(1, items.length))},1fr);gap:18px;margin-top:38px}#${id} article{padding:24px;border:1px solid ${ligne};border-radius:${Math.min(R, 22)}px;background:${carte}}#${id} h3{margin:0;font-family:${tf};font-weight:${tw};font-size:20px;line-height:1.25}#${id} article p{margin:10px 0 0;font-size:14.5px;line-height:1.6;opacity:.75}@media(max-width:760px){#${id} .bx-g{grid-template-columns:1fr}}`; }
  else if (g === "tarifs") { corps = `<div class="bx-l">${items.map(([t, d, p]) => `<div><div><h3>${e(t, 80)}</h3>${d ? `<p>${e(d, 200)}</p>` : ""}</div><strong>${e(p || "Sur demande", 40)}</strong></div>`).join("")}</div>`;
    css = `#${id} .bx-l{margin-top:34px;max-width:820px}#${id} .bx-l>div{display:flex;justify-content:space-between;gap:20px;align-items:baseline;padding:18px 0;border-bottom:1px solid ${ligne}}#${id} h3{margin:0;font-family:${tf};font-weight:${tw};font-size:19px}#${id} .bx-l p{margin:4px 0 0;font-size:14px;opacity:.7}#${id} strong{white-space:nowrap;font-size:17px;color:${accentTxt}}`; }
  else if (g === "faq") { corps = `<div class="bx-q">${items.map(([q, r], i) => `<details${i === 0 ? " open" : ""}><summary>${e(q, 160)}</summary><p>${e(r, 600)}</p></details>`).join("")}</div>`;
    css = `#${id} .bx-q{margin-top:30px;max-width:820px}#${id} details{border-bottom:1px solid ${ligne};padding:18px 0}#${id} summary{cursor:pointer;list-style:none;font-family:${tf};font-weight:${tw};font-size:18px;display:flex;justify-content:space-between;gap:16px}#${id} summary::after{content:"+";color:${accentTxt};font-size:22px;line-height:1}#${id} details[open] summary::after{content:"–"}#${id} summary::-webkit-details-marker{display:none}#${id} details p{margin:12px 0 0;font-size:15px;line-height:1.65;opacity:.78}`; }
  else if (g === "galerie") { const srcs = (Array.isArray(op.images) ? op.images : []).map(String).filter((s: string) => /^(https:\/\/|\/)[^"'<>\s]+$/.test(s) && tous.includes(s)).slice(0, 6);
    if (srcs.length < 2) throw new ErreurCommande("Il faut au moins deux photos sur le site pour faire une galerie : ajoute tes photos avec l'outil Image.");
    corps = `<div class="bx-gal">${srcs.map((s: string) => `<img src="${echapAttr(s)}" alt="" loading="lazy">`).join("")}</div>`;
    css = `#${id} .bx-gal{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:34px}#${id} .bx-gal img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:${Math.min(R, 18)}px;display:block}@media(max-width:760px){#${id} .bx-gal{grid-template-columns:1fr 1fr}}`; }
  else if (g === "infos") { corps = `<div class="bx-i">${items.map(([t, d]) => `<div><small>${e(t, 40)}</small><p>${/^(tel:|mailto:)/.test(String(d)) ? "" : ""}${e(String(d).replace(/^(tel:|mailto:)/, ""), 200)}</p></div>`).join("")}</div>`;
    css = `#${id} .bx-i{display:grid;grid-template-columns:repeat(${Math.min(3, Math.max(1, items.length))},1fr);gap:22px;margin-top:34px}#${id} .bx-i small{margin:0 0 6px}#${id} .bx-i p{margin:0;font-size:16px;line-height:1.55;white-space:pre-line}@media(max-width:760px){#${id} .bx-i{grid-template-columns:1fr}}`; }
  else if (g === "chiffres") { corps = `<div class="bx-c">${items.map(([v, l]) => `<div><strong>${e(v, 20)}</strong><p>${e(l, 80)}</p></div>`).join("")}</div>`;
    css = `#${id} .bx-c{display:grid;grid-template-columns:repeat(${Math.min(4, Math.max(1, items.length))},1fr);gap:22px;margin-top:34px}#${id} .bx-c strong{display:block;font-family:${tf};font-weight:${tw};font-size:clamp(34px,4vw,52px);color:${accentTxt}}#${id} .bx-c p{margin:6px 0 0;opacity:.75}`; }
  else if (g === "avis") { corps = `<div class="bx-g">${items.map(([t, n]) => `<figure><blockquote>« ${e(t, 500)} »</blockquote><figcaption>${e(n, 60)}</figcaption></figure>`).join("")}</div>`;
    css = `#${id} .bx-g{display:grid;grid-template-columns:repeat(${Math.min(3, Math.max(1, items.length))},1fr);gap:18px;margin-top:34px}#${id} figure{margin:0;padding:24px;border:1px solid ${ligne};border-radius:${Math.min(R, 22)}px;background:${carte}}#${id} blockquote{margin:0;font-size:16px;line-height:1.6}#${id} figcaption{margin-top:14px;font-weight:600;color:${accentTxt}}@media(max-width:760px){#${id} .bx-g{grid-template-columns:1fr}}`; }
  else if (g === "apropos" || g === "texte") { const img = (Array.isArray(op.images) ? op.images : []).map(String).find((s: string) => /^(https:\/\/|\/)[^"'<>\s]+$/.test(s) && tous.includes(s));
    const paras = (Array.isArray(c.paragraphes) ? c.paragraphes : []).slice(0, 4).map((p: any) => `<p class="bx-p">${e(p, 700)}</p>`).join("");
    corps = img && g === "apropos" ? `<div class="bx-duo"><div>${paras}</div><img src="${echapAttr(img)}" alt="" loading="lazy"></div>` : paras;
    css = `#${id} .bx-p{margin:16px 0 0;max-width:680px;font-size:16.5px;line-height:1.7;opacity:.82}#${id} .bx-duo{display:grid;grid-template-columns:1.1fr .9fr;gap:clamp(24px,5vw,70px);align-items:center;margin-top:10px}#${id} .bx-duo img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:${Math.min(R, 22)}px}@media(max-width:760px){#${id} .bx-duo{grid-template-columns:1fr}}`; }
  const bouton = c.bouton && op.genre !== "contact" ? `<a class="bx-b" href="#accueil-contact">${e(c.bouton, 40)}</a>` : "";
  return `<section id="${id}" class="section bx-partie" data-bx-genre="${g}" aria-labelledby="${id}-h"><style>#${id}{padding:clamp(64px,8vw,112px) clamp(20px,5vw,64px)!important;background:${fond}!important;color:${texte}!important;font-family:${bf}}#${id} .bx-in{max-width:1160px;margin:0 auto}#${id} small{display:block;margin-bottom:12px;font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${accentTxt}}#${id} h2{margin:0;font-family:${tf};font-weight:${tw};${T.titreMaj ? "text-transform:uppercase;" : ""}font-size:clamp(30px,3.6vw,48px);line-height:1.1;color:inherit;-webkit-text-fill-color:currentColor}#${id} .bx-lead{margin:16px 0 0;max-width:640px;font-size:16.5px;line-height:1.65;opacity:.8}#${id} .bx-b{display:inline-block;margin-top:30px;padding:13px 24px;border-radius:${R}px;background:${accent};color:${sur};font-weight:600;text-decoration:none}${css}</style><div class="bx-in">${c.sous ? `<small>${e(c.sous, 40)}</small>` : ""}<h2 id="${id}-h">${e(c.titre || "Nouvelle partie", 120)}</h2>${c.texte ? `<p class="bx-lead">${e(c.texte, 400)}</p>` : ""}${corps}${bouton}</div></section>`;
}
export function liensVersPage(spec: any, slug: string): string[] {
  const out: string[] = [];
  for (const p of pages(spec)) for (const s of p.sections) for (const m of String(s.html ?? "").matchAll(new RegExp(`<a\\b[^>]*href="#page:${slug}"[^>]*>([\\s\\S]*?)</a>`, "gi"))) out.push(`« ${texteDe(m[1]).slice(0, 40) || "lien"} » (${p.titre}, partie ${s.id})`);
  return out;
}

/** Le texte d'un élément : le passage cité est remplacé tel quel ; sans passage cité, tout le texte (les balises sans texte,
 *  comme une icône, restent). Le nouveau texte est gardé à l'identique (accents, ponctuation, majuscules). */
function remplacerDans(interieur: string, avant: string, apres: string): string {
  if (avant && interieur.includes(avant)) return interieur.replace(avant, () => echapHtml(apres));
  if (avant) {
    const re = new RegExp(avant.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); let fait = false;
    const out = interieur.replace(/(^|>)([^<]*)/g, (m, a, t) => (fait || !re.test(t) ? m : (fait = true, a + t.replace(re, () => echapHtml(apres)))));
    if (fait) return out;
  }
  if (!/<[a-z]/i.test(interieur)) return echapHtml(apres);
  let premier = true;
  return interieur.replace(/(^|>)([^<]*)/g, (m, a, t) => { if (!t.trim()) return m; if (premier) { premier = false; return a + echapHtml(apres); } return a; });
}

// deno-lint-ignore no-explicit-any
export function executer(spec0: any, ops: any[]): { spec: any; faits: string[] } {
  if (!Array.isArray(ops) || !ops.length || ops.length > 20) throw new ErreurCommande("Rien à faire.");
  // Les identifiants stables sont posés d'abord (les mêmes que ceux de l'aperçu), puis gardés pour toujours
  const central = moteurCentral(spec0);
  const spec = central ? poserIdsSpec(structuredClone(spec0)) : structuredClone(spec0); const faits: string[] = [];
  if (!spec.site) spec.site = {};
  for (const op of ops) {
    const k = String(op?.op ?? "");
    if (k === "style") {
      const bx = marquer(spec, op.cible), css = { ...(op.css ?? {}) };
      // Un fond posé sur un bouton sans couleur de texte : le texte devient lisible (noir ou blanc), que la demande vienne
      // du chat ou de l'outil manuel (la règle vit ici, dans le moteur, pas dans l'interface)
      if (/^#[0-9a-f]{6}$/i.test(String(css.fond ?? "")) && css.couleur === undefined && /^(a|button)$/i.test(String(op.cible?.tag ?? ""))) css.couleur = clairHex(css.fond) ? "#111111" : "#FFFFFF";
      regle(spec, { bx }, op.media, css);
    }
    // Retirer UNE propriété posée par l'atelier (« annule juste la couleur ») sans toucher aux autres
    else if (k === "style-retirer") { const { o } = localiser(spec, op.cible), bx = (o.tag.match(/\sdata-bx="([a-z0-9]+)"/i) ?? [])[1];
      if (!bx) throw new ErreurCommande("Ce changement n'est plus là.");
      const r = (spec.site.styles ?? []).find((x: any) => x.bx === bx && x.media === (["mobile", "ordi"].includes(op.media) ? op.media : "tout"));
      if (!r) throw new ErreurCommande("Ce changement n'est plus là.");
      for (const c of op.cles ?? []) delete r.css[c];
      spec.site.styles = spec.site.styles.filter((x: any) => Object.keys(x.css ?? {}).length); }
    // Remplacer une photo par une image du membre, en gardant le cadre du modèle (classes, attributs, dimensions)
    else if (k === "image-remplacer") { const src = String(op.src ?? ""); if (!/^(https:\/\/|\/)[^"'<>\s]+$/.test(src)) throw new ErreurCommande("Cette image n'est pas utilisable.");
      const { s, o } = localiser(spec, op.cible); if (!/^<img\b/i.test(o.tag)) throw new ErreurCommande("L'élément visé n'est pas une photo.");
      s.html = s.html.slice(0, o.debut) + o.tag.replace(/\ssrc="[^"]*"/i, ` src="${echapAttr(src)}"`).replace(/\ssrcset="[^"]*"/i, "") + s.html.slice(o.fin); }
    // Une partie remise comme dans une version antérieure (op._source = spec de cette version, fournie par la route) ;
    // avec garder: ["prix"], les prix actuels sont reposés dans l'ancienne version, dans le même ordre
    else if (k === "section-restaurer") {
      const s = section(spec, op.page, op.id), src = op._source; if (!src) throw new ErreurCommande("Cette version n'est plus dans l'historique.");
      const ancienne = (pages(src).find((p) => p.slug === (op.page || "accueil"))?.sections ?? []).find((x: any) => x.id === op.id);
      if (!ancienne) throw new ErreurCommande("Cette partie n'existait pas dans cette version.");
      let html = String(ancienne.html);
      if ((op.garder ?? []).includes("prix")) {
        const re = /(?:(?:dès|des|à partir de)\s+)?\d+(?:[.,]\d{1,2})?\s?€(?:\s?\/\s?\w+)?/gi, txt = (h: string) => [...h.matchAll(/>([^<]+)</g)].map((m) => m[1]).join("\u0001");
        const P = [...txt(String(s.html)).matchAll(re)].map((m) => m[0]); let i = 0;
        html = html.replace(/>([^<]+)</g, (_t: string, x: string) => `>${x.replace(re, (m: string) => { const p = P[i++]; return p ?? m; })}<`);
      }
      s.html = html;
    }
    // La page qu'on voit en arrivant sur le site
    else if (k === "accueil") { const sl = String(op.slug ?? ""); if (sl !== "accueil" && !(spec.site.pages ?? []).some((p: any) => p.slug === sl)) throw new ErreurCommande("Cette page n'existe pas.");
      if (sl === "accueil") delete spec.site.accueil; else spec.site.accueil = sl; }
    else if (k === "style-global") { if (!["boutons", "titres", "textes", "images", "liens", "sections"].includes(op.genre)) throw new ErreurCommande("Genre d'élément inconnu."); regle(spec, { global: op.genre, page: op.page ?? null }, op.media, op.css); }
    else if (k === "texte") {
      const avant = String(op.avant ?? ""), apres = String(op.apres ?? "").slice(0, 600);
      if (!apres.trim()) throw new ErreurCommande("Le nouveau texte est vide.");
      if (op.cible) {
        const { s, o, fin } = localiser(spec, op.cible), interieur = s.html.slice(o.fin, fin - (VIDES.has(op.cible.tag) ? 0 : `</${op.cible.tag}>`.length));
        const nouveau = remplacerDans(interieur, avant, apres);
        s.html = s.html.slice(0, o.fin) + nouveau + s.html.slice(o.fin + interieur.length);
      } else {
        // Partout où le texte est écrit (sauf les pages exclues) ; avec op.liens, aussi dans les liens d'appel et d'e-mail
        let n = 0; const re = new RegExp(avant.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"), exclues = new Set((op.exclure ?? []).map(String));
        const chiffres = (t: string) => t.replace(/[^\d+]/g, ""), telAvant = chiffres(avant);
        for (const p of pages(spec)) { if (exclues.has(p.slug)) continue; for (const s of p.sections) if (typeof s.html === "string") {
          s.html = s.html.replace(/>([^<]+)</g, (_t: string, x: string) => `>${x.replace(re, () => { n++; return echapHtml(apres); })}<`);
          if (op.liens && telAvant.length >= 9) s.html = s.html.replace(/href="(tel:|https:\/\/wa\.me\/)([^"]+)"/gi, (m0: string, pre: string, num: string) => chiffres(num).endsWith(telAvant.slice(-9)) ? (n++, `href="${pre}${pre === "tel:" ? chiffres(apres) : chiffres(apres).replace(/^0/, "33")}"`) : m0);
        } }
        if (!n) throw new ErreurCommande(`Le texte « ${avant.slice(0, 50)} » n'est pas sur le site (vérifie l'orthographe exacte).`);
      }
    }
    else if (k === "lien") {
      // 7 déc. 2026 : un numéro WhatsApp branché sur un bouton lève le « Numéro WhatsApp à renseigner » de l'atelier
      if (/^https:\/\/wa\.me\/\d{9,}/.test(String(op.href ?? "")) && Array.isArray(spec.site?.a_renseigner)) { spec.site.a_renseigner = spec.site.a_renseigner.filter((x: any) => x.id !== "whatsapp"); if (!spec.site.a_renseigner.length) delete spec.site.a_renseigner; }
      const href = String(op.href ?? "");
      if (!/^(#page:[a-z0-9-]+|#[a-z0-9_-]+|#accueil-contact|https?:\/\/[^\s"<>]{3,300}|mailto:[^\s"<>]{3,120}|tel:\+?[0-9 .-]{6,20})$/i.test(href)) throw new ErreurCommande("Cette adresse de lien n'est pas valide.");
      const { s, o } = localiser(spec, op.cible); if (!/^<a\b/i.test(o.tag)) throw new ErreurCommande("Cet élément n'est pas un lien ni un bouton-lien.");
      let t = /\shref="[^"]*"/i.test(o.tag) ? o.tag.replace(/\shref="[^"]*"/i, ` href="${echapAttr(href)}"`) : o.tag.replace(/^<a\b/i, `<a href="${echapAttr(href)}"`);
      t = t.replace(/\s(target|rel)="[^"]*"/gi, ""); if (/^https?:/i.test(href)) t = t.replace(/^<a\b/i, '<a target="_blank" rel="noopener"');
      s.html = s.html.slice(0, o.debut) + t + s.html.slice(o.fin);
    }
    else if (k === "element-supprimer") { const { s, o, fin } = localiser(spec, op.cible); s.html = s.html.slice(0, o.debut) + s.html.slice(fin); }
    else if (k === "element-dupliquer") { const { s, o, fin } = localiser(spec, op.cible); const copie = s.html.slice(o.debut, fin).replace(/\sdata-bx="[^"]*"/gi, "").replace(/\sid="[^"]*"/gi, ""); s.html = s.html.slice(0, fin) + copie + s.html.slice(fin); }
    else if (k === "element-deplacer") { const { s, o, fin } = localiser(spec, op.cible); const bout = s.html.slice(o.debut, fin); s.html = s.html.slice(0, o.debut) + s.html.slice(fin); inserer(spec, op.vers, bout); }
    else if (k === "bouton-paiement") {
      // Un bouton de paiement à montant fixe : le montant et la devise sont gardés dans le projet (le serveur crée le paiement
      // avec ces valeurs) ; redemander le même paiement ne crée ni un deuxième bouton ni un deuxième tarif
      const montant = Math.round(Number(op.montant)), devise = /^[a-z]{3}$/.test(String(op.devise ?? "")) ? String(op.devise) : "eur";
      if (!(montant >= 50 && montant <= 1_000_000)) throw new ErreurCommande("Le montant doit être entre 0,50 € et 10 000 €.");
      const libelle = String(op.libelle ?? "Payer").replace(/\s+/g, " ").trim().slice(0, 80);
      const id = idPaiement(libelle.replace(/\(.*\)/, ""), montant);
      spec.site.paiements = [...((spec.site.paiements ?? []) as any[]).filter((x) => x?.id !== id), { id, libelle, montant, devise }];
      const tout = pages(spec).flatMap((p: any) => (p.sections ?? []).map((x: any) => String(x.html ?? ""))).join("\n");
      if (!tout.includes(`data-bingoo-paiement="${id}"`)) {
        const cls = /^[a-z0-9 _-]{0,120}$/i.test(String(op.classe ?? "")) && op.classe ? ` class="${op.classe}"` : ' class="btn btn--primary"';
        inserer(spec, op.position, `<a${cls} href="#paiement:${id}" data-bingoo-paiement="${id}">${echapHtml(libelle)}</a>`);
      }
    }
    else if (k === "element-ajouter") {
      const t = echapHtml(String(op.texte ?? "").slice(0, 600)), cls = /^[a-z0-9 _-]{0,120}$/i.test(String(op.classe ?? "")) ? String(op.classe ?? "") : "";
      const c = cls ? ` class="${cls}"` : "";
      const html = op.genre === "titre" ? `<h2${c}>${t || "Nouveau titre"}</h2>` : op.genre === "paragraphe" ? `<p${c}>${t || "Nouveau paragraphe."}</p>`
        : op.genre === "bouton" ? `<a${cls ? c : ' class="btn btn--primary"'} href="${echapAttr(/^(#[a-z0-9:_-]+|https?:\/\/\S+|mailto:\S+|tel:\S+)$/i.test(String(op.href ?? "")) ? op.href : "#accueil-contact")}">${t || "En savoir plus"}</a>`
        : op.genre === "image" && /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/apps\/images\/[A-Za-z0-9._-]+$/.test(String(op.src ?? "")) ? `<img src="${op.src}" alt="${echapAttr(String(op.texte ?? ""))}" style="width:100%;height:auto;border-radius:14px;display:block;margin:18px 0">`
        : op.genre === "carte" && op.modele ? null : "";
      if (op.genre === "carte") { const { s, o, fin } = localiser(spec, op.modele); let copie = s.html.slice(o.debut, fin).replace(/\sdata-bx="[^"]*"/gi, ""); if (t) copie = copie.replace(/(<h[2-4]\b[^>]*>)([\s\S]*?)(<\/h[2-4]>)/i, `$1${t}$3`); s.html = s.html.slice(0, fin) + copie + s.html.slice(fin); }
      else { if (!html) throw new ErreurCommande(op.genre === "image" ? "Joins d'abord ton image avec le trombone, puis redemande." : "Ce genre d'élément ne peut pas être ajouté."); inserer(spec, op.position, html); }
    }
    // Une partie entière, dans le style mesuré du site (polices, couleurs, bouton) et avec SES informations : jamais d'avis,
    // de chiffres ni de noms inventés. Les images ne peuvent être que celles déjà présentes sur le site.
    else if (k === "partie-ajouter") {
      const P = pages(spec), pg = P.find((p) => p.slug === (op.page || "accueil")) ?? P[0], L = pg.ref?.sections ?? spec.site.page.sections;
      const html = partieHtml(spec, op); const id = (html.match(/^<section id="([^"]+)"/) ?? [])[1];
      // Place : après la partie donnée, en haut (après le premier écran), sinon avant la fin de page (contact / pied)
      let i = op.apres ? L.findIndex((x: any) => x.id === op.apres) + 1 : 0;
      if (!op.apres || i <= 0) {
        if (op.ou === "haut") { const h = L.findIndex((x: any) => !/^\s*<(header|nav)\b/i.test(String(x.html))); i = h >= 0 ? h + 1 : L.length; }
        else { i = L.length; while (i > 0 && /^\s*<footer\b/i.test(String(L[i - 1].html))) i--; if (i > 1 && op.genre !== "contact" && /id="contact"|data-bingoo="contact"/i.test(String(L[i - 1]?.html)) ) i--; }
      }
      L.splice(Math.max(1, i), 0, { id, html });
    }
    else if (k === "faq-question") {
      const q = String(op.question ?? "").trim().slice(0, 160), rep = String(op.reponse ?? "").trim().slice(0, 600);
      if (!q) throw new ErreurCommande("La question est vide.");
      const P = pages(spec), pg = P.find((p) => p.slug === (op.page || "accueil")) ?? P[0];
      const s = op.section ? section(spec, op.page, op.section) : null;
      const D = s ? ouvertures(s.html, "details") : [];
      if (s && D.length) { const o = D[D.length - 1], fin = finElement(s.html, o); let copie = s.html.slice(o.debut, fin).replace(/\sdata-bx="[^"]*"/gi, "").replace(/\sopen(="[^"]*")?/i, "");
        copie = copie.replace(/(<summary\b[^>]*>)([\s\S]*?)(<\/summary>)/i, (_m, a, int, c) => a + remplacerDans(int, "", echapHtml(q)) + c);
        copie = copie.replace(/(<\/summary>)([\s\S]*?)(<\/details>)/i, (_m, a, int, c) => a + (/<p\b/i.test(int) ? int.replace(/(<p\b[^>]*>)[\s\S]*?(<\/p>)/i, `$1${echapHtml(rep)}$2`) : `<p>${echapHtml(rep)}</p>`) + c);
        s.html = s.html.slice(0, fin) + copie + s.html.slice(fin); }
      else if (s) { const H = ouvertures(s.html, "h3"); if (!H.length) throw new ErreurCommande("Je ne reconnais pas les questions de cette partie.");
        const o = H[H.length - 1], fh = finElement(s.html, o), pp = s.html.slice(fh).match(/^\s*<p\b[^>]*>[\s\S]*?<\/p>/i), fin = fh + (pp ? pp[0].length : 0);
        const bloc = s.html.slice(o.debut, fin).replace(/\sdata-bx="[^"]*"/gi, "").replace(/(<h3\b[^>]*>)[\s\S]*?(<\/h3>)/i, `$1${echapHtml(q)}$2`).replace(/(<p\b[^>]*>)[\s\S]*?(<\/p>)/i, `$1${echapHtml(rep)}$2`);
        s.html = s.html.slice(0, fin) + bloc + s.html.slice(fin); }
      else { const L = pg.ref?.sections ?? spec.site.page.sections, html = partieHtml(spec, { ...op, genre: "faq", contenu: { sous: "Questions", titre: "Vos questions", items: [[q, rep]] } }); let i = L.length; while (i > 1 && /^\s*<footer\b|id="contact"/i.test(String(L[i - 1].html))) i--; L.splice(i, 0, { id: (html.match(/^<section id="([^"]+)"/) ?? [])[1], html }); }
    }
    else if (k.startsWith("section-")) {
      const P = pages(spec), pg = P.find((p) => p.slug === (op.page || "accueil")) ?? P[0], L = pg.ref?.sections ?? spec.site.page.sections;
      const i = L.findIndex((x: any) => x.id === op.id); if (i < 0) throw new ErreurCommande(`La partie « ${op.id} » est introuvable sur cette page.`);
      const premier = L[i].id === "nav" || /^\s*<header\b/i.test(L[i].html ?? "");
      if (k === "section-supprimer") { if (premier) throw new ErreurCommande("Le menu ne se supprime pas (on peut retirer ses liens un par un)."); L.splice(i, 1); }
      else if (k === "section-masquer") L[i].cache = true;
      else if (k === "section-afficher") delete L[i].cache;
      else if (k === "section-dupliquer") { let id = `${op.id}-2`; while (L.some((x: any) => x.id === id)) id += "b"; L.splice(i + 1, 0, { ...L[i], id, html: String(L[i].html).replace(new RegExp(`id="${op.id}"`, "g"), `id="${id}"`).replace(new RegExp(`#${op.id}\\b`, "g"), `#${id}`).replace(central ? /(?!)/g : /\sdata-bx="[^"]*"/g, "") }); } // moteur central : identifiants de la copie renouvelés à la fin (styles recopiés) ; sinon comme avant (copie sans identifiants)
      else if (k === "section-deplacer") {
        if (premier) throw new ErreurCommande("Le menu reste en haut de la page.");
        const [x] = L.splice(i, 1);
        const pied = (s: any) => /^\s*<footer\b/i.test(s.html ?? ""), tete = (s: any) => s.id === "nav" || /^\s*<header\b/i.test(s.html ?? "");
        let j: number;
        if (op.vers === "haut") j = L.findIndex((s: any) => !tete(s));
        else if (op.vers === "bas") { j = L.findIndex(pied); if (j < 0) j = L.length; }
        else if (op.vers?.id) { const r = L.findIndex((s: any) => s.id === op.vers.id); if (r < 0) throw new ErreurCommande(`La partie « ${op.vers.id} » est introuvable.`); j = op.vers.ou === "avant" ? r : r + 1; }
        else if (op.vers === "monter") j = Math.max(L.findIndex((s: any) => !tete(s)), i - 1);
        else if (op.vers === "descendre") j = Math.min(i + 1, L.findIndex(pied) >= 0 ? L.findIndex(pied) : L.length);
        else throw new ErreurCommande("Je n'ai pas compris où placer cette partie.");
        L.splice(Math.max(0, j), 0, x);
      } else throw new ErreurCommande("Opération inconnue.");
    }
    else if (k === "page-ajouter") {
      spec.site.pages = Array.isArray(spec.site.pages) ? spec.site.pages : [];
      const titre = String(op.titre ?? "").trim().slice(0, 40) || "Nouvelle page"; let slug = /^[a-z0-9-]{1,30}$/.test(String(op.slug ?? "")) ? String(op.slug) : slugDe(titre);
      if (spec.site.pages.some((p: any) => p.slug === slug || sansAcc(p.titre) === sansAcc(titre))) throw new ErreurCommande(`Une page « ${titre} » existe déjà.`);
      // Une page Contact reprend la vraie partie contact du site (avec son formulaire) ; sinon une page simple dans le style du site
      // Une page qui porte le nom d'une partie de l'accueil (Tarifs, Avis, Équipe…) reprend cette partie
      const SEC = (spec.site.page?.sections ?? []).filter((s: any) => !/^\s*<(header|footer|nav)\b/i.test(String(s.html)));
      const contact = (/contact/i.test(titre) ? SEC.find((s: any) => /<form\b|data-bingoo="contact"/i.test(String(s.html))) : null)
        ?? SEC.find((s: any) => s.id !== "hero" && (sansAcc(s.id) === slug || slugDe((String(s.html).match(/<(?:small|h2)\b[^>]*>([^<]{2,40})</i) ?? [])[1] ?? "") === slug));
      const html = contact ? String(contact.html).replace(/\sid="[^"]*"/i, ` id="${slug}-1"`).replace(new RegExp(`#${contact.id}\\b`, "g"), `#${slug}-1`).replace(/\sdata-bx="[^"]*"/g, "")
        : `<section id="${slug}-1" class="section"><div class="wrap"><h2>${echapHtml(titre)}</h2><p>${echapHtml(String(op.texte ?? "Présentez ici le contenu de cette page."))}</p></div></section>`;
      // Le menu a déjà un lien du même nom (vers la partie de l'accueil) : il mène désormais à la page, sans doublon dans le menu
      let repris = false;
      if (op.menu !== false) { const nav = (spec.site.page?.sections ?? []).find((s: any) => s.id === "nav" || /^\s*<header\b/i.test(s.html ?? ""));
        if (nav) for (const o of ouvertures(nav.html, "a")) { const f = finElement(nav.html, o); if (texteDe(nav.html.slice(o.debut, f)) === sansAcc(titre) && /\shref="#(?!page:)/i.test(o.tag)) { nav.html = nav.html.slice(0, o.debut) + o.tag.replace(/\shref="[^"]*"/i, ` href="#page:${slug}"`) + nav.html.slice(o.fin); repris = true; break; } } }
      spec.site.pages.push({ slug, titre, sections: [{ id: `${slug}-1`, html }], ...(op.menu === false || repris ? { menu: false } : {}), ...(repris ? { lien_menu: true } : {}) });
    }
    else if (k === "page-renommer") { const p = pageDe(spec, op.slug); const t = String(op.titre ?? "").trim().slice(0, 40); if (!t) throw new ErreurCommande("Le nouveau nom est vide."); p.titre = t; }
    // Réglages du formulaire de contact : champs retirés pour les prochaines demandes, message après un envoi réussi
    else if (k === "formulaire") { const F = { ...(spec.site.formulaire ?? {}) };
      if (Array.isArray(op.sans)) F.sans = [...new Set([...(F.sans ?? []), ...op.sans.filter((x: any) => ["telephone"].includes(x))])];
      if (Array.isArray(op.avec)) F.sans = (F.sans ?? []).filter((x: string) => !op.avec.includes(x));
      if (typeof op.destinataire === "string") { const e = op.destinataire.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new ErreurCommande("Cette adresse e-mail n'est pas valide."); F.destinataire = e; }
      if (typeof op.merci === "string") { const m = op.merci.trim().slice(0, 240); if (m) F.merci = m; else delete F.merci; }
      spec.site.formulaire = F; }
    else if (k === "page-dupliquer") { const p = pageDe(spec, op.slug); let slug = slugDe(op.titre ?? `${p.titre} copie`); while (spec.site.pages.some((x: any) => x.slug === slug)) slug += "-2"; const copie = structuredClone(p), nouv: Record<string, string> = {};
      for (const sc of copie.sections ?? []) if (typeof sc.html === "string") sc.html = sc.html.replace(/\sdata-bx="([a-z0-9]+)"/gi, (_m: string, x: string) => { nouv[x] = nouv[x] ?? Math.random().toString(36).slice(2, 8); return ` data-bx="${nouv[x]}"`; });
      for (const r of [...(spec.site.styles ?? [])]) if (r.bx && nouv[r.bx]) spec.site.styles.push({ ...structuredClone(r), bx: nouv[r.bx] });
      spec.site.pages.push({ ...copie, slug, titre: String(op.titre ?? `${p.titre} (copie)`).slice(0, 40), sections: p.sections.map((s: any, n: number) => ({ ...s, id: `${slug}-${n + 1}`, html: String(s.html).replace(new RegExp(`id="${s.id}"`, "g"), `id="${slug}-${n + 1}"`).replace(/\sdata-bx="[^"]*"/g, "") })) }); }
    else if (k === "page-supprimer") {
      const p = pageDe(spec, op.slug), liens = liensVersPage(spec, op.slug);
      if (liens.length && op.liens !== "retirer") throw new ErreurCommande(`LIENS:${JSON.stringify(liens)}`);
      spec.site.pages = spec.site.pages.filter((x: any) => x !== p);
      for (const pg of pages(spec)) for (const s of pg.sections) if (typeof s.html === "string") s.html = s.html.replace(new RegExp(`href="#page:${op.slug}"`, "g"), 'href="#top"');
    }
    else if (k === "page-deplacer") {
      const L = spec.site.pages ?? [], i = L.findIndex((x: any) => x.slug === op.slug); if (i < 0) throw new ErreurCommande(`La page « ${op.slug} » est introuvable.`);
      const [x] = L.splice(i, 1); const r = L.findIndex((y: any) => y.slug === op.ref); L.splice(r < 0 ? L.length : op.ou === "avant" ? r : r + 1, 0, x);
    }
    else if (k === "menu-retirer") {
      if (op.page) { const p = pageDe(spec, op.page); p.menu = false; delete p.menu_apres; delete p.lien_menu;
        const nav = (spec.site.page?.sections ?? []).find((s: any) => s.id === "nav" || /^\s*<header\b/i.test(s.html ?? ""));
        if (nav) for (const o of ouvertures(nav.html, "a").reverse()) if (o.tag.includes(`href="#page:${op.page}"`)) { const f = finElement(nav.html, o), avant = nav.html.slice(0, o.debut), apres = nav.html.slice(f), li = avant.match(/<(li|div)\b[^>]*class="[^"]*nav__item[^"]*"[^>]*>\s*$/i), fli = li ? apres.match(/^\s*<\/(li|div)>/i) : null; nav.html = li && fli ? avant.slice(0, avant.length - li[0].length) + apres.slice(fli[0].length) : avant + apres; } }
      else {
        const nav = (spec.site.page?.sections ?? []).find((s: any) => s.id === "nav" || /^\s*<header\b/i.test(s.html ?? "")); if (!nav) throw new ErreurCommande("Ce site n'a pas de menu.");
        const v = sansAcc(op.texte ?? ""); let fait = false;
        for (const o of ouvertures(nav.html, "a")) { const f = finElement(nav.html, o), t = texteDe(nav.html.slice(o.debut, f)); if (t === v || (v && t.includes(v))) {
          // Le lien et son élément de liste s'il est seul dedans
          const avant = nav.html.slice(0, o.debut), apres = nav.html.slice(f), li = avant.match(/<(li|div)\b[^>]*class="[^"]*nav__item[^"]*"[^>]*>\s*$/i), fli = li ? apres.match(/^\s*<\/(li|div)>/i) : null;
          nav.html = li && fli ? avant.slice(0, avant.length - li[0].length) + apres.slice(fli[0].length) : avant + apres; fait = true; break; } }
        if (!fait) throw new ErreurCommande(`Le lien « ${op.texte} » n'est pas dans le menu.`);
      }
    }
    else if (k === "menu-ajouter") {
      if (op.page) { const p = pageDe(spec, op.page); delete p.menu; if (op.apres) p.menu_apres = String(op.apres).slice(0, 40); }
      else {
        const nav = (spec.site.page?.sections ?? []).find((s: any) => s.id === "nav" || /^\s*<header\b/i.test(s.html ?? "")); if (!nav) throw new ErreurCommande("Ce site n'a pas de menu.");
        const liens = ouvertures(nav.html, "a").filter((o) => /nav__link/.test(o.tag)); if (!liens.length) throw new ErreurCommande("Je n'ai pas trouvé les liens du menu.");
        const der = liens[liens.length - 1], f = finElement(nav.html, der), lien = `<a class="nav__link" href="${echapAttr(String(op.href ?? "#top"))}">${echapHtml(String(op.texte ?? "Lien").slice(0, 30))}</a>`;
        nav.html = nav.html.slice(0, f) + lien + nav.html.slice(f);
      }
    }
    else if (k === "menu-deplacer") { const p = pageDe(spec, op.page); p.menu_apres = String(op.apres ?? "").slice(0, 40); delete p.menu; }
    else if (k === "reglage") {
      if (op.couleur && /^#[0-9a-f]{6}$/i.test(op.couleur) && /^#[0-9a-f]{6}$/i.test(String(op.ancien ?? ""))) {
        // Sur un site, la couleur d'accent mesurée dans l'aperçu est remplacée dans toutes ses parties (boutons, liens, petits titres)
        const re = new RegExp(String(op.ancien), "gi"); let n = 0;
        for (const p of pages(spec)) for (const s of p.sections) if (typeof s.html === "string") s.html = s.html.replace(re, () => { n++; return op.couleur; });
        op._remplaces = n;
      }
      // Pas d'accent dans le HTML du site (palette neutre, couleur venue d'ailleurs) : ses boutons pleins prennent la couleur
      if (op.couleur && /^#[0-9a-f]{6}$/i.test(op.couleur) && !op._remplaces && Array.isArray(op.boutons))
        for (const c of op.boutons.slice(0, 10)) { try { regle(spec, { bx: marquer(spec, c) }, "tout", { fond: op.couleur, couleur: /^#[0-9a-f]{6}$/i.test(String(op.sur)) ? op.sur : "#FFFFFF" }); } catch (_) { /* bouton introuvable : on passe */ } }
      if (op.couleur && /^#[0-9a-f]{6}$/i.test(op.couleur)) { spec.couleur = op.couleur; if (spec.design?.couleurs) spec.design = { ...spec.design, couleurs: { ...spec.design.couleurs, primary: op.couleur, ring: op.couleur } }; }
      for (const f of ["police", "police_titres"]) if (op[f] && /^[A-Za-z0-9 ]{2,40}$/.test(op[f])) spec[f] = op[f];
    }
    // Ancienne retouche de l'outil Sélectionner (rangée par chemin avant le moteur central) : retirée quand l'élément est
    // retouché par le moteur, pour qu'une seule règle s'applique
    else if (k === "retouche-retirer") { const ch = String(op.chemin ?? ""), ec = String(op.ecran ?? "_site"); if (Array.isArray(spec.retouches)) spec.retouches = spec.retouches.filter((r: any) => !(r?.chemin === ch && (r.ecran ?? "_site") === ec)); }
    else throw new ErreurCommande("Opération inconnue : " + k.slice(0, 30));
    if (op.fait) faits.push(String(op.fait).slice(0, 160));
  }
  // Les éléments ajoutés ou copiés reçoivent leur identifiant ; deux éléments n'en partagent jamais un
  return { spec: central ? poserIdsSpec(spec) : spec, faits };
}
