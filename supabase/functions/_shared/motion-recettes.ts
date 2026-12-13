// Les allures de motion design tirées des vidéos de référence de Jean (4 déc. 2026) : pour chacune, sa description
// (le choix du style) et sa recette (les scènes dans l'ordre, ce que l'IA écrit dans chacune, la durée).
// Le dessin de ces scènes est dans src/lib/motionRef.js (mêmes noms d'allure).
export type Recette = { desc: string; scenes: [string, string, number][] };

export const RECETTES: Record<string, Recette> = {
  menthe: { desc: "menthe : nuit vert sapin, vert menthe lumineux, un mot surligné, un plein écran menthe, des étiquettes reliées par un fil de lumière, des pilules empilées (appli, finance, fintech, outil en ligne)", scenes: [
    ["aplat", "texte = {nom}", 1.7],
    ["mots", "la promesse en 4 à 7 mots, accent = LE mot fort (il sera surligné)", 2.5],
    ["pastille", "une phrase de 4 à 7 mots qui dit le bénéfice", 1.8],
    ["impact", "avant = une question courte (≤ 14 car., ex. « Une idée ? »), texte = UN mot qui y répond, terminé par un point", 1.7],
    ["cartes", "texte = un titre de 2 à 4 mots, items = 3 éléments d'1 ou 2 mots que {nom} relie ou réunit", 2.5],
    ["pilules", "items = 3 avantages de 2 ou 3 mots, le plus important en premier", 2.5],
    ["mots", "une phrase de 4 à 6 mots sur ce que le client gagne, accent = 1 mot", 2.1],
    ["logo", "le slogan en 4 à 7 mots, terminé par un point (le dernier mot sera en couleur)", 2.8],
  ] },
  affiche: { desc: "affiche : affiche de concert, capitales condensées géantes qui remplissent l'écran, rouge sur rouge sombre, noir et gris, un compte à rebours (événement, spectacle, lancement, sport, soirée, vente flash)", scenes: [
    ["impact", "texte = UN mot très court qui suit le compte à rebours 3, 2, 1 (ex. « Go », « Ouvert »)", 2],
    ["mots", "2 à 4 mots en capitales, l'annonce (ex. « En direct ce soir »)", 1.9],
    ["pastille", "une phrase de 4 à 7 mots qui dit à qui ou pourquoi (elle s'écrit en petit)", 1.5],
    ["mots", "4 à 6 mots, la promesse forte (ex. « Le premier rang c'est chez toi »)", 2.3],
    ["liste", "texte = la date, le lieu ou le titre (≤ 24 car.), items = 4 infos pratiques courtes avec chacune une icone DIFFÉRENTE", 2.5],
    ["impact", "texte = 1 ou 2 mots qui claquent, répétés à l'écran (ex. « Ce soir »)", 1.8],
    ["logo", "2 à 3 mots qui mènent au nom (ex. « Seulement sur »)", 2.4],
  ] },
  horizon: { desc: "horizon : ciel bleu qui descend jusqu'à un horizon rouge, le nom en citron géant, phrases à empattements en minuscules, une roue de mots qui tourne, un ruban qui ondule (finance, crypto, tech ambitieuse, marque audacieuse)", scenes: [
    ["aplat", "texte = {nom}", 2.3],
    ["mots", "la conviction en 5 à 8 mots en minuscules, accent = 1 mot", 2.3],
    ["pilules", "texte = un titre de 3 à 5 mots en minuscules, items = 3 bénéfices de 2 ou 3 mots en minuscules (ils tournent sur la roue)", 3],
    ["liste", "texte = un titre de 3 à 5 mots en minuscules, accent = 1 de ses mots, items = 3 éléments de 2 à 4 mots en minuscules", 2.8],
    ["cartes", "texte = 1 ou 2 mots en minuscules, items = 3 étapes de 1 à 3 mots en minuscules", 2.6],
    ["pastille", "un appel de 3 à 5 mots en minuscules (ex. « ne sois pas en retard »)", 2],
    ["logo", "le slogan en 3 à 5 mots en minuscules", 2.8],
  ] },
  ile: { desc: "île : gris très doux, grands cercles qui glissent, le vert qui envahit l'écran, peu de mots, une marque en demi-lune (bien-être, nature, santé, écologie, conseil, immobilier)", scenes: [
    ["mots", "UN seul mot qui ouvre la phrase (ex. « Parfois »)", 1.6],
    ["mots", "la suite en 3 ou 4 mots, accent = 1 mot", 2.2],
    ["impact", "la fin de la phrase en 2 mots maximum (≤ 14 car., ex. « change tout »)", 2.2],
    ["liste", "items = 3 mots seuls, ce que {nom} apporte", 3],
    ["logo", "ce que fait {nom} en 3 à 6 mots", 3.2],
  ] },
  reflet: { desc: "reflet : un ordinateur posé dans le noir, son écran change à chaque plan (grille et laser, mot géant sur orange, nappe de points, courbes de lumière, graphique) avec son reflet au sol (agence, studio, créatif, freelance, logiciel)", scenes: [
    ["pastille", "une phrase courte de 3 à 6 mots qui s'écrit dans l'écran", 2],
    ["impact", "texte = UN mot géant terminé par un point, avant = 1 ou 2 mots qui le précisent", 1.6],
    ["mots", "une phrase de 4 à 7 mots, accent = 1 mot", 2.3],
    ["impact", "texte = UN mot géant (≤ 10 car.)", 1.3],
    ["liste", "texte = le résultat obtenu en 3 à 6 mots (sans chiffre inventé), accent = 1 mot", 2.2],
    ["mots", "2 ou 3 mots, la signature d'attitude (ex. « Fait exprès »)", 2],
    ["logo", "le slogan en 3 à 5 mots", 2.6],
  ] },
  manchette: { desc: "manchette : pub de régie en noir et blanc, grotesque serrée géante, le rouge pour la marque, des tuiles qui défilent, une barre de recherche, un bouton qu'on clique (plateforme, régie, marketplace, e-commerce, média)", scenes: [
    ["impact", "texte = UN mot géant (≤ 8 car.), avant = UN petit mot qui le complète", 1.7],
    ["mots", "4 à 7 mots qui présentent {nom}, accent = 1 mot", 2.3],
    ["aplat", "2 à 4 mots qui mènent au nom (ex. « La vidéo sponsorisée chez »)", 1.8],
    ["cartes", "texte = 2 à 4 mots, items = 3 choses que le client met en avant (2 ou 3 mots)", 2.4],
    ["liste", "texte = 2 à 4 mots, items = 4 recherches courtes que font les clients (2 ou 3 mots, en minuscules)", 2.6],
    ["pastille", "UN mot sur le bouton (Enregistrer, Réserver, Commander…)", 1.6],
    ["mots", "l'appel à l'action en 5 à 7 mots", 2.2],
    ["logo", "2 ou 3 mots", 2.6],
  ] },
  orbite: { desc: "orbite : noir profond, tuiles d'icônes en verre aux liserés néon (violet, bleu, orange) qui gravitent, un halo violet, une flèche lumineuse pour finir (appli, logiciel, IA, outil créatif, plateforme)", scenes: [
    ["pilules", "items = 7 objets { icone (toutes différentes), texte (1 mot) } : ce qu'on trouve dans {nom}", 2.6],
    ["mots", "3 ou 4 mots (ex. « Pour chaque idée »)", 2.2],
    ["cartes", "items = 3 verbes d'action d'UN mot", 2.4],
    ["mots", "3 ou 4 mots qui font écho à la scène 2 (ex. « Pour chaque envie »)", 2],
    ["pastille", "une réponse courte de 2 à 4 mots (ex. « Demande, c'est fait »)", 1.8],
    ["logo", "le slogan en 3 à 6 mots", 2.8],
  ] },
  corail: { desc: "corail : rose poudré et bordeaux profond, une barre de recherche qu'on clique, une flèche rouge qui monte, des mots en étiquettes, une gerbe de traits rouges (agence, studio, marque, mode, beauté, créateur)", scenes: [
    ["pastille", "ce que le client cherche, en 3 à 5 mots (il s'écrit dans la barre)", 2.1],
    ["impact", "texte = 1 ou 2 mots d'élan (ex. « Plus haut »)", 1.6],
    ["mots", "4 à 6 mots, accent = LE mot important (il passe en rouge avec une flèche)", 2.3],
    ["choix", "texte = une question de 2 ou 3 mots (ex. « Pour qui ? »), items = 2 publics de 2 mots", 2.2],
    ["aplat", "3 à 5 mots, accent = le dernier mot", 2.2],
    ["logo", "ce que fait {nom} en 3 à 5 mots", 2.6],
  ] },
  onde: { desc: "onde : gris clair et lumière en biais, ondes rouges en pointillés, phrases noires grasses au mot rouge, badges hexagonaux, étiquettes pleines et vides (conseil, marketing, B2B, formation, agence, finance)", scenes: [
    ["mots", "le constat en 3 à 5 mots, accent = le dernier mot", 2.4],
    ["pastille", "ce que le public accorde (ou n'accorde pas) en 4 à 7 mots", 2.4],
    ["pilules", "items = 3 objets { icone (toutes différentes), texte (2 ou 3 mots qui commencent par le même mot, ex. « Moins de ventes ») } : ce qu'on perd sans {nom}", 2.6],
    ["mots", "ce que font les meilleurs, en 4 à 7 mots, accent = 1 mot", 2.2],
    ["liste", "items = 4 qualités de 2 à 4 mots qui commencent par le même mot (ex. « Plus nettes »)", 2.8],
    ["aplat", "une phrase de 5 à 8 mots dont les DEUX derniers mots sont la chute (ex. « … c'est un levier. »)", 2.4],
    ["logo", "1 ou 2 mots : le métier de {nom} (ex. « MARKETING »)", 2.4],
  ] },
  braise: { desc: "braise : brun profond et orange chaud, un anneau de feu, une bande orange, des points de lumière, des pilules orange le long d'une courbe, une lueur jaune qui passe sur les mots (coaching, formation, bien-être, conseil, créatif)", scenes: [
    ["pastille", "3 à 5 mots dans l'anneau (ex. « Avec un vrai cap »)", 2.4],
    ["mots", "3 ou 4 mots, accent = le dernier (il arrive dans une bande orange)", 2.5],
    ["pilules", "texte = une phrase de 4 à 6 mots, items = 5 mots seuls", 2.4],
    ["liste", "items = 3 étapes de 2 ou 3 mots", 3],
    ["mots", "une phrase de 3 à 5 mots (une lueur passe dessus)", 2.4],
    ["logo", "ce que fait {nom} en 3 à 5 mots", 2.6],
  ] },
  emeraude: { desc: "émeraude : le problème dans une lumière dorée, la solution dans un vert émeraude lumineux, des pixels qui montent, un tableau de contrôle, un bouton qu'on clique (logiciel B2B, sécurité, finance, conformité, SaaS)", scenes: [
    ["mots", "le problème en 4 à 7 mots, accent = 1 mot", 2.3],
    ["impact", "avant = 1 ou 2 mots, texte = la suite en 1 ou 2 mots (≤ 14 car.)", 1.8],
    ["aplat", "texte = {nom}", 2.2],
    ["mots", "la solution en 4 à 7 mots, accent = 1 mot", 2.3],
    ["liste", "texte = 1 ou 2 mots (titre du tableau), items = 4 contrôles ou fonctions de 2 ou 3 mots", 2.8],
    ["pastille", "un résultat en 2 ou 3 mots (ex. « Audit validé »)", 1.8],
    ["logo", "le texte du bouton en 2 ou 3 mots (ex. « Réserver une démo »)", 2.6],
  ] },
  chapitres: { desc: "chapitres : une carte blanche dans un cadre néon violet, avec des onglets de chapitre (Intro, Problème, Solution, À toi) qui s'allument, nuages pastel, un téléphone (appli, tutoriel, service, formation, startup)", scenes: [
    ["aplat", "texte = {nom}", 2.2],
    ["mots", "le problème du quotidien en 5 à 8 mots, accent = 1 mot", 2.3],
    ["pilules", "texte = 2 à 4 mots, items = 4 objets { icone (toutes différentes), texte (1 mot) }", 2],
    ["mots", "la question du client en 4 à 6 mots terminée par « ? », accent = 1 mot", 2],
    ["liste", "texte = un exemple concret de demande (≤ 24 car.), items = 3 étapes de 2 ou 3 mots", 2.8],
    ["pastille", "1 ou 2 mots d'encouragement (ex. « Fais-le »)", 1.4],
    ["logo", "le slogan en 4 à 6 mots", 2.6],
  ] },
  bandes: { desc: "bandes : trois bandes violettes qui bougent chacune de leur côté, capitales très grasses, un téléphone, des pastilles de couleur (appli grand public, transport, voyage, événement, service)", scenes: [
    ["aplat", "texte = {nom}", 2.4],
    ["pilules", "texte = 2 à 4 mots, items = 4 variantes de 2 mots qui commencent pareil (ex. « En train », « En bus »)", 3.2],
    ["mots", "la promesse en 4 à 6 mots", 2.2],
    ["liste", "texte = 2 à 4 mots, items = 3 verbes d'UN mot", 2.6],
    ["logo", "le slogan en 3 à 6 mots", 2.6],
  ] },
  fenetres: { desc: "fenêtres : ciel bleu vif, une barre de recherche noire qu'on clique, des éclats rouges, des fenêtres qui s'empilent comme des idées en vrac, un mot qui explose (jeune, orientation, recrutement, appli, fun)", scenes: [
    ["pastille", "la question que se pose le client, ≤ 30 car., terminée par « ? »", 2.6],
    ["pilules", "items = 5 réponses en vrac de 2 à 4 mots (les idées qui fusent)", 2.8],
    ["impact", "UN mot qui coupe court (ex. « Stop »)", 1.6],
    ["mots", "la solution en 5 à 8 mots, accent = 1 mot", 2.3],
    ["logo", "ce que fait {nom} en 3 à 5 mots", 2.6],
  ] },
  bonbon: { desc: "bonbon : crème et rose vif, grosse typographie noire, un rond rose et sa flèche, deux yeux qui regardent, un interrupteur, des cartes roses qui défilent (assurance, banque, abonnement, appli, service grand public)", scenes: [
    ["mots", "la promesse en 3 à 5 mots, accent = le dernier mot", 2.4],
    ["impact", "2 mots maximum terminés par un point (ex. « On veille. »)", 2],
    ["choix", "texte = 2 ou 3 mots, items = 2 options d'1 ou 2 mots (ex. « À l'année », « Au mois »)", 1.8],
    ["liste", "items = 4 formules ou offres d'1 ou 2 mots", 3],
    ["logo", "une phrase chaleureuse de 3 à 5 mots", 2.6],
  ] },
  rebus: { desc: "rébus : bleu roi, serif blanc élégant, certains mots dans des gélules blanches, des ronds noirs à flèche et des astérisques (conseil, juridique, création d'entreprise, service premium, agence)", scenes: [
    ["mots", "la promesse en 7 à 10 mots, accent = 1 mot", 3.2],
    ["pilules", "texte = 2 à 4 mots, items = 3 éléments de 2 mots", 2.8],
    ["impact", "avant = une question de 2 ou 3 mots, texte = 1 ou 2 mots (≤ 14 car.)", 1.8],
    ["liste", "texte = 2 ou 3 mots, accent = 1 de ses mots, items = 3 éléments de 2 à 4 mots", 2.6],
    ["logo", "le slogan en 3 à 5 mots", 2.6],
  ] },
};

/** La consigne à donner à l'IA pour une allure de référence */
export function consigneRecette(look: string, nom = "{nom}"): string {
  const r = RECETTES[look]; if (!r) return "";
  return `\nALLURE IMPOSÉE « ${look} » (${r.desc.split(" : ")[1] ?? ""}). Ces consignes passent avant la construction demandée plus haut et avant la règle « pas plus de deux fois le même type ». Exactement ${r.scenes.length} scènes, dans CET ordre :\n${r.scenes.map(([ty, c], i) => `${i + 1}) « ${ty} » : ${c.replaceAll("{nom}", nom)} ;`).join("\n")}\nAucune autre scène, aucune scène « image », aucun chiffre inventé.`;
}

/** Remet les scènes écrites par l'IA dans l'ordre de la recette, avec ses durées (une scène manquante garde au moins le nom) */
export function appliquerRecette(look: string, scenes: Record<string, any>[], nom: string): Record<string, any>[] {
  const r = RECETTES[look]; if (!r) return scenes;
  const pris = new Set<number>();
  return r.scenes.map(([ty, , duree], i) => {
    let k = scenes[i]?.type === ty && !pris.has(i) ? i : scenes.findIndex((e, j) => e?.type === ty && !pris.has(j));
    if (k >= 0) pris.add(k);
    const e = k >= 0 ? scenes[k] : { type: ty, texte: ty === "logo" ? "" : nom };
    return { ...e, type: ty, duree };
  });
}

// ── Mode secours (5 déc. 2026, Jean : « Bingoo! doit marcher aussi sans IA ») : quand l'IA est en panne, la vidéo est écrite
// ici, sans IA. Les scènes suivent la recette de l'allure ; les textes sont sobres et valent pour toute activité, avec le nom
// et le métier tirés de la demande. Le membre peut ensuite changer chaque texte.
type V = { nom: string; quoi: string; Quoi: string };
const it = (...l: string[]) => l.map((texte) => ({ texte }));
const ic = (...l: [string, string][]) => l.map(([texte, icone]) => ({ texte, icone }));
const SANS_IA: Record<string, (v: V) => Record<string, unknown>[]> = {
  menthe: (v) => [{ texte: v.nom }, { texte: `${v.Quoi}, en beaucoup mieux`, accent: "mieux" }, { texte: "Simple, rapide, près de vous" }, { avant: "Une envie ?", texte: "Venez." }, { texte: "Tout au même endroit", items: ["Conseil", "Qualité", "Suivi"] }, { items: it("Réponse rapide", "Prix clairs", "Équipe à l'écoute") }, { texte: "Faites-vous plaisir dès aujourd'hui", accent: "plaisir" }, { texte: `${v.nom}, on vous attend.` }],
  affiche: (v) => [{ texte: "Go" }, { texte: "Ouvert maintenant" }, { texte: `${v.Quoi} près de chez vous`.slice(0, 32) }, { texte: "Le meilleur est pour vous" }, { texte: v.nom, items: ic(["Sur rendez-vous", "agenda"], ["Prix clairs", "euro"], ["Équipe passionnée", "etoile"], ["Réponse rapide", "message"]) }, { texte: "Maintenant" }, { texte: "Retrouvez-nous sur" }],
  horizon: (v) => [{ texte: v.nom }, { texte: `${v.quoi}, comme vous ne l'avez jamais vu`, accent: "jamais" }, { texte: "ce qui nous fait avancer", items: it("plus de soin", "plus de temps", "plus de sourires") }, { texte: "ce qui change pour vous", accent: "vous", items: it("un accueil attentif", "un travail soigné", "un suivi simple") }, { texte: "le chemin", items: ["écrivez-nous", "on se voit", "c'est parti"] }, { texte: "ne soyez pas en retard" }, { texte: "à très vite" }],
  ile: (v) => [{ texte: "Parfois" }, { texte: "une seule rencontre", accent: "seule" }, { texte: "change tout" }, { items: it("Écouter", "Conseiller", "Accompagner") }, { texte: `${v.Quoi}, avec soin` }],
  reflet: (v) => [{ texte: `On s'occupe de tout.` }, { texte: "Soin.", avant: v.quoi.slice(0, 20) }, { texte: "Un travail fait avec intention", accent: "intention" }, { texte: "Chaque" }, { texte: "Des clients qui reviennent", accent: "reviennent" }, { texte: "Fait exprès" }, { texte: `${v.nom}, avec vous` }],
  manchette: (v) => [{ texte: "Grand", avant: "format" }, { texte: `Voici ${v.nom}, tout simplement`, accent: v.nom.split(" ")[0] }, { texte: `Le bon réflexe, c'est` }, { texte: "Fait pour vous", items: ["Votre projet", "Vos envies", "Votre temps"] }, { texte: "Ce qu'on nous demande", items: it("un conseil", "un rendez-vous", "un devis", "une idée") }, { texte: "Réserver" }, { texte: "Contactez-nous dès aujourd'hui" }, { texte: "On y va" }],
  orbite: (v) => [{ items: ic(["Rapide", "eclair"], ["Simple", "check"], ["Proche", "lieu"], ["Attentif", "coeur"], ["Clair", "etoile"], ["Joignable", "message"], ["Disponible", "horloge"]) }, { texte: "Pour chaque idée" }, { items: ["Choisir", "Réserver", "Profiter"] }, { texte: "Pour chaque envie" }, { texte: "Demandez, c'est fait" }, { texte: `${v.nom}, tout simplement` }],
  corail: (v) => [{ texte: v.quoi.slice(0, 30) }, { texte: "Plus haut" }, { texte: "Pas juste du bon travail", accent: "travail" }, { texte: "Pour qui ?", items: it("Les particuliers", "Les professionnels") }, { texte: "Un service qui compte", accent: "compte" }, { texte: v.Quoi.slice(0, 40) }],
  onde: (v) => [{ texte: "Votre temps est précieux", accent: "précieux" }, { texte: "On vous répond en une journée", accent: "journée" }, { items: ic(["Moins d'attente", "horloge"], ["Moins de stress", "coeur"], ["Moins de frais", "euro"]) }, { texte: "Les meilleurs choisissent la clarté", accent: "clarté" }, { items: it("Plus simple", "Plus rapide", "Plus proche", "Plus clair") }, { texte: "La qualité n'est pas un détail, c'est un engagement." }, { texte: v.quoi.split(" ").slice(0, 3).join(" ").replace(/\s+(de|du|des|la|le|les|et|en|à)$/i, "").toUpperCase().slice(0, 22) }],
  braise: (v) => [{ texte: "Avec un vrai cap" }, { texte: "Trouver votre élan", accent: "élan" }, { texte: "Chaque étape compte", items: it("Écoute", "Idée", "Plan", "Action", "Élan") }, { items: it("On se rencontre", "On construit ensemble", "Vous avancez") }, { texte: "Votre projet, en mouvement" }, { texte: v.Quoi.slice(0, 40) }],
  emeraude: (v) => [{ texte: "Trop d'attente, trop de complications", accent: "complications" }, { avant: "et beaucoup", texte: "de temps perdu" }, { texte: v.nom }, { texte: "Tout devient simple, en quelques jours", accent: "simple" }, { texte: "Avec nous", items: it("Réponse rapide", "Prix clairs", "Suivi régulier", "Résultat garanti") }, { texte: "C'est réglé" }, { texte: "Nous contacter" }],
  chapitres: (v) => [{ texte: v.nom }, { texte: "Chaque jour, il y a quelque chose à régler", accent: "régler" }, { texte: "Trop de choix", items: ic(["", "message"], ["", "etoile"], ["", "agenda"], ["", "horloge"]) }, { texte: "Vous voulez juste la solution ?", accent: "solution" }, { texte: v.Quoi.slice(0, 24), items: it("Vous nous écrivez", "On vous répond", "C'est réglé") }, { texte: "Allez-y" }, { texte: `${v.nom}, la solution simple` }],
  bandes: (v) => [{ texte: v.nom }, { texte: "Pour vous", items: it("Le matin", "Le midi", "Le soir", "Le week-end") }, { texte: "Un seul réflexe pour tout" }, { texte: "Comment ça marche", items: it("Choisir", "Réserver", "Profiter") }, { texte: `${v.Quoi.slice(0, 30)}, simplement` }],
  fenetres: (v) => [{ texte: "Par où commencer ?" }, { items: it("Comparer les offres", "Demander autour de soi", "Chercher des heures", "Remettre à demain", "Tout laisser tomber") }, { texte: "Stop" }, { texte: "On vous guide, une étape à la fois", accent: "guide" }, { texte: v.Quoi.slice(0, 40) }],
  bonbon: (v) => [{ texte: "On s'occupe de vous", accent: "vous" }, { texte: "On veille." }, { texte: "Votre rythme", items: it("En semaine", "Le week-end") }, { items: it("Essentiel", "Confort", "Complet", "Sur mesure") }, { texte: "On aime vous voir" }],
  rebus: (v) => [{ texte: `${v.Quoi} pour vous accompagner pas à pas`.slice(0, 60), accent: "pas" }, { texte: "Tout est compris", items: it("Conseil personnalisé", "Suivi régulier", "Prix clairs") }, { avant: "Et ensuite ?", texte: "On commence" }, { texte: "Sans complication", accent: "complication", items: it("Tout en ligne", "Réponse en 24 h", "Suivi en direct") }, { texte: `${v.nom}, avec vous` }],
};
const sansAccents = (x: string) => x.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Une vidéo complète écrite sans IA (mode secours). nomImpose : le nom du logiciel ou du site du membre. */
export function videoSansIA(texte: string, look?: string, nomImpose?: string) {
  const t = String(texte ?? "").replace(/\s+/g, " ").trim();
  const allure = RECETTES[look ?? ""] ? String(look) : (() => {
    const s = sansAccents(t);
    const choix = /logiciel|appli|saas|plateforme|outil|\bia\b|startup|tech/.test(s) ? ["menthe", "orbite", "emeraude", "chapitres", "reflet", "horizon"]
      : /concert|soiree|evenement|spectacle|festival|match|lancement/.test(s) ? ["affiche", "bandes", "manchette"]
      : /yoga|bien-etre|spa|massage|nature|therap|sophro|naturo|psy/.test(s) ? ["ile", "braise", "rebus"]
      : /coach|formation|conseil|cabinet|avocat|comptab|agence|consult/.test(s) ? ["onde", "braise", "rebus", "corail"]
      : ["bonbon", "corail", "affiche", "ile", "fenetres", "manchette"];
    // Même demande, même allure (une graine tirée du texte, pas le hasard) : la vidéo se refait à l'identique
    let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    return choix[h % choix.length];
  })();
  const nomEcrit = (t.match(/[«"“]\s*([^»"”]{2,30}?)\s*[»"”]/) ?? t.match(/(?:appel[ée]e?s?|nomm[ée]e?s?|s'appelle)\s+([A-ZÉÈ0-9][\wÀ-ÿ&' -]{1,28}?)(?=[,.;!?]|\s+(?:à|a|au|en|pour|qui|avec)(?=\s|$)|$)/) ?? [])[1];
  const quoi0 = (t.match(/pour (?:mon|ma|mes|notre|nos|un|une|le|la|l')\s*([^,.;!?]{3,40}?)(?:\s+(?:à|a|au|en|dans|avec|qui|pour|sur)(?=\s|$)|[,.;!?]|$)/i) ?? [])[1] ?? "";
  // Coupé au dernier mot entier (le banc simulé du 13 déc. a trouvé « studio de yoga et de méditatio »)
  const brut = (quoi0 || "votre projet").trim().toLowerCase();
  let quoi = brut;
  if (quoi.length > 30) { quoi = ""; for (const m of brut.split(" ")) { if ((quoi + " " + m).trim().length > 30) break; quoi = (quoi + " " + m).trim(); } }
  while (/\s(de|du|des|d'|la|le|les|et|en|à|pour|avec)$/i.test(quoi)) quoi = quoi.replace(/\s+\S+$/, "");
  const Quoi = quoi.charAt(0).toUpperCase() + quoi.slice(1);
  const nom = String(nomImpose || nomEcrit || (quoi0 ? Quoi.split(" ").slice(0, 3).join(" ").replace(/\s+(de|du|des|d'|la|le|les|et|en|à)$/i, "") : "Votre marque")).trim().slice(0, 28);
  const scenes = (SANS_IA[allure] ?? SANS_IA.bonbon)({ nom, quoi, Quoi }).map((x, i) => ({ type: RECETTES[allure].scenes[i]?.[0] ?? "mots", ...x }));
  return { genre: "libre" as const, look: allure, nom, fond: "noir" as const, lien: "", scenes: appliquerRecette(allure, scenes, nom), sans_ia: true };
}
