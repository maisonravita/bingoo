import { refProjet } from "../../supabase/functions/_shared/faisabilite-regles.mjs";
import { lirePreuve } from "./preuve.js";
// Bingoo V1 — après le choix de l'offre : dossier de lancement et instructions de construction.
// Tout est assemblé par le code à partir du parcours (aucun appel IA payé par Bingoo).
// Le client construit avec SON ChatGPT ou SON Claude ; on ne lui vend jamais « un prompt ».
import { normaliserBrouillon, pistesProjet, nombreClients } from "./onboardingV1.js";

export const OFFRES_CONSTRUCTION = ["bingoo_premium", "bingoo_pro", "bingoo_build", "bingoo_studio"];

// Construire gratuitement, payer pour mettre en ligne : la construction est ouverte à l'offre gratuite V1 (1 projet,
// 1 SaaS visible par son créateur seul) comme aux abonnés. Les anciens comptes (legacy) gardent leur parcours.
export function constructionOuverte(draft, regime) {
  return ["free", "pro", "build"].includes(regime);
}
// Le SaaS peut-il être mis en ligne ? Abonnement actif, ou offre choisie en mode test (même calcul que bingoo_v1_plan).
export const miseEnLigneOuverte = (regime) => ["pro", "build"].includes(regime);

const FONCTIONS_SOCLE = [
  "Inscription, connexion et mot de passe oublié",
  "Tableau de bord clair dès la première connexion",
  "Abonnement mensuel avec paiement en ligne (Stripe) et page « Mon abonnement »",
  "Pages légales : mentions légales, CGU, confidentialité",
];

function fonctionsMetier(d) {
  const cat = String(d.inspiration?.categorie || d.category || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/immobili/.test(cat)) return ["Catalogue de biens avec photos, prix et filtres (ville, budget, durée)", "Fiche détaillée d'un bien avec demande de contact", "Espace propriétaire pour publier et gérer ses annonces", "Messagerie simple entre locataire et propriétaire"];
  if (/restaur|commerc|retail|boutique/.test(cat)) return ["Catalogue produits ou menu modifiable", "Prise de commande ou de réservation", "Suivi des commandes du jour", "Fiche client et historique"];
  if (/marketing|seo|reseau|publicit|contenu/.test(cat)) return ["Création et planification de contenus", "Calendrier de publication", "Statistiques de performance simples", "Suggestions d'actions pour la semaine"];
  if (/crm|vente|prospect|email/.test(cat)) return ["Liste de contacts avec étapes de vente", "Suivi des relances et rappels", "Modèles d'e-mails", "Tableau des ventes du mois"];
  if (/gestion|projet|productiv|collabor/.test(cat)) return ["Projets et tâches avec responsables et échéances", "Vue tableau et vue liste", "Commentaires et pièces jointes", "Récapitulatif de la semaine"];
  if (/educ|format/.test(cat)) return ["Catalogue de cours ou modules", "Suivi de progression de l'élève", "Quiz ou exercices", "Certificat de fin de parcours"];
  if (/factur|compta|paiement|financ/.test(cat)) return ["Création de devis et factures", "Suivi des paiements reçus et en retard", "Fiche client", "Export comptable (CSV)"];
  if (/rh|paie|recrut/.test(cat)) return ["Fiches collaborateurs ou candidats", "Suivi des étapes (entretiens, congés…)", "Documents partagés", "Tableau de bord de l'équipe"];
  if (/sante/.test(cat)) return ["Prise de rendez-vous en ligne", "Rappels automatiques", "Fiche patient minimale (sans données médicales sensibles)", "Agenda du praticien"];
  if (/donnee|analytic|data/.test(cat)) return ["Import de données (CSV)", "Indicateurs clés en tableau de bord", "Graphiques simples et filtres", "Export des rapports"];
  return ["La fonction principale qui rend le même service que l'entreprise d'inspiration", "Un parcours en 3 étapes maximum jusqu'au premier résultat utile", "Historique des actions de l'utilisateur", "Paramètres du compte"];
}

export function dossierLancement(raw) {
  const d = normaliserBrouillon(raw);
  const insp = d.inspiration;
  // Le curseur d'objectif n'existe pas dans ces deux parcours : on n'affiche pas un montant que le membre n'a pas choisi
  const clients = ["tendances", "idee_personnelle"].includes(d.intent) ? null : nombreClients(d.goal, d.price);
  return {
    nom: d.projectName || "Mon futur business",
    inspiration: insp ? { nom: insp.nom, domaine: insp.domaine, montant: lirePreuve(insp)?.court ?? null } : null,
    concept: d.miniAnalyse?.concept || (insp ? `Une alternative originale à ${insp.nom}, pensée pour le marché francophone.` : d.idea || "Un produit original qui répond à un besoin déjà prouvé."),
    ce_que_fait_inspiration: d.miniAnalyse?.resume || insp?.fait || "",
    clientele: d.clientele || "À préciser avec tes premiers utilisateurs",
    objectif: { ca: d.goal, prix: d.price, clients },
    fonctionnalites: [...fonctionsMetier(d), ...FONCTIONS_SOCLE],
    ameliorations: d.miniAnalyse?.pistes?.length ? d.miniAnalyse.pistes : pistesProjet(insp),
    design: ["Identité visuelle originale (nom, couleurs, logo) — rien de repris de l'entreprise d'inspiration", "Interface en français, vouvoiement des utilisateurs", "Mobile d'abord : tout doit marcher sur téléphone", "Sobre et lisible : une action principale par écran"],
    technique: ["Next.js + TypeScript", "Tailwind CSS", "Supabase (base de données et connexion)", "Stripe (abonnements)"],
  };
}

export function instructionsConstruction(raw) {
  const x = dossierLancement(raw);
  const l = [];
  l.push(`Tu es un développeur full-stack expérimenté. Construis avec moi « ${x.nom} », une application web (SaaS) complète et fonctionnelle.`);
  l.push("");
  l.push("## Le projet");
  l.push(`- Concept : ${x.concept}`);
  if (x.inspiration) l.push(`- Marché prouvé : ${x.inspiration.nom} (${x.inspiration.domaine}) répond déjà à ce besoin${x.ce_que_fait_inspiration ? ` — ce que fait ce produit : ${x.ce_que_fait_inspiration}` : ""}. Inspire-toi du besoin, pas du produit : ne reprends ni sa marque, ni ses textes, ni son code, ni ses images.`);
  l.push(`- Clientèle visée : ${x.clientele}`);
  if (x.objectif.clients) l.push(`- Modèle : abonnement à ${x.objectif.prix} €/mois (objectif de ${x.objectif.ca} €/mois, soit environ ${x.objectif.clients} abonnés — objectif, pas une garantie).`);
  l.push("");
  l.push("## Fonctionnalités de la première version");
  x.fonctionnalites.forEach((f) => l.push(`- ${f}`));
  l.push("");
  l.push("## Améliorations par rapport à l'existant");
  x.ameliorations.forEach((f) => l.push(`- ${f}`));
  l.push("");
  l.push("## Design");
  x.design.forEach((f) => l.push(`- ${f}`));
  l.push("");
  l.push("## Technique imposée (pour la mise en ligne avec Bingoo)");
  l.push(`- ${x.technique.join(", ")}.`);
  l.push("- Fournis un fichier .env.example avec toutes les variables nécessaires, sans aucune vraie clé.");
  l.push("- Fournis un README en français : installation, configuration et lancement.");
  l.push("");
  l.push("## Comment travailler avec moi");
  l.push("1. Commence par me proposer la liste des écrans et la structure des données, en 10 lignes maximum, et attends ma validation.");
  l.push("2. Construis ensuite l'application étape par étape, en vérifiant que chaque partie fonctionne.");
  l.push("3. À la fin, donne-moi tout le projet complet, prêt à être mis en ligne.");
  l.push("Je ne suis pas développeur : explique chaque étape simplement, sans jargon.");
  return l.join("\n");
}

export const IA_CONSTRUCTION = [
  { id: "chatgpt", nom: "ChatGPT", url: "https://chatgpt.com/" },
  { id: "claude", nom: "Claude", url: "https://claude.ai/new" },
  // Le Chat (Mistral) accepte les connecteurs personnalisés dès l'offre gratuite : la solution pour qui n'a pas d'IA payante
  { id: "lechat", nom: "Le Chat", url: "https://chat.mistral.ai/chat", gratuit: true },
];

// Le dossier partagé avec l'IA via le connecteur Bingoo! (table dossiers_projet, lu par ouvrir_dossier)
export function dossierPourConnecteur(raw) {
  const d = normaliserBrouillon(raw), x = dossierLancement(d);
  const liste = (a) => a.map((f) => "- " + f).join("\n");
  return {
    origine: "explorer",
    reference: refProjet(d),
    concept: [`Nom du projet : ${x.nom}.`, x.concept, x.ce_que_fait_inspiration && `Ce que fait le produit d'inspiration : ${x.ce_que_fait_inspiration}`].filter(Boolean).join("\n").slice(0, 8000),
    clientele: x.clientele.slice(0, 4000),
    fonctionnalites: liste(x.fonctionnalites).slice(0, 4000),
    ecrans: "",
    tarifs: x.objectif.clients ? `Abonnement à ${x.objectif.prix} €/mois. Objectif : ${x.objectif.ca} €/mois, soit environ ${x.objectif.clients} abonnés (objectif, non garanti).` : "Abonnement mensuel.",
    differenciation: liste([...x.ameliorations, ...x.design]).slice(0, 4000),
  };
}

export function demandeConnecteur(dossierId, raw) {
  const d = normaliserBrouillon(raw);
  return `Avec le connecteur Bingoo!, ouvre mon dossier ${dossierId} (ouvrir_dossier) et lis guide_construction. La conception de « ${d.projectName || "mon SaaS"} » y est déjà validée par moi dans Bingoo! (qui paie, formules, écrans, pages publiques, données) : ne me la redemande pas. Construis-la telle quelle avec creer_saas (avec ce dossier_id, ses collections, ses écrans, ses pages publiques et ses formules), avec une page de présentation sur mesure (paramètre page, en suivant structure_page_origine du dossier, avec des textes originaux), puis écris chaque écran avec ecrire_ecran jusqu'à la mise en ligne. ${d.offre ? `Mon offre, avec mes mots (prioritaire : adapte écrans, textes et formules pour la respecter) : « ${d.offre} ». ` : ""}Ne code jamais ce que Bingoo! fournit déjà. Ne t'arrête que si quelque chose est techniquement impossible. À la fin, donne-moi l'adresse de mon SaaS. Je ne suis pas développeur : explique simplement, en français.`;
}

// Étapes pour brancher le connecteur Bingoo! dans chaque IA (reprises de l'ancienne page Connecteur)
export const IAS = [
  { id: "claude", nom: "Claude", note: "Site ou application", etapes: ["Ouvre Plug-ins dans le menu de gauche (ou Paramètres, puis Connecteurs).", "Clique sur « Ajouter », puis « Ajouter un connecteur personnalisé ».", "Nomme-le Bingoo! et colle ton adresse.", "Dans une conversation, active Bingoo! dans le menu des outils."] },
  { id: "chatgpt", nom: "ChatGPT", note: "Site ou application", etapes: ["Ouvre Paramètres, puis Applications et connecteurs.", "Active le mode développeur dans les paramètres avancés.", "Crée un connecteur, colle ton adresse, sans authentification.", "Choisis Bingoo! dans les outils d'une conversation."] },
  { id: "lechat", nom: "Le Chat", note: "Mistral, offre gratuite comprise", etapes: ["Sur chat.mistral.ai, dans le menu de gauche, ouvre Context (ou Intelligence), puis Connecteurs.", "Clique sur « + Ajouter un connecteur », onglet « Connecteur MCP personnalisé ».", "Nomme-le bingoo (sans espace) et colle ton adresse.", "Dans une conversation, active Bingoo! dans la barre d'outils."] },
  { id: "gemini", nom: "Gemini", note: "Selon les pays et les comptes", etapes: ["Sur gemini.google.com, ouvre Paramètres, puis Applications connectées.", "Sous « Applications personnalisées », choisis « Ajouter une application personnalisée ».", "Colle ton adresse et valide.", "Demande à Gemini d'utiliser Bingoo! dans ta conversation."], info: "Google ouvre cette option progressivement : si tu ne la vois pas encore, utilise un autre assistant de la liste." },
  { id: "perplexity", nom: "Perplexity", note: "Pro, Max ou Enterprise", etapes: ["Ouvre Paramètres, puis Connecteurs.", "Clique sur « + Connecteur personnalisé » et choisis « Distant ».", "Nomme-le Bingoo!, colle ton adresse, sans authentification.", "Active Bingoo! dans ta conversation."] },
];
