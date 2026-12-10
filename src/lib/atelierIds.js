// Identifiants stables des éléments d'un site (9 déc. 2026, moteur central de l'atelier, validé par Jean).
//
// Chaque élément du HTML d'une section porte un attribut data-bx (le même que celui qui porte déjà les styles posés par
// l'atelier). Les identifiants manquants sont attribués de façon DÉTERMINISTE : le navigateur (aperçu de l'atelier) et le
// serveur (exécution des commandes) calculent les mêmes à partir du même HTML, sans écrire quoi que ce soit en base.
// Ils deviennent définitifs à la première modification enregistrée (conversion progressive), et ne changent plus ensuite :
// ni après une modification, ni après un rechargement, ni après une annulation.
//
// Sans effet sur l'apparence, le référencement ou le fonctionnement : un attribut data-* n'est lu par aucun moteur de
// recherche, aucune règle CSS des modèles ne le vise (seules les règles posées par l'atelier visent [data-bx="…"]).
// Réversible : retirerIds() enlève tous ceux qui ne portent aucun style, ce qui rend exactement le HTML d'avant.

/**
 * Activation par projet (9 déc. 2026, avant la mise en production) : le moteur central (identifiants, gestes manuels par le
 * moteur, historique) n'est actif que sur les sites marqués spec.site.moteur = "central". Les autres gardent exactement
 * leur fonctionnement actuel. Retirer la marque désactive le moteur central pour ce site.
 */
// 10 déc. 2026 : le moteur central est actif sur tous les sites (décision de Jean). Retour à l'ancien moteur pour un site :
// spec.site.moteur = "ancien" ; pour tous : remettre `spec?.site?.moteur === "central"`.
export const moteurCentral = (spec) => !!spec?.site && spec.site.moteur !== "ancien";

// Balises qui ne reçoivent pas d'identifiant (techniques, ou internes à un dessin SVG)
const SANS_ID = new Set(["style", "script", "br", "wbr", "meta", "link", "source", "track", "template", "noscript", "base", "col", "param"]);
const RE_BX = /\sdata-bx="([a-z0-9]+)"/i;

/** Empreinte courte et stable (FNV-1a 32 bits, en base 36, 6 caractères) */
function empreinte(t) {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return (h.toString(36) + "000000").slice(0, 6);
}

/** Zones où aucune balise ne doit être touchée : <style>, <script>, l'intérieur des <svg>, les commentaires */
function zonesMasquees(html) {
  return html.replace(/<!--[\s\S]*?-->|<(style|script)\b[\s\S]*?<\/\1\s*>|(<svg\b[^>]*>)([\s\S]*?)(<\/svg\s*>)/gi, (m, _t, ouv, dedans, ferm) =>
    ouv !== undefined ? ouv + " ".repeat(dedans.length) + ferm : " ".repeat(m.length));
}

/** Ouvertures de balise qui portent (ou porteront) un identifiant : { debut, fin, nom, bx } */
export function balises(html) {
  const masque = zonesMasquees(String(html ?? "")), out = [], re = /<([a-z][a-z0-9-]*)\b[^>]*>/gi;
  let m;
  while ((m = re.exec(masque))) {
    const nom = m[1].toLowerCase(); if (SANS_ID.has(nom)) continue;
    const tag = html.slice(m.index, m.index + m[0].length);
    out.push({ debut: m.index, fin: m.index + m[0].length, nom, bx: (tag.match(RE_BX) ?? [])[1] ?? null });
  }
  return out;
}

/** Toutes les sections d'un site, dans un ordre fixe (accueil puis pages en plus) */
export function sectionsDuSite(spec) {
  const s = spec?.site ?? {}, L = [];
  for (const x of s.page?.sections ?? []) L.push({ page: "accueil", section: x });
  for (const p of s.pages ?? []) for (const x of p?.sections ?? []) L.push({ page: p.slug, section: x });
  return L.filter((x) => x.section && typeof x.section.html === "string");
}

/**
 * Pose les identifiants manquants dans le HTML d'une section. « pris » = identifiants déjà utilisés dans le site (mis à
 * jour). Un identifiant déjà présent ailleurs (copie d'un élément) est remplacé : deux éléments n'ont jamais le même.
 */
export function poserIds(html, graine, pris = new Set(), renomme = null) {
  const B = balises(html); if (!B.length) return html;
  let out = "", pos = 0, n = 0;
  for (const b of B) {
    n++;
    if (b.bx && !pris.has(b.bx)) { pris.add(b.bx); continue; }
    let id = empreinte(`${graine}|${n}|${b.nom}`), k = 1;
    while (pris.has(id)) id = empreinte(`${graine}|${n}|${b.nom}|${k++}`);
    pris.add(id); if (b.bx && renomme) renomme(b.bx, id);
    const tag = html.slice(b.debut, b.fin);
    out += html.slice(pos, b.debut) + (b.bx ? tag.replace(RE_BX, ` data-bx="${id}"`) : tag.replace(/^(<[a-z][a-z0-9-]*)/i, `$1 data-bx="${id}"`));
    pos = b.fin;
  }
  return out + html.slice(pos);
}

/** Pose les identifiants sur tout le site. Rend une copie ; la spec reçue n'est pas modifiée. */
export function poserIdsSpec(spec) {
  if (!spec?.site?.page?.sections) return spec;
  const copie = structuredClone(spec), pris = new Set(), copies = [];
  for (const { page, section } of sectionsDuSite(copie)) section.html = poserIds(section.html, `${page}/${section.id ?? ""}`, pris, (a, b) => copies.push([a, b]));
  // Un élément copié (partie dupliquée) garde l'allure de l'original : ses styles d'atelier sont recopiés sous son nouvel identifiant
  if (copies.length && Array.isArray(copie.site.styles)) for (const [a, b] of copies) for (const r of copie.site.styles.filter((x) => x?.bx === a)) copie.site.styles.push({ ...structuredClone(r), bx: b });
  return copie;
}

/** Identifiants auxquels quelque chose est rattaché (styles de l'atelier) : ils ne sont jamais retirés */
function idsUtiles(spec) {
  const u = new Set();
  for (const r of spec?.site?.styles ?? []) if (r?.bx) u.add(String(r.bx));
  return u;
}

/** Retour en arrière : retire les identifiants qui ne portent rien (le HTML redevient celui d'avant la conversion) */
export function retirerIds(spec) {
  if (!spec?.site?.page?.sections) return spec;
  const copie = structuredClone(spec), garder = idsUtiles(copie);
  for (const { section } of sectionsDuSite(copie)) section.html = section.html.replace(/\sdata-bx="([a-z0-9]+)"/gi, (m, x) => (garder.has(x) ? m : ""));
  return copie;
}

/** Où se trouve l'élément d'identifiant bx : { page, sectionId, debut, fin } ou null */
export function trouverId(spec, bx) {
  if (!/^[a-z0-9]{1,20}$/i.test(String(bx ?? ""))) return null;
  for (const { page, section } of sectionsDuSite(spec)) {
    const b = balises(section.html).find((x) => x.bx === bx);
    if (b) return { page, sectionId: section.id, debut: b.debut, fin: b.fin };
  }
  return null;
}
