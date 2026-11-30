// Modèles faits main, troisième série (30 nov. 2026, liste de Jean) : estimateur de prix, annuaire, stock, adhérents…
// Même principe que modeles.ts et modeles-plus.ts : écrans écrits et testés à l'avance (dossier modeles/<modele>/),
// l'IA (modèle rapide) n'adapte que le vocabulaire et les exemples. Style d'après les intérieurs d'applis envoyés par Jean.
// deno-lint-ignore-file no-explicit-any
import { MODELES_CODE } from "./modeles-code.ts";

const NOMS = ["Claire Martin", "Thomas Bernard", "Sophie Dubois", "Lucas Moreau", "Camille Laurent", "Julien Simon", "Emma Michel", "Hugo Lefebvre", "Léa Garcia", "Nathan Roux", "Chloé David", "Louis Bertrand", "Manon Fournier", "Arthur Girard", "Inès Bonnet", "Paul Dupont", "Jade Lambert", "Raphaël Fontaine", "Zoé Rousseau", "Gabriel Vincent"];
const PRENOMS = ["Claire", "Thomas", "Sophie", "Lucas", "Camille", "Julien", "Emma", "Hugo", "Léa", "Nathan", "Chloé", "Louis", "Manon", "Arthur", "Inès", "Paul", "Jade", "Raphaël", "Zoé", "Gabriel", "Margaux", "Samuel", "Alice", "Victor", "Lina", "Adam", "Rose", "Malo", "Anna", "Tom"];
const FAMILLES = ["Martin", "Bernard", "Dubois", "Moreau", "Laurent", "Simon", "Michel", "Lefebvre", "Garcia", "Roux", "David", "Bertrand", "Fournier", "Girard", "Bonnet", "Dupont", "Lambert", "Fontaine", "Rousseau", "Vincent", "Petit", "Henry", "Mercier", "Blanc", "Guerin", "Faure", "Andre", "Chevalier", "Robin", "Masson"];
/** Un nom différent pour chaque numéro (30 × 30 combinaisons). */
const nomNo = (i: number) => PRENOMS[i % PRENOMS.length] + " " + FAMILLES[(i * 7 + Math.floor(i / PRENOMS.length)) % FAMILLES.length];
const court = (x: unknown, n: number) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const liste = (x: unknown) => (Array.isArray(x) ? x : []);
const mel = (n: string) => n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]+/g, ".") + "@exemple.fr";
const jour = (d: number) => { const x = new Date(); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };
const instant = (d: number, h = 10) => jour(d) + "T" + String(h).padStart(2, "0") + ":" + String((((d * 17 + h * 7) % 60) + 60) % 60).padStart(2, "0") + ":00Z";
const hasardDe = (g: number) => () => { g = (g * 9301 + 49297) % 233280; return g / 233280; };
const nombre = (x: unknown, d: number) => { const n = Number(x); return isFinite(n) ? n : d; };
const avecCode = (modele: string, V: any, ecrans: any[]) => { const code = MODELES_CODE[modele] ?? {}, tete = `const V = ${JSON.stringify(V)};\n`; return ecrans.map((e) => code[e.id] ? ({ ...e, code: tete + code[e.id], ok: true, modele }) : e); };

// ---------------------------------------------------------------- Estimateur de prix (grille de tarifs, simulateur public, demandes)
export const PERSO_ESTIMATION = (p: any) => `Un estimateur de prix en ligne (le client choisit et voit son prix tout de suite) va être livré pour ce métier : « ${p.nom} » — ${p.pitch}. Pour : ${p.cible}.
Rendez un objet JSON :
- vocab : { presta: le nom d'une offre au singulier dans ce métier (« Prestation », « Formule », « Soin », « Service »…), prestas: au pluriel, client: au singulier (« Client », « Cliente »…), clients: au pluriel }
- tarifs : 6 offres réalistes de ce métier en France, réparties en 2 ou 3 catégories : { nom (40 caractères max), categorie (2 mots), prix (euros TTC, nombre), unite (« forfait », « m² », « heure », « jour », « personne », « unité » ou « km » : la façon dont ce métier calcule vraiment ce prix), description (une phrase) }
- options : 4 options qui changent le prix : { nom (30 caractères max), type (« fixe » pour un montant en euros, « pourcent » pour un pourcentage du prix), valeur (nombre ; négatif pour une remise), description (une phrase) }
Tout en français, sans nom de marque réelle. Majuscule au début de chaque mot de vocab.`;

export function specEstimation(perso: any) {
  const v = perso?.vocab ?? {};
  const V: any = { presta: court(v.presta, 24) || "Prestation", prestas: court(v.prestas, 24) || "Prestations", client: court(v.client, 24) || "Client", clients: court(v.clients, 24) || "Clients", demandes: "Demandes" };
  const ecrans = avecCode("estimation", V, [
    { id: "tableau_bord", titre: "Tableau de bord", icone: "graphique", but: "Les demandes reçues, ce qui est en cours, ce qui est gagné, et qui rappeler." },
    { id: "simulateur", titre: "Estimer", icone: "tag", but: "Le calcul du prix en direct, pour répondre à un client au téléphone." },
    { id: "demandes", titre: "Demandes", icone: "message", but: "Chaque estimation faite par un client, avec le prix calculé, à suivre jusqu'à la vente." },
    { id: "tarifs", titre: "Mes tarifs", icone: "reglages", but: "Les prix de base et les options que le simulateur utilise." },
    { id: "pub_estimer", titre: "Simulateur", icone: "carte", but: "La page publique où le client choisit, voit son prix tout de suite et l'envoie.", public: true, lecture: ["tarifs", "options"], ecriture: "demandes" },
  ]);
  const collections = [
    { nom: "tarifs", label: V.prestas, champs: [{ nom: "nom", type: "texte" }, { nom: "categorie", type: "texte" }, { nom: "prix", type: "nombre" }, { nom: "unite", type: "texte" }, { nom: "description", type: "texte" }, { nom: "actif", type: "booleen" }] },
    { nom: "options", label: "Options", champs: [{ nom: "nom", type: "texte" }, { nom: "type", type: "choix", valeurs: ["fixe", "pourcent"] }, { nom: "valeur", type: "nombre" }, { nom: "description", type: "texte" }, { nom: "actif", type: "booleen" }] },
    { nom: "demandes", label: "Demandes", champs: [{ nom: "client_nom", type: "texte" }, { nom: "client_email", type: "email" }, { nom: "telephone", type: "texte" }, { nom: "tarif_id", type: "texte" }, { nom: "tarif_nom", type: "texte" }, { nom: "quantite", type: "nombre" }, { nom: "options", type: "json" }, { nom: "total", type: "nombre" }, { nom: "statut", type: "choix", valeurs: ["nouvelle", "contactee", "gagnee", "perdue"] }, { nom: "source", type: "texte" }, { nom: "message", type: "texte" }, { nom: "date", type: "date" }] },
  ];
  const UNITES = ["forfait", "m²", "heure", "jour", "personne", "unité", "km"];
  const T0 = liste(perso?.tarifs).length >= 3 ? liste(perso.tarifs) : [
    { nom: "Forfait découverte", categorie: "Formules", prix: 49, unite: "forfait", description: "L'essentiel pour commencer, sans surprise." },
    { nom: "Forfait complet", categorie: "Formules", prix: 129, unite: "forfait", description: "Tout compris, avec le suivi." },
    { nom: "Forfait premium", categorie: "Formules", prix: 249, unite: "forfait", description: "Le plus complet, avec priorité." },
    { nom: "Intervention à l'heure", categorie: "Sur mesure", prix: 45, unite: "heure", description: "Facturée au temps passé." },
    { nom: "Journée complète", categorie: "Sur mesure", prix: 320, unite: "jour", description: "Une journée entière consacrée à votre projet." },
    { nom: "Au mètre carré", categorie: "Sur mesure", prix: 18, unite: "m²", description: "Prix selon la surface." },
  ];
  const tarifs = T0.slice(0, 9).map((t: any, i: number) => ({ ref: "t" + (i + 1), nom: court(t?.nom, 60) || "Offre " + (i + 1), categorie: court(t?.categorie, 30), prix: Math.max(1, Math.round(nombre(t?.prix, 50))), unite: UNITES.includes(t?.unite) ? t.unite : "forfait", description: court(t?.description, 200), actif: true }));
  const O0 = liste(perso?.options).length ? liste(perso.options) : [
    { nom: "Urgence (sous 48 h)", type: "pourcent", valeur: 20, description: "Passage en priorité." },
    { nom: "Déplacement", type: "fixe", valeur: 30, description: "Intervention chez vous." },
    { nom: "Produits fournis", type: "fixe", valeur: 25, description: "Nous apportons tout le nécessaire." },
    { nom: "Remise fidélité", type: "pourcent", valeur: -10, description: "Pour nos clients réguliers." },
  ];
  const options = O0.slice(0, 6).map((o: any, i: number) => ({ ref: "o" + (i + 1), nom: court(o?.nom, 40) || "Option " + (i + 1), type: o?.type === "pourcent" ? "pourcent" : "fixe", valeur: Math.round(nombre(o?.valeur, 10)), description: court(o?.description, 160), actif: true }));
  const h = hasardDe(53);
  const qte = (t: any) => t.unite === "m²" ? 20 + Math.round(h() * 60) : t.unite === "heure" ? 1 + Math.round(h() * 5) : t.unite === "jour" ? 1 + Math.round(h() * 3) : t.unite === "km" ? 10 + Math.round(h() * 40) : t.unite === "personne" || t.unite === "unité" ? 1 + Math.round(h() * 8) : 1;
  const demandes: any[] = [];
  for (let i = 0; i < 34; i++) {
    const t = tarifs[Math.floor(Math.pow(h(), 1.4) * tarifs.length)], q = qte(t), opts = options.filter(() => h() < 0.3);
    const base = t.prix * q + opts.filter((o) => o.type === "fixe").reduce((a, o) => a + o.valeur, 0), total = Math.round(base * (1 + opts.filter((o) => o.type === "pourcent").reduce((a, o) => a + o.valeur, 0) / 100));
    const age = Math.round(Math.pow(h(), 0.9) * 56), nom = NOMS[(i * 7) % NOMS.length];
    const statut = age <= 7 ? (h() < 0.7 ? "nouvelle" : "contactee") : age <= 12 ? (h() < 0.5 ? "contactee" : h() < 0.7 ? "gagnee" : "nouvelle") : (h() < 0.55 ? "gagnee" : h() < 0.8 ? "perdue" : "contactee");
    demandes.push({ client_nom: nom, client_email: mel(nom), telephone: "06 " + String(10 + i).padStart(2, "0") + " 42 18 " + String(30 + i).slice(-2), tarif_id: t.ref, tarif_nom: t.nom, quantite: q, options: opts.map((o) => o.nom), total, statut, source: h() < 0.8 ? "Page publique" : "Simulateur", message: "", date: jour(-age), cree_le: instant(-age, 9 + (i % 9)) });
  }
  // Les quatre demandes les plus récentes restent à rappeler : le tableau de bord montre tout de suite qui appeler
  demandes.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).forEach((d) => { d.statut = "nouvelle"; });
  return { vocab: V, ecrans, collections, demo: { tarifs, options, demandes }, demo_ancre: jour(0), agenda: null, famille: "gestion", disposition: "barre" };
}

export const FAIT_TROIS: Record<string, string> = {
  interventions: "Cette version fait exactement ceci, et rien d'autre : un planning de la semaine par technicien (couleur de chacun, demandes à placer, création d'une intervention dans une case) ; chaque intervention suivie par étapes à faire glisser (à planifier, planifiée, en cours, terminée, facturée) avec client, adresse, objet, date et heure ; un rapport d'intervention (travaux réalisés, pièces, temps passé, montant, nom du client qui signe) envoyé par e-mail au client ; l'équipe et sa charge ; une page publique où un client demande une intervention (avec e-mail de confirmation) ; un tableau de bord (la journée, à planifier, terminées, à facturer). Pas de géolocalisation ni d'itinéraire, pas de signature dessinée à l'écran, pas de photos, pas de facture PDF.",
  fidelite: "Cette version fait exactement ceci, et rien d'autre : une carte de fidélité à points pour chaque client (points, visites, montant dépensé, dernière visite, niveau) ; un écran de caisse où l'on retrouve le client par son nom, son e-mail ou son téléphone, tape le montant de l'achat (les points s'ajoutent selon la règle du programme) et offre une récompense ; des récompenses à débloquer avec les points ; une page publique où le client crée sa carte (points de bienvenue, e-mail de confirmation) ; un tableau de bord (inscrits, passages, meilleurs clients) et l'envoi d'un e-mail aux clients qui ne sont pas revenus depuis 60 jours. Pas de carte dans le portefeuille du téléphone, pas de QR code, pas de lien avec une caisse enregistreuse.",
  adherents: "Cette version fait exactement ceci, et rien d'autre : la liste des membres avec leur formule, leur date de début et de fin et leur statut calculé (à jour, à renouveler sous 30 jours, expirée, à valider) ; des formules d'adhésion (prix, durée en mois) ; une page publique d'inscription où l'on choisit sa formule (l'inscription arrive à valider, avec un e-mail de confirmation) ; les relances par e-mail des adhésions qui se terminent ou sont expirées, le renouvellement en un clic ; l'historique des cotisations encaissées ; un tableau de bord (membres actifs, à renouveler, expirés, encaissé par mois, répartition par formule). Pas de paiement en ligne, pas de planning de cours ni de contrôle d'accès, pas de carte de membre.",
  stock: "Cette version fait exactement ceci, et rien d'autre : la liste des articles en stock (référence, catégorie, quantité, unité, seuil d'alerte, emplacement, prix d'achat et de vente, fournisseur) avec + et − pour noter une entrée ou une sortie en un clic ; le journal des mouvements (entrées, sorties, ajustements d'inventaire, motif, stock après) ; les alertes de rupture et de stock bas ; la liste « à commander » rangée par fournisseur, avec les quantités proposées et la commande envoyée par e-mail au fournisseur ; les fournisseurs ; un tableau de bord (valeur du stock, ruptures, sorties par semaine, valeur par catégorie). Pas de lecture de codes-barres, pas de multi-entrepôts, pas de synchronisation avec une boutique en ligne ni de comptabilité.",
  estimation: "Cette version fait exactement ceci, et rien d'autre : une grille de tarifs (prix de base au forfait, au m², à l'heure, à la journée, par personne, à l'unité ou au km, rangés par catégorie, visibles ou masqués) et des options qui changent le prix (montant fixe ou pourcentage, remises comprises) ; une page publique où le client choisit son offre, sa quantité et ses options, voit le prix se calculer en direct et l'envoie avec ses coordonnées (il reçoit son estimation par e-mail) ; les demandes reçues avec le prix calculé, suivies par statut (nouvelle, contactée, gagnée, perdue) et l'envoi de l'estimation par e-mail ; un simulateur interne pour estimer au téléphone ; un tableau de bord (demandes du mois, montant en cours, gagné, offres les plus demandées, qui rappeler). Pas de paiement en ligne, pas de devis PDF numéroté ni de facture, pas de prise de rendez-vous.",
};

// ---------------------------------------------------------------- Stock et inventaire (articles, mouvements, commandes fournisseurs)
export const PERSO_STOCK = (p: any) => `Un logiciel de gestion de stock va être livré pour ce métier : « ${p.nom} » — ${p.pitch}. Pour : ${p.cible}.
Rendez un objet JSON :
- vocab : { article: le nom d'un élément stocké au singulier (« Article », « Produit », « Pièce », « Matériel »…), articles: au pluriel }
- articles : 12 éléments réellement stockés par ce métier, en 3 ou 4 catégories : { nom (40 caractères max), reference (code court), categorie (2 mots), unite (« pièce », « boîte », « kg », « litre », « mètre », « carton »…), prix_achat (euros HT, nombre), prix_vente (euros, nombre ou 0 si non revendu), seuil (quantité d'alerte, nombre), fournisseur (un des noms ci-dessous) }
- fournisseurs : 3 fournisseurs fictifs crédibles : { nom (sans marque réelle), contact (prénom et nom) }
Tout en français. Majuscule au début de chaque mot de vocab.`;

export function specStock(perso: any) {
  const v = perso?.vocab ?? {};
  const V: any = { article: court(v.article, 24) || "Article", articles: court(v.articles, 24) || "Articles" };
  const ecrans = avecCode("stock", V, [
    { id: "tableau_bord", titre: "Tableau de bord", icone: "graphique", but: "La valeur du stock, les ruptures, ce qui passe sous le seuil et les derniers mouvements." },
    { id: "articles", titre: V.articles.slice(0, 24), icone: "boite", but: "Tout ce qui est en stock, avec + et − pour noter une entrée ou une sortie en un clic." },
    { id: "mouvements", titre: "Mouvements", icone: "liste", but: "Le journal des entrées, sorties et ajustements d'inventaire." },
    { id: "a_commander", titre: "À commander", icone: "panier", but: "Ce qui passe sous le seuil, rangé par fournisseur, avec la commande envoyée par e-mail." },
  ]);
  const collections = [
    { nom: "articles", label: V.articles, champs: [{ nom: "nom", type: "texte" }, { nom: "reference", type: "texte" }, { nom: "categorie", type: "texte" }, { nom: "quantite", type: "nombre" }, { nom: "seuil", type: "nombre" }, { nom: "unite", type: "texte" }, { nom: "prix_achat", type: "nombre" }, { nom: "prix_vente", type: "nombre" }, { nom: "emplacement", type: "texte" }, { nom: "fournisseur", type: "texte" }] },
    { nom: "mouvements", label: "Mouvements", champs: [{ nom: "article_id", type: "texte" }, { nom: "article_nom", type: "texte" }, { nom: "type", type: "choix", valeurs: ["entree", "sortie", "ajustement"] }, { nom: "quantite", type: "nombre" }, { nom: "stock_apres", type: "nombre" }, { nom: "motif", type: "texte" }, { nom: "date", type: "date" }] },
    { nom: "fournisseurs", label: "Fournisseurs", champs: [{ nom: "nom", type: "texte" }, { nom: "contact", type: "texte" }, { nom: "email", type: "email" }, { nom: "telephone", type: "texte" }, { nom: "delai_jours", type: "nombre" }] },
  ];
  const F0 = liste(perso?.fournisseurs).length ? liste(perso.fournisseurs) : [{ nom: "Comptoir Durand", contact: "Marc Durand" }, { nom: "Distribution Vasseur", contact: "Anne Vasseur" }, { nom: "Atelier Morel", contact: "Paul Morel" }];
  const fournisseurs = F0.slice(0, 4).map((f: any, i: number) => { const nom = court(f?.nom, 50) || "Fournisseur " + (i + 1), c = court(f?.contact, 40) || NOMS[i]; return { nom, contact: c, email: mel(c), telephone: "01 4" + i + " 22 18 0" + i, delai_jours: 2 + i * 2 }; });
  const A0 = liste(perso?.articles).length >= 6 ? liste(perso.articles) : [
    ["Gants de protection", "GAN-01", "Protection", "boîte", 6.5, 12, 10], ["Masques jetables", "MAS-02", "Protection", "boîte", 4.2, 8, 15], ["Ruban adhésif", "RUB-03", "Fournitures", "pièce", 1.9, 3.5, 20], ["Cartons d'expédition", "CAR-04", "Emballage", "carton", 12, 0, 8], ["Étiquettes", "ETI-05", "Fournitures", "boîte", 9, 0, 5], ["Papier bulle", "PAP-06", "Emballage", "mètre", 0.8, 0, 50],
    ["Vis inox 4 mm", "VIS-07", "Quincaillerie", "boîte", 7.5, 14, 12], ["Chevilles", "CHE-08", "Quincaillerie", "boîte", 5.2, 9.9, 12], ["Colle forte", "COL-09", "Fournitures", "pièce", 3.4, 6.9, 10], ["Lingettes", "LIN-10", "Entretien", "boîte", 2.8, 5, 10], ["Spray nettoyant", "SPR-11", "Entretien", "litre", 3.1, 6.5, 8], ["Sacs poubelle", "SAC-12", "Entretien", "carton", 14, 0, 4],
  ].map(([nom, reference, categorie, unite, prix_achat, prix_vente, seuil]) => ({ nom, reference, categorie, unite, prix_achat, prix_vente, seuil }));
  const h = hasardDe(71);
  const articles = A0.slice(0, 16).map((a: any, i: number) => { const seuil = Math.max(1, Math.round(nombre(a?.seuil, 10))); const q = i === 2 ? 0 : i % 5 === 1 ? Math.max(1, Math.round(seuil * 0.6)) : Math.round(seuil * (1.4 + h() * 3)); return { ref: "a" + (i + 1), nom: court(a?.nom, 60) || "Article " + (i + 1), reference: court(a?.reference, 20), categorie: court(a?.categorie, 30), quantite: q, seuil, unite: court(a?.unite, 12) || "pièce", prix_achat: Math.max(0, nombre(a?.prix_achat, 5)), prix_vente: Math.max(0, nombre(a?.prix_vente, 0)), emplacement: "Rayon " + "ABCD"[i % 4] + (1 + (i % 3)), fournisseur: fournisseurs.some((f: any) => f.nom === a?.fournisseur) ? a.fournisseur : fournisseurs[i % fournisseurs.length].nom }; });
  const MOTIFS_S = ["Vente comptoir", "Chantier", "Commande client", "Utilisation atelier"], MOTIFS_E = ["Livraison fournisseur", "Réassort", "Retour client"];
  const mouvements: any[] = [];
  for (let i = 0; i < 60; i++) {
    const a = articles[Math.floor(h() * articles.length)], age = Math.round(Math.pow(h(), 0.8) * 56), entree = h() < 0.28;
    const n = entree ? Math.max(2, Math.round(a.seuil * (1 + h()))) : Math.max(1, Math.round(h() * Math.max(2, a.seuil / 2)));
    mouvements.push({ article_id: a.ref, article_nom: a.nom, type: entree ? "entree" : "sortie", quantite: entree ? n : -n, stock_apres: a.quantite, motif: entree ? MOTIFS_E[i % 3] : MOTIFS_S[i % 4], date: jour(-age), cree_le: instant(-age, 8 + (i % 10)) });
  }
  mouvements.push({ article_id: articles[0].ref, article_nom: articles[0].nom, type: "ajustement", quantite: -2, stock_apres: articles[0].quantite, motif: "Inventaire", date: jour(-20), cree_le: instant(-20, 17) });
  return { vocab: V, ecrans, collections, demo: { articles, mouvements, fournisseurs }, demo_ancre: jour(0), agenda: null, famille: "gestion", disposition: "barre" };
}

// ---------------------------------------------------------------- Adhérents et abonnements (club, association, salle)
export const PERSO_ADHERENTS = (p: any) => `Un logiciel de gestion des adhérents va être livré pour : « ${p.nom} » — ${p.pitch}. Pour : ${p.cible}.
Rendez un objet JSON :
- vocab : { adherent: le nom d'un membre au singulier (« Adhérent », « Membre », « Licencié », « Abonné »…), adherents: au pluriel }
- formules : 3 formules d'adhésion réalistes en France pour cette structure : { nom (30 caractères max), prix (euros, nombre), duree_mois (1, 3, 6 ou 12), description (une phrase : ce qui est compris) }
Tout en français, sans nom de marque réelle. Majuscule au début de chaque mot de vocab.`;

export function specAdherents(perso: any) {
  const v = perso?.vocab ?? {};
  const V: any = { adherent: court(v.adherent, 24) || "Adhérent", adherents: court(v.adherents, 24) || "Adhérents" };
  const ecrans = avecCode("adherents", V, [
    { id: "tableau_bord", titre: "Tableau de bord", icone: "graphique", but: "Les membres actifs, les adhésions à renouveler, les cotisations encaissées et les inscriptions à valider." },
    { id: "adherents", titre: V.adherents.slice(0, 24), icone: "contacts", but: "Toutes les adhésions avec leur date de fin et leur statut." },
    { id: "cotisations", titre: "Cotisations", icone: "panier", but: "Les relances par e-mail, les renouvellements et l'historique des paiements." },
    { id: "formules", titre: "Formules", icone: "tag", but: "Les adhésions proposées, leur prix et leur durée." },
    { id: "pub_inscription", titre: "S'inscrire", icone: "carte", but: "La page publique où l'on choisit sa formule et s'inscrit.", public: true, lecture: ["formules"], ecriture: "adherents" },
  ]);
  const collections = [
    { nom: "adherents", label: V.adherents, champs: [{ nom: "nom", type: "texte" }, { nom: "email", type: "email" }, { nom: "telephone", type: "texte" }, { nom: "formule", type: "texte" }, { nom: "debut", type: "date" }, { nom: "fin", type: "date" }, { nom: "valide", type: "booleen" }, { nom: "relance_le", type: "date" }, { nom: "notes", type: "texte" }] },
    { nom: "formules", label: "Formules", champs: [{ nom: "nom", type: "texte" }, { nom: "prix", type: "nombre" }, { nom: "duree_mois", type: "nombre" }, { nom: "description", type: "texte" }] },
    { nom: "paiements", label: "Paiements", champs: [{ nom: "adherent_id", type: "texte" }, { nom: "adherent_nom", type: "texte" }, { nom: "formule", type: "texte" }, { nom: "montant", type: "nombre" }, { nom: "date", type: "date" }, { nom: "moyen", type: "texte" }] },
  ];
  const F0 = liste(perso?.formules).length ? liste(perso.formules) : [{ nom: "Mensuelle", prix: 35, duree_mois: 1, description: "Accès libre pendant un mois." }, { nom: "Annuelle", prix: 290, duree_mois: 12, description: "Toute l'année, deux mois offerts." }, { nom: "Trimestrielle", prix: 95, duree_mois: 3, description: "Trois mois pour essayer sans s'engager." }];
  const formules = F0.slice(0, 4).map((f: any, i: number) => ({ ref: "f" + (i + 1), nom: court(f?.nom, 40) || "Formule " + (i + 1), prix: Math.max(0, Math.round(nombre(f?.prix, 30))), duree_mois: [1, 3, 6, 12].includes(Number(f?.duree_mois)) ? Number(f.duree_mois) : 12, description: court(f?.description, 160) }));
  const h = hasardDe(29), plus = (iso: string, m: number) => { const d = new Date(iso); d.setUTCMonth(d.getUTCMonth() + m); return d.toISOString().slice(0, 10); };
  const adherents: any[] = [], paiements: any[] = [];
  for (let i = 0; i < 38; i++) {
    const f = formules[Math.floor(Math.pow(h(), 1.2) * formules.length)], nom = nomNo(i);
    // La plupart à jour ; quelques-unes qui finissent dans le mois, quelques-unes expirées
    const decal = i % 9 === 0 ? -(5 + Math.round(h() * 40)) : i % 7 === 0 ? 3 + Math.round(h() * 25) : 35 + Math.round(h() * f.duree_mois * 28);
    const fin = jour(decal), debut = plus(fin, -f.duree_mois);
    adherents.push({ ref: "m" + (i + 1), nom, email: mel(nom), telephone: "06 " + String(20 + i).slice(-2) + " 18 44 " + String(10 + i).slice(-2), formule: f.nom, debut, fin, valide: true, notes: "", cree_le: debut + "T10:00:00Z" });
    paiements.push({ adherent_id: "m" + (i + 1), adherent_nom: nom, formule: f.nom, montant: f.prix, date: debut, moyen: i % 3 ? "Sur place" : "Virement" });
  }
  [0, 1].forEach((k) => adherents.push({ ref: "n" + k, nom: ["Margaux Petit", "Samuel Henry"][k], email: mel(["Margaux Petit", "Samuel Henry"][k]), telephone: "", formule: formules[k % formules.length].nom, debut: jour(-k), fin: plus(jour(-k), formules[k % formules.length].duree_mois), valide: false, notes: "Inscrit en ligne", cree_le: instant(-k, 18) }));
  return { vocab: V, ecrans, collections, demo: { formules, adherents, paiements }, demo_ancre: jour(0), agenda: null, famille: "gestion", disposition: "barre" };
}

// ---------------------------------------------------------------- Fidélité (cartes à points, passage en caisse, récompenses)
export const PERSO_FIDELITE = (p: any) => `Un programme de fidélité (carte à points) va être livré pour ce commerce : « ${p.nom} » — ${p.pitch}. Pour : ${p.cible}.
Rendez un objet JSON :
- vocab : { client: au singulier (« Client », « Cliente »…), clients: au pluriel }
- points_par_euro : nombre de points gagnés par euro dépensé (1 en général, 10 pour un petit panier comme un café)
- bienvenue : points offerts à l'inscription (nombre, 0 si rien)
- recompenses : 4 récompenses réalistes de ce commerce, de la plus petite à la plus grande : { nom (40 caractères max), points (nombre cohérent avec points_par_euro et le panier moyen), description (une phrase) }
Tout en français, sans nom de marque réelle. Majuscule au début de chaque mot de vocab.`;

export function specFidelite(perso: any) {
  const v = perso?.vocab ?? {};
  const ppe = Math.min(20, Math.max(1, Math.round(nombre(perso?.points_par_euro, 1))));
  const V: any = { client: court(v.client, 24) || "Client", clients: court(v.clients, 24) || "Clients", points_par_euro: ppe, bienvenue: Math.max(0, Math.round(nombre(perso?.bienvenue, 20 * ppe))) };
  const ecrans = avecCode("fidelite", V, [
    { id: "tableau_bord", titre: "Tableau de bord", icone: "graphique", but: "Les inscrits, les passages du mois, les meilleurs clients et ceux à faire revenir." },
    { id: "caisse", titre: "Caisse", icone: "panier", but: "Retrouver un client, ajouter un achat, offrir une récompense." },
    { id: "clients", titre: V.clients.slice(0, 24), icone: "contacts", but: "Toutes les cartes avec les points, les visites et l'historique." },
    { id: "recompenses", titre: "Récompenses", icone: "tag", but: "Ce que les points permettent de gagner." },
    { id: "pub_rejoindre", titre: "Ma carte", icone: "carte", but: "La page publique où un client crée sa carte de fidélité.", public: true, lecture: ["recompenses"], ecriture: "clients" },
  ]);
  const collections = [
    { nom: "clients", label: V.clients, champs: [{ nom: "nom", type: "texte" }, { nom: "email", type: "email" }, { nom: "telephone", type: "texte" }, { nom: "points", type: "nombre" }, { nom: "visites", type: "nombre" }, { nom: "depense_totale", type: "nombre" }, { nom: "derniere_visite", type: "date" }, { nom: "depuis", type: "date" }] },
    { nom: "recompenses", label: "Récompenses", champs: [{ nom: "nom", type: "texte" }, { nom: "points", type: "nombre" }, { nom: "description", type: "texte" }] },
    { nom: "passages", label: "Passages", champs: [{ nom: "client_id", type: "texte" }, { nom: "client_nom", type: "texte" }, { nom: "montant", type: "nombre" }, { nom: "points", type: "nombre" }, { nom: "type", type: "choix", valeurs: ["gain", "utilisation"] }, { nom: "libelle", type: "texte" }, { nom: "date", type: "date" }] },
  ];
  const R0 = liste(perso?.recompenses).length ? liste(perso.recompenses) : [{ nom: "Une boisson offerte", points: 50, description: "Au choix sur la carte." }, { nom: "5 € de réduction", points: 100, description: "Sur votre prochain achat." }, { nom: "Un dessert offert", points: 150, description: "Pour finir en douceur." }, { nom: "15 € de réduction", points: 300, description: "Pour nos plus fidèles." }];
  const recompenses = R0.slice(0, 6).map((r: any, i: number) => ({ ref: "r" + (i + 1), nom: court(r?.nom, 50) || "Récompense " + (i + 1), points: Math.max(1, Math.round(nombre(r?.points, 100 * (i + 1)))), description: court(r?.description, 160) })).sort((a: any, b: any) => a.points - b.points);
  const h = hasardDe(41), panier = Math.max(8, Math.round((recompenses[1]?.points ?? 100) / ppe / 6));
  const clients: any[] = [], passages: any[] = [];
  for (let i = 0; i < 32; i++) {
    const nom = nomNo(i + 3), visites = Math.max(1, Math.round(Math.pow(h(), 1.6) * 28)), derniere = i % 6 === 5 ? 62 + Math.round(h() * 50) : Math.round(h() * 40);
    let pts = V.bienvenue, dep = 0;
    for (let k = 0; k < visites; k++) { const age = derniere + Math.round((k * (90 + h() * 60)) / Math.max(1, visites)); const m = Math.round(panier * (0.5 + h())); dep += m; pts += m * ppe; if (k < 4 || age < 70) passages.push({ client_id: "c" + (i + 1), client_nom: nom, montant: m, points: m * ppe, type: "gain", libelle: "Achat", date: jour(-age), cree_le: instant(-age, 9 + (k % 9)) }); }
    const r = recompenses.filter((x: any) => x.points <= pts)[0];
    if (r && visites > 6) { pts -= r.points; passages.push({ client_id: "c" + (i + 1), client_nom: nom, montant: 0, points: -r.points, type: "utilisation", libelle: r.nom, date: jour(-derniere - 3), cree_le: instant(-derniere - 3, 12) }); }
    clients.push({ ref: "c" + (i + 1), nom, email: mel(nom), telephone: "06 " + String(30 + i).slice(-2) + " 51 27 " + String(11 + i).slice(-2), points: pts, visites, depense_totale: dep, derniere_visite: jour(-derniere), depuis: jour(-derniere - 120) });
  }
  return { vocab: V, ecrans, collections, demo: { clients, recompenses, passages }, demo_ancre: jour(0), agenda: null, famille: "gestion", disposition: "barre" };
}

// ---------------------------------------------------------------- Suivi d'interventions (planning des techniciens, étapes, rapport)
export const PERSO_INTERVENTIONS = (p: any) => `Un logiciel de suivi d'interventions sur le terrain va être livré pour ce métier : « ${p.nom} » — ${p.pitch}. Pour : ${p.cible}.
Rendez un objet JSON :
- vocab : { technicien: le nom d'un intervenant au singulier (« Technicien », « Plombier », « Artisan », « Intervenant »…), techniciens: au pluriel, client: au singulier, clients: au pluriel }
- types : 6 types d'interventions réalistes de ce métier (30 caractères max chacun, ex. « Fuite sous évier », « Entretien chaudière »)
- techniciens : 3 prénoms et noms français, avec leur spécialité : { nom, metier (2 mots) }
- montant_moyen : le prix moyen d'une intervention en euros (nombre)
Tout en français, sans nom de marque réelle. Majuscule au début de chaque mot de vocab.`;

export function specInterventions(perso: any) {
  const v = perso?.vocab ?? {};
  const types = liste(perso?.types).map((t: unknown) => court(t, 40)).filter(Boolean).slice(0, 8);
  const V: any = { technicien: court(v.technicien, 24) || "Technicien", techniciens: court(v.techniciens, 24) || "Techniciens", client: court(v.client, 24) || "Client", clients: court(v.clients, 24) || "Clients", types: types.length ? types : ["Dépannage", "Entretien annuel", "Installation", "Diagnostic", "Remplacement de pièce", "Mise en service"] };
  const ecrans = avecCode("interventions", V, [
    { id: "tableau_bord", titre: "Tableau de bord", icone: "graphique", but: "La journée, les demandes à planifier, ce qui est terminé et à facturer, la charge de l'équipe." },
    { id: "planning", titre: "Planning", icone: "agenda", but: "La semaine de chaque technicien, et les demandes à placer." },
    { id: "interventions", titre: "Interventions", icone: "liste", but: "Chaque intervention par étape, avec son rapport envoyé au client." },
    { id: "techniciens", titre: V.techniciens.slice(0, 24), icone: "contacts", but: "L'équipe, sa couleur dans le planning et ses interventions." },
    { id: "pub_demande", titre: "Demander", icone: "carte", but: "La page publique où un client demande une intervention.", public: true, lecture: [], ecriture: "interventions" },
  ]);
  const collections = [
    { nom: "interventions", label: "Interventions", champs: ["type", "client_nom", "telephone", "email", "adresse", "technicien", "description", "rapport", "materiel", "signature_nom"].map((nom) => ({ nom, type: nom === "email" ? "email" : "texte" })).concat([{ nom: "date", type: "date" }, { nom: "heure", type: "texte" }, { nom: "statut", type: "choix", valeurs: ["a_planifier", "planifiee", "en_cours", "terminee", "facturee"] }, { nom: "temps_passe", type: "nombre" }, { nom: "montant", type: "nombre" }, { nom: "rapport_envoye", type: "date" }] as any[]) },
    { nom: "techniciens", label: V.techniciens, champs: [{ nom: "nom", type: "texte" }, { nom: "metier", type: "texte" }, { nom: "telephone", type: "texte" }, { nom: "email", type: "email" }, { nom: "couleur", type: "texte" }] },
  ];
  const T0 = liste(perso?.techniciens).length ? liste(perso.techniciens) : [{ nom: "Karim Benali", metier: "Chef d'équipe" }, { nom: "Julie Morel", metier: "Technicienne" }, { nom: "Pierre Lucas", metier: "Technicien" }];
  const COUL = ["#0369A1", "#BE185D", "#047857", "#B45309"];
  const techniciens = T0.slice(0, 4).map((t: any, i: number) => ({ nom: court(t?.nom, 40) || nomNo(i + 10), metier: court(t?.metier, 30), telephone: "06 7" + i + " 12 45 9" + i, email: mel(court(t?.nom, 40) || nomNo(i + 10)), couleur: COUL[i] }));
  const moy = Math.max(40, Math.round(nombre(perso?.montant_moyen, 140)));
  const RUES = ["rue des Lilas", "avenue Jean Jaurès", "boulevard Voltaire", "rue de la Paix", "allée des Tilleuls", "rue Pasteur", "place de la Mairie", "rue Victor Hugo"];
  const h = hasardDe(83), HEURES = ["08:30", "09:00", "10:30", "11:00", "14:00", "15:30", "16:00"];
  const lundi = (() => { const d = new Date(); const j = (d.getUTCDay() + 6) % 7; return -j; })();
  const interventions: any[] = [];
  for (let i = 0; i < 46; i++) {
    const age = i < 14 ? lundi + (i % 6) : -Math.round(5 + Math.pow(h(), 0.9) * 150);
    const statut = age > 0 ? "planifiee" : age === 0 ? (Math.floor(i / 6) % 2 ? "planifiee" : "en_cours") : age > -4 ? (h() < 0.6 ? "terminee" : "facturee") : (h() < 0.85 ? "facturee" : "terminee");
    const nom = nomNo(i + 5), type = V.types[i % V.types.length], t = techniciens[i % techniciens.length], m = Math.round(moy * (0.5 + h()));
    const fait = ["terminee", "facturee"].includes(statut);
    interventions.push({ type, client_nom: nom, telephone: "06 " + String(40 + (i % 50)).slice(-2) + " 33 21 " + String(10 + (i % 80)).slice(-2), email: mel(nom), adresse: (3 + i * 7) % 90 + " " + RUES[i % RUES.length], technicien: t.nom, date: jour(age), heure: HEURES[i % HEURES.length], statut, description: "Le client signale : " + type.toLowerCase() + ".", rapport: fait ? "Intervention réalisée, tout fonctionne. Conseils donnés au client." : "", materiel: fait && i % 3 === 0 ? "Joint, raccord" : "", temps_passe: fait ? 1 + (i % 3) : 0, montant: m, signature_nom: fait ? nom : "", cree_le: instant(Math.min(age, 0) - 3, 9) });
  }
  ["Fuite à vérifier", "Devis sur place"].forEach((d, k) => interventions.push({ type: V.types[(k + 2) % V.types.length], client_nom: nomNo(60 + k), telephone: "06 81 22 30 4" + k, email: mel(nomNo(60 + k)), adresse: 12 + k + " " + RUES[k + 3], technicien: "", date: "", heure: "", statut: "a_planifier", description: d, rapport: "", materiel: "", temps_passe: 0, montant: 0, signature_nom: "", cree_le: instant(-k, 8 + k) }));
  return { vocab: V, ecrans, collections, demo: { interventions, techniciens }, demo_ancre: jour(0), agenda: { collection: "interventions", champ_date: "date", champ_heure: "heure", duree: 60, champs_titre: ["type", "client_nom"] }, famille: "gestion", disposition: "barre" };
}
