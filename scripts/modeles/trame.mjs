// Modèle « Trame » : page de présentation d'un SaaS (Logiciel de gestion de projets), d'après les pages SaaS de Jean. Les visuels sont de vraies captures
// des modèles d'application de Bingoo!, jamais des interfaces dessinées.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Trame", slug: "trame", metier: "Logiciel de gestion de projets", style: "Page de lancement SaaS", marque: "trame", bouton: "Essai gratuit", email: "hello@trame-app.fr",
  photo: "modern bright office photography, people working on laptops, natural light, high detail, no text, no logo, no watermark, no screen content",
  theme: { rayon: 18, polices: { titres: "Manrope", texte: "Inter", import: "family=Manrope:wght@600;800&family=Inter:wght@400;500;600", graisseTitre: 700 }, couleurs: { fond: "#F7F6FC", texte: "#101322", doux: "#5C6174", accent: "#6D4AFF", carte: "#FFFFFF", doux2: "#EEF0F6", ligne: "#E1E4EE", sombre: "#101322" } },
  nav: [["Fonctions", "fonctions"], ["Comment ça marche", "etapes"], ["Tarifs", "tarifs"], ["Questions", "faq"]],
  hero: { type: "split", sur: "Gestion de projets", titre: "Tous vos projets, une seule vue", texte: "Tâches, échéances et équipe : chacun sait quoi faire, et quand.", bouton: "Essayer gratuitement", ancre: "tarifs", bouton2: "Voir une démo", image: "https://bingoo.fr/modeles/projets-1.webp", alt: "Capture de l'application" },
  sections: [
    { id: "fonctions", type: "cartes", sous: "Fonctions", titre: "Tout au même endroit", colonnes: 3, ratio: "16 / 10", cartes: [{ titre: "Projets", texte: "Où en est chaque projet.", image: "https://bingoo.fr/modeles/projets-1.webp" }, { titre: "Tâches", texte: "Glissez, déposez, c’est fait.", image: "https://bingoo.fr/modeles/projets-2.webp" }, { titre: "Équipe", texte: "La charge de chacun.", image: "https://bingoo.fr/modeles/projets-3.webp" }] },
    { id: "etapes", type: "etapes", fond: "doux", sous: "Comment ça marche", titre: "Prêt en dix minutes", etapes: [["Créez votre compte", "Sans carte bancaire, en une minute."], ["Ajoutez vos données", "Importez un fichier ou partez de zéro."], ["Travaillez sereinement", "Tout est à jour, pour toute l'équipe."]] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Un prix simple", offres: [{ nom: "Solo", prix: "0 €", unite: " / mois", points: ["1 utilisateur", "Fonctions essentielles", "Aide par e-mail"] }, { nom: "Équipe", prix: "29 €", unite: " / mois", points: ["Jusqu'à 10 utilisateurs", "Toutes les fonctions", "Aide prioritaire"] }, { nom: "Entreprise", prix: "Sur devis", points: ["Utilisateurs illimités", "Accompagnement dédié", "Facturation annuelle"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Puis-je essayer sans payer ?", "Oui, l'offre Solo est gratuite, sans limite de durée."], ["Mes données sont-elles en sécurité ?", "Elles sont hébergées en Europe et sauvegardées chaque jour."]] },
  ],
  fin: { titre: "Prêt à gagner du temps ?", texte: "Créez votre compte en une minute, sans carte bancaire." },
});
