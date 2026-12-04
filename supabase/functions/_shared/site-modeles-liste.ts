// Liste des modèles de sites et choix du plus proche (1er déc. 2026) : sans aucun import, pour servir aussi à la page d'accueil,
// qui montre en direct les modèles reconnus pendant que le visiteur écrit (sans appel IA). Le serveur la reprend via site-modeles.ts.
import IDS_BLOCS from "./modeles-fabrique-ids.json" with { type: "json" };

export type ModeleSite = { id: string; nom: string; slug: string; pour: string; mots: RegExp; genre?: "vitrine" | "portfolio" | "lancement" | "blog" };

export const MODELES_SITE: ModeleSite[] = [
  // 29 nov. 2026 (2) : commerces de bouche, barbier, sport, bâtiment
  { id: "levain", nom: "Levain", slug: "levain-modele", pour: "Boulangerie, pâtisserie",
    mots: /boulang|p[âa]tiss|viennoiser|pain\b|pains\b|levain|croissant|chocolat(ier|erie)|g[âa]teau|cake design|biscuit|confiser/ },
  { id: "grain", nom: "Grain", slug: "grain-modele", pour: "Café, brunch, salon de thé",
    mots: /caf[ée](?![a-zà-ÿ])|coffee|brunch|salon de th[ée]|torr[ée]fact|barista|petit-d[ée]jeuner|bar [àa] (jus|smoothie)|cantine|sandwich|snack|food truck/ },
  { id: "tablee", nom: "Tablée", slug: "tablee-modele", pour: "Restaurant, bistrot, traiteur",
    mots: /restaurant|resto\b|bistrot|bistro\b|brasserie|trattoria|pizz|traiteur|cuisine|gastronom|chef\b|burger|cr[êe]pe|sushi|table d.h[ôo]tes|bar\b|cave [àa] manger/ },
  { id: "rasoir", nom: "Rasoir", slug: "rasoir-modele", pour: "Barbier, coiffeur homme",
    mots: /barb|coiffeur pour homme|coiffure homme|d[ée]grad[ée]|rasage|moustache|tatou/ },
  { id: "ancrage", nom: "Ancrage", slug: "ancrage-modele", pour: "Pilates, yoga, coach sportif",
    mots: /pilates|yoga|coach (sportif|fitness|de sport|yoga|pilates)|coaching sportif|sport|fitness|danse|salle de (sport|gym)|musculation|m[ée]ditation|stretching|renforcement|entra[îi]n|natation|boxe|arts martiaux|cours collectifs/ },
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
    mots: /h[ôo]tel|g[îi]te|chambres? d.h[ôo]tes|h[ée]bergement|camping|r[ée]sidence|auberge|location (saisonni|de vacances|courte dur[ée]e)|courte dur[ée]e|airbnb|conciergerie|s[ée]jour/ },
  { id: "vallee-verte", nom: "Vallée Verte", slug: "vallee-verte-modele", pour: "Immobilier nature, campagne",
    mots: /g[îi]tes?|chambres? d.h[ôo]tes|campagne|montagne|nature|vall[ée]e|chalet|maison(s)? (de|à|en) (campagne|montagne)|[ée]colo|for[êe]t|lac\b|rural|village|vercors|alpes|pyr[ée]n|jura|vosges/ },
  { id: "onde", nom: "Onde", slug: "onde-modele", pour: "Galerie, boutique d'œuvres, enchères", genre: "portfolio",
    mots: /galerie|[œo]euvres?|art\b|artistes?|ench[èe]re|collection|boutique|e-?commerce|vente en ligne|march[ée] en ligne|place de march[ée]|tirages?|affiches?|cr[ée]ations? num[ée]riques|nft|objets? d.art|antiquit|brocante|vintage/ },
  { id: "orbe", nom: "Orbe", slug: "orbe-modele", pour: "Outil créatif, IA, logiciel", genre: "lancement",
    mots: /\bia\b|intelligence artificielle|cr[ée]ateurs?|retouche|montage|[ée]dition (photo|vid[ée]o)|logiciel|saas|outil en ligne|automatis|start-?up|tech|d[ée]veloppeur|no-?code|futur|espace|cin[ée]ma/ },
  { id: "lyra", nom: "Lyra", slug: "lyra-modele", pour: "Appli, assistant, produit mobile", genre: "lancement",
    mots: /\bappli|application mobile|assistant|iphone|android|t[ée]l[ée]chargement|abonnement|produit num[ée]rique|\bia\b/ },
  { id: "seuil", nom: "Seuil", slug: "seuil-modele", pour: "Agence immobilière, biens à vendre",
    mots: /immobili|appartements?|maisons? [àa] vendre|achat|vente|location(?! (courte|saisonni|de vacances|de courte)| de (voitures?|v[ée]hicules?|utilitaires?|camions?|vans?|v[ée]los?|scooters?|mat[ée]riel|bateaux?))|biens?\b|logement|promoteur|r[ée]sidence|neuf\b|courtier/ },
  { id: "faite", nom: "Faîte", slug: "faite-modele", pour: "Architecte, constructeur, maisons d'exception",
    mots: /d[ée]corat|architecte d.int[ée]rieur|design d.int[ée]rieur|ma[çc]on|menuisi|charpent|couvreu|peintre en b[âa]timent|architect|constructeur|construction|maisons? d.architecte|b[âa]tisseur|ma[îi]tre d.[œo]euvre|bureau d.[ée]tudes|paysagiste|chalet|maison contemporaine/ },
  { id: "teinte", nom: "Teinte", slug: "teinte-modele", pour: "Garage, mécanique, carrosserie (réparation de voitures)",
    mots: /carross|peinture auto|garage|m[ée]cani|automobile|voitures?|v[ée]hicules?|\bauto\b|motos?\b|pneu|d[ée]bosselage|covering|detailing|lavage auto|concession/ },
  { id: "escale", nom: "Escale", slug: "escale-modele", pour: "Véhicule, produit phare, constructeur", genre: "lancement",
    mots: /vans?\b|camping-car|v[ée]lo|trottinette|bateau|voilier|constructeur|fabricant|mod[èe]le phare|produit phare|[ée]lectrique|lancement d.un produit|pr[ée]commande|engin|drone/ },
  { id: "houle", nom: "Houle", slug: "houle-modele", pour: "Surf, sport de glisse, mer",
    mots: /surf|glisse|plage|oc[ée]an|mer\b|voile|kitesurf|plong[ée]e|paddle|cano[ëe]|kayak|bodyboard|nautique|[ée]cole de (surf|voile)/ },
  { id: "trajet", nom: "Trajet", slug: "trajet-modele", pour: "Chauffeur VTC, taxi, navette",
    mots: /\bvtc\b|taxi|chauffeur|navette|transport de (personnes|passagers)|transfert|a[ée]roport|course/ },
  { id: "large", nom: "Large", slug: "large-modele", pour: "Location de bateaux, sorties en mer, yachts",
    mots: /bateaux?|voiliers?|yachts?|catamarans?|semi-rigide|vedette|jet.?ski|nautique|sorties? en mer|en mer\b|skipper|croisi[èe]re|plaisance|navigation/ },
  { id: "parc", nom: "Parc", slug: "parc-modele", pour: "Agence de location de voitures et d'utilitaires",
    mots: /location de (voitures?|v[ée]hicules?|utilitaires?|camions?|vans?|minibus)|loueur|loue des (voitures|v[ée]hicules|utilitaires|camions)|voitures? de location|agence de location/ },
  { id: "berline", nom: "Berline", slug: "berline-modele", pour: "VTC premium, chauffeur privé, location de voitures haut de gamme",
    mots: /\bvtc\b|taxi|chauffeur priv|limousine|haut de gamme|luxe|premium|prestige|location (de voiture )?avec chauffeur|location de (voitures?|v[ée]hicules?) (de luxe|haut de gamme|premium|de prestige)|berline|van avec chauffeur|transport de (personnes|passagers)|navette/ },
  { id: "relais", nom: "Relais", slug: "relais-modele", pour: "Livraison, logistique, transport",
    mots: /livraison|livreur|colis|logistique|transport|d[ée]m[ée]nag|coursier|exp[ée]di|fret|entrep[ôo]t|stockage/ },
  { id: "altiere", nom: "Altière", slug: "altiere-modele", pour: "Groupe immobilier, hôtellerie, prestige",
    mots: /h[ôo]tel(?![a-zà-ÿ])|groupe|h[ôo]tellerie|promotion immobili|investissement|patrimoine|prestige|luxe|r[ée]sidences?|bureaux|immeubles?|fonci[èe]re|syndic/ },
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
    mots: /e-?mailing|newsletter|mailing|fid[ée]lisation|marketing direct/ },
  { id: "nocta", nom: "Nocta", slug: "nocta-2v0n", pour: "Appli, produit, lancement", genre: "lancement",
    mots: /\bappli|application|startup|produit|logiciel|lancement|plateforme|[ée]v[ée]nement|festival|conf[ée]rence|salon professionnel|pr[ée]commande|liste d.attente|jeu vid[ée]o|podcast|newsletter/ },
  // 4 déc. 2026 : modèles sans photo, d'après les maquettes de Jean (tout le visuel en CSS)
  { id: "envol", nom: "Envol", slug: "envol-modele", pour: "Appli mobile, outil pour créateurs de contenu", genre: "lancement",
    mots: /r[ée]seaux sociaux|\bposts?\b|cr[ée]ation de contenu|cr[ée]ateurs? de contenu|linkedin|instagram|programmation de posts|r[ée]daction (de posts|par l.ia)/ },
  { id: "clarte", nom: "Clarté", slug: "clarte-modele", pour: "Coach, thérapeute, accompagnement",
    mots: /coach(ing)? de vie|life coach|d[ée]veloppement personnel|th[ée]rapeute|psycholog|psychoth[ée]rap|hypno|accompagnement|bilan de comp[ée]tences|reconversion|coach(ing)? (pro|professionnel|mental)/ },
  { id: "calque", nom: "Calque", slug: "calque-modele", pour: "Agence créative, studio graphique",
    mots: /agence cr[ée]ative|studio (graphique|cr[ée]atif|de design)|graphiste|identit[ée] visuelle|branding|agence de communication|design graphique|agence de design/ },
  { id: "fresque", nom: "Fresque", slug: "fresque-modele", pour: "Designer, directeur artistique, freelance créatif", genre: "portfolio",
    mots: /designer|freelance|directeur artistique|directrice artistique|\bux\b|\bui\b|webdesign|product design|portfolio/ },
  { id: "plie", nom: "Plié", slug: "plie-modele", pour: "École de danse, studio, cours collectifs",
    mots: /danse|ballet|[ée]cole de danse|hip-?hop|claquettes|salsa|zumba|barre au sol|gala/ },
  { id: "sillon", nom: "Sillon", slug: "sillon-modele", pour: "Exploitation agricole, coopérative, agritech",
    mots: /agricult|exploitation agricole|coop[ée]rative|agritech|irrigation|c[ée]r[ée]ales|semences|capteurs? (agricoles|dans les champs)|tracteur|agronom|grandes cultures/ },
  { id: "carmin", nom: "Carmin", slug: "carmin-modele", pour: "Photographe éditorial, vidéaste, réalisateur", genre: "portfolio",
    mots: /photograph(e|ie) (de mode|[ée]ditorial|publicitaire|culinaire)|shooting mode|lookbook|campagnes? photo|book photo|r[ée]alisat(eur|rice)|clip|directeur photo/ },
  // 4 déc. 2026 (2e lot) : modèles sans photo, d'après les maquettes de Jean
  { id: "grue", nom: "Grue", slug: "grue-modele", pour: "Logiciel pour le BTP, suivi de chantier", genre: "lancement",
    mots: /chantiers?|conduc(teur|trice) de travaux|suivi de chantier|logiciel (pour le )?(btp|b[âa]timent)|journal de chantier|gros [œo]euvre|promoteur immobilier/ },
  { id: "foyer", nom: "Foyer", slug: "foyer-modele", pour: "Logiciel technique, hébergement, outil pour développeurs", genre: "lancement",
    mots: /h[ée]bergement|cloud|serveurs?|d[ée]veloppeurs?|\bapi\b|infrastructure|devops|base de donn[ée]es|cybers[ée]curit[ée]|outil technique/ },
  { id: "strate", nom: "Strate", slug: "strate-modele", pour: "Cabinet de conseil, études, recherche",
    mots: /cabinet de conseil|consult(ant|ing)|conseil en (strat[ée]gie|management|organisation)|[ée]tudes? de march[ée]|institut d.[ée]tudes|recherche|rapport annuel|livre blanc/ },
  { id: "volume", nom: "Volume", slug: "volume-modele", pour: "Architecte, constructeur de maisons",
    mots: /architecte|maisons? (bois|d.architecte|contemporaines?|passives?)|ossature bois|constructeur de maisons|agence d.architecture/ },
  { id: "agrume", nom: "Agrume", slug: "agrume-modele", pour: "Agence digitale, applis pour restaurants et commerces",
    mots: /agence (digitale|web|num[ée]rique)|applis? (pour|de) (restaurants?|commerces?|fid[ée]lit[ée])|carte de fid[ée]lit[ée]|click and collect|commande en ligne|foodtech/ },
  { id: "tremplin", nom: "Tremplin", slug: "tremplin-modele", pour: "Recrutement, offres d'emploi, cabinet RH",
    mots: /recrutement|recruteur|offres? d.emploi|job ?board|cabinet rh|ressources humaines|int[ée]rim|chasseur de t[êe]tes|candidats?|emploi/ },
  { id: "rayon", nom: "Rayon", slug: "rayon-modele", pour: "Courtier en crédit, conseil financier, assurance",
    mots: /courtier|courtage|cr[ée]dit immobilier|pr[êe]t immobilier|rachat de cr[ée]dit|assurance (emprunteur|de pr[êe]t)|conseil(ler)? (financier|en gestion de patrimoine)|cgp|mutuelle/ },
  { id: "dune", nom: "Dune", slug: "dune-modele", pour: "Agence de voyages sur mesure, expéditions",
    mots: /exp[ée]ditions?|voyages? (sur mesure|d.aventure|de luxe)|safari|d[ée]sert|raid|road ?trip|treks?|agence de voyages/ },
  { id: "parcours", nom: "Parcours", slug: "parcours-modele", pour: "Golf, club sportif, domaine de loisirs",
    mots: /golf|green|practice|country club|club house|club-house|domaine de loisirs|tennis club|padel/ },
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
  ["promesse", "Promesse", "Photographe de mariage, élopements", "instant", "portfolio"], ["serment", "Serment", "Site de mariage d’un couple : programme, lieu, réponse des invités", "instant"], ["ponton", "Ponton", "Location de bateaux, marina, escapades en mer", "large"],
  ["sillage", "Sillage", "Photographe de mariage", "instant", "portfolio"], ["ivoire", "Ivoire", "Photographe de mariage, couples", "instant", "portfolio"],
  ["grenat", "Grenat", "Cave à vins, caviste", "coteau"], ["cepage", "Cépage", "Caviste, bar à vins", "coteau"], ["prairie", "Prairie", "Ferme, producteur, vente directe", "coteau"], ["vendange", "Vendange", "Domaine viticole", "coteau"],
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
    mots: /psycholog|psychoth[ée]rap|psychiatr|th[ée]rapeut|th[ée]rapie|hypno|coach de vie|coach en d[ée]veloppement personnel|d[ée]veloppement personnel|sophrolog|[ée]coute|accompagnement [ée]motionnel|couple en th[ée]rapie/ },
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
  { id: "velin", nom: "Vélin", slug: "velin-modele", pour: "Logiciel de réservation pour salons et instituts", genre: "lancement", mots: /(logiciel|appli(cation)?|saas|outil|plateforme)[^.]{0,40}(salons?|instituts?|coiff|beaut|esth[ée]ti|ongl|barb)|r[ée]servation en ligne pour (mon |un |les )?(salon|institut)/ },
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
// 1er déc. 2026 : 50 modèles tirés du deuxième envoi de maquettes de Jean (sport, artisans, santé, droit, restauration,
// animaux, école, ménage, associations, mode, bijoux, tatouage, funéraire), écrits avec la fabrique. Placés en tête :
// à égalité de mots, le modèle du métier précis passe devant un modèle plus général.
MODELES_SITE.unshift(
  { id: "piston", nom: "Piston", slug: "piston-modele", pour: "Garage, mécanique automobile", mots: /garage|m[ée]cani|entretien auto|vidange|pneus?|freins?|contr[ôo]le technique|r[ée]paration auto/ },
  { id: "racine", nom: "Racine", slug: "racine-modele", pour: "Association, collectif local", mots: /association|asso\b|collectif|jardin partag|repair caf|comit[ée] des f[êe]tes|amicale|maison de quartier|b[ée]n[ée]vol/ },
  { id: "berceau", nom: "Berceau", slug: "berceau-modele", pour: "Crèche, micro-crèche", mots: /cr[èe]che|assistante? maternelle|petite enfance|garde d.enfants|nounou|halte-garderie/ },
  { id: "accord", nom: "Accord", slug: "accord-modele", pour: "Musicien, groupe, cours de musique", mots: /musicien|musique|groupe de (musique|rock|jazz)|chanteu|pianiste|guitariste|cours de (piano|chant|guitare|musique)|concerts?|orchestre|chorale/ },
  { id: "platine", nom: "Platine", slug: "platine-modele", pour: "DJ, animation de soirées", mots: /\bdj\b|disc-?jockey|animation (de soir[ée]es?|mariage)|animateur|soir[ée]es? (priv[ée]es?|d.entreprise)|sonorisation/ },
  { id: "ecoute", nom: "Écoute", slug: "ecoute-modele", pour: "Psychologue, psychothérapeute", mots: /psycholog|psychoth[ée]rap|psychanaly|th[ée]rapie de couple|th[ée]rapeute|neuropsy|conseill[eè]re? conjugal/ },
  { id: "ambre", nom: "Ambre", slug: "ambre-modele", pour: "Club de sport et bien-être haut de gamme", mots: /club (priv[ée]|de remise en forme|de bien-[êe]tre)|wellness|(sport|salle|gym)[^.]{0,25}(luxe|premium|haut de gamme)/ },
  { id: "fonte", nom: "Fonte", slug: "fonte-modele", pour: "Salle de sport, fitness, musculation", mots: /salle de (sport|musculation|fitness|boxe)|fitness|musculation|crossfit|\bgym\b|boxe/ },
  { id: "crampon", nom: "Crampon", slug: "crampon-modele", pour: "Académie de football, école de foot", mots: /acad[ée]mie de (foot|football)|[ée]cole de foot|centre de formation[^.]{0,20}foot/ },
  { id: "pelouse", nom: "Pelouse", slug: "pelouse-modele", pour: "Club de football amateur", mots: /club de (foot|football)|\bfoot(ball)?\b|soccer|futsal/ },
  { id: "filet", nom: "Filet", slug: "filet-modele", pour: "Club de tennis", mots: /tennis/ },
  { id: "revers", nom: "Revers", slug: "revers-modele", pour: "Club de padel", mots: /padel|squash/ },
  { id: "cuivre", nom: "Cuivre", slug: "cuivre-modele", pour: "Plombier, chauffagiste", mots: /plombi|chauffagiste|sanitaire|d[ée]bouchage|chauffe-eau|chaudi[èe]re/ },
  { id: "volt", nom: "Volt", slug: "volt-modele", pour: "Électricien", mots: /[ée]lectricien|[ée]lectricit[ée]|borne de recharge|domotique/ },
  { id: "virage", nom: "Virage", slug: "virage-modele", pour: "Auto-école", mots: /auto-?[ée]cole|permis de conduire|moto-?[ée]cole|code de la route/ },
  { id: "nacre", nom: "Nacre", slug: "nacre-modele", pour: "Cabinet dentaire", mots: /dentiste|dentaire|orthodont|implant/ },
  { id: "sourire", nom: "Sourire", slug: "sourire-modele", pour: "Centre dentaire", mots: /dentiste|dentaire|centre dentaire|chirurgien-dentiste/ },
  { id: "lumen", nom: "Lumen", slug: "lumen-modele", pour: "Centre médical, imagerie, clinique", mots: /m[ée]decin|m[ée]dical|clinique|centre de sant[ée]|imagerie|radiolog|\birm\b|kin[ée]|ost[ée]opath|infirmi|sage-femme|orthophon|podolog|psychomot/ },
  { id: "balance", nom: "Balance", slug: "balance-modele", pour: "Cabinet d'avocats", mots: /avocat|juridique|cabinet d'avocats|notaire|huissier|commissaire de justice/ },
  { id: "toge", nom: "Toge", slug: "toge-modele", pour: "Avocat, cabinet juridique", mots: /avocat|p[ée]naliste|juriste/ },
  { id: "droit", nom: "Droit", slug: "droit-modele", pour: "Cabinet d'avocats, conseil juridique", mots: /avocat|cabinet (juridique|d'avocats)|conseil juridique/ },
  { id: "levier", nom: "Levier", slug: "levier-modele", pour: "Consultant, conseil en stratégie", mots: /consultant|conseil en (strat|management|organisation)|cabinet de conseil|coach (business|d'entreprise)/ },
  { id: "bilan", nom: "Bilan", slug: "bilan-modele", pour: "Expert-comptable, conseil financier", mots: /comptab|expert-comptable|fiscal|gestion de patrimoine|conseiller financier|courtier/ },
  { id: "braise", nom: "Braise", slug: "braise-modele", pour: "Pizzeria, feu de bois", mots: /pizz/ },
  { id: "wok", nom: "Wok", slug: "wok-modele", pour: "Restaurant asiatique", mots: /asiati|japonais|sushi|ramen|chinois|tha[iï]|vietnam|nouilles|\bwok\b|cor[ée]en|indien|libanais/ },
  { id: "smash", nom: "Smash", slug: "smash-modele", pour: "Burger, fast-food", mots: /burger|fast-?food/ },
  { id: "croc", nom: "Croc", slug: "croc-modele", pour: "Street food, snack, livraison rapide", mots: /street ?food|snack|tacos|kebab|\bwraps?\b|poulet frit/ },
  { id: "damier", nom: "Damier", slug: "damier-modele", pour: "Plats livrés, livraison de repas", mots: /livraison de (repas|plats)|dark kitchen|plats? (cuisin[ée]s|livr[ée]s)|repas livr[ée]s/ },
  { id: "gamelle", nom: "Gamelle", slug: "gamelle-modele", pour: "Alimentation pour animaux, boutique en ligne", mots: /croquettes|alimentation (pour )?(chiens?|chats?|animaux)|nourriture pour (chiens?|chats?)|animalerie|pet ?food/ },
  { id: "museau", nom: "Museau", slug: "museau-modele", pour: "Vétérinaire, clinique vétérinaire", mots: /toilett|v[ée]t[ée]rinaire|clinique v[ée]t/ },
  { id: "toison", nom: "Toison", slug: "toison-modele", pour: "Toiletteur, toilettage canin", mots: /v[ée]t[ée]rinaire|toilett|[ée]ducateur canin|pension (canine|pour chiens|pour chats)|garde de chiens|pet ?sitt|chenil/ },
  { id: "vernis", nom: "Vernis", slug: "vernis-modele", pour: "Onglerie, prothésiste ongulaire", mots: /ongl|manucure|\bnails?\b|vernis|extensions de cils|cils/ },
  { id: "preau", nom: "Préau", slug: "preau-modele", pour: "École, établissement scolaire", mots: /(?<!(auto|moto)-?)[ée]cole(?! (de |d.|en ligne))|[ée]cole (primaire|maternelle|priv[ée]e|élémentaire)|coll[èe]ge|lyc[ée]e|cr[èe]che|[ée]tablissement scolaire/ },
  { id: "cartable", nom: "Cartable", slug: "cartable-modele", pour: "École en ligne, soutien scolaire", mots: /soutien scolaire|cours particuliers|[ée]cole en ligne|aide aux devoirs|cours en ligne|tutorat|professeur particulier|prof particulier/ },
  { id: "plumeau", nom: "Plumeau", slug: "plumeau-modele", pour: "Ménage à domicile, aide ménagère", mots: /(?<!d[ée])m[ée]nage(?!ment)|aide m[ée]nag|repassage|aide [àa] domicile|services? [àa] la personne/ },
  { id: "brillant", nom: "Brillant", slug: "brillant-modele", pour: "Nettoyage professionnel, bureaux", mots: /nettoyage|propret[ée]|entretien de (bureaux|locaux)|lavage de vitres/ },
  { id: "carton", nom: "Carton", slug: "carton-modele", pour: "Déménagement, déménageur", mots: /d[ée]m[ée]nag|garde-meubles/ },
  { id: "entraide", nom: "Entraide", slug: "entraide-modele", pour: "Association, ONG, collecte de dons", mots: /association|\bong\b|fondation|humanitaire|caritati|b[ée]n[ée]vol|collecte de dons|solidarit/ },
  { id: "fret", nom: "Fret", slug: "fret-modele", pour: "Transport, logistique", mots: /transporteur|transport (routier|de marchandises)|logistique|transitaire|\bfret\b|livraison de (colis|marchandises)/ },
  { id: "altitude", nom: "Altitude", slug: "altitude-modele", pour: "Inspection par drone, services techniques", mots: /drone|inspection|thermograph|[ée]olien|photovolta|industri|ing[ée]nierie|topograph|g[ée]om[èe]tre/ },
  { id: "estrade", nom: "Estrade", slug: "estrade-modele", pour: "Conférences, événements, webinaires", mots: /\bdj\b|concerts?|musicien|conf[ée]rences?|s[ée]minaire|webinaire|[ée]v[ée]nementiel|salon professionnel|festival/ },
  { id: "mousse", nom: "Mousse", slug: "mousse-modele", pour: "Agence créative, identité de marque", mots: /agence (cr[ée]ative|de communication|de branding|de design)|identit[ée] (visuelle|de marque)|branding/ },
  { id: "pointe", nom: "Pointe", slug: "pointe-modele", pour: "École de danse", mots: /danse|ballet|hip-hop/ },
  { id: "profil", nom: "Profil", slug: "profil-modele", pour: "Portfolio personnel, CV en ligne", mots: /portfolio|cv en ligne|freelance|designer (ux|ui|produit)|site perso|mon parcours/, genre: "portfolio" },
  { id: "badge", nom: "Badge", slug: "badge-modele", pour: "Portfolio de designer", mots: /designer|graphiste|directeur artistique|webdesigner|illustrat/, genre: "portfolio" },
  { id: "objectif", nom: "Objectif", slug: "objectif-modele", pour: "Portfolio de photographe", mots: /photographe|vid[ée]aste|portfolio photo/, genre: "portfolio" },
  { id: "dandy", nom: "Dandy", slug: "dandy-modele", pour: "Boutique de vêtements homme", mots: /v[êe]tements? (homme|pour homme)|pr[êe]t-[àa]-porter|mode homme|boutique de v[êe]tements|chemises|costumes?/ },
  { id: "cuir", nom: "Cuir", slug: "cuir-modele", pour: "Maroquinerie, vestes en cuir", mots: /maroquinerie|\bcuir\b|sacs? [àa] main|ceintures/ },
  { id: "capuche", nom: "Capuche", slug: "capuche-modele", pour: "Streetwear, marque de vêtements", mots: /streetwear|sweats?|hoodies?|t-shirts?|marque de v[êe]tements/ },
  { id: "perle", nom: "Perle", slug: "perle-modele", pour: "Bijouterie, créatrice de bijoux", mots: /bijou|joaill|cr[ée]atrice de bijoux/ },
  { id: "ecume", nom: "Écume", slug: "ecume-modele", pour: "Bijoux fins, joaillerie", mots: /bijou|joaill|bagues? de fian[çc]ailles|alliances/ },
  { id: "encre", nom: "Encre", slug: "encre-modele", pour: "Tatoueur, salon de tatouage", mots: /tatou|tattoo/ },
  { id: "aiguille", nom: "Aiguille", slug: "aiguille-modele", pour: "Studio de tatouage et piercing", mots: /tatou|tattoo|piercing|perceur/ },
  { id: "recueil", nom: "Recueil", slug: "recueil-modele", pour: "Pompes funèbres", mots: /pompes fun[èe]bres|fun[ée]raire|obs[èe]ques|fun[ée]rarium|cr[ée]mation/ },
  { id: "granit", nom: "Granit", slug: "granit-modele", pour: "Marbrerie funéraire, monuments", mots: /pompes fun[èe]bres|obs[èe]ques|marbrerie|monuments? fun|pierre tombale|tombe|gravure sur pierre/ },
);

export const HORS_MODELES = /\brugby|basket|hand ?ball|volley|hockey|badminton|golf|cyclis|[ée]quitation|centre [ée]questre|karting|tir à l'arc|p[ée]tanque|athl[ée]tisme|escalade|ski\b/;
/** Le modèle montre vraiment ce métier : ses mots sont dans la demande (en français), et la demande n'est pas une activité qu'aucun modèle ne montre. */
export function modeleConvient(m: ModeleSite | null | undefined, texte: string) {
  const t = String(texte ?? "").toLowerCase();
  return !!m && !HORS_MODELES.test(t) && m.mots.test(t);
}

/** Les modèles les plus proches de la demande, du plus proche au moins proche (3 par défaut, jamais deux fois le même). */
const BASE_VARIANTE = new Map<string, string>([...VARIANTES, ...VARIANTES_2].map((v) => [v[0], v[3]]));
const AVEC_BLOCS = new Set<string>(IDS_BLOCS as string[]);
export function modelesSitePour(texte: string, genre = "vitrine", n = 3): ModeleSite[] {
  const t = String(texte ?? "").toLowerCase();
  // Une demande de logiciel (« un logiciel de réservation pour mon institut ») passe avant les sites vitrines du même métier
  const logiciel = /\b(logiciel|saas|plateforme|appli(cation)?|outil)\b/.test(t);
  // Précision (3 déc. 2026, test de Jean : le fond flouté montrait un autre métier) : les mots du libellé du modèle
  // (« Restaurant de salades et bols ») départagent les modèles qui partagent les mêmes mots-clés ; une variante ne passe
  // devant son modèle principal que si la demande cite ce qui la distingue (« salades », « bols »)
  const VAGUES = new Set(["salon", "cabin", "agenc", "bouti", "entre", "ateli", "studi", "servi", "centr", "group", "maiso", "conse"]);
  const radicaux = (x: string) => (x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z]{5,}/g) ?? []).map((w) => w.slice(0, 5)).filter((r) => !VAGUES.has(r));
  const tn = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const precis = (m: ModeleSite, sauf: string[] = []) => radicaux(m.pour).filter((r) => !sauf.includes(r) && new RegExp(`\\b${r}`).test(tn)).length;
  const propre = (m: ModeleSite) => { const b = BASE_VARIANTE.get(m.id); return b ? precis(m, radicaux(MODELES_SITE.find((x) => x.id === b)?.pour ?? "")) : 1; };
  const nMots = (m: ModeleSite) => (t.match(new RegExp(m.mots.source, "g")) ?? []).length;
  const score = (m: ModeleSite) => (nMots(m) ? nMots(m) * 10 + precis(m) * 3 : 0) + (m.genre === genre ? 4 : 0) + (logiciel && m.genre === "lancement" ? 6 : 0);
  // Les premiers modèles écrits par l'IA (avant les maquettes de Jean) passent après les autres à score égal (1er déc. 2026 :
  // « Atelier Mèche » sortait avant « Soie » pour un salon de coiffure, et le site du membre en avait l'allure générique)
  const ANCIENS = new Set(["atelier-meche", "hotel-des-quais", "nocta"]);
  // Les modèles faits de blocs (tirés des maquettes de Jean, 1er déc. 2026) passent devant tous les autres dès qu'ils
  // correspondent à la demande : eux seuls donnent les pages multiples, les blocs signature, le plan d'accès…
  // … mais seulement à score égal : un fleuriste ne prend jamais un modèle de studio photo parce qu'il est fait de blocs
  const meilleur = Math.max(0, ...MODELES_SITE.map(score));
  const blocs = (m: ModeleSite) => AVEC_BLOCS.has(m.id) && score(m) > 4 && score(m) >= meilleur && propre(m) > 0 ? 1 : 0;
  const tries = MODELES_SITE.map((m, i) => ({ m, s: score(m), b: blocs(m), i: i + (ANCIENS.has(m.id) ? 1000 : 0) + (BASE_VARIANTE.has(m.id) && !propre(m) ? 500 : 0) })).sort((a, b) => b.b - a.b || b.s - a.s || a.i - b.i).map((x) => x.m);
  // Rien de reconnu : un portfolio va au studio, un lancement à Nocta, une vitrine à l'artisan (le plus polyvalent)
  if (!tries.length || score(tries[0]) <= 4) {
    const defaut = genre === "portfolio" ? "instant" : genre === "lancement" ? "nocta" : genre === "blog" ? "gazette" : "batisse";
    const d = MODELES_SITE.find((m) => m.id === defaut)!;
    return [d, ...tries.filter((m) => m.id !== defaut)].slice(0, n);
  }
  return tries.slice(0, n);
}

export const modeleSiteParId = (id?: string | null) => MODELES_SITE.find((m) => m.id === id) ?? null;
