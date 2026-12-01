// Modèle « Comptoir » : page de présentation d'un SaaS (Logiciel de commande à emporter), d'après la page « Payno » du deuxième lot de Jean.
// Textes et nom originaux ; les visuels sont de vraies captures du modèle d'appli « emporter » de Bingoo!, jamais des écrans dessinés.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Comptoir", slug: "comptoir", metier: "Logiciel de commande à emporter", style: "Page de lancement SaaS", marque: "comptoir", bouton: "Essai gratuit", email: "hello@comptoir-app.fr",
  photo: "modern bright office, natural light, high detail, no text, no logo, no watermark, no screen content",
  theme: { rayon: 18, polices: { titres: "Plus Jakarta Sans", texte: "Inter", import: "family=Plus+Jakarta+Sans:wght@500;700&family=Inter:wght@400;500;600", graisseTitre: 700 }, couleurs: { fond: "#FFF8F2", texte: "#101322", doux: "#5C6174", accent: "#EA580C", carte: "#FFFFFF", doux2: "#EEF0F6", ligne: "#E1E4EE", sombre: "#101322" } },
  nav: [["Fonctions","fonctions"],["Comment ça marche","etapes"],["Tarifs","tarifs"],["Questions","faq"]],
  hero: { type: "split", sur: "Click & collect", titre: "Vos clients commandent, vous préparez", texte: "Une carte en ligne, des commandes qui arrivent en cuisine et un créneau de retrait pour chacun.", bouton: "Essayer gratuitement", ancre: "tarifs", bouton2: "Voir une démo", image: "https://bingoo.fr/modeles/emporter-1.webp", alt: "Capture de l'application" },
  sections: [
    { id: "fonctions", type: "cartes", sous: "Fonctions", titre: "Tout au même endroit", colonnes: 3, ratio: "16 / 10", cartes: [{ titre: "Commandes", texte: "Du nouveau au prêt, en un geste.", image: "https://bingoo.fr/modeles/emporter-1.webp" }, { titre: "Ventes", texte: "Le chiffre du jour et de la semaine.", image: "https://bingoo.fr/modeles/emporter-2.webp" }, { titre: "Carte", texte: "Vos produits et leurs prix.", image: "https://bingoo.fr/modeles/emporter-3.webp" }] },
    { id: "etapes", type: "etapes", fond: "doux", sous: "Comment ça marche", titre: "Prêt en dix minutes", etapes: [["Créez votre compte", "Sans carte bancaire, en une minute."], ["Ajoutez vos données", "Importez un fichier ou partez de zéro."], ["C'est parti", "Tout est à jour, pour toute l'équipe."]] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Un prix simple", offres: [{ nom: "Découverte", prix: "0 €", unite: " / mois", points: ["1 utilisateur", "Fonctions essentielles", "Aide par e-mail"] }, { nom: "Pro", prix: "19 €", unite: " / mois", points: ["Jusqu'à 10 utilisateurs", "Toutes les fonctions", "Aide prioritaire"] }, { nom: "Sur mesure", prix: "Sur devis", points: ["Utilisateurs illimités", "Accompagnement dédié", "Facturation annuelle"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Puis-je essayer sans payer ?", "Oui, l'offre Découverte est gratuite, sans limite de durée."], ["Mes données sont-elles en sécurité ?", "Elles sont hébergées en Europe et sauvegardées chaque jour."], ["Puis-je arrêter quand je veux ?", "Oui, sans engagement ni frais."]] },
  ],
  fin: { titre: "Prêt à vous lancer ?", texte: "Créez votre compte en une minute, sans carte bancaire." },
});
