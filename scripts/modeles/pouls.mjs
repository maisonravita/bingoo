// Modèle « Pouls » : page de présentation d'un SaaS (Logiciel de prise de rendez-vous), d'après les pages SaaS de Jean. Les visuels sont de vraies captures
// des modèles d'application de Bingoo!, jamais des interfaces dessinées.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Pouls", slug: "pouls", metier: "Logiciel de prise de rendez-vous", style: "Page de lancement SaaS", marque: "pouls", bouton: "Essai gratuit", email: "hello@pouls-app.fr",
  photo: "modern bright office photography, people working on laptops, natural light, high detail, no text, no logo, no watermark, no screen content",
  theme: { rayon: 18, polices: { titres: "Plus Jakarta Sans", texte: "Inter", import: "family=Plus+Jakarta+Sans:wght@500;700&family=Inter:wght@400;500;600", graisseTitre: 700 }, couleurs: { fond: "#F5F8F7", texte: "#101322", doux: "#5C6174", accent: "#0F9D8A", carte: "#FFFFFF", doux2: "#EEF0F6", ligne: "#E1E4EE", sombre: "#101322" } },
  nav: [["Fonctions", "fonctions"], ["Comment ça marche", "etapes"], ["Tarifs", "tarifs"], ["Questions", "faq"]],
  hero: { type: "split", sur: "Prise de rendez-vous", titre: "Vos rendez-vous, enfin simples", texte: "Vos clients réservent en ligne, reçoivent un rappel, et vous gardez un agenda clair.", bouton: "Essayer gratuitement", ancre: "tarifs", bouton2: "Voir une démo", image: "https://bingoo.fr/modeles/reservation-1.webp", alt: "Capture de l'application" },
  sections: [
    { id: "fonctions", type: "cartes", sous: "Fonctions", titre: "Tout au même endroit", colonnes: 3, ratio: "16 / 10", cartes: [{ titre: "Agenda", texte: "Toute la semaine en un coup d’œil.", image: "https://bingoo.fr/modeles/reservation-1.webp" }, { titre: "Réservation en ligne", texte: "Vos clients choisissent leur créneau.", image: "https://bingoo.fr/modeles/reservation-2.webp" }, { titre: "Clients", texte: "L’historique de chaque client.", image: "https://bingoo.fr/modeles/reservation-3.webp" }] },
    { id: "etapes", type: "etapes", fond: "doux", sous: "Comment ça marche", titre: "Prêt en dix minutes", etapes: [["Créez votre compte", "Sans carte bancaire, en une minute."], ["Ajoutez vos données", "Importez un fichier ou partez de zéro."], ["Travaillez sereinement", "Tout est à jour, pour toute l'équipe."]] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Un prix simple", offres: [{ nom: "Solo", prix: "0 €", unite: " / mois", points: ["1 utilisateur", "Fonctions essentielles", "Aide par e-mail"] }, { nom: "Équipe", prix: "29 €", unite: " / mois", points: ["Jusqu'à 10 utilisateurs", "Toutes les fonctions", "Aide prioritaire"] }, { nom: "Entreprise", prix: "Sur devis", points: ["Utilisateurs illimités", "Accompagnement dédié", "Facturation annuelle"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Puis-je essayer sans payer ?", "Oui, l'offre Solo est gratuite, sans limite de durée."], ["Mes données sont-elles en sécurité ?", "Elles sont hébergées en Europe et sauvegardées chaque jour."]] },
  ],
  fin: { titre: "Prêt à gagner du temps ?", texte: "Créez votre compte en une minute, sans carte bancaire." },
});
