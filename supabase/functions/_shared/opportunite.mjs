// Bingoo Opportunity Score : le SEUL score de Bingoo, le même avant et après le paiement (docs/score-opportunite.md). Chaque note vient d'une règle simple et de la
// donnée qui la justifie. Une donnée absente n'est jamais inventée ni remplacée par une moyenne : son critère sort du calcul et l'écran le dit.
import { metierVise } from "./cibles-metier.mjs";
export const SEUIL_SELECTION = 80;
export const POIDS = { demande: 20, modele: 15, profil: 25, faisabilite: 15, clientele: 10, differenciation: 10, video: 5, concurrence: 0 };
export const libelleScore = (n) => n >= 95 ? "Correspondance exceptionnelle" : n >= 90 ? "Très fort potentiel" : n >= 80 ? "Fort potentiel" : n >= 65 ? "Potentiel à confirmer" : "Potentiel limité";
const moyenne = (L) => { const l = L.filter((x) => x[0] != null), t = l.reduce((a, x) => a + x[1], 0); return t ? l.reduce((a, x) => a + x[0] * x[1], 0) / t : null; };
/** Ce que demande ce métier pour trouver ses premiers clients : 0 en ligne, 1 par messages, 2 sur le terrain. null : métier non reconnu. */
const effortDe = (metier) => metier ? { terrain: 2, prospection: 2, linkedin: 1 }[metier.canaux[0]] ?? 0 : null;
const TEMPS = { "30min": 0, "30a60": 1, "1a3h": 2, temps_plein: 3 };
/** Deux opportunités au plus : dans le domaine choisi, notées 80 ou plus, la meilleure d'abord (à égalité, le revenu le plus proche de l'objectif). Aucune : la meilleure du domaine, signalée. */
export function ranger(notees, { categorie, objectif }) {
  const loin = (x) => objectif > 0 && x.l.revenu_30j > 0 ? Math.abs(Math.log(x.l.revenu_30j / objectif)) : 0, dans = notees.filter((x) => !categorie || x.l.categorie === categorie).sort((a, b) => b.score.note - a.score.note || loin(a) - loin(b)), bonnes = dans.filter((x) => x.score.note >= SEUIL_SELECTION).slice(0, 2);
  return bonnes.length ? { retenues: bonnes, sous_seuil: false } : { retenues: dans.slice(0, 1), sous_seuil: dans.length > 0 };
}
/** Accord avec les réponses du membre. profil : { categorie, objectif, reponses }. null si rien n'est renseigné. */
function noterProfil(profil, { f, rev, demande, metier }) {
  if (!profil) return null;
  const { categorie, objectif, reponses = {} } = profil, dits = [], reserves = [], effort = effortDe(metier), pour = f.categorie ?? "";
  const domaine = categorie ? (pour === categorie ? 98 : 20) : null;
  if (domaine === 98) dits.push(`c'est dans le domaine que tu as choisi (${categorie})`);
  const temps = TEMPS[reponses.disponibilite] ?? null, dispo = temps == null || effort == null ? null : temps >= effort ? 96 : 96 - 24 * (effort - temps);
  if (dispo === 96) dits.push("ses premiers clients se trouvent dans le temps que tu as"); else if (dispo != null) reserves.push("ses premiers clients demandent plus de présence que le temps que tu as indiqué");
  const but = objectif > 0 && rev > 0 ? Math.min(1, rev / objectif) : null, cap = but == null ? null : but >= 1 ? 96 : 30 + 66 * but;
  if (cap === 96) dits.push("l'entreprise de référence dépasse déjà ton objectif"); else if (cap != null) reserves.push("l'entreprise de référence gagne moins que ton objectif");
  const m = reponses.motivation, envie = ["complement", "liberte"].includes(m) ? (effort == null ? null : [96, 84, 66][effort]) : ["independance", "reconversion", "entreprise"].includes(m) ? Math.min(96, demande) : null;
  if (envie >= 84) dits.push(["complement", "liberte"].includes(m) ? "il se vend sans démarchage lourd" : "la demande est assez forte pour en faire une vraie activité");
  const note = moyenne([[domaine, 40], [dispo, 20], [cap, 20], [envie, 20]]);
  return note == null ? null : { note, dits, reserves };
}
const borne = (n) => Math.max(5, Math.min(98, Math.round(n)));
const DEV = /\b(developers?|d[ée]veloppeurs?|engineers?|api\b|sdk|devops)/i;
const VISUEL = /r[ée]serv|planning|agenda|coach|sport|beaut|restau|immobil|photo|vid[ée]o|cours|formation|boutique|catalogue|cr[ée]ateur/i;
const COMPLEXE = /\b(api|sdk|temps r[ée]el|real.?time|marketplace|place de march[ée]|blockchain|crypto|trading|bancaire|banking|compliance|hipaa|ia g[ée]n[ée]rative|llm|machine learning)\b/i;

/** fiche : la fiche Explorer (explorer_fiche_v2) ; famille : la famille de construction ; mieux : ce qu'on peut faire mieux (relevé) */
export function scoreOpportunite({ fiche, famille, mieux = [], niveau = null, profil = null }) {
  const f = fiche ?? {};
  const rev = Number(f.revenu_30j ?? f.revenus?.j30 ?? 0), g = Number(f.g ?? 0), abos = Number(f.abonnements ?? 0);
  const texte = [f.description, f.fait, f.proposition, f.persona, f.probleme].filter(Boolean).join(" ");
  const b2c = /b2c/i.test(String(f.audience ?? ""));
  const canaux = Array.isArray(f.canaux) ? f.canaux : [];
  const equipe = Number(String(f.equipe ?? "").match(/\d+/)?.[0] ?? 0);
  const axes = [], metier = metierVise(f.pour_qui, f.persona, f.fait, f.description);

  // 1. Demande : ce qu'il encaisse vraiment (log), et s'il grandit
  const demande = rev > 0 ? 20 + 15 * Math.log10(Math.max(1, rev)) + Math.max(-10, Math.min(10, g / 3)) : 15;
  axes.push({ id: "demande", titre: "Demande du marché", note: rev > 0 ? borne(demande) : 15, pourquoi: f.montant_affiche ? `${f.montant_affiche}${f.date_chiffre ? `, ${f.date_chiffre}` : ""} (${f.preuve === "comptes" ? "comptes déposés de l'entreprise, toutes activités comprises" : "publié par le fondateur"}).` : "Pas de revenu prouvé : la demande reste à vérifier." });

  // Modèle économique : la preuve elle-même. Des comptes déposés valent plus qu'un chiffre publié par le fondateur ; une preuve ancienne vaut moins.
  const an = Number(String(f.date_chiffre ?? "").match(/20\d\d/)?.[0]) || null, vieux = an ? Math.max(0, new Date().getFullYear() - an - 1) : 3, preuve = f.preuve === "comptes" ? 95 : f.preuve === "fondateur" ? 85 : null;
  axes.push({ id: "modele", titre: "Preuve du modèle économique", note: preuve ? borne(preuve - Math.min(16, 4 * vieux)) : 15, pourquoi: preuve ? `${f.preuve === "comptes" ? "Comptes déposés officiellement par une entreprise qui vend ce type de logiciel" : "Revenus publiés par le fondateur lui-même, avec un lien public"}${an ? `, ${an}` : ", sans date précise"}.${vieux >= 2 ? " Le chiffre commence à dater." : ""}` : "Aucun revenu public prouvé pour ce modèle." });

  // Accord avec le membre : ses réponses du questionnaire
  const p = noterProfil(profil, { f, rev, demande: borne(demande), metier });
  axes.push({ id: "profil", titre: "Accord avec ton profil", note: p ? borne(p.note) : null, pourquoi: p ? p.dits.length + p.reserves.length ? [...p.dits, ...p.reserves].join(", ").replace(/^./, (x) => x.toUpperCase()) + "." : "Peu de points communs avec tes réponses." : "Pas de réponses au questionnaire pour ce calcul." });

  // 2. Faisabilité : ce que Bingoo sait construire sans difficulté particulière
  const complexe = COMPLEXE.test(texte);
  const faisable = (["analyse", "automatisation", "ia"].includes(famille) ? 68 : 85) - (complexe ? 22 : 0) + (equipe && equipe <= 2 ? 5 : 0);
  axes.push({ id: "faisabilite", titre: "Faisabilité technique", note: borne((niveau === "non_constructible" ? 15 : niveau === "adaptable" ? Math.min(55, faisable) : faisable) - (niveau === "adaptable" && profil?.reponses?.experience === "debutant" ? 5 : 0)), pourquoi: niveau === "non_constructible" ? "Bingoo ne sait pas en livrer une bonne version : à étudier, pas à construire." : niveau === "adaptable" ? "Bingoo en livre une version simplifiée et originale, centrée sur l'essentiel." : complexe ? "Le produit dépend de données externes, d'une API ou d'une technologie pointue : une V1 est possible, mais demande plus de travail." : `Un logiciel de type « ${famille} », que Bingoo sait construire${equipe && equipe <= 2 ? `, et que l'original fait tourner à ${equipe} personne${equipe > 1 ? "s" : ""}` : ""}.` });

  // 3. Différenciation : ce que l'on peut faire mieux, et une version en français
  const pays = String(f.pays ?? "").toUpperCase(), anglais = !!pays && pays !== "FR";
  const diff = 50 + Math.min(4, mieux.length) * 8 + (anglais ? 14 : 0);
  axes.push({ id: "differenciation", titre: "Potentiel de différenciation", note: pays || mieux.length ? borne(diff) : null, pourquoi: [!pays ? "Pays de l'original inconnu." : anglais ? "L'original n'est pas français : une version pensée pour les francophones est déjà une différence." : "L'original vise déjà le marché français.", mieux.length ? `${mieux.length} amélioration${mieux.length > 1 ? "s" : ""} repérée${mieux.length > 1 ? "s" : ""} sur ses pages.` : "Pas encore d'amélioration repérée (analyse de ses pages en cours ou à venir)."].join(" ") });

  // 4. Accessibilité de la clientèle : des canaux connus, et une cible que CE membre peut atteindre avec son niveau
  const dev = DEV.test(String(f.persona ?? "") + " " + String(f.description ?? "") + " " + String(f.pour_qui ?? "")), sait = { dev: 0, ia: 14, outils: 18 }[profil?.reponses?.technique] ?? 22;
  const acces = (canaux.length ? 45 + Math.min(5, canaux.length) * 8 : 78) - (dev ? sait : 0);
  axes.push({ id: "clientele", titre: "Accessibilité de la clientèle", note: canaux.length || metier || dev ? borne(acces) : null, pourquoi: `${canaux.length ? `L'original trouve ses clients par : ${canaux.slice(0, 4).join(", ")}.` : metier ? `On sait où les rencontrer : ${metier.lieux}.` : "Pas assez d'informations pour dire où trouver ces clients."}${dev && sait ? " Sa clientèle est technique (développeurs) : plus dure à convaincre sans être soi-même développeur." : ""}` });

  // 5. Potentiel vidéo : un problème qui se montre en 30 secondes
  const video = b2c ? 82 : VISUEL.test(texte) ? 72 : dev ? 32 : 52;
  axes.push({ id: "video", titre: "Potentiel marketing vidéo", note: borne(video), pourquoi: b2c ? "Clientèle grand public : les vidéos courtes (TikTok, Reels) sont un canal naturel." : dev ? "Produit technique : peu visuel, les vidéos UGC porteront moins." : VISUEL.test(texte) ? "Un problème concret et visuel, facile à montrer en vidéo." : "Clientèle professionnelle : la vidéo marche, mais LinkedIn et le contenu écrit compteront autant." });

  // 6. Concurrence : notre catalogue est court, il ne mesure pas un marché. Aucune note, et on le dit.
  axes.push({ id: "concurrence", titre: "Concurrence", note: null, pourquoi: "Non mesurée par Bingoo. Cherche trois concurrents français avant de fixer ta niche et ton prix." });

  const comptes = axes.filter((x) => x.note != null && POIDS[x.id]), total = comptes.reduce((n, x) => n + POIDS[x.id], 0);
  const global = Math.round(comptes.reduce((n, x) => n + x.note * POIDS[x.id], 0) / total), manquants = axes.filter((x) => x.note == null).map((x) => x.titre);
  // Conseils : les deux axes les plus faibles, transformés en action
  const CONSEIL = {
    demande: "La demande est faible ou récente : valide ton offre auprès de 10 clients potentiels avant de construire.",
    faisabilite: "Commence par une V1 réduite à la fonction principale, sans les intégrations complexes.",
    differenciation: "Spécialise-toi : un métier précis ou une zone (France, Belgique, Suisse) plutôt que tout le monde.",
    clientele: dev ? "Vise une clientèle non technique qui a le même besoin, plus facile à atteindre." : "Choisis un seul canal pour commencer et tiens-le 4 semaines.",
    video: "Mise sur LinkedIn et le contenu écrit ; garde les vidéos pour les démonstrations.",
    modele: "La preuve de revenus est mince ou ancienne : cherche une deuxième entreprise qui vend la même chose avant de te lancer.",
    profil: "Ce modèle s'éloigne de tes réponses : compare-le avec une opportunité de ton domaine.",
    concurrence: "Ne vise pas tout le marché : choisis une niche que les gros ne servent pas bien.",
  };
  const faibles = [...comptes].sort((a, b) => a.note - b.note).slice(0, 2);
  const alerte = rev > 0 && rev < 300 ? "Revenu encore très petit : une forte croissance sur un petit revenu reste fragile." : null;
  return { global, axes, conseils: faibles.map((x) => CONSEIL[x.id]), verdict: libelleScore(global), alerte, manquants, pour_toi: p?.dits ?? [], a_savoir: p?.reserves ?? [],
    methode: "Le score mesure la pertinence de ce modèle pour toi, à partir de preuves publiques et de tes réponses. Ce n'est ni une chance de réussir, ni une prévision de revenus." + (manquants.length ? ` Non mesuré, donc hors du calcul : ${manquants.join(", ").toLowerCase()}.` : "") };
}
