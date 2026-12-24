// Méthode de construction v2 (22 déc. 2026) : fonctions pures, testées dans tests/methode-v2.mjs.
const liste = (x) => Array.isArray(x) ? x : [];
export const cle = (x) => String(x ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30);
const mots = (v, n) => { const t = String(v ?? "").replace(/\s+/g, " ").trim(); if (t.length <= n) return t; const c = t.slice(0, n + 1); return c.slice(0, Math.max(c.lastIndexOf(" "), Math.floor(n * 0.6))).replace(/[\s,;:]+$/, "").replace(/(?:\s+(?:et|ou|de|du|des|la|le|les|un|une|à|au|aux|pour|par|avec|en|sur))+$/i, ""); };
export const coupeAuMot = mots;

/** Paramètres de creer_saas : la conception est reprise par le serveur au mot près (avant, l'IA la retapait : 13 494 jetons, et des oublis). */
export function squelette({ conception: c, nom, dossierId, archi = {}, vitrine = {} }) {
  const publiquesIA = new Map(liste(archi.pages_publiques).map((p) => [cle(p.id).replace(/^pub_/, ""), p]));
  const ecransIA = new Map(liste(archi.ecrans).map((e) => [cle(e.id), e]));
  const collections = liste(c.donnees).map((d) => ({ nom: cle(d.nom), label: d.label, champs: liste(d.champs).map((f) => ({ ...f, nom: cle(f.nom) })) }));
  for (const n of liste(archi.collections)) {
    const k = cle(n.nom), deja = collections.find((x) => x.nom === k), champs = liste(n.champs).map((f) => ({ ...f, nom: cle(f.nom) })).filter((f) => f.nom);
    if (deja) { for (const f of champs) if (deja.champs.length < 14 && !deja.champs.some((x) => x.nom === f.nom)) deja.champs.push(f); }
    else if (k && champs.length && collections.length < 10) collections.push({ nom: k, label: n.label || n.nom, champs });
  }
  const cols = new Set(collections.map((x) => x.nom));
  return {
    nom, dossier_id: dossierId, pitch: c.concept, cible: c.clientele, famille: c.famille, formules: c.formules, slogan: mots(vitrine.slogan || c.concept, 88),
    collections,
    ecrans: liste(c.ecrans).map((e) => ({ id: e.id, titre: mots(ecransIA.get(cle(e.id))?.titre_menu || e.titre, 40), but: e.but, icone: ecransIA.get(cle(e.id))?.icone })),
    pages_publiques: liste(c.pages_publiques).map((p) => { const x = publiquesIA.get(cle(p.id)) ?? {}; return { id: p.id, titre: p.titre, but: p.but, lecture: liste(x.lecture).map(cle).filter((n) => cols.has(n)), ecriture: cols.has(cle(x.ecriture)) ? cle(x.ecriture) : null }; }),
    demo: demoPropre(archi.demo, collections),
    atouts: vitrine.atouts, faq: vitrine.faq,
  };
}
/** Données d'exemple : seulement des collections et des champs qui existent, valeurs de choix valides. */
export function demoPropre(demo, collections) {
  const out = {};
  for (const [k, lignes] of Object.entries(demo && typeof demo === "object" && !Array.isArray(demo) ? demo : {})) {
    const col = collections.find((c) => c.nom === cle(k)); if (!col) continue;
    const champs = new Map(col.champs.map((f) => [f.nom, f]));
    out[col.nom] = liste(lignes).slice(0, 14).map((l) => Object.fromEntries(Object.entries(l ?? {}).map(([n, v]) => [n === "ref" ? n : cle(n), v]).filter(([n, v]) => {
      if (n === "ref") return true; const f = champs.get(n); if (!f || v == null) return false;
      return !(f.type === "choix" && liste(f.valeurs).length && !f.valeurs.includes(v));
    }))).filter((l) => Object.keys(l).length);
  }
  return out;
}
/** Textes de la page de vente trop proches du site d'origine : la section est retirée plutôt que tout refaire (le haut de page, lui, est réécrit sobrement). */
export function sansReprise(sections, proches, repli) {
  const mauvais = new Set(proches);
  return liste(sections).map((s, i) => {
    const touche = [s.surtitre, s.titre, s.texte, s.bouton].some((t) => mauvais.has(t));
    const items = liste(s.items).filter((x) => !mauvais.has(x.titre) && !mauvais.has(x.texte));
    if (i === 0) return { ...s, ...(mauvais.has(s.titre) ? { titre: repli.titre } : {}), ...(mauvais.has(s.texte) ? { texte: repli.texte } : {}), ...(mauvais.has(s.surtitre) ? { surtitre: "" } : {}), ...(s.items ? { items } : {}) };
    return touche || (liste(s.items).length > 1 && items.length < 2) ? null : { ...s, ...(s.items ? { items } : {}) };
  }).filter(Boolean);
}
/** Retouches ciblées : l'IA rend « cherche / remplace » au lieu de réécrire tout l'écran. null si une retouche ne tombe pas juste. */
export function retoucher(code, retouches) {
  let c = code;
  if (!liste(retouches).length) return null;
  for (const r of retouches) {
    const a = String(r?.cherche ?? ""), i = a ? c.indexOf(a) : -1;
    if (i < 0 || c.indexOf(a, i + 1) >= 0) return null;
    c = c.slice(0, i) + String(r?.remplace ?? "") + c.slice(i + a.length);
  }
  return c;
}
export const codeDe = (t) => { const f = [...String(t ?? "").matchAll(/```(?:js|javascript|jsx)?\s*([\s\S]*?)```/g)].map((m) => m[1]).sort((a, b) => b.length - a.length)[0]; return (f ?? String(t ?? "")).replace(/^```\w*\s*/, "").trim(); };

/** Que faire maintenant ? Une seule source de vérité : l'état enregistré. */
export function prochaine(plan, spec) {
  if (!spec) return { faire: "fondations" };
  const restants = liste(spec.ecrans).filter((e) => !e.code), essais = plan?.essais ?? {};
  if (!restants.length) return { faire: "fini" };
  const perdus = restants.filter((e) => (essais[e.id] ?? 0) >= 3);
  if (perdus.length) return { faire: "echec", ecrans: perdus.map((e) => e.id) };
  return { faire: "ecrans", ecrans: restants };
}
