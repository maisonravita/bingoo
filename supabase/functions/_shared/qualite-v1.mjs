// Contrôle déterministe de la livraison : présence structurelle, jamais preuve d'un parcours métier.
const liste = (x) => Array.isArray(x) ? x : [];
const cle = (x) => String(x ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30);
export function auditStructure(c, spec, avecCode = true) {
  const manquants = [], ecrans = liste(c?.ecrans), publiques = liste(c?.pages_publiques);
  const attendus = [...ecrans.map(e => ({ ...e, id: cle(e.id), public: false })), ...publiques.map(e => ({ ...e, id: "pub_" + cle(e.id), public: true }))];
  if (!attendus.length) return { disponible: false, ok: false, manquants, ecrans: { total: 0, presents: 0 } };
  let presents = 0;
  for (const e of attendus) {
    const reel = liste(spec?.ecrans).find(x => x.id === e.id && !!x.public === e.public);
    if (!reel) manquants.push("Écran absent : " + e.id);
    else if (avecCode && !String(reel.code ?? "").trim()) manquants.push("Écran sans code : " + e.id);
    else presents++;
  }
  for (const d of liste(c?.donnees)) {
    const col = liste(spec?.collections).find(x => cle(x.nom) === cle(d.nom));
    if (!col) { manquants.push("Collection absente : " + d.nom); continue; }
    for (const ch of liste(d.champs)) {
      const reel = liste(col.champs).find(x => cle(x.nom) === cle(ch.nom));
      if (!reel || reel.type !== ch.type) manquants.push("Champ absent ou type différent : " + d.nom + "." + ch.nom);
    }
  }
  for (const f of liste(c?.formules)) {
    if (!liste(spec?.formules).some(x => cle(x.nom) === cle(f.nom) && Number(x.prix) === Number(f.prix))) manquants.push("Formule ou prix manquant : " + f.nom);
  }
  return { disponible: true, ok: !manquants.length, manquants, ecrans: { total: attendus.length, presents } };
}
export function specCreation(a) {
  return { collections: liste(a?.collections).slice(0,10), formules: liste(a?.formules).slice(0,3),
    ecrans: [...liste(a?.ecrans).slice(0,12).map(e => ({ ...e, id: cle(e.id ?? e.titre), public: false })),
      ...liste(a?.pages_publiques).slice(0,3).map(e => ({ ...e, id: "pub_" + cle(e.id ?? e.titre), public: true }))] };
}
export function etatResultats(ecrans, resultats) {
  const ids = new Set(liste(ecrans).map(e => e.id));
  const tests = liste(resultats).filter(r => ids.has(r?.id));
  const echecs = [...new Map(tests.filter(r => r.ok !== true).map(r => [r.id, r])).values()];
  const testes = new Set(tests.map(r => r.id)).size;
  return { etat: echecs.length ? "a_corriger" : ids.size && testes === ids.size ? "ok" : "attente", echecs, testes, total: ids.size };
}
