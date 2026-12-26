import { comprendre } from "../../supabase/functions/_shared/cibles-metier.mjs";
// Quand un secteur n'a pas assez de SaaS livrables, Bingoo propose les siens : ses briques certifiées, réglées sur un métier du secteur.
// Règle : uniquement des briques du périmètre V1, un métier précis, jamais de fonction hors périmètre (vérifié par tests/adaptations.mjs).
export const BRIQUES = { clients: "Fiches clients", demandes: "Demandes reçues en ligne", rdv: "Rendez-vous", reservations: "Réservations en ligne", stock: "Stock et matériel", devis: "Devis et factures", projets: "Suivi des projets", formations: "Formations et progression", adherents: "Adhérents et cotisations", contenus: "Contenus à valider", chiffres: "Suivi des chiffres", espace: "Espace client", relances: "Relances par e-mail" };
const a = (titre, idee, ...briques) => ({ titre, idee, briques });
export const ADAPTATIONS = {
  "Réseaux sociaux et contenu": [
    a("Validation de contenus pour community managers", "Un logiciel pour les community managers indépendants : ils préparent leurs contenus, le client les valide en ligne depuis son espace et les retours restent au même endroit.", "contenus", "clients", "espace", "relances"),
    a("Devis et tournages pour vidéastes", "Un logiciel pour les vidéastes indépendants : demandes reçues en ligne, devis acceptés par le client, rendez-vous de tournage et suivi des factures.", "demandes", "devis", "rdv", "espace")],
  "Marketing et SEO": [
    a("Suivi des missions pour consultants SEO", "Un logiciel pour les consultants SEO indépendants : missions en cours, actions à faire par client, contenus à valider et chiffres du mois partagés dans un espace client.", "projets", "contenus", "chiffres", "espace"),
    a("Demandes et avis pour commerces de proximité", "Un logiciel pour les commerçants de quartier : demandes reçues en ligne, fiches clients, demande d'avis par e-mail après la visite et suivi des réponses.", "demandes", "clients", "relances", "chiffres")],
  "Gestion de projet": [
    a("Suivi de projets pour architectes d'intérieur", "Un logiciel pour les architectes d'intérieur indépendants : projets par étapes, documents à valider par le client, devis et factures.", "projets", "contenus", "devis", "espace"),
    a("Interventions pour entreprises de nettoyage", "Un logiciel pour les petites entreprises de nettoyage : planning des interventions, fiches clients, devis et suivi des factures.", "projets", "rdv", "clients", "devis")],
  "IA et automatisation": [
    a("Relances automatiques pour indépendants", "Un logiciel pour les consultants indépendants : il suit les devis envoyés, relance le client par e-mail tout seul et s'arrête dès que le devis est accepté.", "devis", "relances", "clients", "chiffres"),
    a("Préparation de contenus pour formateurs", "Un logiciel pour les formateurs indépendants : idées de contenus, textes préparés puis validés, et calendrier de ce qui reste à publier.", "contenus", "projets", "chiffres")],
  "Développeurs et no-code": [
    a("Portail client pour développeurs freelances", "Un logiciel pour les développeurs freelances : demandes des clients, projets par étapes, devis acceptés en ligne et espace où le client suit l'avancement.", "demandes", "projets", "devis", "espace"),
    a("Suivi de maintenance pour agences web", "Un logiciel pour les petites agences web : demandes d'intervention par client, priorités, temps prévu et factures du mois.", "demandes", "projets", "devis", "chiffres")],
  "Paiement et finance": [
    a("Suivi des règlements pour indépendants", "Un logiciel pour les consultants indépendants : factures à encaisser, acomptes, règlements en retard et relances par e-mail.", "devis", "relances", "clients", "chiffres"),
    a("Budget des associations", "Un logiciel pour les petites associations : cotisations attendues, règlements reçus, dépenses et chiffres du mois.", "adherents", "chiffres", "relances")],
  "Éducation et formation": [
    a("Sessions pour formateurs indépendants", "Un logiciel pour les formateurs indépendants : sessions, inscriptions en ligne, stagiaires, devis et factures.", "formations", "reservations", "devis", "espace"),
    a("Cours et progression pour professeurs particuliers", "Un logiciel pour les professeurs particuliers : cours réservés en ligne, exercices, progression de chaque élève et factures.", "formations", "reservations", "clients", "devis")],
  "Données et analytics": [
    a("Tableau de bord pour gérants de restaurant", "Un logiciel pour les gérants de restaurant : chiffres du jour saisis en une minute, comparaison avec la semaine passée et suivi des réservations.", "chiffres", "reservations"),
    a("Suivi d'activité pour coachs sportifs", "Un logiciel pour les coachs sportifs : rendez-vous, chiffres de chaque client et progression affichée dans son espace.", "chiffres", "rdv", "clients", "espace")],
  "Collaboration et documents": [
    a("Validation de documents pour graphistes", "Un logiciel pour les graphistes indépendants : le client voit ses documents, demande une correction ou valide, et chaque version est gardée.", "contenus", "projets", "espace", "relances"),
    a("Vie interne des petites associations", "Un logiciel pour les associations : adhérents, documents partagés, événements et inscriptions.", "adherents", "contenus", "reservations")],
  "E-commerce": [
    a("Stock et commandes pour créateurs artisanaux", "Un logiciel pour les boutiques de créateurs : stock des pièces, commandes sur mesure demandées en ligne, devis et suivi.", "stock", "demandes", "devis", "clients"),
    a("Retours clients pour petites boutiques en ligne", "Un logiciel pour les petites boutiques en ligne : demandes des clients, avis recueillis par e-mail et suivi jusqu'à la réponse.", "demandes", "clients", "relances", "chiffres")],
  "Santé": [
    a("Rendez-vous pour praticiens du bien-être", "Un logiciel pour les praticiens du bien-être (sophrologues, masseurs) : réservations en ligne, rappel par e-mail et factures, sans aucune donnée médicale.", "reservations", "clients", "devis", "relances"),
    a("Ateliers collectifs pour coachs bien-être", "Un logiciel pour les coachs bien-être : ateliers, inscriptions en ligne, places restantes et rappel par e-mail, sans aucune donnée médicale.", "reservations", "formations", "relances")],
  "CRM et ventes": [
    a("Suivi commercial pour artisans", "Un logiciel pour les artisans : demandes reçues en ligne, devis envoyés, relances par e-mail et chantiers gagnés.", "demandes", "devis", "relances", "chiffres"),
    a("Suivi des clients pour organisateurs de mariage", "Un logiciel pour les organisateurs de mariage : demandes, rendez-vous, devis acceptés en ligne et préparation de chaque événement.", "demandes", "rdv", "devis", "projets")],
  "Sécurité et conformité": [
    a("Contrôles périodiques pour petites entreprises", "Un logiciel pour les responsables sécurité au travail : contrôles à faire, risques relevés, actions et échéances rappelées par e-mail.", "projets", "relances", "chiffres"),
    a("Suivi du matériel à vérifier", "Un logiciel pour les entreprises de maintenance : matériel de chaque client, date de la prochaine vérification et interventions réalisées.", "stock", "rdv", "clients", "relances")],
  "Commerce et restauration": [
    a("Commandes et devis pour traiteurs", "Un logiciel pour les traiteurs : demandes d'événements reçues en ligne, devis acceptés par le client, acomptes et préparation.", "demandes", "devis", "projets", "espace"),
    a("Réservations pour salons de coiffure", "Un logiciel pour les salons de coiffure indépendants : réservations en ligne, fiches clients, stock de produits et rappel par e-mail.", "reservations", "clients", "stock", "relances")],
  "Paie et RH": [
    a("Planning des extras pour traiteurs", "Un logiciel pour les traiteurs qui emploient des extras : fiche de chaque personne, événements à couvrir, planning et heures du mois.", "clients", "rdv", "chiffres", "relances"),
    a("Formation interne des nouveaux salariés", "Un logiciel pour les restaurants qui embauchent : parcours de formation des nouveaux, étapes validées et progression visible.", "formations", "projets", "chiffres")],
  "Immobilier": [
    a("Interventions pour conciergeries", "Un logiciel pour les conciergeries de location saisonnière : logements, réservations, ménages à prévoir et rapport au propriétaire dans son espace.", "reservations", "projets", "clients", "espace"),
    a("Visites et dossiers pour agences immobilières indépendantes", "Un logiciel pour les agences immobilières indépendantes : demandes reçues en ligne, visites en rendez-vous et suivi de chaque projet.", "demandes", "rdv", "clients", "projets")],
  "Recrutement": [
    a("Candidatures pour restaurants", "Un logiciel pour les restaurants qui recrutent : candidatures reçues en ligne, entretiens en rendez-vous et réponses par e-mail.", "demandes", "rdv", "projets", "relances"),
    a("Suivi des missions pour recruteurs indépendants", "Un logiciel pour les recruteurs indépendants : candidats par poste, avancement partagé avec l'entreprise dans son espace, devis et factures.", "projets", "clients", "devis", "espace")],
  "Facturation et comptabilité": [
    a("Devis et acomptes pour photographes", "Un logiciel pour les photographes : devis acceptés en ligne, acompte, solde et relance par e-mail des factures en retard.", "devis", "espace", "relances", "clients"),
    a("Devis de chantier pour peintres en bâtiment", "Un logiciel pour les peintres en bâtiment : devis par pièce, acceptation en ligne, suivi du chantier et règlements.", "devis", "projets", "clients", "relances")],
  "Support client": [
    a("Demandes clients pour réparateurs", "Un logiciel pour les ateliers de réparation : demandes reçues en ligne, avancement de chaque réparation, devis et espace où le client suit son dossier.", "demandes", "projets", "devis", "espace"),
    a("Demandes des locataires pour gestionnaires", "Un logiciel pour les gestionnaires de locations : demandes des locataires, interventions à prévoir et réponse par e-mail.", "demandes", "projets", "clients", "relances")],
  "Juridique": [
    a("Rendez-vous et dossiers pour médiateurs", "Un logiciel pour les médiateurs et consultants juridiques indépendants : demandes reçues en ligne, rendez-vous, étapes de chaque dossier, devis et factures.", "demandes", "rdv", "projets", "devis"),
    a("Échéances pour petites entreprises", "Un logiciel pour les consultants qui suivent les contrats de petites entreprises : documents, dates importantes et rappel par e-mail avant chaque échéance.", "projets", "clients", "relances", "espace")],
  "Prospection et emailing": [
    a("Suivi des prospects pour indépendants", "Un logiciel pour les consultants indépendants : prospects, prochaine relance, devis envoyés et chiffres du mois.", "clients", "relances", "devis", "chiffres"),
    a("Demandes de devis pour artisans", "Un logiciel pour les artisans : une page qui reçoit les demandes de devis, une réponse par e-mail et une relance si le client ne répond pas.", "demandes", "devis", "relances")],
  "Événements": [
    a("Location de matériel pour prestataires", "Un logiciel pour les loueurs de matériel d'événement : stock disponible, réservations, devis acceptés en ligne et retours à contrôler.", "stock", "reservations", "devis", "clients"),
    a("Préparation des mariages pour DJ", "Un logiciel pour les DJ de mariage : demandes reçues en ligne, devis et acompte, rendez-vous et choix du couple dans son espace.", "demandes", "devis", "rdv", "espace")],
  "Logistique et transport": [
    a("Devis et planning pour déménageurs", "Un logiciel pour les petits déménageurs : demandes reçues en ligne, devis accepté par le client, planning des équipes et factures.", "demandes", "devis", "rdv", "projets"),
    a("Stock pour petits entrepôts", "Un logiciel pour les petits entrepôts : matériel et produits en stock, entrées, sorties, seuils d'alerte et clients.", "stock", "clients", "chiffres")],
  "Agences et freelances": [
    a("Projets et devis pour graphistes", "Un logiciel pour les graphistes freelances : devis acceptés en ligne, projets par étapes, contenus à valider et factures.", "devis", "projets", "contenus", "espace"),
    a("Missions pour consultants indépendants", "Un logiciel pour les consultants indépendants : missions, rendez-vous, chiffres par client et suivi des règlements.", "projets", "rdv", "chiffres", "devis")],
  "BTP et artisans": [
    a("Chantiers et devis pour plombiers", "Un logiciel pour les plombiers : demandes reçues en ligne, devis acceptés par le client, interventions planifiées et factures.", "demandes", "devis", "rdv", "relances"),
    a("Entretiens réguliers pour paysagistes", "Un logiciel pour les paysagistes : clients réguliers, interventions prévues, devis et suivi des règlements.", "clients", "rdv", "devis", "relances")],
};
/** Ce qu'on montre pour un secteur : ses SaaS réels d'abord, complétés jusqu'à 3 par les versions de Bingoo. Hors secteur : seulement si on n'a rien à adapter. */
export function propositions(categorie, cartes) {
  const duSecteur = categorie ? cartes.filter((c) => c.categorie === categorie) : cartes, adaptees = categorie ? ADAPTATIONS[categorie] ?? [] : [];
  return adaptees.length ? { cartes: duSecteur, adaptees: adaptees.slice(0, Math.max(1, 3 - duSecteur.length)) } : { cartes, adaptees: [] };
}

// Son idée en SaaS : le besoin et le métier reconnus dans ses mots (cibles-metier), traduits en briques certifiées. Aucune IA, aucune fonction hors périmètre.
const BRIQUES_PAR_BESOIN = { reservation: ["reservations", "rdv", "relances"], devis: ["devis", "relances", "espace"], clients: ["clients", "demandes", "relances"], projets: ["projets", "espace"], planning: ["rdv", "projets"], stock: ["stock", "clients"], formation: ["formations", "reservations"], adherents: ["adherents", "relances"], evenements: ["reservations", "clients"], candidatures: ["demandes", "rdv"], avis: ["demandes", "relances"], contenus: ["contenus", "espace"], location: ["devis", "clients", "relances"], conformite: ["projets", "relances"], frais: ["chiffres", "projets"] };
export function creerDepuisIdee(idee) {
  const { metier, besoins } = comprendre(idee), listes = besoins.map((b) => BRIQUES_PAR_BESOIN[b.id] ?? []), briques = [];
  for (let i = 0; i < 3; i++) for (const l of listes) if (l[i]) briques.push(l[i]);
  const de = (nom) => nom.replace(/^les /, "des ").replace(/^le /, "du ").replace(/^la /, "de la "), pour = metier?.nom, quoi = besoins.slice(0, 2).map((b) => de(b.nom)).join(" et ");
  return { titre: pour ? `Ton SaaS pour ${pour}` : "Ton SaaS sur mesure", briques: [...new Set([...briques, "clients", "espace", "chiffres", "demandes"])].slice(0, 4),
    compris: pour || quoi ? ["un outil", pour && `pour ${pour}`, quoi && `qui s'occupe ${quoi}`].filter(Boolean).join(" ") : "" };
}
