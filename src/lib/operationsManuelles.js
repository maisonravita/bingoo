// Gestes faits à la main dans l'atelier (9 déc. 2026, moteur central) : chaque geste devient les MÊMES opérations que celles
// produites par le chat (src/lib/commandes.js), exécutées par le même moteur côté serveur (atelier-commandes.ts).
// Aucune logique de modification ici : seulement la traduction d'un geste en opérations.

const ID = /^[a-z0-9]{1,20}$/;
const court = (t, n = 40) => { const x = String(t ?? "").replace(/\s+/g, " ").trim(); return x.length > n ? x.slice(0, n - 1) + "…" : x; };

/** Texte modifié directement dans l'aperçu (double-clic) */
export function opTexte({ page, section, tag, bx, avant, apres }) {
  const a = String(avant ?? "").replace(/\s+/g, " ").trim(), b = String(apres ?? "").replace(/\s+/g, " ").trim();
  if (!a || !b || a === b) return null;
  if (!section && !(bx && ID.test(bx))) return null;
  return { op: "texte", cible: { page: page || "accueil", section: section ?? "", tag: String(tag || "p").toLowerCase(), index: 0, texte: a, ...(bx && ID.test(bx) ? { bx } : {}) }, avant: a, apres: b, fait: `texte « ${court(a)} » → « ${court(b)} »` };
}

/**
 * Parties réordonnées à la souris : les déplacements qui font passer de l'ordre « avant » à l'ordre « apres », chacun
 * étant l'opération « section-deplacer » du chat (« mets la partie X après la partie Y »).
 */
export function opsOrdre(avant, apres, page = "accueil", titres = {}) {
  const cur = [...avant].map(String), but = [...apres].map(String);
  if (cur.length !== but.length || [...cur].sort().join("|") !== [...but].sort().join("|")) return null;
  const ops = [];
  for (let k = 0; k < but.length; k++) {
    if (cur[k] === but[k]) continue;
    const id = but[k], i = cur.indexOf(id);
    cur.splice(i, 1);
    const vers = k === 0 ? { id: cur[0], ou: "avant" } : { id: but[k - 1], ou: "apres" };
    cur.splice(k, 0, id);
    ops.push({ op: "section-deplacer", page, id, vers, fait: `partie « ${court(titres[id] ?? id, 30)} » déplacée ${vers.ou === "avant" ? "avant" : "après"} « ${court(titres[vers.id] ?? vers.id, 30)} »` });
  }
  return ops;
}

/** Propriétés posées à la main avec l'outil Sélectionner, dans le vocabulaire du moteur (null = retirer) */
export function opStyle(el, reglages, media = "tout") {
  if (!el?.bx || !ID.test(el.bx)) return null;
  // Seules les propriétés touchées par le geste sont envoyées ; une propriété mise à null est retirée
  const r = reglages ?? {}, css = {};
  if ("couleur" in r) css.couleur = /^#[0-9a-f]{6}$/i.test(String(r.couleur ?? "")) ? r.couleur : null;
  if ("fond" in r) css.fond = /^#[0-9a-f]{6}$/i.test(String(r.fond ?? "")) ? r.fond : null;
  if ("taille" in r) css.taille = Number.isFinite(r.taille) && r.taille > 0 ? Math.round(r.taille * 10) / 10 : null;
  if ("gras" in r) css.poids = r.gras === true ? 800 : null; else if ("poids" in r) css.poids = Number.isFinite(r.poids) ? r.poids : null;
  if ("cache" in r) css.cache = r.cache === true ? true : null;
  if ("cadrage" in r) css.cadrage = /^\d{1,3}% \d{1,3}%$/.test(String(r.cadrage ?? "")) ? r.cadrage : null;
  // Les autres réglages de l'élément (alignement, coins, bordure, ombre, espacements, largeur…) passent tels quels : le
  // moteur les vérifie et refuse ce qui n'est pas valide
  for (const k of ["italique", "majuscules", "align", "arrondi", "bordure", "ombre", "padding", "largeur", "hauteur", "marge_haut", "marge_bas", "marge_gauche", "marge_droite", "espacement"]) if (k in r) css[k] = r[k] ?? null;
  if (!Object.keys(css).length) return null;
  const noms = { couleur: "couleur", fond: "fond", taille: "taille", poids: "épaisseur", cache: "affichage", cadrage: "cadrage", italique: "italique", majuscules: "majuscules", align: "alignement", arrondi: "coins", bordure: "bordure", ombre: "ombre", padding: "espacement intérieur", largeur: "largeur", hauteur: "hauteur", marge_haut: "marge haute", marge_bas: "marge basse", marge_gauche: "marge gauche", marge_droite: "marge droite", espacement: "espacement des lettres" };
  const k = Object.keys(css)[0], v = css[k], cible = court(el.texte || el.description || (el.tag === "img" ? "Image" : el.tag || "élément"), 34);
  const valeur = k === "taille" && Number.isFinite(v) ? `${v} px` : k === "poids" && Number.isFinite(v) ? String(v) : typeof v === "boolean" ? (v ? "activé" : "désactivé") : v == null ? "réinitialisé" : String(v);
  const suffixe = media === "mobile" ? " · téléphone" : media === "ordi" ? " · ordinateur" : "";
  return { op: "style", cible: { page: el.page || "accueil", section: el.section ?? "", tag: el.tag ?? "div", index: 0, texte: el.texte ?? "", bx: el.bx }, media: ["mobile", "ordi"].includes(media) ? media : "tout", css, fait: `${cible} : ${noms[k] ?? k} ${valeur}${suffixe}` };
}

// ───── Les autres gestes de l'atelier, chacun traduit dans l'opération du moteur que produit la phrase équivalente
const cibleDe = (el) => ({ page: el.page || "accueil", section: el.section ?? "", tag: el.tag ?? "div", index: Number.isInteger(el.index) ? el.index : 0, texte: el.texte ?? "", ...(el.bx && ID.test(el.bx) ? { bx: el.bx } : {}), ...(el.tag === "img" && el.src && !/^data:/.test(el.src) ? { src: el.src } : {}) });
export const opLien = (el, href) => ({ op: "lien", cible: cibleDe(el), href: String(href), fait: "lien modifié" });
export const opSupprimer = (el) => ({ op: "element-supprimer", cible: cibleDe(el), fait: "élément supprimé" });
export const opDupliquer = (el) => ({ op: "element-dupliquer", cible: cibleDe(el), fait: "élément dupliqué" });
export const opDeplacerElement = (el, repere, ou) => ({ op: "element-deplacer", cible: cibleDe(el), vers: { cible: cibleDe(repere), ou: ou === "avant" ? "avant" : "apres" }, fait: "élément déplacé" });
export const opAjouterCarte = (modele, texte) => ({ op: "element-ajouter", genre: "carte", texte: String(texte), modele: cibleDe(modele), fait: "carte ajoutée" });
export const opImageRemplacer = (el, src) => ({ op: "image-remplacer", cible: cibleDe(el), src: String(src), fait: "photo remplacée" });
export const opPartie = (type, id, page = "accueil", vers) => ({ op: `section-${type}`, page, id, ...(vers ? { vers } : {}), fait: `partie ${type}` });
export const opQuestion = (page, section, question, reponse, theme = null) => ({ op: "faq-question", page, section, question, reponse, theme, fait: "question ajoutée" });
export const opPageAjouter = (titre, menu = true) => ({ op: "page-ajouter", titre: String(titre), menu, fait: "page ajoutée" });
export const opPageRenommer = (slug, titre) => ({ op: "page-renommer", slug, titre: String(titre), fait: "page renommée" });
export const opPageDupliquer = (slug, titre) => ({ op: "page-dupliquer", slug, ...(titre ? { titre } : {}), fait: "page dupliquée" });
export const opPageSupprimer = (slug) => ({ op: "page-supprimer", slug, fait: "page supprimée" });
export const opPageDeplacer = (slug, ref, ou) => ({ op: "page-deplacer", slug, ref, ou: ou === "avant" ? "avant" : "apres", fait: "page déplacée" });
export const opAccueil = (slug) => ({ op: "accueil", slug, fait: "page d'accueil changée" });
export const opMenuRetirer = (page) => ({ op: "menu-retirer", page, fait: "retirée du menu" });
export const opMenuAjouterPage = (page, apres) => ({ op: "menu-ajouter", page, ...(apres ? { apres } : {}), fait: "ajoutée au menu" });
export const opMenuAjouterPartie = (section, texte) => ({ op: "menu-ajouter", href: `#${section}`, texte: String(texte ?? section).slice(0, 24), fait: "lien ajouté au menu" });
export const opMenuDeplacer = (page, apres) => ({ op: "menu-deplacer", page, apres: apres ?? "", fait: "menu réordonné" });
export const opCouleurSite = (hex, ancien) => ({ op: "reglage", couleur: hex, ...(ancien ? { ancien } : {}), fait: "couleur du site changée" });
export const opPolices = (police, policeTitres) => ({ op: "reglage", ...(police ? { police } : {}), ...(policeTitres ? { police_titres: policeTitres } : {}), fait: "polices changées" });
export const opStyleGlobal = (genre, css, page = null, media = "tout") => ({ op: "style-global", genre, page, media, css, fait: `tous les ${genre}` });
export const opFormulaire = (reglage) => ({ op: "formulaire", ...reglage, fait: "formulaire réglé" });
import { contenuPartie } from "./commandes.js";
/** « Ajouter une partie » choisie dans la liste des parties (contact, questions, à propos…) : même contenu de départ que le chat */
export function opAjouterPartie(genre, ctx, apres = null) {
  const c = contenuPartie(genre, ctx, "");
  if (!c?.contenu) return null;
  return { op: "partie-ajouter", page: ctx.inv?.page || "accueil", genre, contenu: c.contenu, theme: ctx.inv?.theme ?? null, images: c.images ? (genre === "apropos" ? (ctx.inv?.images ?? []).slice(1) : (ctx.inv?.images ?? [])) : undefined, ...(apres ? { apres } : {}), fait: "partie ajoutée" };
}
