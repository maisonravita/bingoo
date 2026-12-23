// Bingoo V1 — garde-fous de la conception avant toute construction.
// Une conception doit montrer, fonction par fonction, comment elle répond au même besoin que le SaaS d'origine.
// Sans ça (modèle type, IA indisponible), Bingoo Build ne construit pas : il refait la conception.

const txt = (v, n) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Correspondance « fonction de l'original → ce qui la couvre chez nous ». Au moins 3 lignes distinctes, sinon null. */
export function correspondanceValide(brut) {
  const lignes = (Array.isArray(brut) ? brut : []).slice(0, 8)
    .map((l) => ({ original: txt(l?.original, 140), chez_nous: txt(l?.chez_nous, 160) }))
    .filter((l) => l.original.length >= 4 && l.chez_nous.length >= 4);
  const vues = new Set();
  const uniques = lignes.filter((l) => { const k = norm(l.original); if (vues.has(k)) return false; vues.add(k); return true; });
  return uniques.length >= 3 ? uniques : null;
}

/** Vrai si les écrans sont exactement ceux d'un modèle type (mêmes titres, quel que soit l'ordre). */
export function estModeleType(ecrans, modeles) {
  const cle = (liste) => liste.map((t) => norm(t)).filter(Boolean).sort().join("|");
  const ici = cle((Array.isArray(ecrans) ? ecrans : []).map((e) => e?.titre));
  if (!ici) return false;
  return Object.values(modeles ?? {}).some((m) => cle((m?.ecrans ?? []).map((e) => e?.[0])) === ici);
}

/** Bingoo Build ne construit que sur une conception faite par l'IA, avec sa correspondance à l'original. */
export function conceptionAReprendre(c, regime) {
  if (regime !== "build") return false;
  if (!c || !Array.isArray(c.ecrans) || !c.ecrans.length) return true;
  return c.source !== "ia" || !correspondanceValide(c.correspondance);
}

// ---------------------------------------------------------------- Lecture tolérante (23 déc. 2026)
// Le 23 déc., quatre conceptions de suite ont été payées puis refusées en silence. Une forme un peu différente (« 49 €/mois » au lieu de 49,
// une correspondance écrite « a → b », un objet autour de la réponse) se lit ; un vrai manque est nommé, pour que l'IA corrige au lieu de recommencer.
const objet = (x) => x && typeof x === "object" && !Array.isArray(x);
const enListe = (x) => Array.isArray(x) ? x : objet(x) ? Object.entries(x).map(([k, v]) => objet(v) ? { nom: k, ...v } : { original: k, chez_nous: v }) : [];
const enTexte = (x) => typeof x === "string" ? x : Array.isArray(x) ? x.map(enTexte).filter(Boolean).join(", ") : objet(x) ? Object.values(x).map(enTexte).filter(Boolean).join(" : ") : x == null ? "" : String(x);
const premier = (o, ...cles) => { for (const c of cles) if (o?.[c] != null && o[c] !== "") return o[c]; };
export const lirePrix = (x) => { const m = /\d+(?:[.,]\d+)?/.exec(String(objet(x) ? premier(x, "mensuel", "mois", "montant", "valeur", "eur") ?? "" : x ?? "").replace(/(\d)[\s\u00a0\u202f](?=\d{3})/g, "$1")); return m ? Number(m[0].replace(",", ".")) : NaN; };
export function lireConception(brut) {
  let r = brut;
  if (Array.isArray(r) && r.length === 1) r = r[0];
  if (objet(r) && !r.ecrans) r = Object.values(r).find((v) => objet(v) && v.ecrans) ?? r;
  if (!objet(r)) return null;
  const vue = (e) => typeof e === "string" ? { titre: e.split(/\s*[:–]\s*/)[0], but: e } : { ...e, titre: enTexte(premier(e, "titre", "nom", "id")), but: enTexte(premier(e, "but", "description", "objectif", "contenu", "titre")) };
  return { ...r, concept: enTexte(r.concept), qui_paie: enTexte(r.qui_paie), clientele: enTexte(r.clientele),
    ecrans: enListe(r.ecrans).map(vue), pages_publiques: enListe(r.pages_publiques).map(vue),
    formules: enListe(r.formules).map((f) => ({ ...f, nom: enTexte(premier(f, "nom", "titre")), prix: lirePrix(premier(f, "prix", "prix_mensuel", "prix_eur", "prix_mois", "tarif", "chez_nous")), pour: enTexte(f.pour), inclus: enListe(f.inclus).map(enTexte) })),
    donnees: enListe(premier(r, "donnees", "collections")).map((c) => ({ ...c, champs: enListe(c.champs).map((f) => typeof f === "string" ? { nom: f.split(/\s*[:(]/)[0], type: "texte" } : f.chez_nous != null && f.nom == null ? { nom: f.original, type: enTexte(f.chez_nous) } : f) })),
    fonctions_cles: enListe(r.fonctions_cles).map(enTexte), ameliorations: enListe(r.ameliorations).map(enTexte), hors_v1: enListe(r.hors_v1).map(enTexte),
    correspondance: enListe(r.correspondance).map((l) => { if (typeof l === "string") { const [a, ...b] = l.split(/\s*(?:→|->|=>|⇒)\s*/); return { original: a, chez_nous: b.join(" ") }; } if (Array.isArray(l)) return { original: enTexte(l[0]), chez_nous: enTexte(l[1]) }; const o = premier(l, "original", "fonction_originale", "fonction", "source", "nom"); return { original: enTexte(o), chez_nous: enTexte(premier(l, "chez_nous", "notre_version", "v1", "ecran", "couverture") ?? Object.values(l).find((v) => v !== o)) }; }) };
}
/** Ce qui manque, en clair. Liste vide : la conception peut être construite. */
export function defautsConception({ ecrans, donnees, formules, qui_paie, correspondance }, modeles) {
  return [
    ecrans.length < 2 && "ecrans : au moins 2 écrans avec id, titre et but",
    !donnees.length && "donnees : au moins une collection avec nom, label et champs [{nom, type}]",
    !formules.length && "formules : au moins une formule avec nom et prix (un nombre supérieur à 0)",
    !qui_paie && "qui_paie : une phrase",
    !correspondanceValide(correspondance) && "correspondance : au moins 3 lignes différentes {original, chez_nous}",
    ecrans.length >= 2 && estModeleType(ecrans, modeles) && "ecrans : ce sont ceux d'un modèle générique ; reprends les écrans du métier de l'original",
  ].filter(Boolean);
}
