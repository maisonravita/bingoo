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
  annuaire: "Cette version fait exactement ceci, et rien d'autre : un annuaire public de professionnels avec recherche par nom, catégorie et ville, fiches avec présentation, tarif indicatif et note, fiches mises en avant en tête ; un formulaire de contact sur chaque fiche (le visiteur reçoit une confirmation, la demande arrive dans « Mises en relation » et part au professionnel par e-mail en un clic) ; une page publique où un professionnel inscrit son activité, validée avant d'être publiée ; un tableau de bord (fiches en ligne, inscriptions à valider, mises en relation par semaine, les plus demandés). Les professionnels n'ont pas de compte : pas de paiement d'abonnement, pas d'avis laissés par les visiteurs, pas de carte, pas de réservation en ligne.",
  espace: "Cette version fait exactement ceci, et rien d'autre : les dossiers des clients avec leurs étapes (le client reçoit un e-mail à chaque changement d'étape) ; les pièces à fournir par chaque client, avec une date limite, les retards et la relance par e-mail qui liste ce qui manque ; les documents partagés avec un client (fichier PDF ou image téléversé, lien envoyé par e-mail) ; une page publique où un client transmet un document par lien de partage (Drive, iCloud…) avec un e-mail de confirmation ; un tableau de bord (dossiers bloqués, pièces attendues et reçues). Les clients n'ont pas de compte ni de mot de passe : pas de messagerie intégrée, pas de signature électronique, pas de stockage de gros fichiers.",
  locatif: "Cette version fait exactement ceci, et rien d'autre : les logements (adresse, type, surface, loyer, charges, dépôt de garantie, locataire et date d'entrée, loué ou vacant) ; les loyers mois par mois, ajoutés en un clic pour tous les logements loués, marqués encaissés, en attente ou en retard (après le 5 du mois), avec la relance et la quittance envoyées par e-mail au locataire ; une page publique des logements libres où l'on dépose sa candidature (situation, revenus) et le choix du locataire en un clic ; un tableau de bord (occupation, encaissé, retards, candidatures). Pas de signature de bail, pas de révision automatique des loyers, pas de comptabilité ni de déclaration fiscale, pas de prélèvement.",
  emporter: "Cette version fait exactement ceci, et rien d'autre : une carte de produits par catégorie (prix, description, disponible ou épuisé en un clic) ; une page publique où le client remplit son panier, choisit son heure de retrait par tranche de 15 minutes et laisse son nom et son téléphone (e-mail de confirmation s'il en donne un) ; les commandes du jour en quatre colonnes (reçues, en préparation, prêtes, retirées) qu'un clic fait avancer, avec un e-mail au client quand la commande est prête ; un tableau de bord (commandes et ventes du jour, à préparer, panier moyen, ventes des 14 derniers jours, produits les plus commandés). Paiement sur place : pas de paiement en ligne, pas de livraison, pas d'impression de ticket en cuisine.",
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

// ---------------------------------------------------------------- Click & collect (carte, commande en ligne, préparation, retrait)
export const PERSO_EMPORTER = (p: any) => `Un logiciel de commandes à emporter (click & collect) va être livré pour : « ${p.nom} » — ${p.pitch}. Pour : ${p.cible}.
Rendez un objet JSON :
- vocab : { carte: comment ce commerce appelle sa liste de produits (« La carte », « Le menu », « Nos produits »…) }
- ouverture : heure du premier retrait (« 11:30 »), fermeture : heure du dernier (« 21:30 »)
- produits : 10 produits réellement vendus à emporter par ce commerce, en 3 ou 4 catégories : { nom (40 caractères max), categorie (2 mots), prix (euros, nombre), description (une phrase courte) }
Tout en français, sans nom de marque réelle.`;

export function specEmporter(perso: any) {
  const h0 = (x: unknown, d: string) => /^\d{2}:\d{2}$/.test(String(x ?? "")) ? String(x) : d;
  const V: any = { carte: court(perso?.vocab?.carte, 24) || "La carte", ouverture: h0(perso?.ouverture, "11:30"), fermeture: h0(perso?.fermeture, "21:30") };
  const ecrans = avecCode("emporter", V, [
    { id: "commandes", titre: "Commandes", icone: "panier", but: "Les commandes du jour en colonnes, de la réception au retrait." },
    { id: "tableau_bord", titre: "Tableau de bord", icone: "graphique", but: "Les ventes, les prochains retraits et les produits les plus commandés." },
    { id: "menu", titre: V.carte.slice(0, 24), icone: "tag", but: "Les produits à commander, leur prix, et ceux qui sont épuisés." },
    { id: "pub_commander", titre: "Commander", icone: "carte", but: "La page publique où le client remplit son panier et choisit l'heure de retrait.", public: true, lecture: ["produits"], ecriture: "commandes" },
  ]);
  const collections = [
    { nom: "produits", label: "Produits", champs: [{ nom: "nom", type: "texte" }, { nom: "categorie", type: "texte" }, { nom: "prix", type: "nombre" }, { nom: "description", type: "texte" }, { nom: "dispo", type: "booleen" }] },
    { nom: "commandes", label: "Commandes", champs: [{ nom: "numero", type: "texte" }, { nom: "client_nom", type: "texte" }, { nom: "telephone", type: "texte" }, { nom: "email", type: "email" }, { nom: "lignes", type: "json" }, { nom: "total", type: "nombre" }, { nom: "retrait", type: "texte" }, { nom: "date", type: "date" }, { nom: "statut", type: "choix", valeurs: ["recue", "preparation", "prete", "retiree", "annulee"] }, { nom: "note", type: "texte" }] },
  ];
  const P0 = liste(perso?.produits).length >= 4 ? liste(perso.produits) : [
    ["Burger maison", "Plats", 12.5, "Steak haché, cheddar, oignons confits."], ["Salade fraîcheur", "Plats", 10.9, "Légumes de saison et vinaigrette maison."], ["Wrap poulet", "Plats", 9.5, "Poulet grillé, crudités, sauce yaourt."], ["Plat du jour", "Plats", 13.9, "Selon l'humeur du chef."],
    ["Frites maison", "Accompagnements", 3.5, "Coupées et cuites chaque jour."], ["Soupe du moment", "Accompagnements", 4.9, "Légumes frais de saison."],
    ["Cookie chocolat", "Desserts", 2.9, "Encore tiède le midi."], ["Tarte du jour", "Desserts", 4.5, "Fruits de saison."], ["Limonade maison", "Boissons", 3.5, "Citron pressé, peu sucrée."], ["Eau pétillante", "Boissons", 2, "50 cl."],
  ].map(([nom, categorie, prix, description]) => ({ nom, categorie, prix, description }));
  const produits = P0.slice(0, 16).map((p: any, i: number) => ({ ref: "p" + (i + 1), nom: court(p?.nom, 60) || "Produit " + (i + 1), categorie: court(p?.categorie, 30), prix: Math.max(0.5, Math.round(nombre(p?.prix, 8) * 10) / 10), description: court(p?.description, 140), dispo: i !== 5 }));
  const h = hasardDe(19), [ho, mo] = V.ouverture.split(":").map(Number), [hf] = V.fermeture.split(":").map(Number);
  const heure = (k: number) => { const m = ho * 60 + mo + (k % Math.max(1, (hf - ho) * 4)) * 15; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  const commandes: any[] = [];
  let no = 1040;
  // Aujourd'hui d'abord (la coque n'affiche que 60 exemples par liste), puis demain, puis les jours passés
  for (const d of [0, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]) {
    const n = d === 0 ? 22 : d < 0 ? 4 : 2 + Math.round(h() * 2);
    for (let i = 0; i < n; i++) {
      const lignes: any[] = [], k = 1 + Math.floor(h() * 3);
      for (let j = 0; j < k; j++) { const p = produits[Math.floor(Math.pow(h(), 1.3) * produits.length)]; const ex = lignes.find((l) => l.nom === p.nom); if (ex) ex.qte++; else lignes.push({ nom: p.nom, prix: p.prix, qte: 1 + (h() < 0.25 ? 1 : 0) }); }
      const nom = nomNo(no), total = Math.round(lignes.reduce((s, l) => s + l.prix * l.qte, 0) * 100) / 100, r = Math.floor((i / n) * Math.max(1, (hf - ho) * 4));
      const statut = d > 0 ? (h() < 0.05 ? "annulee" : "retiree") : d < 0 ? "recue" : i < n * 0.5 ? "retiree" : i < n * 0.65 ? "prete" : i < n * 0.82 ? "preparation" : "recue";
      commandes.push({ numero: "#" + no++, client_nom: nom, telephone: "06 " + String(no).slice(-2) + " 14 88 " + String(no + 7).slice(-2), email: mel(nom), lignes, total, retrait: heure(r), date: jour(-d), statut, note: "", cree_le: instant(-d, 10 + (i % 10)) });
    }
  }
  V.categories = [...new Set(produits.map((p: any) => p.categorie))];
  for (const e of ecrans) if (e.code) e.code = e.code.replace(/^const V = .*\n/, `const V = ${JSON.stringify(V)};\n`);
  return { vocab: V, ecrans, collections, demo: { produits, commandes }, demo_ancre: jour(0), agenda: null, famille: "gestion", disposition: "barre" };
}

// ---------------------------------------------------------------- Gestion locative (biens, loyers, quittances, candidatures)
export const PERSO_LOCATIF = (p: any) => `Un logiciel de gestion locative va être livré pour : « ${p.nom} » — ${p.pitch}. Pour : ${p.cible}.
Rendez un objet JSON :
- ville : la ville principale des biens (une ville française)
- biens : 8 logements réalistes pour ce bailleur : { nom (« Appartement A102 », « Studio rue Pasteur »…), type (« T1 », « T2 », « T3 », « Studio », « Maison »), surface (m², nombre), loyer (euros hors charges, nombre réaliste pour la ville), charges (euros, nombre) }
Tout en français.`;

export function specLocatif(perso: any) {
  const V: any = { jour_echeance: 5 };
  const ecrans = avecCode("locatif", V, [
    { id: "tableau_bord", titre: "Tableau de bord", icone: "graphique", but: "Les loyers du mois, l'occupation, les retards et les candidatures." },
    { id: "loyers", titre: "Loyers", icone: "panier", but: "Les loyers mois par mois : encaissés, en attente, en retard, quittances et relances par e-mail." },
    { id: "biens", titre: "Biens", icone: "boite", but: "Les logements, leur loyer, leur locataire et les candidatures pour ceux qui sont libres." },
    { id: "pub_louer", titre: "À louer", icone: "carte", but: "La page publique des logements libres, où l'on dépose sa candidature.", public: true, lecture: ["biens"], ecriture: "candidatures" },
  ]);
  const collections = [
    { nom: "biens", label: "Biens", champs: [{ nom: "nom", type: "texte" }, { nom: "adresse", type: "texte" }, { nom: "type", type: "texte" }, { nom: "surface", type: "nombre" }, { nom: "loyer", type: "nombre" }, { nom: "charges", type: "nombre" }, { nom: "depot", type: "nombre" }, { nom: "locataire", type: "texte" }, { nom: "locataire_email", type: "email" }, { nom: "locataire_tel", type: "texte" }, { nom: "entree", type: "date" }, { nom: "description", type: "texte" }] },
    { nom: "loyers", label: "Loyers", champs: [{ nom: "bien_id", type: "texte" }, { nom: "bien_nom", type: "texte" }, { nom: "locataire_nom", type: "texte" }, { nom: "locataire_email", type: "email" }, { nom: "mois", type: "texte" }, { nom: "montant", type: "nombre" }, { nom: "statut", type: "choix", valeurs: ["attente", "paye"] }, { nom: "paye_le", type: "date" }, { nom: "relance_le", type: "date" }, { nom: "quittance_le", type: "date" }] },
    { nom: "candidatures", label: "Candidatures", champs: [{ nom: "nom", type: "texte" }, { nom: "email", type: "email" }, { nom: "telephone", type: "texte" }, { nom: "situation", type: "texte" }, { nom: "revenus", type: "nombre" }, { nom: "message", type: "texte" }, { nom: "bien_nom", type: "texte" }, { nom: "statut", type: "choix", valeurs: ["nouvelle", "retenue", "refusee"] }, { nom: "date", type: "date" }] },
  ];
  const ville = court(perso?.ville, 40) || "Lyon";
  const RUES = ["rue Pasteur", "avenue Foch", "rue des Lilas", "boulevard Voltaire", "rue de la République", "place Bellecour", "rue Victor Hugo", "quai Saint-Antoine"];
  const B0 = liste(perso?.biens).length >= 4 ? liste(perso.biens) : [["Appartement A101", "T3", 68, 980, 90], ["Appartement A102", "T2", 52, 760, 70], ["Appartement B201", "T3", 71, 1020, 95], ["Studio C03", "Studio", 28, 520, 40], ["Studio C04", "Studio", 26, 500, 40], ["Maison des Tilleuls", "Maison", 96, 1350, 60], ["Appartement B202", "T2", 48, 720, 65], ["Appartement A201", "T4", 85, 1180, 110]].map(([nom, type, surface, loyer, charges]) => ({ nom, type, surface, loyer, charges }));
  const biens = B0.slice(0, 10).map((b: any, i: number) => { const libre = i === 4 || i === 7; const nom = nomNo(i + 40); return { ref: "b" + (i + 1), nom: court(b?.nom, 50) || "Logement " + (i + 1), adresse: (4 + i * 9) + " " + RUES[i % RUES.length] + ", " + ville, type: court(b?.type, 12) || "T2", surface: Math.round(nombre(b?.surface, 45)), loyer: Math.round(nombre(b?.loyer, 700)), charges: Math.round(nombre(b?.charges, 50)), depot: Math.round(nombre(b?.loyer, 700)), locataire: libre ? "" : nom, locataire_email: libre ? "" : mel(nom), locataire_tel: libre ? "" : "06 2" + i + " 45 61 7" + i, entree: libre ? "" : jour(-90 - i * 70), description: libre ? "Lumineux, proche des commerces et des transports." : "" }; });
  const mois = (k: number) => { const d = new Date(); d.setUTCDate(15); d.setUTCMonth(d.getUTCMonth() - k); return d.toISOString().slice(0, 7); };
  const loyers: any[] = [];
  for (let k = 0; k < 6; k++) for (const [i, b] of biens.entries()) {
    if (!b.locataire) continue;
    const retard = (k === 0 && (i === 2 || i === 5)) || (k === 1 && i === 2), attente = k === 0 && i % 3 === 1;
    loyers.push({ bien_id: b.ref, bien_nom: b.nom, locataire_nom: b.locataire, locataire_email: b.locataire_email, mois: mois(k), montant: b.loyer + b.charges, statut: retard || attente ? "attente" : "paye", ...(retard || attente ? {} : { paye_le: mois(k) + "-0" + (2 + (i % 5)), quittance_le: k > 0 ? mois(k) + "-0" + (3 + (i % 5)) : undefined }) });
  }
  const candidatures = [["Inès Robin", "CDI", 2400, 4], ["Hugo Masson", "Indépendant", 3100, 4], ["Lina Faure", "Étudiant", 900, 7]].map(([nom, situation, revenus, bi]: any, k) => ({ nom, email: mel(nom), telephone: "07 1" + k + " 32 54 0" + k, situation, revenus, message: k === 0 ? "Je travaille à dix minutes, disponible pour une visite cette semaine." : "", bien_nom: biens[bi].nom, statut: "nouvelle", date: jour(-k * 2) }));
  return { vocab: V, ecrans, collections, demo: { biens, loyers, candidatures }, demo_ancre: jour(0), agenda: null, famille: "gestion", disposition: "barre" };
}

// ---------------------------------------------------------------- Espace client (dossiers, pièces à fournir, documents partagés)
export const PERSO_ESPACE = (p: any) => `Un espace client (suivi de dossiers et échange de documents) va être livré pour ce métier : « ${p.nom} » — ${p.pitch}. Pour : ${p.cible}.
Rendez un objet JSON :
- vocab : { client: au singulier, clients: au pluriel }
- dossier_type : le nom d'un dossier type (« Bilan annuel 2026 », « Achat immobilier », « Dossier de prêt »…)
- etapes : 4 ou 5 étapes d'un dossier dans ce métier, dans l'ordre (2 à 3 mots chacune)
- pieces : 6 pièces que ce métier demande souvent à ses clients (30 caractères max chacune)
- categories : 4 catégories de documents que ce métier envoie à ses clients (« Devis », « Compte rendu », « Facture »…)
- clients : 8 clients fictifs : { nom (prénom et nom), entreprise (ou "" pour un particulier) }
Tout en français, sans nom de marque réelle. Majuscule au début de chaque mot de vocab.`;

export function specEspace(perso: any) {
  const v = perso?.vocab ?? {};
  const etapes = liste(perso?.etapes).map((x: unknown) => court(x, 30)).filter(Boolean).slice(0, 6);
  const pieces0 = liste(perso?.pieces).map((x: unknown) => court(x, 50)).filter(Boolean).slice(0, 8);
  const cats = liste(perso?.categories).map((x: unknown) => court(x, 30)).filter(Boolean).slice(0, 6);
  const V: any = { client: court(v.client, 24) || "Client", clients: court(v.clients, 24) || "Clients", dossier_type: court(perso?.dossier_type, 50) || "Dossier annuel", etapes: etapes.length >= 3 ? etapes : ["Dossier ouvert", "Pièces reçues", "En traitement", "Validation", "Terminé"], categories: cats.length ? cats : ["Compte rendu", "Devis", "Facture", "Attestation"], exemples_pieces: pieces0.slice(0, 2) };
  const ecrans = avecCode("espace", V, [
    { id: "tableau_bord", titre: "Tableau de bord", icone: "graphique", but: "Les dossiers bloqués par des pièces manquantes, ce qui est reçu, et l'avancement." },
    { id: "clients", titre: V.clients.slice(0, 24), icone: "contacts", but: "Chaque dossier, son étape (le client est prévenu à chaque étape) et ses documents." },
    { id: "pieces", titre: "Pièces à fournir", icone: "liste", but: "Ce que chaque client doit transmettre, et la relance qui part en un clic." },
    { id: "documents", titre: "Documents", icone: "fichier", but: "Les fichiers partagés avec les clients, envoyés par e-mail." },
    { id: "pub_deposer", titre: "Déposer", icone: "carte", but: "La page publique où un client transmet un document.", public: true, lecture: [], ecriture: "pieces" },
  ]);
  const collections = [
    { nom: "clients", label: V.clients, champs: [{ nom: "nom", type: "texte" }, { nom: "entreprise", type: "texte" }, { nom: "email", type: "email" }, { nom: "telephone", type: "texte" }, { nom: "dossier", type: "texte" }, { nom: "etape", type: "texte" }] },
    { nom: "pieces", label: "Pièces", champs: [{ nom: "titre", type: "texte" }, { nom: "client_nom", type: "texte" }, { nom: "client_email", type: "email" }, { nom: "echeance", type: "date" }, { nom: "statut", type: "choix", valeurs: ["attendue", "recue"] }, { nom: "recue_le", type: "date" }, { nom: "relance_le", type: "date" }, { nom: "lien", type: "texte" }, { nom: "message", type: "texte" }] },
    { nom: "documents", label: "Documents", champs: [{ nom: "titre", type: "texte" }, { nom: "client_nom", type: "texte" }, { nom: "categorie", type: "texte" }, { nom: "url", type: "texte" }, { nom: "date", type: "date" }, { nom: "envoye", type: "booleen" }] },
  ];
  const PIECES = pieces0.length >= 3 ? pieces0 : ["Pièce d'identité", "Relevés bancaires", "Justificatif de domicile", "Factures d'achat", "Avis d'imposition", "Contrat signé"];
  const C0 = liste(perso?.clients).length >= 4 ? liste(perso.clients) : Array.from({ length: 8 }, (_, i) => ({ nom: nomNo(i + 20), entreprise: i % 2 ? "" : ["Atelier Morel", "Boulangerie Lenoir", "Studio Varenne", "SARL Petit & Fils"][i / 2] }));
  const clients = C0.slice(0, 10).map((c: any, i: number) => { const nom = court(c?.nom, 40) || nomNo(i + 20); return { nom, entreprise: court(c?.entreprise, 50), email: mel(nom), telephone: "06 5" + i + " 72 18 3" + i, dossier: V.dossier_type, etape: V.etapes[Math.min(V.etapes.length - 1, i % (V.etapes.length + 1))] }; });
  const pieces: any[] = [], documents: any[] = [];
  clients.forEach((c: any, i: number) => {
    const k = V.etapes.indexOf(c.etape);
    PIECES.slice(0, 3 + (i % 3)).forEach((t, j) => { const recue = k >= 1 && (k >= 2 || j < 2); pieces.push({ titre: t, client_nom: c.nom, client_email: c.email, echeance: jour(-6 + i * 3 + j), statut: recue ? "recue" : "attendue", ...(recue ? { recue_le: jour(-(12 - i - j)) } : {}), lien: "" }); });
    if (k >= 1) documents.push({ titre: V.categories[0] + " — " + c.nom.split(" ")[1], client_nom: c.nom, categorie: V.categories[0], url: "https://exemple.fr/document.pdf", date: jour(-(10 - i)), envoye: true });
    if (k >= 3) documents.push({ titre: V.categories[2 % V.categories.length] + " " + (i + 1), client_nom: c.nom, categorie: V.categories[2 % V.categories.length], url: "https://exemple.fr/document.pdf", date: jour(-(3 + i)), envoye: true });
  });
  return { vocab: V, ecrans, collections, demo: { clients, pieces, documents }, demo_ancre: jour(0), agenda: null, famille: "gestion", disposition: "barre" };
}

// ---------------------------------------------------------------- Annuaire (fiches de professionnels, recherche publique, mises en relation)
export const PERSO_ANNUAIRE = (p: any) => `Un annuaire en ligne va être livré pour : « ${p.nom} » — ${p.pitch}. Pour : ${p.cible}.
Rendez un objet JSON :
- vocab : { pro: le nom d'un professionnel listé au singulier (« Professionnel », « Thérapeute », « Artisan », « Prestataire »…), pros: au pluriel }
- titre_public : le titre de la page de recherche (8 mots au plus)
- categories : 5 catégories ou spécialités de cet annuaire (3 mots au plus chacune)
- villes : 4 villes françaises
- fiches : 12 professionnels fictifs : { nom (nom d'activité crédible, sans marque réelle), categorie (une des catégories), ville (une des villes), description (2 phrases), tarif (« À partir de 45 € », « 60 € la séance »…), note (4 ou 5) }
Tout en français. Majuscule au début de chaque mot de vocab.`;

export function specAnnuaire(perso: any) {
  const v = perso?.vocab ?? {};
  const cats = liste(perso?.categories).map((x: unknown) => court(x, 30)).filter(Boolean).slice(0, 8);
  const villes = liste(perso?.villes).map((x: unknown) => court(x, 30)).filter(Boolean).slice(0, 6);
  const V: any = { pro: court(v.pro, 24) || "Professionnel", pros: court(v.pros, 24) || "Professionnels", titre_public: court(perso?.titre_public, 70), categories: cats.length ? cats : ["Ostéopathe", "Naturopathe", "Sophrologue", "Coach sportif", "Masseur"] };
  const VILLES = villes.length ? villes : ["Paris", "Lyon", "Nantes", "Bordeaux"];
  const ecrans = avecCode("annuaire", V, [
    { id: "tableau_bord", titre: "Tableau de bord", icone: "graphique", but: "Les fiches en ligne, les inscriptions à valider et les mises en relation." },
    { id: "fiches", titre: "Fiches", icone: "contacts", but: "Les professionnels de l'annuaire : publier, masquer, mettre en avant." },
    { id: "demandes", titre: "Mises en relation", icone: "message", but: "Les demandes des visiteurs, transmises au professionnel par e-mail." },
    { id: "pub_annuaire", titre: "Annuaire", icone: "carte", but: "La page publique de recherche par catégorie et par ville, avec le formulaire de contact.", public: true, lecture: ["fiches"], ecriture: "demandes" },
    { id: "pub_inscrire", titre: "S'inscrire", icone: "fichier", but: "La page publique où un professionnel inscrit son activité.", public: true, lecture: [], ecriture: "fiches" },
  ]);
  const collections = [
    { nom: "fiches", label: "Fiches", champs: [{ nom: "nom", type: "texte" }, { nom: "categorie", type: "texte" }, { nom: "ville", type: "texte" }, { nom: "description", type: "texte" }, { nom: "tarif", type: "texte" }, { nom: "telephone", type: "texte" }, { nom: "email", type: "email" }, { nom: "note", type: "nombre" }, { nom: "statut", type: "choix", valeurs: ["a_valider", "publiee", "masquee"] }, { nom: "en_avant", type: "booleen" }, { nom: "date", type: "date" }] },
    { nom: "demandes", label: "Mises en relation", champs: [{ nom: "nom", type: "texte" }, { nom: "email", type: "email" }, { nom: "telephone", type: "texte" }, { nom: "message", type: "texte" }, { nom: "fiche_nom", type: "texte" }, { nom: "categorie", type: "texte" }, { nom: "ville", type: "texte" }, { nom: "date", type: "date" }, { nom: "transmise", type: "booleen" }] },
  ];
  const F0 = liste(perso?.fiches).length >= 6 ? liste(perso.fiches) : Array.from({ length: 12 }, (_, i) => ({ nom: ["Cabinet", "Atelier", "Espace", "Studio"][i % 4] + " " + FAMILLES[(i * 5) % FAMILLES.length], categorie: V.categories[i % V.categories.length], ville: VILLES[i % VILLES.length], description: "Accompagnement personnalisé, sur rendez-vous. Première séance pour faire le point ensemble.", tarif: "À partir de " + (40 + (i % 4) * 10) + " €", note: 4 + (i % 2) }));
  const fiches = F0.slice(0, 16).map((f: any, i: number) => { const nom = court(f?.nom, 60) || "Activité " + (i + 1); return { nom, categorie: V.categories.includes(f?.categorie) ? f.categorie : V.categories[i % V.categories.length], ville: court(f?.ville, 30) || VILLES[i % VILLES.length], description: court(f?.description, 260), tarif: court(f?.tarif, 40), telephone: "06 6" + (i % 10) + " 11 22 " + String(30 + i).slice(-2), email: mel(nom), note: Math.min(5, Math.max(3, Math.round(nombre(f?.note, 5)))), statut: i === 10 || i === 11 ? "a_valider" : "publiee", en_avant: i === 0 || i === 3, date: jour(-60 + i * 4) }; });
  const h = hasardDe(67), MSG = ["Bonjour, je souhaiterais prendre rendez-vous la semaine prochaine.", "Bonjour, quels sont vos créneaux le samedi ?", "Bonjour, est-ce que vous vous déplacez à domicile ?", "Bonjour, je voudrais un premier rendez-vous pour faire le point."];
  const demandes = Array.from({ length: 34 }, (_, i) => { const f = fiches[Math.floor(Math.pow(h(), 1.5) * 10)], nom = nomNo(i + 70), age = Math.round(Math.pow(h(), 0.9) * 55); return { nom, email: mel(nom), telephone: i % 3 ? "07 " + String(10 + i).slice(-2) + " 45 32 11" : "", message: MSG[i % MSG.length], fiche_nom: f.nom, categorie: f.categorie, ville: f.ville, date: jour(-age), transmise: age > 1, cree_le: instant(-age, 9 + (i % 10)) }; });
  return { vocab: V, ecrans, collections, demo: { fiches, demandes }, demo_ancre: jour(0), agenda: null, famille: "gestion", disposition: "barre" };
}
