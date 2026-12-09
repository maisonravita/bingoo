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
  if (!Object.keys(css).length) return null;
  return { op: "style", cible: { page: el.page || "accueil", section: el.section ?? "", tag: el.tag ?? "div", index: 0, texte: el.texte ?? "", bx: el.bx }, media: ["mobile", "ordi"].includes(media) ? media : "tout", css, fait: "élément retouché" };
}
