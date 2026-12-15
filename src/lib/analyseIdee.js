// Validation de marché V7 : mêmes données que le validateur historique.
// Un résultat du catalogue indique des ressemblances, pas une étude exhaustive ni des clients acquis.
const nombre = (x, { entier = false, negatif = false } = {}) => {
  if (typeof x !== "number" && (typeof x !== "string" || !x.trim())) return null;
  const n = Number(x);
  return Number.isFinite(n) && (negatif || n >= 0) && (!entier || Number.isSafeInteger(n)) ? n : null;
};
const compte = x => nombre(x, { entier: true });
const dollar = n => n == null ? "Non renseigné" : n.toLocaleString("fr-FR", { maximumFractionDigits: 0 }) + " $";
const euro = n => n == null ? "Non renseigné" : n.toLocaleString("fr-FR", { maximumFractionDigits: 0 }) + " €";
const percent = n => n == null ? "Non renseignée" : (n > 0 ? "+" : "") + n.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " %";

export function normaliserMarche(r) {
  if (!r || typeof r !== "object" || Array.isArray(r) || r.erreur || (r.concurrents == null && r.applis == null && r.avec_revenu == null)) return null;
  const champs = ["concurrents", "avec_revenu", "mrr_1000", "applis", "applis_recettes"];
  const mesures = Object.fromEntries(champs.map(k => [k, compte(r[k])]));
  if ([mesures.concurrents, mesures.applis, mesures.avec_revenu].every(x => x == null)) return null;
  return {
    ...mesures, mrr_median: nombre(r.mrr_median), mrr_max: nombre(r.mrr_max),
    prix_median: nombre(r.prix_median), croissance_mediane: nombre(r.croissance_mediane, { negatif: true }),
    facile_median: nombre(r.facile_median) <= 100 ? nombre(r.facile_median) : null,
    verrouille: r.verrouille !== false, // en l'absence du drapeau, ne pas exposer les montants individuels
    top: Array.isArray(r.top) ? r.top.filter(x => x && typeof x.nom === "string" && typeof x.domaine === "string").slice(0, 20) : [],
    top_applis: Array.isArray(r.top_applis) ? r.top_applis.filter(x => x && typeof x.nom === "string").slice(0, 20) : [],
    mots: Array.isArray(r.mots) ? r.mots.filter(x => typeof x === "string").slice(0, 30) : [],
  };
}

// Les cinq critères et leurs pondérations sont repris de l'ancien validateur.
// Une mesure inconnue n'apporte aucun point ; le score n'est pas calculé sans preuve de marché.
export function noter(r) {
  const lignes = [];
  const c = r.concurrents, a = r.avec_revenu, mobile = r.applis_recettes;
  let demande = null;
  if (a != null) demande = a >= 10 && r.mrr_1000 >= 3 ? 40 : a >= 3 ? 28 : a >= 1 ? 15 : 0;
  if (mobile >= 5) demande = Math.max(demande ?? 0, mobile >= 10 ? 32 : 25);
  lignes.push([demande, 40, a == null && mobile == null ? "Revenus observés non renseignés." : [a == null ? "" : `${a} référence(s) avec un revenu vérifié dans les résultats.`, mobile != null && mobile > 0 ? `${mobile} appli(s) dans les classements de recettes.` : ""].filter(Boolean).join(" ") || "Aucune preuve de revenu dans ces résultats."]);
  lignes.push([c == null ? null : c === 0 ? 8 : c <= 2 ? 18 : c <= 30 ? 25 : c <= 80 ? 15 : 8, 25, c == null ? "Nombre de références SaaS non renseigné." : `${c} référence(s) SaaS trouvée(s) par mots-clés ; la concurrence réelle reste à vérifier.`]);
  const p = r.prix_median;
  lignes.push([p == null ? null : p >= 20 ? 15 : p >= 10 ? 10 : 5, 15, p == null ? "Prix médian non renseigné." : `Prix d'entrée médian observé : ${euro(p)} par mois.`]);
  const g = r.croissance_mediane;
  lignes.push([g == null ? null : g >= 5 ? 10 : g >= 0 ? 6 : 2, 10, g == null ? "Croissance non renseignée." : `Croissance médiane observée sur 30 jours : ${percent(g)}.`]);
  const f = r.facile_median;
  lignes.push([f == null ? null : f >= 60 ? 10 : f >= 30 ? 6 : 3, 10, f == null ? "Difficulté de construction non renseignée." : "Indicateur de simplicité des références : " + f + "/100. À confirmer sur ton propre périmètre."]);
  const max = lignes.reduce((s, [v, m]) => s + (v == null ? 0 : m), 0);
  const score = demande > 0 && max === 100 ? lignes.reduce((s, [v]) => s + v, 0) : null;
  const etat = a > 0 || mobile > 0 ? "revenus" : c > 0 || r.applis > 0 ? "references" : "inconnu";
  return { score, lignes, couverture: max, etat };
}

const NICHES = [
  [/reserv|rendez.vous|agenda|planning/, "Concentre la première version sur les créneaux, la réservation et la confirmation de rendez-vous."],
  [/stock|inventaire/, "Commence par les entrées, sorties et alertes de seuil d'un seul type de stock."],
  [/factur|devis/, "Commence par la création, le suivi et le téléchargement des devis et factures ; vérifie les exigences du métier et du pays."],
  [/immobilier|locati|locataire/, "Choisis un seul parcours immobilier : suivi des biens, demandes ou échéances locatives."],
  [/fidelis|fidelite|points de fidelite/, "Teste une mécanique de fidélité simple chez un seul type de commerce, avec un suivi clair des avantages."],
  [/crm|clientele|gestion (de|des) clients|prospect/, "Cible un seul métier avec un répertoire clients, un historique et les prochaines actions à faire."],
  [/productivit|gestion de projet|taches|organisation/, "Réduis la première version à un flux de travail récurrent : organiser, suivre et terminer les tâches."],
];

export function pistesIdee(idee, r) {
  const t = String(idee ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const matches = NICHES.filter(([re]) => re.test(t));
  const essentiel = matches.length === 1 ? matches[0][1] : "Choisis une seule tâche répétitive à simplifier, puis limite la première version aux écrans nécessaires.";
  const niche = r.concurrents > 30 ? "Plusieurs références ressortent : choisis un métier ou un profil client précis et vérifie le manque chez les solutions existantes." :
    r.avec_revenu > 0 ? "Observe les références qui encaissent, puis interroge un profil client précis sur ce qui lui manque." :
    "Avant d'ajouter des fonctions, interroge des clients potentiels pour confirmer le problème et leur volonté de payer.";
  const prix = r.prix_median != null && r.prix_median > 0 ?
    `Le prix d'entrée médian trouvé est de ${euro(r.prix_median)}/mois. Utilise-le comme repère, pas comme tarif recommandé ; teste ce que tes clients accepteraient.` :
    "Aucun prix d'entrée exploitable : teste le modèle d'abonnement ou l'offre auprès de clients potentiels, sans fixer de tarif au hasard.";
  return { niche, essentiel, prix };
}

export function versionResserree(idee, pistes) {
  const t = String(idee ?? "").trim();
  const ajout = "\n\nPiste à tester (non validée) : " + pistes.essentiel + "\n" + pistes.niche + "\n" + pistes.prix + "\nIdentité, textes et fonctionnalités propres à mon projet.";
  return t.length + ajout.length <= 8000 ? t + ajout : t; // l'idée originale n'est jamais tronquée
}

export function demandeApprofondie(idee, recherche, r) {
  const indices = [
    r.concurrents != null ? `${r.concurrents} références SaaS trouvées` : "",
    r.avec_revenu != null ? `${r.avec_revenu} avec revenu vérifié` : "",
    r.mrr_median != null ? `revenu mensuel médian observé : ${dollar(r.mrr_median)}` : "",
    r.prix_median != null ? `prix d'entrée médian observé : ${euro(r.prix_median)}` : "",
  ].filter(Boolean);
  return `Aide-moi à analyser et à améliorer mon idée sans inventer de chiffres. Compare clientèle, problème, concurrence, modèle économique, différenciation et faisabilité. Distingue faits sourcés, hypothèses et points à vérifier. Propose une version originale, plus ciblée, et laisse-moi choisir avant de construire.\n\nRecherche catalogue : ${recherche}\nIndices (pas une étude exhaustive) : ${indices.join(" ; ") || "non renseignés"}.\n\nMon idée : ${idee}`;
}

export const formatsMarche = { dollar, euro, percent };
