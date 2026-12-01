// Bibliothèque de modèles de sites (28 nov. 2026, choix de Jean) : un site client n'est plus inventé de zéro,
// il part du site de la bibliothèque le plus proche de sa demande (même premier écran, mêmes mises en page,
// mêmes polices et couleurs), avec SES textes et SES images. L'aperçu propose les 3 modèles les plus proches.
import { admin } from "./core.ts";

export type ModeleSite = { id: string; nom: string; slug: string; pour: string; mots: RegExp; genre?: "vitrine" | "portfolio" | "lancement" | "blog" };

export const MODELES_SITE: ModeleSite[] = [
  // 29 nov. 2026 (2) : commerces de bouche, barbier, sport, bâtiment
  { id: "levain", nom: "Levain", slug: "levain-modele", pour: "Boulangerie, pâtisserie",
    mots: /boulang|p[âa]tiss|viennoiser|pain\b|pains\b|levain|croissant|chocolat(ier|erie)|g[âa]teau|cake design|biscuit|confiser/ },
  { id: "grain", nom: "Grain", slug: "grain-modele", pour: "Café, brunch, salon de thé",
    mots: /caf[ée]\b|coffee|brunch|salon de th[ée]|torr[ée]fact|barista|petit-d[ée]jeuner|bar [àa] (jus|smoothie)|cantine|sandwich|snack|food truck/ },
  { id: "tablee", nom: "Tablée", slug: "tablee-modele", pour: "Restaurant, bistrot, traiteur",
    mots: /restaurant|resto\b|bistrot|bistro\b|brasserie|trattoria|pizz|traiteur|cuisine|gastronom|chef\b|burger|cr[êe]pe|sushi|table d.h[ôo]tes|bar\b|cave [àa] manger/ },
  { id: "rasoir", nom: "Rasoir", slug: "rasoir-modele", pour: "Barbier, coiffeur homme",
    mots: /barb|coiffeur pour homme|coiffure homme|d[ée]grad[ée]|rasage|moustache|tatou/ },
  { id: "ancrage", nom: "Ancrage", slug: "ancrage-modele", pour: "Pilates, yoga, coach sportif",
    mots: /pilates|yoga|coach|sport|fitness|danse|salle de (sport|gym)|musculation|m[ée]ditation|stretching|renforcement|entra[îi]n|natation|boxe|arts martiaux|cours collectifs/ },
  { id: "batisse", nom: "Bâtisse", slug: "batisse-modele", pour: "Bâtiment, artisan, rénovation",
    mots: /b[âa]timent|btp|construction|r[ée]nov|ma[çc]on|plomb|[ée]lectric|chauffag|charpent|couvreur|toiture|menuis|carrel|peintre|plaquiste|artisan(?!al)|travaux|isolation|serrur|terrass|paysag|jardin/ },
  // 29 nov. 2026 : modèles tirés des maquettes de Jean pour les commerces et métiers de proximité (prioritaires à égalité)
  { id: "rituel", nom: "Rituel", slug: "rituel-modele", pour: "Institut de soins, spa, massage",
    mots: /spa\b|massage|institut|beaut|soins? du (visage|corps)|esth[ée]ti|bien-[êe]tre|acupunct|r[ée]flexolog|hammam|sauna|naturopath|sophro|[ée]nerg[ée]ti|relaxation|kin[ée]|ost[ée]o/ },
  { id: "petale", nom: "Pétale", slug: "petale-modele", pour: "Fleuriste, atelier floral",
    mots: /fleur|fleuriste|bouquet|floral|florale|plantes?\b|jardinerie|p[ée]pini[èe]re|composition florale/ },
  { id: "instant", nom: "Instant", slug: "instant-modele", pour: "Photographe, vidéaste, mariage", genre: "portfolio",
    mots: /photograph|vid[ée]aste|mariage|portraits?\b|shooting|s[ée]ance photo|reportage|faire-part|wedding planner|organisat(eur|rice) de mariage/ },
  { id: "coteau", nom: "Coteau", slug: "coteau-modele", pour: "Vigneron, domaine, producteur",
    mots: /vign|domaine|vin\b|vins\b|cave|caviste|ch[âa]teau|cuv[ée]e|d[ée]gustation|[œo]nolog|brasser|distill|ferme|producteur|terroir|mara[îi]ch|apicult|miel|olive|fromag|[ée]levage/ },
  { id: "ailleurs", nom: "Ailleurs", slug: "ailleurs-modele", pour: "Agence de voyages, tourisme",
    mots: /voyage|tourisme|s[ée]jour|circuit|excursion|vacances|destination|trek|safari|croisi[èe]re|guide|randonn|aventure|lune de miel|tour-?op[ée]rat/ },
  { id: "atelier-meche", nom: "Atelier Mèche", slug: "atelier-meche-6i09", pour: "Salon de coiffure, ongles, maquillage",
    mots: /coiff|salon de coiffure|onglerie|ongles|manucure|maquill|cils|sourcils|extensions?|perruqu|brushing|coloration|m[èe]ches/ },
  { id: "hotel-des-quais", nom: "Hôtel des Quais", slug: "hotel-des-quais-6u5r", pour: "Hôtel, gîte, hébergement",
    mots: /h[ôo]tel|g[îi]te|chambres? d.h[ôo]tes|h[ée]bergement|camping|r[ée]sidence|auberge|location (saisonni|de vacances)|conciergerie|s[ée]jour/ },
  { id: "vallee-verte", nom: "Vallée Verte", slug: "vallee-verte-modele", pour: "Immobilier nature, campagne",
    mots: /campagne|montagne|nature|vall[ée]e|chalet|maison(s)? (de|à|en) (campagne|montagne)|[ée]colo|for[êe]t|lac\b|rural|village|vercors|alpes|pyr[ée]n|jura|vosges/ },
  { id: "onde", nom: "Onde", slug: "onde-modele", pour: "Galerie, boutique d'œuvres, enchères", genre: "portfolio",
    mots: /galerie|[œo]euvres?|art\b|artistes?|ench[èe]re|collection|boutique|e-?commerce|vente en ligne|march[ée] en ligne|place de march[ée]|tirages?|affiches?|cr[ée]ations? num[ée]riques|nft|objets? d.art|antiquit|brocante|vintage/ },
  { id: "orbe", nom: "Orbe", slug: "orbe-modele", pour: "Outil créatif, IA, logiciel", genre: "lancement",
    mots: /\bia\b|intelligence artificielle|cr[ée]ateurs?|retouche|montage|[ée]dition (photo|vid[ée]o)|logiciel|saas|outil en ligne|automatis|start-?up|tech|d[ée]veloppeur|no-?code|futur|espace|cin[ée]ma/ },
  { id: "lyra", nom: "Lyra", slug: "lyra-modele", pour: "Appli, assistant, produit mobile", genre: "lancement",
    mots: /\bappli|application mobile|assistant|iphone|android|t[ée]l[ée]chargement|abonnement|produit num[ée]rique|\bia\b/ },
  { id: "seuil", nom: "Seuil", slug: "seuil-modele", pour: "Agence immobilière, biens à vendre",
    mots: /immobili|appartements?|maisons? [àa] vendre|achat|vente|location|biens?\b|logement|promoteur|r[ée]sidence|neuf\b|courtier/ },
  { id: "faite", nom: "Faîte", slug: "faite-modele", pour: "Architecte, constructeur, maisons d'exception",
    mots: /architect|constructeur|construction|maisons? d.architecte|b[âa]tisseur|ma[îi]tre d.[œo]euvre|bureau d.[ée]tudes|paysagiste|chalet|maison contemporaine/ },
  { id: "teinte", nom: "Teinte", slug: "teinte-modele", pour: "Garage, carrosserie, automobile",
    mots: /carross|peinture auto|garage|m[ée]cani|automobile|voitures?|v[ée]hicules?|\bauto\b|motos?\b|pneu|d[ée]bosselage|covering|detailing|lavage auto|concession/ },
  { id: "escale", nom: "Escale", slug: "escale-modele", pour: "Véhicule, produit phare, constructeur", genre: "lancement",
    mots: /vans?\b|camping-car|v[ée]lo|trottinette|bateau|voilier|constructeur|fabricant|mod[èe]le phare|produit phare|[ée]lectrique|lancement d.un produit|pr[ée]commande|engin|drone/ },
  { id: "houle", nom: "Houle", slug: "houle-modele", pour: "Surf, sport de glisse, mer",
    mots: /surf|glisse|plage|oc[ée]an|mer\b|voile|kitesurf|plong[ée]e|paddle|cano[ëe]|kayak|bodyboard|nautique|[ée]cole de (surf|voile)/ },
  { id: "relais", nom: "Relais", slug: "relais-modele", pour: "Livraison, logistique, transport",
    mots: /livraison|livreur|colis|logistique|transport|d[ée]m[ée]nag|coursier|exp[ée]di|fret|entrep[ôo]t|stockage|taxi|vtc|chauffeur/ },
  { id: "altiere", nom: "Altière", slug: "altiere-modele", pour: "Groupe immobilier, hôtellerie, prestige",
    mots: /groupe|h[ôo]tellerie|promotion immobili|investissement|patrimoine|prestige|luxe|r[ée]sidences?|bureaux|immeubles?|fonci[èe]re|syndic/ },
  { id: "cadran", nom: "Cadran", slug: "cadran-modele", pour: "Agence marketing, communication, publicité",
    mots: /agence|marketing|communication|publicit|r[ée]seaux sociaux|growth|acquisition|seo|r[ée]f[ée]rencement|community|brand|branding/ },
  { id: "halo", nom: "Halo", slug: "halo-modele", pour: "Logiciel SaaS, application, outil en ligne",
    mots: /saas|logiciel|application|app\b|outil en ligne|plateforme|startup|tableau de bord|dashboard|ia\b|intelligence artificielle|productivit/ },
  { id: "elan", nom: "Élan", slug: "elan-modele", pour: "Outil IA, assistant, logiciel en ligne",
    mots: /outil ia|assistant|chatbot|agent|ia\b|intelligence artificielle|gpt|automatis|saas|logiciel|template/ },
  { id: "rempart", nom: "Rempart", slug: "rempart-modele", pour: "Cybersécurité, protection des données",
    mots: /s[ée]curit|cyber|donn[ée]es|protection|chiffrement|vpn|antivirus|rgpd|confidentialit|h[ée]bergement s[ée]curis/ },
  { id: "noyau", nom: "Noyau", slug: "noyau-modele", pour: "Plateforme de données, intelligence d'entreprise",
    mots: /donn[ée]es|data|plateforme|intelligence|analyse|knowledge|connaissances|b2b|entreprise|crm|erp/ },
  { id: "socle", nom: "Socle", slug: "socle-modele", pour: "Plateforme de gestion, RH, finances d'entreprise",
    mots: /gestion|rh\b|ressources humaines|paie|finances?|comptabilit|erp|pilotage|tableau de bord|entreprise|pme/ },
  { id: "cime", nom: "Cime", slug: "cime-modele", pour: "Logiciel de gestion, facturation pour PME",
    mots: /facturation|factures?|devis|gestion commerciale|crm|stock|pme|tpe|ind[ée]pendant|logiciel de gestion/ },
  { id: "boussole", nom: "Boussole", slug: "boussole-modele", pour: "Cabinet de conseil, finance, stratégie",
    mots: /conseil|consultant|cabinet|strat[ée]gie|expert-comptable|comptable|audit|gestion de patrimoine|finance|accompagnement/ },
  { id: "pilier", nom: "Pilier", slug: "pilier-modele", pour: "Finances personnelles, épargne, budget",
    mots: /[ée]pargne|budget|finances personnelles|banque|n[ée]obanque|fintech|investir|investissement|placement|argent|patrimoine/ },
  { id: "abri", nom: "Abri", slug: "abri-modele", pour: "Promoteur immobilier, villas, architecte",
    mots: /villas?|promoteur|promotion|architecte|architecture|maison d.architecte|construction|constructeur|programme neuf|immobilier de luxe/ },
  { id: "aurore", nom: "Aurore", slug: "aurore-modele", pour: "Assistant IA, service client, chatbot",
    mots: /service client|support|chatbot|assistant ia|relation client|helpdesk|sav|multilingue|discussion/ },
  { id: "unpas", nom: "Un pas", slug: "unpas-modele", pour: "Application de tâches, productivité",
    mots: /t[âa]ches?|to-?do|productivit|organisation|planning|gestion de projet|habitudes|objectifs|kanban/ },
  { id: "signal", nom: "Signal", slug: "signal-modele", pour: "Analyse de données, tableaux de bord, IA",
    mots: /analyse|donn[ée]es|data|statistiques|reporting|tableaux? de bord|business intelligence|bi\b|logistique|livraison/ },
  { id: "prisme", nom: "Prisme", slug: "prisme-modele", pour: "Logiciel collaboratif, outil d'équipe",
    mots: /collaborat|[ée]quipe|teams?|workspace|espace de travail|projets?|design|produit|startup|saas/ },
  { id: "azur", nom: "Azur", slug: "azur-modele", pour: "Fintech, gestion d'argent, cartes bancaires",
    mots: /fintech|banque|carte bancaire|paiement|argent|budget|n[ée]obanque|portefeuille|transferts?|virement/ },
  { id: "forge", nom: "Forge", slug: "forge-modele", pour: "École, formation, bootcamp",
    mots: /[ée]cole|formation|bootcamp|acad[ée]mie|cours|stage|apprentissage|enseignement|certificat|mentor/ },
  { id: "bivouac", nom: "Bivouac", slug: "bivouac-modele", pour: "Marque outdoor, randonnée, vélo, montagne",
    mots: /outdoor|randonn|montagne|v[ée]lo|cyclisme|trail|escalade|ski|camping|bivouac|aventure|[ée]quipement sportif|bagagerie/ },
  { id: "matiere", nom: "Matière", slug: "matiere-modele", pour: "Studio de création, 3D, génération d'images",
    mots: /3d|cr[ée]ation|studio cr[ée]atif|g[ée]n[ée]ration d.images|design graphique|motion|visuels|direction artistique|agence cr[ée]ative/ },
  { id: "ecrin", nom: "Écrin", slug: "ecrin-modele", pour: "Banque en ligne, compte, cartes",
    mots: /banque|compte|carte bancaire|cr[ée]dit|pr[êe]t|n[ée]obanque|fintech|paiement|facturation/ },
  { id: "etincelle", nom: "Étincelle", slug: "etincelle-modele", pour: "Générateur d'applis par IA, no-code",
    mots: /g[ée]n[ée]rateur|no-?code|cr[ée]er une appli|application mobile|appli|ia g[ée]n[ée]rative|prompt|builder/ },
  { id: "echo", nom: "Écho", slug: "echo-modele", pour: "Agence YouTube, créateurs, vidéo",
    mots: /youtube|cr[ée]ateurs?|influen|cha[îi]ne|vid[ée]o|podcast|tiktok|audience|abonn[ée]s|m[ée]dia/ },
  { id: "lueur", nom: "Lueur", slug: "lueur-modele", pour: "Automatisation par IA, agents, intégrations",
    mots: /automatisation|automatiser|agents?|workflow|int[ée]grations?|api|connecter|zapier|ia\b|d[ée]veloppeurs?/ },
  { id: "cap", nom: "Cap", slug: "cap-modele", pour: "Appli de finances, virements, fintech",
    mots: /fintech|virements?|envoyer de l.argent|transfert|paiement mobile|appli bancaire|finances|statistiques|revenus/ },
  { id: "floraison", nom: "Floraison", slug: "floraison-modele", pour: "Épargne, placement, crypto stable",
    mots: /[ée]pargne|placement|rendement|crypto|stablecoin|blockchain|defi|tr[ée]sorerie|investissement|int[ée]r[êe]ts/ },
  { id: "nuage", nom: "Nuage", slug: "nuage-modele", pour: "Agence e-mailing, newsletter, créateurs",
    mots: /e-?mail|emailing|newsletter|mailing|cr[ée]ateurs?|marques?|fid[ée]lisation|marketing direct/ },
  { id: "nocta", nom: "Nocta", slug: "nocta-2v0n", pour: "Appli, produit, lancement", genre: "lancement",
    mots: /\bappli|application|startup|produit|logiciel|lancement|plateforme|[ée]v[ée]nement|festival|conf[ée]rence|salon professionnel|pr[ée]commande|liste d.attente|jeu vid[ée]o|podcast|newsletter/ },
];

// 29 nov. 2026 (3) : variantes tirées des autres maquettes de Jean. Chacune reprend les mots de son métier, donc
// l'aperçu montre le modèle principal et ses variantes ; l'IA choisit parmi elles d'après l'idée (modeles_proches).
const MOTS = (id: string) => MODELES_SITE.find((m) => m.id === id)!.mots;
const VARIANTES: [string, string, string, string, ModeleSite["genre"]?][] = [
  ["fournee", "Fournée", "Boulangerie, pâtisserie", "levain"], ["mie", "Mie", "Pâtisserie, viennoiserie, biscuits", "levain"],
  ["velours", "Velours", "Restaurant gastronomique", "tablee"], ["arome", "Arôme", "Café, torréfacteur, brunch", "grain"],
  ["sable", "Sable & Cuir", "Barbier, coiffeur homme", "rasoir"], ["moustache", "Moustache", "Barbier avec boutique", "rasoir"],
  ["argile", "Argile", "Institut de massage, bien-être", "rituel"], ["vapeur", "Vapeur", "Spa privatif, hammam, sauna", "rituel"],
  ["eclat", "Éclat", "Soins du visage, institut", "rituel"], ["satin", "Satin", "Esthéticienne, soins du visage", "rituel"],
  ["sauge", "Sauge", "Soins naturels, cosmétiques", "rituel"],
  ["mouvance", "Mouvance", "Yoga, stretching, mobilité", "ancrage"], ["zenith", "Zénith", "Studio de yoga", "ancrage"], ["cadence", "Cadence", "Coach sportif, nutrition", "ancrage"],
  ["ligne", "Ligne", "Architecture d'intérieur", "faite"], ["trait", "Trait", "Agence d'architecture", "faite"],
  ["pivoine", "Pivoine", "Fleuriste haut de gamme", "petale"], ["glycine", "Glycine", "Fleuriste champêtre", "petale"],
  ["sillage", "Sillage", "Photographe de mariage", "instant", "portfolio"], ["ivoire", "Ivoire", "Photographe de mariage, couples", "instant", "portfolio"],
  ["cepage", "Cépage", "Caviste, bar à vins", "coteau"], ["prairie", "Prairie", "Ferme, producteur, vente directe", "coteau"], ["vendange", "Vendange", "Domaine viticole", "coteau"],
  ["escapade", "Escapade", "Voyages, retraites", "ailleurs"], ["sommet", "Sommet", "Voyages nature, aventure", "ailleurs"],
  ["rivage", "Rivage", "Agence de voyages locale", "ailleurs"], ["crete", "Crête", "Excursions, randonnées guidées", "ailleurs"],
];
// 30 nov. 2026 : blogs, d'après les maquettes de Jean (recettes, voyage, journal bien-être, magazine). Rangés en dernier :
// un commerce qui veut « un site avec un blog » garde le modèle de son métier ; Gazette est le blog par défaut.
MODELES_SITE.push(
  { id: "mijote", nom: "Mijoté", slug: "mijote-modele", pour: "Blog de recettes de cuisine", genre: "blog",
    mots: /recettes?|blog[^.]{0,30}(cuisine|culinaire)|blog culinaire|food ?blog|cuisine maison|blog (de )?cuisine/ },
  { id: "carnet", nom: "Carnet", slug: "carnet-modele", pour: "Blog de voyage, récits et guides", genre: "blog",
    mots: /carnets? de (voyage|route)|blog[^.]{0,40}voyag|voyag[^.]{0,30}blog|r[ée]cits? de voyage|globe-?trott|road ?trip|tour du monde|travel ?blog/ },
  { id: "rosee", nom: "Rosée", slug: "rosee-modele", pour: "Journal en ligne bien-être, art de vivre", genre: "blog",
    mots: /(blog|journal|magazine)[^.]{0,40}(bien-[êe]tre|slow|art de vivre|lifestyle|zen|m[ée]ditation|d[ée]veloppement personnel)|(bien-[êe]tre|art de vivre|slow ?life|d[ée]veloppement personnel)[^.]{0,40}(blog|journal|magazine)/ },
  { id: "octet", nom: "Octet", slug: "octet-modele", pour: "Blog tech et tutoriels", genre: "blog",
    mots: /blog[^.]{0,40}(tech|code|programm|d[ée]velopp|informatique|no.?code|ia\b|intelligence artificielle)|tutoriels?|(tech|code|programmation|d[ée]veloppement web|informatique)[^.]{0,30}blog/ },
  { id: "fil", nom: "Fil", slug: "fil-modele", pour: "Blog d'entreprise, actualités d'une marque", genre: "blog",
    mots: /blog (d.|de l.|de notre |de mon |de ma )?(entreprise|marque|soci[ée]t[ée]|boutique|start-?up|pme)|actualit[ée]s de (notre|mon|ma|l.|la) (entreprise|marque|soci[ée]t[ée])|journal de (la marque|l.entreprise)|newsroom|salle de presse/ },
  { id: "plume", nom: "Plume", slug: "plume-modele", pour: "Blog personnel, journal en ligne", genre: "blog",
    mots: /blog (perso|personnel)|journal (intime|perso|personnel)|mon (petit )?blog|carnet (perso|intime)|[ée]crire (mes|sur ma|sur mes) (vie|pens[ée]es|journ[ée]es|humeurs)/ },
  { id: "gazette", nom: "Gazette", slug: "gazette-modele", pour: "Blog magazine, mode de vie, culture", genre: "blog",
    mots: /\bblog\b|magazine|webzine|journal en ligne|lifestyle/ },
);
// Chaque variante est rangée juste après son modèle principal : à égalité de mots, elles passent avant les autres métiers
for (const [id, nom, pour, base, genre] of VARIANTES.slice().reverse())
  MODELES_SITE.splice(MODELES_SITE.findIndex((m) => m.id === base) + 1, 0, { id, nom, slug: `${id}-modele`, pour, mots: MOTS(base), ...(genre ? { genre } : {}) });
MODELES_SITE.splice(MODELES_SITE.findIndex((m) => m.id === "rituel") + 1, 0,
  { id: "vitalite", nom: "Vitalité", slug: "vitalite-modele", pour: "Santé, compléments, bien-être",
    mots: /compl[ée]ments?( alimentaires?)?|vitamine|nutrition|sant[ée]|clinique|laboratoire|pharmac|parapharm|dermatolog|m[ée]decin|cabinet m[ée]dical|di[ée]t[ée]ti|longévit|immunit/ },
  { id: "apaise", nom: "Apaise", slug: "apaise-modele", pour: "Psychologue, thérapeute",
    mots: /psycholog|psychoth[ée]rap|psychiatr|th[ée]rapeut|th[ée]rapie|hypno|coach de vie|sophrolog|[ée]coute|accompagnement [ée]motionnel|couple en th[ée]rapie/ },
);

// 1er déc. 2026 : modèles tirés des maquettes du premier lot de Jean (fabrique scripts/modeles/_fabrique.mjs), rangés après
// leur modèle principal ; les pages de présentation de SaaS ont leurs propres mots et montrent de vraies captures des modèles d'appli.
const VARIANTES_2: [string, string, string, string, ModeleSite["genre"]?][] = [
  ["soie", "Soie", "Salon de coiffure haut de gamme", "atelier-meche"], ["ecarlate", "Écarlate", "Studio photo mode et portrait", "instant", "portfolio"],
  ["minuit", "Minuit", "Photographe de mariage et de couples", "instant", "portfolio"], ["terre", "Terre", "Agence d'architecture", "faite"],
  ["brun", "Brun", "Architecte d'intérieur, décoration", "faite"], ["vertu", "Vertu", "Compléments alimentaires, bien-être", "vitalite"],
  ["adresse", "Adresse", "Agence immobilière", "seuil"], ["reel", "Reel", "Agence réseaux sociaux, contenus", "cadran"],
  ["onyx", "Onyx", "Agence web et design", "cadran"], ["neurone", "Neurone", "Conseil en intelligence artificielle", "boussole"],
  ["lagon", "Lagon", "Voyages au soleil", "ailleurs"], ["tropique", "Tropique", "Voyages d'aventure", "ailleurs"],
  ["sentier", "Sentier", "Randonnées, voyages nature", "ailleurs"], ["horizon", "Horizon", "Agence de voyages", "ailleurs"],
  ["potager", "Potager", "Restaurant de salades et bols", "tablee"],
];
for (const [id, nom, pour, base, genre] of VARIANTES_2.slice().reverse())
  MODELES_SITE.splice(MODELES_SITE.findIndex((m) => m.id === base) + 1, 0, { id, nom, slug: `${id}-modele`, pour, mots: MOTS(base), ...(genre ? { genre } : {}) });
// Avant Orbe : à égalité, « un logiciel de devis » va à la page qui montre un logiciel de devis
MODELES_SITE.splice(MODELES_SITE.findIndex((m) => m.id === "orbe"), 0,
  { id: "pouls", nom: "Pouls", slug: "pouls-modele", pour: "Logiciel de prise de rendez-vous", genre: "lancement",
    mots: /(logiciel|appli(cation)?|saas|outil|plateforme)[^.]{0,40}(rendez-vous|r[ée]servations?|agenda|prise de rdv)|(rendez-vous|r[ée]servation|agenda)[^.]{0,30}(en ligne|logiciel|saas)/ },
  { id: "trame", nom: "Trame", slug: "trame-modele", pour: "Logiciel de gestion de projets", genre: "lancement",
    mots: /(logiciel|appli(cation)?|saas|outil|plateforme)[^.]{0,40}(projets?|t[âa]ches|kanban|[ée]quipes?)|gestion de projets?/ },
  { id: "rouage", nom: "Rouage", slug: "rouage-modele", pour: "Logiciel d'interventions terrain", genre: "lancement",
    mots: /(logiciel|appli(cation)?|saas|outil|plateforme)[^.]{0,40}(interventions?|techniciens?|terrain|d[ée]pannage|maintenance)/ },
  { id: "jeton", nom: "Jeton", slug: "jeton-modele", pour: "Logiciel de caisse et fidélité", genre: "lancement", mots: /(logiciel|appli(cation)?|saas|outil|plateforme)[^.]{0,40}(fid[ée]lit[ée]|caisse|points|cartes? de fid)/ },
  { id: "palier", nom: "Palier", slug: "palier-modele", pour: "Logiciel de gestion de stock", genre: "lancement", mots: /(logiciel|appli(cation)?|saas|outil|plateforme)[^.]{0,40}(stocks?|inventaire|entrep[ôo]t|r[ée]approvisionn)|gestion de stocks?/ },
  { id: "synapse", nom: "Synapse", slug: "synapse-modele", pour: "Logiciel de support client", genre: "lancement", mots: /(logiciel|appli(cation)?|saas|outil|plateforme)[^.]{0,40}(support|tickets?|service client|sav|helpdesk)/ },
  { id: "clef", nom: "Clef", slug: "clef-modele", pour: "Logiciel de gestion locative", genre: "lancement", mots: /(logiciel|appli(cation)?|saas|outil|plateforme)[^.]{0,40}(gestion locative|loyers?|locataires?|propri[ée]taires? bailleurs?)/ },
  { id: "limpide", nom: "Limpide", slug: "limpide-modele", pour: "Espace client pour cabinets", genre: "lancement", mots: /(logiciel|appli(cation)?|saas|outil|plateforme)[^.]{0,40}(espace client|portail client|d[ée]p[ôo]t de (pi[èe]ces|documents)|cabinets? comptables?)/ },
  { id: "filon", nom: "Filon", slug: "filon-modele", pour: "CRM, suivi des prospects", genre: "lancement", mots: /(logiciel|appli(cation)?|saas|outil|plateforme)[^.]{0,40}(crm|prospects?|leads?|pipeline|relances? commerciales?)|\bcrm\b/ },
  { id: "comptoir", nom: "Comptoir", slug: "comptoir-modele", pour: "Logiciel de commande à emporter", genre: "lancement", mots: /(logiciel|appli(cation)?|saas|outil|plateforme)[^.]{0,40}(click (&|and|et) collect|commandes? (en ligne|[àa] emporter)|retrait)/ },
  { id: "vivier", nom: "Vivier", slug: "vivier-modele", pour: "Logiciel de recrutement", genre: "lancement", mots: /(logiciel|appli(cation)?|saas|outil|plateforme)[^.]{0,40}(recrut|candidats?|offres d'emploi|ats\b)/ },
  { id: "courbe", nom: "Courbe", slug: "courbe-modele", pour: "Application d'investissement", genre: "lancement", mots: /(appli(cation)?|plateforme|app)[^.]{0,40}(investiss|trading|bourse|[ée]pargne|placements?|actions et fonds)|n[ée]obroker|courtier en ligne/ },
  { id: "obole", nom: "Obole", slug: "obole-modele", pour: "Logiciel de devis et factures", genre: "lancement",
    mots: /(logiciel|appli(cation)?|saas|outil|plateforme)[^.]{0,40}(devis|factur|paiements?|encaiss)|facturation en ligne/ },
);

// Activités qu'aucun modèle ne montre en photo (un club de foot n'est pas un studio de pilates) : site sans les photos d'un modèle
const HORS_MODELES = /\bfoot|soccer|rugby|basket|hand ?ball|volley|hockey|tennis|padel|badminton|golf|club (sportif|de sport)|association sportive|[ée]quipe (de|du|des)|cyclis|[ée]quitation|centre [ée]questre|karting|tir à l'arc|p[ée]tanque|athl[ée]tisme|escalade|ski\b|surf\b/;
/** Le modèle montre vraiment ce métier : ses mots sont dans la demande (en français), et la demande n'est pas une activité qu'aucun modèle ne montre. */
export function modeleConvient(m: ModeleSite | null | undefined, texte: string) {
  const t = String(texte ?? "").toLowerCase();
  return !!m && !HORS_MODELES.test(t) && m.mots.test(t);
}

/** Les modèles les plus proches de la demande, du plus proche au moins proche (3 par défaut, jamais deux fois le même). */
export function modelesSitePour(texte: string, genre = "vitrine", n = 3): ModeleSite[] {
  const t = String(texte ?? "").toLowerCase();
  const score = (m: ModeleSite) => (t.match(new RegExp(m.mots.source, "g")) ?? []).length * 10 + (m.genre === genre ? 4 : 0);
  const tries = MODELES_SITE.map((m, i) => ({ m, s: score(m), i })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.m);
  // Rien de reconnu : un portfolio va au studio, un lancement à Nocta, une vitrine à l'artisan (le plus polyvalent)
  if (!tries.length || score(tries[0]) <= 4) {
    const defaut = genre === "portfolio" ? "instant" : genre === "lancement" ? "nocta" : genre === "blog" ? "gazette" : "batisse";
    const d = MODELES_SITE.find((m) => m.id === defaut)!;
    return [d, ...tries.filter((m) => m.id !== defaut)].slice(0, n);
  }
  return tries.slice(0, n);
}

export const modeleSiteParId = (id?: string | null) => MODELES_SITE.find((m) => m.id === id) ?? null;

/** Ce qu'on reprend d'un modèle : premier écran, plan, mises en page des sections, design, HTML de référence et photo d'en-tête. */
export type RefModele = { id: string; nom: string; compo: string | null; plan: string[]; mises: Record<string, string>; design: any; sections: { id: string; html: string }[]; nav: { mot: string; ancre: string }[]; photo: string | null; prompts: Record<string, string> };

const NOMS_COMPO: Record<string, string> = { "Cinéma": "cinema", "Mot géant": "mot-geant", "Hublot": "hublot", "Lueur": "lueur", "Galerie courbe": "galerie", "Bento vivant": "bento", "Affiche": "affiche", "Carte": "carte", "Ruban": "ruban", "Moitié": "moitie", "Arche": "arche", "Bandeau": "bandeau", "Mosaïque": "mosaique", "Paysage illustré": "paysage", "Vitrine en duo": "vitrine-duo", "Horizon": "horizon" };

export async function refModele(id: string): Promise<RefModele | null> {
  const m = modeleSiteParId(id);
  if (!m) return null;
  const { data } = await admin.from("saas_apps").select("spec").eq("slug", m.slug).maybeSingle();
  const spec = (data as any)?.spec;
  const page = spec?.site?.page;
  if (!page?.sections?.length) return null;
  const journal: string[] = Array.isArray(spec?.gen?.journal) ? spec.gen.journal.map(String) : [];
  const nomCompo = journal.find((j) => j.startsWith("Premier écran : composition"))?.replace("Premier écran : composition ", "").trim() ?? "";
  const plan = (journal.find((j) => j.startsWith("Plan :"))?.replace("Plan :", "") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const mises: Record<string, string> = {};
  for (const x of (journal.find((j) => j.startsWith("Sections :"))?.replace("Sections :", "") ?? "").split(",")) { const [k, v] = x.split("=").map((y) => y?.trim()); if (k && v) mises[k] = v; }
  const prompts: Record<string, string> = {};
  for (const [k, v] of Object.entries(page.images ?? {})) prompts[k] = String((v as any)?.prompt ?? "").slice(0, 600);
  return {
    id: m.id, nom: m.nom, compo: NOMS_COMPO[nomCompo] ?? null, plan: plan.length ? plan : page.sections.map((s: any) => s.id).filter((x: string) => x !== "nav"),
    mises, design: spec.design ?? null, sections: page.sections.map((s: any) => ({ id: String(s.id), html: String(s.html ?? "") })), nav: page.nav ?? [],
    photo: (page.images?.IMG_1 as any)?.url ?? null, prompts,
  };
}

/** Les modèles proposés dans l'aperçu, avec la photo d'en-tête de chacun (aucune IA : ce sont de vrais sites déjà construits). */
export async function modelesApercu(texte: string, genre = "vitrine", prefere: string | null = null, choixIA: string[] = [], texteFr = "") {
  // Ordre : le modèle choisi dans la galerie (« Partir de celui-ci »), puis le choix de l'IA (qui comprend le métier :
  // « boulangerie artisanale » va au restaurant, pas à l'artisan du bâtiment), puis la recherche par mots
  const ms: ModeleSite[] = [];
  // Seuls les modèles qui montrent vraiment ce métier (sinon leurs photos trompent : un club de foot montré avec un studio de pilates, 30 nov. 2026) ;
  // aucun ne convient : l'aperçu est un beau site sans photo
  const fr = texteFr || texte;
  const ok = (m: ModeleSite | null) => modeleConvient(m, fr);
  const prefereM = modeleSiteParId(prefere);
  for (const m of [prefereM, ...[...choixIA.map((id) => modeleSiteParId(id)), ...modelesSitePour(texte, genre, 6)].filter(ok)]) if (m && !ms.some((x) => x.id === m.id) && ms.length < 3) ms.push(m);
  const { data } = await admin.from("saas_apps").select("slug, spec->site->page->images->IMG_1->>url").in("slug", ms.map((m) => m.slug));
  const photo = new Map((data ?? []).map((x: any) => [x.slug, x.url ?? null]));
  return ms.map((m) => ({ id: m.id, nom: m.nom, pour: m.pour, slug: m.slug, photo: photo.get(m.slug) ?? null }));
}
