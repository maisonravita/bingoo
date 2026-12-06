import { modelesSitePour, modeleSiteParId, modeleConvient } from "./site-modeles-liste.ts";

function servicesDuBrief(texte: string, titreParDefaut: string) {
  const services: { titre: string; prix: string; description: string }[] = [];
  const tarif = /(?:(?:dès|à partir de)\s+)?\d+(?:[.,]\d{1,2})?\s*(?:€|euros?)(?:\s*(?:\/|par |la |le |l[’'])\s*(?:jour(?:née)?|nuit|heure|mois|semaine|week-end|personne))?/iu;
  for (const partie of texte.split(/[,;](?!\d)|[.!?](?!\d)|\s+→\s+/u)) {
    const prix = partie.match(tarif);
    if (!prix || /\b(budget|loyer|chiffre d.affaires|coût de création)\b/iu.test(partie)) continue;
    const avant = partie.slice(0, prix.index).replace(/(?:\s+(?:est|passe))?\s+à\s*$|[:\s]+$/iu, "").trim();
    const libelle = avant.replace(/^(?:mes )?(?:services|prestations|tarifs)\s*:\s*/iu, "");
    const titre = libelle && libelle.length <= 50 ? libelle : titreParDefaut;
    services.push({ titre, prix: prix[0], description: "" });
  }
  const liste = texte.match(/(?:prestations|services)\s*:\s*([^.!?→]+)/iu);
  for (const entree of liste?.[1].split(/[,;](?!\d)|\s+et\s+/iu) ?? []) {
    const titre = entree.trim();
    if (titre && !tarif.test(titre) && !services.some(s => s.titre === titre)) services.push({ titre, prix: "", description: "" });
  }
  return services;
}

// Mode secours (IA en panne) : l'aperçu d'un site se fait sans IA. Le métier et les modèles viennent des mots de la demande,
// le nom de ce qui est écrit (sinon un nom simple que le membre change juste après), les textes sont ceux, sobres, d'un site
// de ce métier ; la page du modèle garde ses propres textes et prend le nom du client à la construction.
export function brouillonSiteSansIA(idee: string, precisions: string[] = [], modeleSite: string | null = null) {
  const texte = [idee, ...precisions.map(p => p.includes(" → ") ? p.slice(p.indexOf(" → ") + 3) : p)].join(" ").replace(/\s+/g, " ").trim(), t = texte.toLowerCase();
  if (/phishing|hame[çc]onnage|arnaque|faux (site|avis|documents?)|imiter (une|la|le)|identifiants|mot de passe|carte bancaire/.test(t)) return { refus: "Bingoo! ne construit pas ce genre de site." };

  const location = /\b(location|loue|louer|loueur)\b/i.test(texte);
  const objet = location && texte.match(/\b(voitures?|v[ée]hicules?|utilitaires?|bateaux?|voiliers?|appartements?|maisons?|logements?)\b/i)?.[0];
  const demande = texte.replace(/[,;]?\s*(?:tu peux|peux-tu|peux tu) (?:me |nous )?(?:faire|créer) un site.*$/iu, "").trim();
  if (!modeleSite && !precisions.length && !objet && /(?:^|\b)(?:de la location|agence de location|location)(?:\s+(?:à|sur)\s+[\p{L} -]+)?[.!? ]*$/iu.test(demande)) {
    return { questions: [{ q: "Qu’est-ce que tu loues ?", choix: ["Des voitures", "Des bateaux", "Des logements"] }] };
  }
  const recherche = objet ? `location de ${objet} ${texte}` : texte;
  const genre = /\b(blog|magazine|journal|recettes?|articles?|r[ée]cits?)\b/.test(t) ? "blog" : /\b(photographe|graphiste|illustrat|portfolio|d[ée]veloppeu|designer|vid[ée]aste|artiste)/.test(t) ? "portfolio" : "vitrine";
  const specialistes = objet ? modelesSitePour(`location de ${objet}`, genre, 6).filter(m => modeleConvient(m, `location de ${objet}`)) : [];
  const candidats = [modeleSiteParId(modeleSite), ...specialistes, ...modelesSitePour(recherche, genre, 6).filter(m => modeleConvient(m, recherche))];
  const proches = [...new Set(candidats.filter(m => m != null))];
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  // Le métier : celui du modèle le plus proche, sinon ce qui suit « pour mon / ma … » dans la demande
  const dit = (t.match(/pour (?:mon|ma|mes|notre|nos|un|une|le|la)\s+([^,.;!?]{3,60}?)(?:\s+(?:à|a|au|en|dans|avec|qui|pour)(?=\s|$)|[,.;!?]|$)/) ?? [])[1];
  const metier = String((objet && `location de ${objet}`) || dit || String(proches[0]?.pour ?? "activité").split(",")[0]).trim().toLowerCase().slice(0, 50);
  const ville = (texte.match(/(?:^|\s)(?:à|a|sur|près de)\s+([A-ZÉÈÀÂ][\wÀ-ÿ'-]+(?:[- ][A-ZÉÈ][\wÀ-ÿ'-]+)?)/) ?? [])[1] ?? "";
  // Le nom : entre guillemets, après « appelé / s'appelle », ou des mots en majuscule qui ne sont ni la ville ni le début de phrase
  const nomEcrit = (texte.match(/[«"“]\s*([^»"”]{2,40}?)\s*[»"”]/) ?? texte.match(/(?:appel[ée]e?s?|nomm[ée]e?s?|s'appelle)\s+([A-ZÉÈ0-9][\wÀ-ÿ&' -]{1,38}?)(?=[,.;!?]|\s+(?:à|a|au|en|pour|qui|avec)(?=\s|$)|$)/) ?? [])[1]
    ?? (texte.slice(1).match(/(?<![.!?]\s)\b((?:[A-ZÉÈ][\wÀ-ÿ'&-]+)(?:\s+(?:de|du|des|&)?\s*[A-ZÉÈ][\wÀ-ÿ'&-]+){0,3})/g) ?? []).map((x) => x.trim()).find((x) => x !== ville && !/^(Des|Du|Je|Il|Elle|On|Nous|Un|Une|Le|La|Les|Mon|Ma|Mes|Crée|Cree|Fais|Fait|Site|Bingoo)$/i.test(x));
  const marqueEnTete = idee.match(/^([A-ZÀ-Ý][\p{L}\d&’ -]{1,38}),\s*(?:resto|restaurant|salon|agence|studio|boutique)\b/u)?.[1];
  const nom = String(marqueEnTete || nomEcrit || `${cap(metier.split(" ").slice(0, 3).join(" ").replace(/\s+(de|du|des|la|le|les|et|en)$/i, ""))}${ville ? ` ${ville}` : ""}`).trim().slice(0, 40);
  const cta = /(?:appell?e|appel|téléphon)[^.!?]{0,35}(?:réserver|réservation)/i.test(t) ? "Appeler pour réserver"
    : /(?:prendre|prennent|prise de) (?:un )?rendez-vous/.test(t) ? "Prendre rendez-vous"
    : /restaurant|resto\b|bistrot|brasserie|pizz|caf[ée]|bar\b|traiteur|cr[êe]perie|sushi|burger/.test(t) ? "Réserver une table"
    : /coiff|barbi|esth[ée]ti|beaut|onglerie|ongle|massage|spa\b|kin[ée]|ost[ée]o|m[ée]decin|dentist|psycho|coach|th[ée]rap|sophro|naturo|soins?/.test(t) ? "Prendre rendez-vous"
    : /plomb|[ée]lectric|ma[çc]on|couvreur|menuis|peint|r[ée]novation|travaux|chauffag|jardin|paysag|d[ée]m[ée]nag|nettoyage|artisan|b[âa]timent|serrur/.test(t) ? "Demander un devis" : "Me contacter";
  const services = servicesDuBrief(texte, objet ? `Location de ${objet.toLowerCase()}` : metier);
  const ou = ville ? ` à ${ville}` : "";
  return {
    secteur_en: "", modele: genre, nom, metier, cible: "les clients du quartier et des environs",
    pitch: `${cap(metier)}${ou} : découvrez ce que nous proposons et contactez-nous en quelques clics.`,
    accroche: `${cap(metier)}${ou}`.slice(0, 60), cta,
    ecrans: [{ titre: "Accueil", role: "La première impression : qui vous êtes et ce que vous proposez." }, { titre: "Services et tarifs", role: "Ce que vous proposez, clairement présenté." }, { titre: "Comment ça se passe", role: "Les étapes, de la demande au service." }, { titre: "À propos", role: "Votre histoire et votre façon de travailler." }, { titre: "Questions fréquentes", role: "Les réponses aux questions de vos clients." }, { titre: "Contact", role: "Le formulaire de demande, vos horaires et votre zone." }, { titre: "Espace gérant", role: "Vos demandes, vos services et vos horaires, modifiables à tout moment." }],
    points_forts: [{ titre: "Un accueil attentif", texte: "Chaque demande reçoit une réponse rapide et personnelle.", icone: "message" }, { titre: "Un travail soigné", texte: "Le savoir-faire et le sens du détail, à chaque fois.", icone: "etoile" }, { titre: "Simple à joindre", texte: "Envoyez votre demande depuis la page de contact.", icone: "horloge" }],
    etapes: [{ titre: "Vous nous écrivez", texte: "Le formulaire prend une minute." }, { titre: "On vous répond", texte: "Une réponse claire, avec les prochaines étapes." }, { titre: "On s'occupe de tout", texte: "Le service, comme convenu." }],
    services, plus_tard: ["ta photo en haut de la page d'accueil", "ton logo", "un service de plus", "d'autres textes (à propos, points forts)"], limites: [],
    modeles_proches: proches.map((m) => m.id).slice(0, 3), plutot_logiciel: false, sans_ia: true,
  };
}

