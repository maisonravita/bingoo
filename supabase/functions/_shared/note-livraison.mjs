// Note de livraison sur 100 (22 déc. 2026) : la même règle pour le robot, le serveur et les tests. Tout est mesuré, sauf 10 points de design
// donnés par un regard humain ou, en production, par une seule revue visuelle. Un défaut bloquant refuse la livraison quelle que soit la note.
import { refus as regardes, relierPromesses } from "./parcours.mjs";
import { controlerEcran } from "./qualite-ecran.mjs";
const liste = (x) => Array.isArray(x) ? x : [], part = (xs, f) => xs.length ? xs.reduce((t, x) => t + Number(f(x)), 0) / xs.length : 0, arrondi = (n) => Math.round(n * 10) / 10;
export const SEUIL = 90;
export const SEUIL_VISUEL = 6; // sans lui, un SaaS sans défaut technique passerait 90 avec un design médiocre
export const BAREME = { fonctions: 35, design: 25, experience: 15, securite: 15, commercial: 10 };
const METIER = ["creer", "changer", "regler", "recevoir", "lien", "metier", "email", "reconnexion"];

/** mesures : { vues: [{ ecran, vue: "ordinateur"|"telephone", debord, ecrase, contraste, sansNom }], erreursJs: [] } ; revue : { note: 0-10, defauts, bloquant } ou null. */
export function noteLivraison({ spec, contrat, resultats, mesures = null, revue = null }) {
  const par = new Map(liste(resultats).map((r) => [r.id, r.ok])), C = liste(contrat), ok = (p) => par.get(p.id) === true ? 1 : par.get(p.id) === null ? 0.5 : 0; // « non vérifié » vaut la moitié, jamais le tout
  const de = (...types) => C.filter((p) => types.includes(p.type)), points = (max, ...types) => max * part(de(...types), ok);
  const vues = liste(mesures?.vues), tel = vues.filter((v) => v.vue === "telephone"), ordi = vues.filter((v) => v.vue === "ordinateur"), propre = (v) => !v.debord && !v.ecrase;
  const prives = liste(spec?.ecrans).filter((e) => !e.public && e.code), controles = liste(spec?.ecrans).filter((e) => e.code).map((e) => controlerEcran(e.code, e, spec));
  const liens = de("lien"), tenues = relierPromesses(spec, C, Object.fromEntries(par)).filter((p) => !p.tenue);
  const detail = {
    fonctions: { "Parcours métier joués": [points(35, ...METIER), 35] },
    design: {
      "Direction artistique et polices": [spec?.direction?.id && spec?.design?.polices ? 3 : 0, 3], "Logo ou emblème du métier": [spec?.logo || spec?.embleme ? 2 : 0, 2],
      "Contrastes lisibles": [5 * part(vues, (v) => !v.contraste), 5], "Finition des écrans": [5 * part(controles, (q) => !q.bloquant.length && !q.finition.length), 5],
      "Revue visuelle": [revue ? Math.max(0, Math.min(10, Number(revue.note) || 0)) : 0, 10] },
    experience: { "Téléphone": [7 * part(tel, propre), 7], "Ordinateur": [3 * part(ordi, propre), 3], "Boutons et champs nommés": [3 * part(vues, (v) => !v.sansNom), 3], "États vides utiles": [2 * part(prives, (e) => /\$\{(?:ui\.Empty|Vide|Gestion|ui\.Fiches|ui\.Table)\}|\bvide=/.test(e.code)), 2] },
    securite: { "Isolation des comptes": [points(6, "isolation"), 6], "Droits et rôles": [points(5, "permissions"), 5], "Liens privés": [2 * (liens.length ? part(liens, ok) : 1), 2], "Code sans accès interdit": [2 * Number(!regardes(spec).length), 2] },
    commercial: { "Inscription depuis la page de vente": [points(2, "compte"), 2], "Paiement de l'abonnement": [points(5, "paiement"), 5], "Page de vente complète": [liste(spec?.page?.sections).length >= 5 ? 1 : 0, 1], "Promesses toutes tenues": [tenues.length ? 0 : 2, 2] },
  };
  const parties = Object.fromEntries(Object.entries(detail).map(([k, d]) => [k, arrondi(Object.values(d).reduce((t, [n]) => t + n, 0))])), total = arrondi(Object.values(parties).reduce((a, b) => a + b, 0));
  const bloquants = [...C.filter((p) => p.essentiel && par.get(p.id) !== true).map((p) => p.titre), ...liste(mesures?.erreursJs).map((e) => "Erreur dans la page : " + e), ...regardes(spec), ...(revue?.bloquant ? ["Revue visuelle : " + revue.bloquant] : []), ...(revue && !(Number(revue.note) >= SEUIL_VISUEL) ? [`Design insuffisant : ${Number(revue.note) || 0}/10, il en faut ${SEUIL_VISUEL}`] : [])];
  return { total, parties, detail: Object.fromEntries(Object.entries(detail).map(([k, d]) => [k, Object.fromEntries(Object.entries(d).map(([n, [v, m]]) => [n, [arrondi(v), m]]))])), bloquants, revue_faite: !!revue, livrable: total >= SEUIL && !bloquants.length && !!revue };
}
