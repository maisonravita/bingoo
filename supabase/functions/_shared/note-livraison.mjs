// Note de livraison (23 déc. 2026) : la même règle pour le robot, le serveur et les tests. Trois réponses séparées, jamais mélangées :
// - technique (/100) : seulement ce que le robot a vraiment constaté. Un contrôle non vérifié ou simulé vaut zéro et s'affiche comme tel ;
// - visuelle (/10) : un regard humain ou une seule revue par version. 8 est l'objectif, 6 le minimum pour mettre en ligne ; sous 8, la note globale est plafonnée au design (6/10 → 60 au plus) ;
// - statut : « refuse », « a_verifier » (peut être mis en ligne, mais une preuve réelle manque avant de vendre) ou « commercialisable ».
import { refus as regardes, relierPromesses, verdict } from "./parcours.mjs";
import { controlerEcran } from "./qualite-ecran.mjs";
const liste = (x) => Array.isArray(x) ? x : [], part = (xs, f) => xs.length ? xs.reduce((t, x) => t + Number(f(x)), 0) / xs.length : 0, arrondi = (n) => Math.round(n * 10) / 10;
export const SEUIL = 90;
export const SEUIL_VISUEL = 8;
export const PLANCHER_VISUEL = 6; // entre 6 et 8 : un défaut esthétique ne retient plus un SaaS qui marche, il est signalé et le SaaS n'est jamais dit « commercialisable »
export const BAREME = { fonctions: 35, design: 25, experience: 15, securite: 15, commercial: 10 };
const POIDS_VISUEL = 15; // des 25 points de design ; les 10 autres sont mesurés
const METIER = ["creer", "changer", "regler", "recevoir", "lien", "metier", "email", "reconnexion"];
// Ces parcours sortent de Bingoo : tant que Stripe ou la boîte d'envoi sont imités, ils ne prouvent rien de réel
const DEHORS = ["paiement", "email"];
/** reussi | echec | simule | non_verifie | limite (geste que le robot n'a pas su faire, voir natureEchec) */
export const etatControle = (p, r) => !r || r.ok == null ? "non_verifie" : r.ok !== true ? (r.nature === "limite" ? "limite" : "echec") : DEHORS.includes(p.type) && r.reel !== true ? "simule" : "reussi";

/** mesures : { vues: [{ ecran, vue: "ordinateur"|"telephone", debord, ecrase, contraste, sansNom }], erreursJs: [] } ; revue : { note: 0-10, defauts, bloquant } ou null. */
export function noteLivraison({ spec, contrat, resultats, mesures = null, revue = null }) {
  const R = new Map(liste(resultats).map((r) => [r.id, r])), C = liste(contrat), etat = (p) => etatControle(p, R.get(p.id)), ok = (p) => etat(p) === "reussi" ? 1 : 0, par = new Map(liste(resultats).map((r) => [r.id, r.ok]));
  const de = (...types) => C.filter((p) => types.includes(p.type)), limite = new Set(verdict(C, resultats, 0).limites.map((x) => x.id)), points = (max, ...types) => max * part(de(...types).filter((p) => !limite.has(p.id)), ok); // ce que le robot n'a pas su jouer ne donne ni ne retire de points
  const vues = liste(mesures?.vues), tel = vues.filter((v) => v.vue === "telephone"), ordi = vues.filter((v) => v.vue === "ordinateur"), propre = (v) => !v.debord && !v.ecrase;
  const prives = liste(spec?.ecrans).filter((e) => !e.public && e.code), controles = liste(spec?.ecrans).filter((e) => e.code).map((e) => controlerEcran(e.code, e, spec));
  const liens = de("lien"), tenues = relierPromesses(spec, C, Object.fromEntries(par)).filter((p) => !p.tenue);
  const visuelle = revue ? Math.max(0, Math.min(10, Number(revue.note) || 0)) : null;
  const detail = {
    fonctions: { "Parcours métier joués": [points(35, ...METIER), 35] },
    design: {
      "Direction artistique et polices": [spec?.direction?.id && spec?.design?.polices ? 2 : 0, 2], "Logo ou emblème du métier": [spec?.logo || spec?.signe || spec?.embleme ? 1 : 0, 1],
      "Contrastes lisibles": [4 * part(vues, (v) => !v.contraste), 4], "Finition des écrans": [3 * part(controles, (q) => !q.bloquant.length && !q.finition.length), 3],
      "Revue visuelle": [visuelle == null ? 0 : visuelle / 10 * POIDS_VISUEL, POIDS_VISUEL] },
    experience: { "Téléphone": [7 * part(tel, propre), 7], "Ordinateur": [3 * part(ordi, propre), 3], "Boutons et champs nommés": [3 * part(vues, (v) => !v.sansNom), 3], "États vides utiles": [2 * part(prives, (e) => /\$\{(?:ui\.Empty|Vide|Gestion|ui\.Fiches|ui\.Table|AccueilMetier|Rendezvous|Affaires|Stock|Factures|Sessions|Lecons|Contenus|Membres|Mesures|Projets|Travaux|Dossiers|Reservations|OccupationJours)\}|\bvide=/.test(e.code)), 2] },
    securite: { "Isolation des comptes": [points(6, "isolation"), 6], "Droits et rôles": [points(5, "permissions"), 5], "Liens privés": [2 * (liens.length ? part(liens, ok) : 1), 2], "Code sans accès interdit": [2 * Number(!regardes(spec).length), 2] },
    commercial: { "Inscription depuis la page de vente": [points(2, "compte"), 2], "Paiement de l'abonnement": [points(5, "paiement"), 5], "Page de vente complète": [liste(spec?.page?.sections).length >= 5 ? 1 : 0, 1], "Promesses toutes tenues": [tenues.length ? 0 : 2, 2] },
  };
  const parties = Object.fromEntries(Object.entries(detail).map(([k, d]) => [k, arrondi(Object.values(d).reduce((t, [n]) => t + n, 0))])), somme = Object.values(detail).flatMap((d) => Object.values(d)).reduce((t, [n]) => t + n, 0);
  const technique = arrondi((somme - detail.design["Revue visuelle"][0]) / (100 - POIDS_VISUEL) * 100);
  // Sans revue, pas de note globale ; sous le seuil visuel, elle ne dépasse jamais ce que vaut le design
  const total = visuelle == null ? null : arrondi(visuelle < SEUIL_VISUEL ? Math.min(somme, visuelle * 10) : somme);
  // Une limite du robot, admise par le verdict, ne bloque pas : elle est à essayer et empêche « commercialisable »
  const bloquants = [...C.filter((p) => p.essentiel && !["reussi", "simule"].includes(etat(p)) && !limite.has(p.id)).map((p) => p.titre + (etat(p) === "non_verifie" ? " (non vérifié)" : "")), ...liste(mesures?.erreursJs).map((e) => "Erreur dans la page : " + e), ...regardes(spec), ...(revue?.bloquant ? ["Revue visuelle : " + revue.bloquant] : []), ...(visuelle != null && visuelle < PLANCHER_VISUEL ? [`Design insuffisant : ${String(visuelle).replace(".", ",")}/10, il en faut ${PLANCHER_VISUEL}`] : [])];
  const a_verifier = C.filter((p) => ["simule", "non_verifie", "limite"].includes(etat(p))).map((p) => ({ id: p.id, titre: p.titre, etat: etat(p) }));
  const assez = visuelle != null && (total >= SEUIL || (visuelle < SEUIL_VISUEL && technique >= SEUIL)), livrable = assez && !bloquants.length;
  return { technique, visuelle, total, statut: bloquants.length || (total != null && !assez) ? "refuse" : !livrable || a_verifier.length || visuelle < SEUIL_VISUEL ? "a_verifier" : "commercialisable", parties, a_verifier, compte: C.reduce((t, p) => ({ ...t, [etat(p)]: (t[etat(p)] ?? 0) + 1 }), {}),
    detail: Object.fromEntries(Object.entries(detail).map(([k, d]) => [k, Object.fromEntries(Object.entries(d).map(([n, [v, m]]) => [n, [arrondi(v), m]]))])), bloquants, revue_faite: visuelle != null, livrable };
}
