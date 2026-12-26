// À qui s'adresse un SaaS et quel besoin il règle, reconnus sans IA dans les mots du membre ou d'une fiche du catalogue.
// Sert deux fois : dire en quoi un SaaS du catalogue ressemble à une idée, et choisir où trouver les premiers clients d'un métier.
const plat = (t) => " " + String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ") + " ";

// canaux : du plus naturel au moins naturel pour ce métier (ids de CANAUX, premiers-clients-v1.ts) ; lieux : où ils se parlent
export const QUI = [
  { id: "creatif", nom: "les photographes et créatifs", re: / (photograph\w*|videast\w*|graphist\w*|illustrat\w*|dj|musicien\w*|createurs? de (contenu|video)\w*|youtub\w*|influenceu\w*) /, canaux: ["instagram", "communautes", "bouche"], lieux: "les groupes Facebook de photographes et de créatifs", relais: "les prestataires qui les croisent déjà (salles, traiteurs, laboratoires, formateurs)" },
  { id: "evenement", nom: "les professionnels de l'événement", re: / (mariages?|evenement\w*|traiteurs?|wedding|salons professionnels|billett\w*|festival\w*) /, canaux: ["instagram", "bouche", "prospection"], lieux: "les groupes Facebook de prestataires d'événements", relais: "les salles, traiteurs et loueurs de matériel" },
  { id: "batiment", nom: "les artisans du bâtiment", re: / (artisans?|batiment|btp|chantiers?|plomb\w*|electricien\w*|macon\w*|peintres?|menuisier\w*|couvreur\w*|chauffagist\w*|renovation|paysagist\w*|installateurs?) /, canaux: ["terrain", "communautes", "bouche"], lieux: "les groupes Facebook d'artisans", relais: "les négoces de matériaux et les comptables d'artisans" },
  { id: "restauration", nom: "les restaurants", re: / (restaurant\w*|restaurat\w*|brasserie\w*|bistrot?s?|cafes?|food truck\w*|pizzeria\w*|boulanger\w*|cuisinier\w*) /, canaux: ["terrain", "instagram", "communautes"], lieux: "les groupes Facebook de restaurateurs", relais: "les fournisseurs et les comptables de restaurants" },
  { id: "beaute", nom: "les salons et indépendants du bien-être", re: / (coiffeu\w*|coiffure|barbiers?|estheti\w*|beaute|ongles|onglerie|massage\w*|masseu\w*|tatoueu\w*|spa|bien etre|naturopath\w*|sophrolog\w*) /, canaux: ["instagram", "terrain", "communautes"], lieux: "les groupes Facebook de leur métier", relais: "les écoles et les fournisseurs de produits" },
  { id: "sport", nom: "les coachs et salles de sport", re: / (coachs?|coaching|sporti\w*|fitness|yoga|pilates|musculation|personal trainer\w*) /, canaux: ["instagram", "communautes", "bouche"], lieux: "les groupes Facebook de coachs", relais: "les salles de sport et les organismes de formation de coachs" },
  { id: "association", nom: "les associations et les clubs", re: / (associat\w*|clubs?|federations?|benevol\w*|adherents?|licencies?|cotisations?) /, canaux: ["prospection", "bouche", "communautes"], lieux: "les groupes Facebook de dirigeants d'associations", relais: "les mairies, les fédérations et les maisons des associations" },
  { id: "animaux", nom: "les professionnels des animaux", re: / (chiens?|chats?|animaux|canin\w*|toilett\w*|pension\w*|eleveurs?|veterinaire\w*|dogsitt\w*) /, canaux: ["instagram", "communautes", "bouche"], lieux: "les groupes Facebook de professionnels des animaux", relais: "les vétérinaires et les animaleries" },
  { id: "formation", nom: "les formateurs et organismes de formation", re: / (formations?|formateu\w*|ecoles?|stagiaires?|eleves?|enseign\w*|professeurs?|cours|tuteurs?|soutien scolaire) /, canaux: ["linkedin", "prospection", "bouche"], lieux: "les groupes LinkedIn et Facebook de formateurs", relais: "les consultants qui accompagnent les organismes de formation" },
  { id: "recrutement", nom: "les recruteurs", re: / (recrut\w*|candidats?|candidatures?|rh|ressources humaines|embauch\w*|conges) /, canaux: ["linkedin", "prospection", "seo"], lieux: "les groupes LinkedIn de recruteurs", relais: "les cabinets et consultants RH" },
  { id: "immobilier", nom: "les propriétaires et professionnels de l'immobilier", re: / (immobili\w*|bailleurs?|locataires?|loyers?|locations? (courte|saisonniere)\w*|conciergeries?|agences? immobili\w*|copropriet\w*|syndics?) /, canaux: ["communautes", "seo", "bouche"], lieux: "les groupes Facebook de propriétaires et d'investisseurs", relais: "les agences, notaires et comptables" },
  { id: "conseil", nom: "les agences et consultants", re: / (agences?|freelances?|consultants?|conseil|avocats?|comptables?|architectes?|studios?) /, canaux: ["linkedin", "prospection", "communautes"], lieux: "les groupes LinkedIn et Slack de freelances et d'agences", relais: "les comptables et les réseaux d'indépendants" },
  { id: "transport", nom: "les déménageurs et transporteurs", re: / (demenag\w*|transporteurs?|livreurs?|coursiers?|taxis?|vtc|chauffeurs?|logistique|entrepots?) /, canaux: ["terrain", "prospection", "bouche"], lieux: "les groupes Facebook de leur métier", relais: "les agences immobilières, garde-meubles et loueurs de camions" },
  { id: "maintenance", nom: "les équipes techniques et de terrain", re: / (maintenance|machines?|usines?|techniciens?|interventions?|nettoyage|menage|garages?|mecanicien\w*|securite au travail) /, canaux: ["prospection", "terrain", "linkedin"], lieux: "les groupes LinkedIn de leur métier", relais: "les fournisseurs de matériel" },
  { id: "commerce", nom: "les commerçants", re: / (commerces?|commercants?|boutiques?|magasins?|e commerce|ecommerce|vendeurs?|fleurist\w*) /, canaux: ["terrain", "instagram", "communautes"], lieux: "les groupes Facebook de commerçants", relais: "les associations de commerçants" },
];
export const QUOI = [
  { id: "reservation", nom: "les réservations et rendez-vous", re: / (reserv\w*|rendez vous|creneaux?|agenda|planning de rendez vous|booking) / },
  { id: "devis", nom: "les devis et le suivi des règlements", re: / (devis|factur\w*|reglements?|acomptes?|impayes?|quittances?) / },
  { id: "clients", nom: "le suivi des clients et des demandes", re: / (prospects?|crm|relances?|relancer|suivi (de |des )?(mes |leurs |ses )?clients?|fiches? clients?|demandes? (de|des) clients?) / },
  { id: "projets", nom: "le suivi des projets et chantiers", re: / (projets?|chantiers?|taches?|missions?|interventions?) / },
  { id: "planning", nom: "le planning des équipes", re: / (planifi\w*|planning|plannings|horaires|equipes) / },
  { id: "stock", nom: "le stock et le matériel", re: / (stocks?|materiel|inventaire\w*|entrepot\w*|prets?|location de materiel) / },
  { id: "formation", nom: "les formations et la progression", re: / (formations?|cours|quiz|sessions|stagiaires?|eleves?|progression|exercices?) / },
  { id: "adherents", nom: "les adhérents et cotisations", re: / (adherents?|adhesions?|cotisations?|licencies?|membres) / },
  { id: "evenements", nom: "les inscriptions aux événements", re: / (evenements?|billets?|inscriptions?|participants?) / },
  { id: "candidatures", nom: "les candidatures", re: / (candidats?|candidatures?|recrut\w*|embauch\w*) / },
  { id: "avis", nom: "les avis et retours clients", re: / (avis|satisfaction|temoignages?|sondages?|formulaires?|questionnaires?) / },
  { id: "contenus", nom: "la création et la validation de contenus", re: / (contenus?|scripts?|posts?|videos?|validation de|galeries?|documents?|wiki|connaissances) / },
  { id: "location", nom: "la gestion locative", re: / (loyers?|bailleurs?|locataires?|baux|quittances?) / },
  { id: "conformite", nom: "le suivi qualité et sécurité", re: / (audits?|risques?|conformite|qualite|accidents?|prevention) / },
  { id: "frais", nom: "les notes de frais", re: / (notes? de frais|depenses?|justificatifs?) / },
];
/** « Artisans du bâtiment » au milieu d'une phrase ; un sigle (TPE, PME) garde ses majuscules. */
export const enPhrase = (t) => /^[A-ZÀ-Ý][a-zà-ÿ’']/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
// Présentateurs montrés au membre (HeyGen), rangés par métier : quelqu'un qu'on imagine parler à cette clientèle. Prénoms relevés à l'écran le 25/12/2026.
const PAR_METIER = { batiment: ["Floyd", "Rafi"], maintenance: ["Rafi", "Floyd"], transport: ["Rafi", "Floyd"], creatif: ["Elio", "Livia"], evenement: ["Livia", "Cora"], restauration: ["Rafi", "Cora"], beaute: ["Brianna", "Marieke"], sport: ["Brianna", "Elio"], association: ["Cora", "Floyd"], animaux: ["Brianna", "Rafi"], formation: ["Maren", "Sawyer"], recrutement: ["Teresa", "Annie"], immobilier: ["Teresa", "Floyd"], conseil: ["Annie", "Sawyer"], commerce: ["Cora", "Rafi"] };
/** « Laisser Bingoo choisir » : le premier disponible pour ce métier, sinon le premier de la liste. */
export const presentateurPour = (liste, metier) => { const L = liste ?? []; for (const n of PAR_METIER[metier?.id] ?? ["Cora", "Rafi"]) { const a = L.find((x) => x.nom === n); if (a) return { id: a.id, nom: a.nom }; } return L[0] ? { id: L[0].id, nom: L[0].nom } : null; };
const lus = (L, t) => { const x = plat(t); return L.filter((g) => g.re.test(x)); };
/** Le métier visé, le premier nommé dans le texte ; null si rien n'est reconnu. */
export const metierVise = (...textes) => { for (const t of textes) { const x = plat(t), l = QUI.map((g) => [g, x.search(g.re)]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1]); if (l.length) return l[0][0]; } return null; };

// Le type de logiciel, dit simplement : le premier besoin nommé dans la fiche, puis à qui il s'adresse. Rien de reconnu : le secteur suffit.
const TYPES = { reservation: "Logiciel de réservation", devis: "Logiciel de devis et de factures", clients: "Logiciel de suivi des clients", projets: "Logiciel de suivi de projets", planning: "Logiciel de planning", stock: "Logiciel de gestion du matériel", formation: "Logiciel de formation", adherents: "Logiciel de gestion des adhérents", evenements: "Logiciel d'événements", candidatures: "Logiciel de recrutement", avis: "Logiciel de formulaires et d'avis", contenus: "Logiciel de contenus et de documents", location: "Logiciel de gestion locative", conformite: "Logiciel de qualité et de sécurité", frais: "Logiciel de notes de frais" };
const TYPES_PRECIS = [[/ (conges|absences) /, "Logiciel de congés et d'absences"], [/ feuilles de presence /, "Logiciel de feuilles de présence"], [/ comptes rendus /, "Logiciel de comptes rendus de terrain"], [/ (wiki|connaissances) /, "Logiciel de partage des connaissances"], [/ scripts? /, "Logiciel d'écriture de scripts"], [/ pannes? /, "Logiciel de maintenance"], [/ licencies /, "Logiciel de gestion de club"], [/ (aide a )?ecrire /, "Logiciel d'écriture"], [/ questions? aux acheteurs /, "Logiciel de questionnaires clients"], [/ actualites /, "Logiciel d'intranet"]];
export const typeLogiciel = (fiche) => { const x = plat(fiche?.fait), t = QUOI.map((g) => [g.id, x.search(g.re)]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1])[0]?.[0], pour = String(fiche?.pour_qui ?? "").trim(); return (TYPES_PRECIS.find(([re]) => re.test(x))?.[1] ?? TYPES[t] ?? "Logiciel en ligne") + (pour ? ` pour ${enPhrase(pour)}` : ""); };

/** Ce que dit une idée : le premier métier nommé et les besoins reconnus. */
export const comprendre = (idee) => ({ metier: metierVise(idee), besoins: lus(QUOI, idee) });

/** Ce qu'une fiche du catalogue a en commun avec une idée, et ce qui diffère. null : rien de précis en commun, on ne la montre pas. */
export function comparer(idee, fiche) {
  const besoins = lus(QUOI, idee), metiers = lus(QUI, idee), texte = [fiche?.fait, fiche?.pour_qui].join(" "), fBesoins = lus(QUOI, texte), fMetiers = lus(QUI, texte);
  const b = besoins.filter((x) => fBesoins.includes(x)), m = metiers.filter((x) => fMetiers.includes(x));
  // Le métier seul ne suffit pas (un outil de paie pour restaurants n'a rien d'une réservation), sauf si l'idée ne nomme aucun besoin reconnu
  if (!b.length && (besoins.length || !m.length)) return null;
  // Un usage général (« projets », « clients ») ne rapproche pas deux métiers différents à lui seul
  if (!m.length && b.every((x) => ["projets", "clients", "contenus", "planning"].includes(x.id)) && metiers.length && fMetiers.length) return null;
  const pour = String(fiche?.pour_qui ?? "").trim();
  return { score: b.length * 3 + (m.length ? 2 : 0) + (fMetiers.length && metiers.length && !m.length ? -1 : 0),
    commun: [b.length ? `Même besoin : ${b.slice(0, 2).map((x) => x.nom).join(" et ")}.` : "", m.length ? `Même clientèle : ${m[0].nom}.` : ""].filter(Boolean).join(" "),
    ecart: m.length || !pour ? "" : `Il s'adresse à une autre clientèle (${enPhrase(pour)}). Bingoo en garde le besoin et construit pour la tienne.` };
}

/** Ce que Bingoo ne fait pas encore, repéré dans une idée dès qu'elle est écrite. Le contrôle complet reste fait avant le paiement. */
export const HORS_V1 = [
  [/\b(sms|texto|whatsapp)\b/i, "l'envoi de SMS ou de WhatsApp (les rappels partent par e-mail)"],
  [/signature (electronique|numerique) (qualifiee|certifiee|avancee)|docusign|yousign/i, "la signature électronique qualifiée (tes clients peuvent accepter un devis en ligne)"],
  [/(synchro\w*|connect\w*|relie\w*|branch\w*).{0,40}(agenda|calendar|calendrier|outlook|gmail)/i, "la synchronisation dans les deux sens avec un autre agenda"],
  [/(synchro\w*|connect\w*|relie\w*|branch\w*|integr\w*).{0,40}(logiciel|shopify|sage|pennylane|quickbooks|salesforce|hubspot|notion|zapier|caisse|banque)/i, "la connexion à d'autres logiciels"],
  [/application? (mobile|iphone|android|ios)|app store|play store/i, "une application à télécharger (ton SaaS s'ouvre dans le navigateur du téléphone)"],
];
export const horsPerimetre = (idee) => { const t = String(idee ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, ""); return HORS_V1.filter(([re]) => re.test(t)).map(([, x]) => x); };
