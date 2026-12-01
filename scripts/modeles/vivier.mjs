// Modèle « Vivier » : page de présentation d'un SaaS (Logiciel de recrutement), d'après la page « Lyon » du deuxième lot de Jean.
// Textes et nom originaux ; les visuels sont de vraies captures du modèle d'appli « recrutement » de Bingoo!, jamais des écrans dessinés.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Vivier", slug: "vivier", metier: "Logiciel de recrutement", style: "Page de lancement SaaS", marque: "vivier", bouton: "Essai gratuit", email: "hello@vivier-app.fr",
  photo: "modern bright office, natural light, high detail, no text, no logo, no watermark, no screen content",
  theme: { rayon: 18, polices: { titres: "Manrope", texte: "Inter", import: "family=Manrope:wght@600;800&family=Inter:wght@400;500;600", graisseTitre: 700 }, couleurs: { fond: "#F5F9F6", texte: "#101322", doux: "#5C6174", accent: "#15803D", carte: "#FFFFFF", doux2: "#EEF0F6", ligne: "#E1E4EE", sombre: "#101322" } },
  nav: [["En bref","chiffres"],["Fonctions","fonctions"],["Tarifs","tarifs"],["Questions","faq"]],
  hero: { type: "vitrine", sur: "Recrutement", titre: "Recrutez les bonnes personnes, plus vite", texte: "Vos offres, vos candidats et vos entretiens au même endroit, pour toute l'équipe qui recrute.", bouton: "Essayer gratuitement", ancre: "tarifs", bouton2: "Voir une démo", image: "https://bingoo.fr/modeles/recrutement-1.webp", alt: "Capture de l'application" },
  sections: [
    { id: "chiffres", type: "chiffres", sous: "En bref", titre: "Pensé pour gagner du temps", chiffres: [["1","endroit pour chaque candidat"],["0","CV perdu"],["5 min","pour publier une offre"]] },
    { id: "fonctions", type: "cartes", sous: "Fonctions", titre: "Tout au même endroit", colonnes: 3, ratio: "16 / 10", cartes: [{ titre: "Candidats", texte: "Chaque étape, du CV à l'offre.", image: "https://bingoo.fr/modeles/recrutement-1.webp" }, { titre: "Offres", texte: "Publiées et suivies.", image: "https://bingoo.fr/modeles/recrutement-2.webp" }, { titre: "Entretiens", texte: "Planifiés sans aller-retour.", image: "https://bingoo.fr/modeles/recrutement-3.webp" }] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Un prix simple", offres: [{ nom: "Découverte", prix: "0 €", unite: " / mois", points: ["1 utilisateur", "Fonctions essentielles", "Aide par e-mail"] }, { nom: "Pro", prix: "29 €", unite: " / mois", points: ["Jusqu'à 10 utilisateurs", "Toutes les fonctions", "Aide prioritaire"] }, { nom: "Sur mesure", prix: "Sur devis", points: ["Utilisateurs illimités", "Accompagnement dédié", "Facturation annuelle"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Puis-je essayer sans payer ?", "Oui, l'offre Découverte est gratuite, sans limite de durée."], ["Mes données sont-elles en sécurité ?", "Elles sont hébergées en Europe et sauvegardées chaque jour."], ["Puis-je arrêter quand je veux ?", "Oui, sans engagement ni frais."]] },
  ],
  fin: { titre: "Prêt à vous lancer ?", texte: "Créez votre compte en une minute, sans carte bancaire." },
});
