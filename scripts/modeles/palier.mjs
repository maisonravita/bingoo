// Modèle « Palier » : page de présentation d'un SaaS (Logiciel de gestion de stock), d'après la page « Scalora » du deuxième lot de Jean.
// Textes et nom originaux ; les visuels sont de vraies captures du modèle d'appli « stock » de Bingoo!, jamais des écrans dessinés.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Palier", slug: "palier", metier: "Logiciel de gestion de stock", style: "Page de lancement SaaS", marque: "palier", bouton: "Essai gratuit", email: "hello@palier-app.fr",
  photo: "modern bright office, natural light, high detail, no text, no logo, no watermark, no screen content",
  theme: { rayon: 18, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@500;600;700&family=Inter:wght@400;500;600", graisseTitre: 700 }, couleurs: { fond: "#F4F8F9", texte: "#101322", doux: "#5C6174", accent: "#0E7490", carte: "#FFFFFF", doux2: "#EEF0F6", ligne: "#E1E4EE", sombre: "#101322" } },
  nav: [["Comment ça marche","etapes"],["Fonctions","fonctions"],["Tarifs","tarifs"],["Questions","faq"]],
  hero: { type: "vitrine", sur: "Gestion de stock", titre: "Ne soyez plus jamais en rupture", texte: "Vos articles, vos entrées et sorties, et la liste de ce qu'il faut recommander, toujours à jour.", bouton: "Essayer gratuitement", ancre: "tarifs", bouton2: "Voir une démo", image: "https://bingoo.fr/modeles/stock-1.webp", alt: "Capture de l'application" },
  sections: [
    { id: "etapes", type: "etapes", fond: "doux", sous: "Comment ça marche", titre: "Prêt en dix minutes", etapes: [["Créez votre compte", "Sans carte bancaire, en une minute."], ["Ajoutez vos données", "Importez un fichier ou partez de zéro."], ["C'est parti", "Tout est à jour, pour toute l'équipe."]] },
    { id: "fonctions", type: "cartes", sous: "Fonctions", titre: "Tout au même endroit", colonnes: 3, ratio: "16 / 10", cartes: [{ titre: "Tableau de bord", texte: "La valeur du stock et les alertes.", image: "https://bingoo.fr/modeles/stock-1.webp" }, { titre: "Articles", texte: "Chaque référence et sa quantité.", image: "https://bingoo.fr/modeles/stock-2.webp" }, { titre: "À commander", texte: "La liste prête pour vos fournisseurs.", image: "https://bingoo.fr/modeles/stock-3.webp" }] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Un prix simple", offres: [{ nom: "Découverte", prix: "0 €", unite: " / mois", points: ["1 utilisateur", "Fonctions essentielles", "Aide par e-mail"] }, { nom: "Pro", prix: "29 €", unite: " / mois", points: ["Jusqu'à 10 utilisateurs", "Toutes les fonctions", "Aide prioritaire"] }, { nom: "Sur mesure", prix: "Sur devis", points: ["Utilisateurs illimités", "Accompagnement dédié", "Facturation annuelle"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Puis-je essayer sans payer ?", "Oui, l'offre Découverte est gratuite, sans limite de durée."], ["Mes données sont-elles en sécurité ?", "Elles sont hébergées en Europe et sauvegardées chaque jour."], ["Puis-je arrêter quand je veux ?", "Oui, sans engagement ni frais."]] },
  ],
  fin: { titre: "Prêt à vous lancer ?", texte: "Créez votre compte en une minute, sans carte bancaire." },
});
