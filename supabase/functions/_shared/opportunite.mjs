// Score d'opportunité (20 déc. 2026) : avant de construire, Bingoo évalue le SaaS choisi sur 6 axes, chacun avec la donnée
// qui le justifie. Aucune fausse précision : chaque note vient d'une règle simple et lisible, et Bingoo conseille sans bloquer.
const borne = (n) => Math.max(5, Math.min(98, Math.round(n)));
const eurUsd = (n) => Math.round(n).toLocaleString("fr-FR");
const DEV = /\b(developers?|d[ée]veloppeurs?|engineers?|api\b|sdk|devops)/i;
const VISUEL = /r[ée]serv|planning|agenda|coach|sport|beaut|restau|immobil|photo|vid[ée]o|cours|formation|boutique|catalogue|cr[ée]ateur/i;
const COMPLEXE = /\b(api|sdk|temps r[ée]el|real.?time|marketplace|place de march[ée]|blockchain|crypto|trading|bancaire|banking|compliance|hipaa|ia g[ée]n[ée]rative|llm|machine learning)\b/i;

/** fiche : la fiche Explorer (explorer_fiche_v2) ; famille : la famille de construction ; mieux : ce qu'on peut faire mieux (relevé) ;
 *  concurrents : nombre de SaaS de la même catégorie qui encaissent plus de 1 000 $ par mois. */
export function scoreOpportunite({ fiche, famille, mieux = [], concurrents = 0, niveau = null }) {
  const f = fiche ?? {};
  const rev = Number(f.revenu_30j ?? f.revenus?.j30 ?? 0), g = Number(f.g ?? 0), abos = Number(f.abonnements ?? 0);
  const texte = [f.description, f.fait, f.proposition, f.persona, f.probleme].filter(Boolean).join(" ");
  const b2c = /b2c/i.test(String(f.audience ?? ""));
  const canaux = Array.isArray(f.canaux) ? f.canaux : [];
  const equipe = Number(String(f.equipe ?? "").match(/\d+/)?.[0] ?? 0);
  const axes = [];

  // 1. Demande : ce qu'il encaisse vraiment (log), et s'il grandit
  const demande = rev > 0 ? 20 + 15 * Math.log10(Math.max(1, rev)) + Math.max(-10, Math.min(10, g / 3)) : 15;
  axes.push({ id: "demande", titre: "Demande du marché", note: borne(demande), pourquoi: rev > 0 ? `${eurUsd(rev)} $ encaissés sur 30 jours (revenus vérifiés)${f.croissance_30j ? `, ${f.croissance_30j} sur 30 jours` : ""}${abos ? `, ${abos} abonnements` : ""}.` : "Pas de revenu vérifié : la demande n'est pas prouvée." });

  // 2. Faisabilité : ce que Bingoo sait construire sans difficulté particulière
  const complexe = COMPLEXE.test(texte);
  const faisable = (["analyse", "automatisation", "ia"].includes(famille) ? 68 : 85) - (complexe ? 22 : 0) + (equipe && equipe <= 2 ? 5 : 0);
  axes.push({ id: "faisabilite", titre: "Faisabilité technique", note: borne(niveau === "non_constructible" ? 15 : niveau === "adaptable" ? Math.min(55, faisable) : faisable), pourquoi: niveau === "non_constructible" ? "Bingoo ne sait pas en livrer une bonne version : à étudier, pas à construire." : niveau === "adaptable" ? "Bingoo peut en livrer une version simplifiée et originale, pas une version complète." : complexe ? "Le produit dépend de données externes, d'une API ou d'une technologie pointue : une V1 est possible, mais demande plus de travail." : `Un logiciel de type « ${famille} », que Bingoo sait construire${equipe && equipe <= 2 ? `, et que l'original fait tourner à ${equipe} personne${equipe > 1 ? "s" : ""}` : ""}.` });

  // 3. Différenciation : ce que l'on peut faire mieux, et une version en français
  const anglais = String(f.pays ?? "").toUpperCase() !== "FR";
  const diff = 50 + Math.min(4, mieux.length) * 8 + (anglais ? 14 : 0);
  axes.push({ id: "differenciation", titre: "Potentiel de différenciation", note: borne(diff), pourquoi: [anglais ? "L'original n'est pas français : une version pensée pour les francophones est déjà une différence." : "L'original vise déjà le marché français.", mieux.length ? `${mieux.length} amélioration${mieux.length > 1 ? "s" : ""} repérée${mieux.length > 1 ? "s" : ""} sur ses pages.` : "Pas encore d'amélioration repérée (analyse de ses pages en cours ou à venir)."].join(" ") });

  // 4. Accessibilité de la clientèle : des canaux connus, et une cible qu'un fondateur non développeur peut atteindre
  const dev = DEV.test(String(f.persona ?? "") + " " + String(f.description ?? ""));
  const acces = 45 + Math.min(5, canaux.length) * 8 - (dev ? 18 : 0);
  axes.push({ id: "clientele", titre: "Accessibilité de la clientèle", note: borne(acces), pourquoi: `${canaux.length ? `L'original trouve ses clients par : ${canaux.slice(0, 4).join(", ")}.` : "Canaux de l'original inconnus."}${dev ? " Sa clientèle est technique (développeurs) : plus dure à convaincre sans être soi-même développeur." : ""}` });

  // 5. Potentiel vidéo : un problème qui se montre en 30 secondes
  const video = b2c ? 82 : VISUEL.test(texte) ? 72 : dev ? 32 : 52;
  axes.push({ id: "video", titre: "Potentiel marketing vidéo", note: borne(video), pourquoi: b2c ? "Clientèle grand public : les vidéos courtes (TikTok, Reels) sont un canal naturel." : dev ? "Produit technique : peu visuel, les vidéos UGC porteront moins." : VISUEL.test(texte) ? "Un problème concret et visuel, facile à montrer en vidéo." : "Clientèle professionnelle : la vidéo marche, mais LinkedIn et le contenu écrit compteront autant." });

  // 6. Concurrence : beaucoup de SaaS rentables dans la même catégorie = marché prouvé mais encombré
  const conc = 88 - Math.min(55, concurrents * 2.5);
  axes.push({ id: "concurrence", titre: "Pression concurrentielle maîtrisable", note: borne(conc), pourquoi: `${concurrents} SaaS de la même catégorie encaissent plus de 1 000 $ par mois${concurrents >= 12 ? " : marché prouvé mais encombré, il faudra une niche précise." : concurrents <= 3 ? " : peu de concurrence directe repérée." : "."}` });

  const poids = { demande: 0.28, faisabilite: 0.18, differenciation: 0.16, clientele: 0.16, video: 0.08, concurrence: 0.14 };
  const global = Math.round(axes.reduce((a, x) => a + x.note * poids[x.id], 0));
  // Conseils : les deux axes les plus faibles, transformés en action
  const CONSEIL = {
    demande: "La demande est faible ou récente : valide ton offre auprès de 10 clients potentiels avant de construire.",
    faisabilite: "Commence par une V1 réduite à la fonction principale, sans les intégrations complexes.",
    differenciation: "Spécialise-toi : un métier précis ou une zone (France, Belgique, Suisse) plutôt que tout le monde.",
    clientele: dev ? "Vise une clientèle non technique qui a le même besoin, plus facile à atteindre." : "Choisis un seul canal pour commencer et tiens-le 4 semaines.",
    video: "Mise sur LinkedIn et le contenu écrit ; garde les vidéos pour les démonstrations.",
    concurrence: "Ne vise pas tout le marché : choisis une niche que les gros ne servent pas bien.",
  };
  const faibles = [...axes].sort((a, b) => a.note - b.note).slice(0, 2);
  const alerte = f.suspect ? "Revenus signalés comme douteux : à vérifier avant de te lancer." : rev > 0 && rev < 300 ? "Revenu encore très petit : une forte croissance sur un petit revenu reste fragile." : null;
  return { global, axes, conseils: faibles.map((x) => CONSEIL[x.id]), verdict: global >= 70 ? "Bonne opportunité" : global >= 55 ? "Opportunité correcte, à préciser" : "Opportunité fragile", alerte,
    methode: "Notes calculées à partir des revenus vérifiés, de la catégorie, des canaux et des pages publiques de l'original. Ce sont des repères pour décider, pas des prévisions." };
}
