import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fn } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { cx } from "../lib/utils";
import { demanderCompte, estInvite } from "../lib/invite";
import { VITRINE } from "./Landing";
import { MODELES_SITE } from "../../supabase/functions/_shared/site-modeles-liste.ts";

// 3 déc. 2026 (Jean : « une partie où on voit tous les modèles qu'on avait faits ») : TOUS les modèles de sites de la
// bibliothèque (vitrines, portfolios, pages de lancement, blogs), puis les logiciels et apps web de la vitrine.
// Chaque carte : la vraie capture du modèle, « Voir en ligne » (le modèle lui-même) et « Partir de celui-ci ».
const GENRES_SITE = { vitrine: "Site vitrine", portfolio: "Portfolio", lancement: "Page de lancement", blog: "Blog" };
const FILTRES = [["tous", "Tout"], ["vitrine", "Sites vitrines"], ["portfolio", "Portfolios"], ["lancement", "Lancements"], ["blog", "Blogs"], ["saas", "Logiciels"], ["outil", "Apps web"]];
// Calculée à l'affichage (au chargement du fichier, GENRES et VITRINE ne sont pas encore prêts)
const tousModeles = () => [
  ...MODELES_SITE.map((m) => {
    const v = VITRINE.find((x) => x[0] === m.id), g = m.genre ?? "vitrine";
    return { id: m.id, nom: m.nom, pour: m.pour, slug: m.slug, filtre: g, etiquette: GENRES_SITE[g], type: g === "blog" ? "blog" : "site",
      texte: v?.[3] ?? (g === "blog" ? `Le blog de mon activité : ${m.pour.toLowerCase()}` : `Le site de mon activité : ${m.pour.toLowerCase()}`) };
  }),
  ...VITRINE.filter((v) => !["site", "blog"].includes(v[4] ?? "saas") && !MODELES_SITE.some((m) => m.id === v[0]))
    .map((v) => ({ id: v[0], nom: v[1], pour: v[2], slug: null, filtre: v[4] ?? "saas", etiquette: GENRES[v[4] ?? "saas"], type: v[4] ?? "saas", texte: v[3] })),
];
// 3 déc. 2026 (Jean) : les modèles qu'il a choisis passent en tête, dans l'ordre de ses captures ; les autres suivent
const ids = (de, a) => { const L = MODELES_SITE.map((m) => m.id); return L.slice(L.indexOf(de), L.indexOf(a) + 1); };
const EN_TETE = [...ids("vivier", "gazette"), "rendezo", "tablio", ...ids("accord", "virage"), ...ids("encre", "cepage"), ...ids("envol", "carmin"), ...ids("grue", "parcours")];
// Retirés de la page (Jean, 3 déc. : « enlève ça, j'aime pas »)
const CACHES = ["trajet"];
const rang = (id) => { const i = EN_TETE.indexOf(id); return i < 0 ? EN_TETE.length : i; };
const sansAccent = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Réalisations de Bingoo! (les mêmes que le défilé de l'accueil, vraies captures) : on repart de leur idée, à adapter
const GENRES = { site: "Site web", outil: "App web", saas: "Logiciel" };

// Galerie « Partir d'un modèle » : les modèles faits main de Bingoo! (écrans écrits et testés à l'avance),
// adaptés au métier du membre. Chaque modèle s'appuie sur un SaaS de référence de la base, qui sert de point de départ
// au parcours habituel (questions, construction, atelier) ; le modèle choisi est imposé à la construction.
const HF = { fontFamily: "var(--font-titre)" };
const CLE_CHANTIER = "bingoo-chantier";
const ecrire = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } };
const paye = (ws) => ws?.plan === "fondateur" || (["explorer", "explorer_pro", "lancer_pro", "business", "solo", "pro"].includes(ws?.plan) && ["active", "trialing", "past_due"].includes(ws?.plan_status));

export const MODELES = [
  {
    id: "reservation", titre: "Réservation et planning", ref: { domaine: "planity.com", nom: "Planity", categorie: "Commerce et restauration" },
    accroche: "Tes clients réservent en ligne sur les vrais créneaux libres. Toi, tu vois ta journée d'un coup d'œil.",
    metiers: ["Coiffeur", "Esthéticienne", "Coach sportif", "Ostéopathe", "Garage", "Professeur particulier"],
    fonctions: ["Page de réservation en ligne, sans compte pour le client", "Planning du mois et rendez-vous à confirmer en un clic", "Prestations avec prix et durées", "Heures d'ouverture, pauses et jours fermés", "Fichier clients avec historique et chiffre d'affaires"],
    couleur: "#9F1239", exemple: "Salonia, pour un salon de coiffure",
  },
  {
    id: "beaute", modele: "reservation", allure: "nature", titre: "Institut de beauté", ref: { domaine: "planity.com", nom: "Planity", categorie: "Commerce et restauration" },
    accroche: "La même réservation en ligne, habillée comme un spa : vert profond, fond crème, tout en douceur.",
    metiers: ["Institut de beauté", "Spa", "Onglerie", "Massage bien-être", "Esthéticienne à domicile", "Barbier"],
    fonctions: ["Réservation en 3 étapes : soin, date, créneau libre", "Planning du mois et de la semaine", "Carte des soins avec prix et durées", "Clientes VIP, historique et export", "Tableau de bord : chiffre d'affaires, annulations, répartition"],
    couleur: "#1F3D33", exemple: "Sublima, pour un institut de beauté",
  },
  {
    id: "devis", titre: "Devis et factures", ref: { domaine: "henrri.com", nom: "Henrri", categorie: "Facturation et comptabilité" },
    accroche: "Un devis propre en une minute, transformé en facture quand il est accepté, et les retards relancés tout seuls.",
    metiers: ["Électricien", "Plombier", "Graphiste", "Consultant", "Traiteur", "Agence"],
    fonctions: ["Catalogue de prestations et devis en un clic (TVA, total)", "Devis envoyés par e-mail et en PDF", "Factures numérotées avec mentions légales et IBAN", "Suivi des paiements et relances", "Formulaire public de demande de devis"],
    couleur: "#0F766E", exemple: "Devizo, pour un électricien",
  },
  {
    id: "crm", titre: "CRM commercial", ref: { domaine: "pipedrive.com", nom: "Pipedrive", categorie: "CRM et ventes" },
    accroche: "Tous tes prospects et tes affaires au même endroit, avec les relances du jour pour ne plus rien laisser filer.",
    metiers: ["Agence web", "Commercial indépendant", "Agent immobilier", "Cabinet de conseil", "Courtier", "Formateur"],
    fonctions: ["Pipeline d'affaires à faire glisser, avec prévision", "Fichier de contacts avec historique", "Tâches et relances datées, liste et calendrier", "Vrais e-mails envoyés à un contact", "Formulaire de contact public qui crée le prospect"],
    couleur: "#4338CA", exemple: "Pistio, pour une agence web",
  },
  {
    id: "projets", titre: "Gestion de projets", ref: { domaine: "asana.com", nom: "Asana", categorie: "Gestion de projet" },
    accroche: "Un tableau par projet, des cartes qu'on fait glisser jusqu'à « Terminé », et toute l'équipe sur la même page.",
    metiers: ["Agence", "Équipe produit", "Association", "Chantier BTP", "Événementiel", "Freelance"],
    fonctions: ["Tableaux en colonnes, cartes avec responsable, échéance, sous-tâches", "« Mes tâches » sur tous les projets, par échéance", "Calendrier des échéances", "Avancement par projet et charge par personne", "Formulaire public de demandes, transformées en cartes"],
    couleur: "#2563EB", exemple: "Kanbo, pour une agence",
  },
  {
    id: "ecriture", titre: "Rédaction par IA", ref: { domaine: "jasper.ai", nom: "Jasper", categorie: "IA et automatisation" },
    accroche: "Tes utilisateurs choisissent un type de texte, remplissent trois champs, et l'IA écrit dans leur style.",
    metiers: ["Posts LinkedIn", "E-mails de prospection", "Fiches produit", "Annonces immobilières", "CV et lettres", "Réponses aux avis"],
    fonctions: ["Types de textes sur mesure, avec leurs champs", "L'IA écrit, puis « plus court », « plus percutant »…", "Textes rangés, cherchables, en favoris", "Copie et téléchargement en PDF", "« Mon style » : l'IA écrit comme l'utilisateur"],
    couleur: "#7C3AED", exemple: "Plumeo, pour des posts LinkedIn",
  },
  {
    id: "support", titre: "Support client", ref: { domaine: "crisp.chat", nom: "Crisp", categorie: "Support client" },
    accroche: "Chaque demande devient un ticket, on répond par e-mail sans quitter l'outil, et un centre d'aide répond à votre place.",
    metiers: ["Logiciel en ligne", "Boutique en ligne", "Agence", "Syndic", "Service après-vente", "Association"],
    fonctions: ["Tickets ouverts, en attente, résolus, avec priorité et personne assignée", "Réponse par vrai e-mail depuis le ticket, avec réponses types", "Centre d'aide public avec vos articles", "Formulaire public qui crée le ticket", "Temps de première réponse et demandes par catégorie"],
    couleur: "#0E7490", exemple: "Aidely, pour un logiciel en ligne",
  },
  {
    id: "boutique", titre: "Boutique en ligne", ref: { domaine: "shopify.com", nom: "Shopify", categorie: "E-commerce" },
    accroche: "Une vitrine avec panier, des commandes suivies jusqu'à la livraison, et le client prévenu à chaque étape.",
    metiers: ["Créatrice de bougies", "Épicerie fine", "Fleuriste", "Caviste", "Boutique de vêtements", "Librairie"],
    fonctions: ["Vitrine publique avec panier et commande", "Commandes : nouvelle, en préparation, expédiée, livrée", "E-mail au client à chaque étape", "Produits, prix, stock et catégories", "Ventes, panier moyen et meilleurs produits"],
    couleur: "#0F4FC0", exemple: "Lumio, pour une créatrice de bougies",
  },
  {
    id: "formation", titre: "Formation en ligne", ref: { domaine: "thinkific.com", nom: "Thinkific", categorie: "Éducation et formation" },
    accroche: "Vos formations découpées en leçons, un catalogue où l'on s'inscrit, et les leçons envoyées aux élèves par e-mail.",
    metiers: ["Formateur indépendant", "Coach", "Professeur de yoga", "Photographe", "Organisme de formation", "Consultant"],
    fonctions: ["Formations et leçons (texte, vidéo, durée) à réordonner", "Catalogue public avec programme et inscription", "Leçons envoyées aux inscrits par e-mail", "Suivi de la progression de chaque élève", "Inscriptions, revenus et taux d'achèvement"],
    couleur: "#15803D", exemple: "Apprenti, pour un photographe formateur",
  },
  {
    id: "recrutement", titre: "Recrutement", ref: { domaine: "teamtailor.com", nom: "Teamtailor", categorie: "Recrutement" },
    accroche: "Vos offres sur une page carrières, et chaque candidat suivi étape par étape jusqu'à l'embauche.",
    metiers: ["PME", "Restaurant", "Cabinet de recrutement", "Startup", "Commerce", "Association"],
    fonctions: ["Page carrières publique où l'on postule", "Candidats en colonnes à faire glisser jusqu'à l'embauche", "Note, commentaires et lien vers le CV", "Convocation et refus par e-mail en un clic", "Entretiens à venir et sources des candidats"],
    couleur: "#4338CA", exemple: "Embauche, pour une PME",
  },
  {
    id: "reseaux", titre: "Réseaux sociaux", ref: { domaine: "buffer.com", nom: "Buffer", categorie: "Réseaux sociaux et contenu" },
    accroche: "Le calendrier de toutes vos publications, l'IA pour les écrire, et un rappel le jour J avec le texte prêt à copier.",
    metiers: ["Community manager", "Commerçant", "Coach", "Restaurant", "Agence de communication", "Créateur de contenu"],
    fonctions: ["Calendrier du mois par réseau", "Publications écrites avec l'aide de l'IA", "Rappel par e-mail le jour J, texte prêt à copier", "Réserve d'idées", "Résultats : meilleur jour, meilleur réseau, meilleures publications"],
    couleur: "#BE185D", exemple: "Postly, pour un community manager",
  },
  {
    id: "formulaires", titre: "Formulaires et sondages", ref: { domaine: "tally.so", nom: "Tally", categorie: "Autre" },
    accroche: "Des formulaires qu'on remplit une question à la fois, et les réponses en graphiques sans rien calculer.",
    metiers: ["Avis clients", "Inscriptions à un événement", "Demandes de devis", "Sondage d'équipe", "Association", "École"],
    fonctions: ["Constructeur de questions (choix, note, 0 à 10, date…)", "Aperçu avant de publier", "Page publique, une question à la fois", "Synthèse par question avec graphiques", "Réponses une par une et export tableur"],
    couleur: "#111827", exemple: "Formo, pour recueillir des avis",
  },
  {
    id: "estimation", titre: "Estimateur de prix", ref: { domaine: "convertcalculator.com", nom: "ConvertCalculator", categorie: "Autre" },
    accroche: "Le client choisit, voit son prix tout de suite et vous l'envoie : vous n'avez plus qu'à rappeler.",
    metiers: ["Coiffure et beauté", "Artisans du bâtiment", "Ménage et entretien", "Déménagement", "Traiteur", "Photographe"],
    fonctions: ["Grille de tarifs (forfait, m², heure, personne…)", "Options et remises qui changent le prix", "Simulateur public avec le prix en direct", "Demandes reçues avec le prix calculé, à suivre", "Estimation envoyée par e-mail au client"],
    couleur: "#C2410C", exemple: "Coupe & Co, le prix d'une coupe en trois clics",
  },
  {
    id: "stock", titre: "Stock et inventaire", ref: { domaine: "sortly.com", nom: "Sortly", categorie: "Autre" },
    accroche: "Ce que vous avez en réserve, ce qui manque, et la commande au fournisseur en un clic.",
    metiers: ["Quincaillerie", "Atelier", "Épicerie", "Association", "Matériel de chantier", "Petit commerce"],
    fonctions: ["Articles avec seuil d'alerte et + / − en un clic", "Journal des entrées, sorties et inventaires", "Ruptures et stock bas", "Commande par fournisseur envoyée par e-mail", "Valeur du stock par catégorie"],
    couleur: "#4338CA", exemple: "QuincaStock, le stock d'une quincaillerie",
  },
  {
    id: "adherents", titre: "Adhérents et cotisations", ref: { domaine: "assoconnect.com", nom: "AssoConnect", categorie: "Autre" },
    accroche: "Qui est à jour, qui renouvelle ce mois-ci, et les relances envoyées sans y penser.",
    metiers: ["Club de sport", "Association", "Salle de sport", "École de danse", "Club de lecture", "Comité"],
    fonctions: ["Membres avec date de fin et statut", "Formules d'adhésion (prix, durée)", "Page publique d'inscription", "Relances par e-mail et renouvellement en un clic", "Cotisations encaissées par mois"],
    couleur: "#6D28D9", exemple: "ClubSport, les adhésions d'un club",
  },
  {
    id: "fidelite", titre: "Carte de fidélité", ref: { domaine: "stamped.io", nom: "Stamped", categorie: "Autre" },
    accroche: "Des points à chaque passage, des récompenses qui font revenir, et les habitués perdus de vue relancés.",
    metiers: ["Café", "Boulangerie", "Coiffeur", "Restaurant", "Institut de beauté", "Caviste"],
    fonctions: ["Caisse : retrouver le client et créditer ses points", "Récompenses à débloquer", "Page publique pour créer sa carte", "Meilleurs clients et niveaux", "E-mail aux clients qui ne reviennent plus"],
    couleur: "#9A3412", exemple: "Le Petit Café, sa carte à points",
  },
  {
    id: "interventions", titre: "Suivi d'interventions", ref: { domaine: "fieldwire.com", nom: "Fieldwire", categorie: "Autre" },
    accroche: "Le planning de l'équipe sur le terrain, chaque intervention par étape, et le rapport envoyé au client.",
    metiers: ["Plombier", "Électricien", "Chauffagiste", "Dépannage", "Entretien d'espaces verts", "Maintenance"],
    fonctions: ["Planning de la semaine par technicien", "Étapes à faire glisser jusqu'à la facturation", "Rapport d'intervention envoyé par e-mail", "Page publique pour demander une intervention", "Charge de l'équipe et montant à facturer"],
    couleur: "#1D4ED8", exemple: "PlombPro, les interventions d'une équipe de plombiers",
  },
  {
    id: "emporter", titre: "Click & collect", ref: { domaine: "zelty.fr", nom: "Zelty", categorie: "Autre" },
    accroche: "Le client commande et choisit son heure, vous préparez, il est prévenu quand c'est prêt.",
    metiers: ["Restaurant", "Boulangerie", "Traiteur", "Pizzeria", "Épicerie fine", "Food truck"],
    fonctions: ["Carte avec produits épuisés en un clic", "Page de commande avec heure de retrait", "Commandes en colonnes jusqu'au retrait", "E-mail au client quand c'est prêt", "Ventes du jour et produits les plus commandés"],
    couleur: "#C2410C", exemple: "RestoGram, les commandes à emporter",
  },
  {
    id: "locatif", titre: "Gestion locative", ref: { domaine: "rentila.com", nom: "Rentila", categorie: "Autre" },
    accroche: "Les loyers du mois, les retards relancés, les quittances envoyées, et les candidats pour les logements libres.",
    metiers: ["Propriétaire bailleur", "SCI familiale", "Petite agence", "Conciergerie", "Résidence étudiante", "Gestionnaire de biens"],
    fonctions: ["Biens, loyers et locataires", "Loyers du mois en un clic : payés, en attente, en retard", "Quittance et relance par e-mail", "Page « À louer » avec candidatures", "Occupation et encaissements"],
    couleur: "#4338CA", exemple: "LocaGest, un parc de 8 logements",
  },
  {
    id: "espace", titre: "Espace client", ref: { domaine: "suitedash.com", nom: "SuiteDash", categorie: "Autre" },
    accroche: "Où en est chaque dossier, ce qui manque encore, et les documents partagés sans courir après les e-mails.",
    metiers: ["Expert-comptable", "Avocat", "Courtier", "Architecte", "Agence", "Consultant"],
    fonctions: ["Dossiers par étapes, client prévenu à chaque étape", "Pièces à fournir avec relance groupée", "Documents partagés et envoyés par e-mail", "Page publique de dépôt", "Dossiers bloqués en un coup d'œil"],
    couleur: "#0F766E", exemple: "Un cabinet comptable et ses bilans",
  },
  {
    id: "annuaire", titre: "Annuaire", ref: { domaine: "pagesjaunes.fr", nom: "PagesJaunes", categorie: "Autre" },
    accroche: "Un annuaire de professionnels où l'on cherche par ville et spécialité, et chaque demande transmise au bon pro.",
    metiers: ["Bien-être", "Artisans", "Associations", "Producteurs locaux", "Freelances", "Professions de santé"],
    fonctions: ["Recherche publique par catégorie et ville", "Fiches mises en avant", "Inscription des pros, validée avant publication", "Formulaire de contact sur chaque fiche", "Mises en relation transmises en un clic"],
    couleur: "#6D28D9", exemple: "Un annuaire de praticiens bien-être",
  },
  {
    id: "evenements", titre: "Billetterie", ref: { domaine: "weezevent.com", nom: "Weezevent", categorie: "Autre" },
    accroche: "Vos dates en ligne, la place réservée avec son code billet, et le pointage à l'entrée.",
    metiers: ["Salle de concert", "Théâtre", "Association", "Ateliers", "Conférences", "Soirées"],
    fonctions: ["Dates avec places et prix", "Billetterie publique avec code billet par e-mail", "Remplissage de chaque date", "Pointage des participants à l'entrée", "Message à tous les participants"],
    couleur: "#BE185D", exemple: "Une salle et ses soirées",
  },
  {
    id: "location", titre: "Location de matériel", ref: { domaine: "booqable.com", nom: "Booqable", categorie: "Autre" },
    accroche: "Ce qui est loué, ce qui reste, et chaque location suivie de la demande jusqu'au retour.",
    metiers: ["Location d'outils", "Vélos", "Matériel de fête", "Sono et lumière", "Matériel de camping", "Véhicules utilitaires"],
    fonctions: ["Parc avec prix par jour et caution", "Disponibilités sur deux semaines", "Page publique avec le prix selon les dates", "Demande, sortie, retour : e-mail à chaque étape", "Départs et retours du jour"],
    couleur: "#0E7490", exemple: "Un loueur d'outillage",
  },
  {
    id: "chantiers", titre: "Suivi de chantier", ref: { domaine: "obat.fr", nom: "Obat", categorie: "Autre" },
    accroche: "L'avancement et le budget de chaque chantier, le journal en photos, et le point envoyé au client.",
    metiers: ["Rénovation", "Maçonnerie", "Menuiserie", "Paysagiste", "Architecte", "Électricien"],
    fonctions: ["Tâches par lot qui calculent l'avancement", "Dépenses comparées au budget", "Journal de chantier avec photos", "Point d'avancement envoyé au client", "Chantiers en retard en un coup d'œil"],
    couleur: "#B45309", exemple: "Une entreprise de rénovation",
  },
  {
    id: "equipe", titre: "Planning d'équipe", ref: { domaine: "combo.fr", nom: "Combo", categorie: "Autre" },
    accroche: "La semaine de chacun en couleurs, les heures comparées au contrat, et les congés validés en un clic.",
    metiers: ["Restaurant", "Commerce", "Salon", "Crèche", "Aide à domicile", "Hôtel"],
    fonctions: ["Planning de la semaine par personne", "Copie de la semaine d'avant", "Planning envoyé par e-mail à chacun", "Heures planifiées et contrat", "Absences et congés à valider"],
    couleur: "#4338CA", exemple: "Le planning d'un restaurant",
  },
  {
    id: "notes", titre: "Notes et wiki", ref: { domaine: "notion.so", nom: "Notion", categorie: "Collaboration et documents" },
    accroche: "Des pages qu'on écrit en blocs et qu'on range en arborescence : les notes et procédures de toute l'équipe.",
    metiers: ["Équipe", "Agence", "Indépendant", "Association", "Étudiant", "Cabinet"],
    fonctions: ["Éditeur en blocs avec menu « / »", "Pages et sous-pages, favoris, recherche", "Modèles de page", "Toutes les cases à cocher au même endroit", "Corbeille et export PDF"],
    couleur: "#475569", exemple: "Carnet, pour une équipe",
  },
];
const COULEURS = ["#1F3D33", "#475569", "#9F1239", "#0F4FC0", "#B45309", "#0F766E", "#15803D", "#0E7490", "#2563EB", "#4338CA", "#7C3AED", "#BE185D", "#111827"];

export default function Modeles() {
  const { session, ws } = useWs();
  const nav = useNavigate();
  const [ouvert, setOuvert] = useState(null), [img, setImg] = useState({}), [f, setF] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState(null);
  useEffect(() => { document.title = "Modèles · Bingoo!"; }, []);

  const [genre, setGenre] = useState("tous"), [cherche, setCherche] = useState("");
  // Repartir d'une réalisation : son idée est posée dans l'aperçu, où le membre la modifie avant de construire
  const reprendre = (m) => { ecrire("bingoo-idee", { texte: m.texte, type: m.type, ...(m.slug ? { modele_site: m.id } : {}), at: Date.now() }); ecrire("bingoo-copie", null); nav("/explorer/idee"); };
  const q = sansAccent(cherche.trim());
  const TOUS_MODELES = useMemo(() => tousModeles().filter((m) => !CACHES.includes(m.id)).map((m, i) => ({ m, i })).sort((a, b) => rang(a.m.id) - rang(b.m.id) || a.i - b.i).map(({ m }) => m), []);
  const liste = TOUS_MODELES.filter((m) => (genre === "tous" || m.filtre === genre) && (!q || sansAccent(`${m.nom} ${m.pour}`).includes(q)));
  const choisir = (m) => { setOuvert(m.id); setF({ metier: "", nom: "", couleur: m.couleur }); setErr(null); };
  const lancer = async (m) => {
    if (estInvite(session) || !ws) { demanderCompte("Crée ton compte gratuit pour lancer ton SaaS à partir de ce modèle."); return; }
    if (!f.metier.trim()) { setErr("Dis-nous pour quel métier ou quel public."); return; }
    // Le parcours habituel reprend ces réponses : nom choisi, métier visé, modèle imposé
    ecrire(`bingoo-reponses-${m.ref.domaine}`, { nom: f.nom.trim(), clients: f.metier.trim(), mieux: `Couleur principale ${f.couleur}`, angle: [f.nom.trim() && `Nom souhaité, à utiliser tel quel : ${f.nom.trim()}`, `Clients visés : ${f.metier.trim()}`, `Couleur principale : ${f.couleur}`].filter(Boolean).join(". ") });
    ecrire(CLE_CHANTIER, { ...m.ref, ws: ws.id, modele: m.modele ?? m.id, allure: m.allure ?? null, metier: f.metier.trim(), couleur: f.couleur });
    if (paye(ws)) { nav("/explorer/revelation"); return; }
    setBusy(true);
    try { const { url } = await fn("billing-checkout", { workspace_id: ws.id, plan: "explorer_pro", periode: "mois", retour: "revelation" }); if (url) { window.location.href = url; return; } nav("/explorer/revelation"); }
    catch (_) { nav("/abonnement?formule=explorer_pro&periode=mois"); }
    finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pb-20">
      <div className="pt-8" />

      <section className="mb-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[30px] sm:text-[36px] font-black tracking-tight" style={HF}>Modèles pour t'inspirer</h1>
          <input value={cherche} onChange={(e) => setCherche(e.target.value)} placeholder="Chercher un métier : boulangerie, coach, avocat…" aria-label="Chercher un modèle" className="w-full sm:w-72 rounded-full border border-line bg-white px-4 py-2 text-[13.5px] outline-none focus:border-ink/40" />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">{FILTRES.map(([k, l]) => <button key={k} type="button" aria-pressed={genre === k} onClick={() => setGenre(k)} className={cx("rounded-full border px-3 py-1.5 text-[13px] font-semibold", genre === k ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-soft hover:border-ink/40")}>{l}</button>)}</div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {liste.map((m) => (
            <article key={m.filtre + m.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
              <div className="relative aspect-[16/10] border-b border-line bg-[#F4F2EE]">
                <span className="absolute inset-0 grid place-items-center text-[22px] font-black text-ink-faint" style={HF}>{m.nom}</span>
                <img src={`/vitrine/${m.id}.jpg`} alt={`${m.nom} : ${m.pour}`} loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} className="relative block h-full w-full object-cover object-top" />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="text-[11.5px] font-bold uppercase tracking-wider text-[#1765E8]">{m.etiquette}</p>
                <h3 className="mt-1 text-[17px] font-bold">{m.nom} <span className="font-normal text-ink-soft">· {m.pour}</span></h3>
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                  <button type="button" onClick={() => reprendre(m)} className="rounded-xl bg-ink px-4 py-2 text-[13.5px] font-bold text-white hover:opacity-90">Partir de celui-ci</button>
                  {m.slug && <a href={`/s/${m.slug}`} target="_blank" rel="noopener" className="rounded-xl border border-line px-3 py-2 text-[13.5px] font-semibold text-ink-soft hover:border-ink/40">Voir en ligne ↗</a>}
                </div>
              </div>
            </article>
          ))}
          {!liste.length && <p className="col-span-full py-10 text-center text-ink-soft">Aucun modèle pour « {cherche} ». Écris ton idée dans Créer : Bingoo! part du modèle le plus proche.</p>}
        </div>
        <p className="mt-3 text-[12.5px] text-ink-faint">Vraies captures des modèles de Bingoo!. Ta version reprend la mise en page du modèle, avec ton nom, tes textes et tes couleurs.</p>
      </section>

      <h2 className="mb-4 text-[22px] font-black tracking-tight" style={HF}>Modèles de logiciels prêts à l'emploi</h2>

      <div className="space-y-8">
        {MODELES.map((m, i) => {
          const k = img[m.id] ?? 0;
          return (
            <section key={m.id} className={cx("grid gap-6 lg:gap-10 items-start rounded-3xl border border-line bg-white p-4 sm:p-6", i % 2 ? "lg:grid-cols-[1fr_1.35fr]" : "lg:grid-cols-[1.35fr_1fr]")}>
              <div className={cx(i % 2 && "lg:order-2")}>
                <div className="overflow-hidden rounded-2xl border border-line bg-paper shadow-[0_30px_60px_-40px_rgba(21,23,42,.45)]">
                  <img src={`/modeles/${m.id}-${k + 1}.webp`} alt={`${m.titre} : aperçu ${k + 1}`} loading="lazy" className="block w-full aspect-[16/10] object-cover object-top" />
                </div>
                <div className="mt-2.5 flex justify-center gap-1.5">{[0, 1, 2].map((j) => <button key={j} aria-label={`Aperçu ${j + 1}`} onClick={() => setImg((x) => ({ ...x, [m.id]: j }))} className={cx("h-2 rounded-full transition-all", k === j ? "w-6 bg-ink" : "w-2 bg-ink/20 hover:bg-ink/40")} />)}</div>
              </div>
              <div className={cx(i % 2 && "lg:order-1")}>
                <span className="inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-[12px] font-bold text-white" style={{ background: m.couleur }}>Testé par Bingoo!</span>
                <h2 className="mt-3 text-[26px] font-black tracking-tight" style={HF}>{m.titre}</h2>
                <p className="mt-2 text-[15px] text-ink-soft">{m.accroche}</p>
                <ul className="mt-4 space-y-1.5 text-[14px]">{m.fonctions.map((x) => <li key={x} className="flex gap-2"><span className="mt-[3px] grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: m.couleur }}>✓</span>{x}</li>)}</ul>
                <p className="mt-4 text-[12.5px] text-ink-faint">Pour : {m.metiers.join(", ")}… · Aperçu : {m.exemple}</p>
                {ouvert !== m.id ? (
                  <button onClick={() => choisir(m)} className="mt-5 rounded-xl bg-ink px-5 py-3 text-[14.5px] font-bold text-white hover:opacity-90">Utiliser ce modèle</button>
                ) : (
                  <div className="mt-5 rounded-2xl border border-line bg-[#FCFBF9] p-4 space-y-3">
                    <div>
                      <label className="block text-[13px] font-semibold">Pour quel métier ou quel public ?
                        <input autoFocus value={f.metier} onChange={(e) => setF({ ...f, metier: e.target.value })} placeholder={`Ex. ${m.metiers[0].toLowerCase()}`} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-[14px] font-normal outline-none focus:border-ink-faint" />
                      </label>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">{m.metiers.slice(0, 4).map((x) => <button type="button" key={x} onClick={() => setF({ ...f, metier: x })} className={cx("rounded-full border px-2.5 py-1 text-[12px] font-medium", f.metier === x ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink-faint")}>{x}</button>)}</div>
                    </div>
                    <label className="block text-[13px] font-semibold">Son nom <span className="font-normal text-ink-faint">(facultatif : sinon Bingoo! en propose un)</span>
                      <input value={f.nom} maxLength={40} onChange={(e) => setF({ ...f, nom: e.target.value })} placeholder="Ex. Salonia" className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-[14px] font-normal outline-none focus:border-ink-faint" />
                    </label>
                    <div className="text-[13px] font-semibold">Sa couleur
                      <div className="mt-1.5 flex flex-wrap gap-2">{COULEURS.map((c) => <button type="button" key={c} aria-label={`Couleur ${c}`} onClick={() => setF({ ...f, couleur: c })} className={cx("h-7 w-7 rounded-full", f.couleur === c && "ring-2 ring-offset-2 ring-ink")} style={{ background: c }} />)}</div>
                    </div>
                    {err && <p className="text-[13px] text-[#B42318]">{err}</p>}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button disabled={busy} onClick={() => lancer(m)} className="rounded-xl bg-[#1765E8] px-5 py-2.5 text-[14px] font-bold text-white hover:opacity-90 disabled:opacity-50">{busy ? "Un instant…" : paye(ws) ? "Construire mon SaaS" : "Continuer"}</button>
                      <button onClick={() => setOuvert(null)} className="rounded-xl px-3 py-2.5 text-[13.5px] text-ink-soft hover:text-ink">Annuler</button>
                    </div>
                    <p className="text-[11.5px] text-ink-faint">Compris dans l'abonnement Lancer (un SaaS par abonnement). Bingoo! construit la meilleure version possible ; rien ne garantit son succès commercial.</p>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
      <p className="mt-10 text-center text-[14px] text-ink-soft">Tu préfères partir d'un SaaS qui marche déjà ? <button onClick={() => nav("/explorer/trouver")} className="font-semibold text-ink underline underline-offset-2">Trouver mon idée</button></p>
    </div>
  );
}
