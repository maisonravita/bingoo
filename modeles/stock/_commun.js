// --- Stock : état d'un article selon sa quantité et son seuil d'alerte ---
const etatDe = (a) => { const q = Number(a.quantite) || 0, s = Number(a.seuil) || 0; return q <= 0 ? ["rupture", "En rupture", "rouge"] : q <= s ? ["bas", "Stock bas", "orange"] : ["ok", "En stock", "vert"]; };
const valeurDe = (a) => (Number(a.quantite) || 0) * (Number(a.prix_achat) || 0);
const aCommander = (a) => Math.max(0, (Number(a.seuil) || 0) * 2 - (Number(a.quantite) || 0));
const TYPES_MVT = [["entree", "Entrée", "vert"], ["sortie", "Sortie", "bleu"], ["ajustement", "Ajustement", "gris"]];
// Un mouvement met aussi à jour la quantité de l'article
async function mouvement(A, M, a, type, qte, motif) {
  const n = Math.abs(Number(qte) || 0); if (!n && type !== "ajustement") { toast("Indiquez une quantité", "bad"); return false; }
  const avant = Number(a.quantite) || 0, apres = type === "entree" ? avant + n : type === "sortie" ? Math.max(0, avant - n) : n;
  await A.update(a.id, { quantite: apres });
  await M.add({ article_id: a.id, article_nom: a.nom, type, quantite: type === "ajustement" ? apres - avant : type === "sortie" ? -n : n, stock_apres: apres, motif: motif || "", date: new Date().toISOString().slice(0, 10) });
  return true;
}
