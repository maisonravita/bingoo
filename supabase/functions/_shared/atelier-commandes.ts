// Atelier sans IA (5 déc. 2026) : exécute, en une seule fois, les opérations structurées produites par le moteur de commandes
// de l'atelier (src/lib/commandes.js). Tout réussit ou rien ne change : la moindre opération impossible lève une erreur claire
// et le projet reste intact. Le résultat est enregistré comme UNE version (l'historique permet de l'annuler d'un coup).
//
// Cibles d'élément : { page, section, tag, index, texte?, src? } — page « accueil » ou le slug d'une page en plus ; section =
// l'id de la section ; tag + index = le n-ième élément de ce genre dans la section (dans l'ordre du HTML) ; texte/src servent
// à vérifier qu'on vise le bon (et à le retrouver si l'ordre a bougé).

export class ErreurCommande extends Error {}
type Cible = { page?: string; section: string; tag: string; index: number; texte?: string; src?: string };

const sansAcc = (t: string) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const echapHtml = (t: string) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const echapAttr = (t: string) => echapHtml(t).replace(/"/g, "&quot;");
const VIDES = new Set(["img", "input", "br", "hr", "source", "meta", "link"]);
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
  const s = section(spec, c.page, c.section), L = ouvertures(s.html, c.tag);
  const ok = (o: typeof L[number]) => {
    if (c.src) { const src = (o.tag.match(/\ssrc="([^"]*)"/i) ?? [])[1] ?? ""; return !src || c.src.includes(src) || src.includes(c.src.split("/").pop() ?? "#"); }
    if (!c.texte) return true;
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
const CLES_CSS = new Set(["couleur", "fond", "taille", "poids", "italique", "majuscules", "align", "padding", "marge_haut", "marge_bas", "arrondi", "bordure", "ombre", "largeur", "hauteur", "cache", "espacement"]);
function cssPropre(css: any): Record<string, string | number | boolean> {
  const o: Record<string, any> = {};
  for (const [k, v] of Object.entries(css ?? {})) {
    if (!CLES_CSS.has(k)) continue;
    if (v === null || v === "") { o[k] = null; continue; }
    if (["couleur", "fond"].includes(k) && /^#[0-9a-f]{6}$/i.test(String(v))) o[k] = String(v);
    else if (["taille", "arrondi", "marge_haut", "marge_bas", "espacement"].includes(k) && Number.isFinite(Number(v))) o[k] = Math.max(-20, Math.min(400, Math.round(Number(v) * 10) / 10));
    else if (k === "padding" && /^\d{1,3}(\.\d)?px( \d{1,3}(\.\d)?px)?$/.test(String(v))) o[k] = String(v);
    else if (["largeur", "hauteur"].includes(k) && /^(\d{1,4}(\.\d)?(px|%)|auto)$/.test(String(v))) o[k] = String(v);
    else if (k === "poids" && [300, 400, 500, 600, 700, 800, 900].includes(Number(v))) o[k] = Number(v);
    else if (k === "align" && ["left", "center", "right"].includes(String(v))) o[k] = String(v);
    else if (k === "bordure" && /^(\d{1,2})px #[0-9a-f]{6}$/i.test(String(v)) || (k === "bordure" && v === "aucune")) o[k] = String(v);
    else if (k === "ombre" && ["aucune", "douce", "forte"].includes(String(v))) o[k] = String(v);
    else if (["italique", "majuscules", "cache"].includes(k)) o[k] = v === true;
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
  const spec = structuredClone(spec0); const faits: string[] = [];
  if (!spec.site) spec.site = {};
  for (const op of ops) {
    const k = String(op?.op ?? "");
    if (k === "style") { const bx = marquer(spec, op.cible); regle(spec, { bx }, op.media, op.css); }
    else if (k === "style-global") { if (!["boutons", "titres", "textes", "images", "liens", "sections"].includes(op.genre)) throw new ErreurCommande("Genre d'élément inconnu."); regle(spec, { global: op.genre, page: op.page ?? null }, op.media, op.css); }
    else if (k === "texte") {
      const avant = String(op.avant ?? ""), apres = String(op.apres ?? "").slice(0, 600);
      if (!apres.trim()) throw new ErreurCommande("Le nouveau texte est vide.");
      if (op.cible) {
        const { s, o, fin } = localiser(spec, op.cible), interieur = s.html.slice(o.fin, fin - (VIDES.has(op.cible.tag) ? 0 : `</${op.cible.tag}>`.length));
        const nouveau = remplacerDans(interieur, avant, apres);
        s.html = s.html.slice(0, o.fin) + nouveau + s.html.slice(o.fin + interieur.length);
      } else {
        let n = 0; const re = new RegExp(avant.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
        for (const p of pages(spec)) for (const s of p.sections) if (typeof s.html === "string") s.html = s.html.replace(/>([^<]+)</g, (_t: string, x: string) => `>${x.replace(re, () => { n++; return echapHtml(apres); })}<`);
        if (!n) throw new ErreurCommande(`Le texte « ${avant.slice(0, 50)} » n'est pas sur le site (vérifie l'orthographe exacte).`);
      }
    }
    else if (k === "lien") {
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
    else if (k.startsWith("section-")) {
      const P = pages(spec), pg = P.find((p) => p.slug === (op.page || "accueil")) ?? P[0], L = pg.ref?.sections ?? spec.site.page.sections;
      const i = L.findIndex((x: any) => x.id === op.id); if (i < 0) throw new ErreurCommande(`La partie « ${op.id} » est introuvable sur cette page.`);
      const premier = L[i].id === "nav" || /^\s*<header\b/i.test(L[i].html ?? "");
      if (k === "section-supprimer") { if (premier) throw new ErreurCommande("Le menu ne se supprime pas (on peut retirer ses liens un par un)."); L.splice(i, 1); }
      else if (k === "section-masquer") L[i].cache = true;
      else if (k === "section-afficher") delete L[i].cache;
      else if (k === "section-dupliquer") { let id = `${op.id}-2`; while (L.some((x: any) => x.id === id)) id += "b"; L.splice(i + 1, 0, { ...L[i], id, html: String(L[i].html).replace(new RegExp(`id="${op.id}"`, "g"), `id="${id}"`).replace(new RegExp(`#${op.id}\\b`, "g"), `#${id}`).replace(/\sdata-bx="[^"]*"/g, "") }); }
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
    else if (k === "page-dupliquer") { const p = pageDe(spec, op.slug); let slug = slugDe(op.titre ?? `${p.titre} copie`); while (spec.site.pages.some((x: any) => x.slug === slug)) slug += "-2"; spec.site.pages.push({ ...structuredClone(p), slug, titre: String(op.titre ?? `${p.titre} (copie)`).slice(0, 40), sections: p.sections.map((s: any, n: number) => ({ ...s, id: `${slug}-${n + 1}`, html: String(s.html).replace(new RegExp(`id="${s.id}"`, "g"), `id="${slug}-${n + 1}"`).replace(/\sdata-bx="[^"]*"/g, "") })) }); }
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
      if (op.couleur && /^#[0-9a-f]{6}$/i.test(op.couleur)) { spec.couleur = op.couleur; if (spec.design?.couleurs) spec.design = { ...spec.design, couleurs: { ...spec.design.couleurs, primary: op.couleur, ring: op.couleur } }; }
      for (const f of ["police", "police_titres"]) if (op[f] && /^[A-Za-z0-9 ]{2,40}$/.test(op[f])) spec[f] = op[f];
    }
    else throw new ErreurCommande("Opération inconnue : " + k.slice(0, 30));
    if (op.fait) faits.push(String(op.fait).slice(0, 160));
  }
  return { spec, faits };
}
