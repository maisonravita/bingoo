// Modèle « Clef » : page de présentation d'un SaaS (Logiciel de gestion locative), d'après la page « CoinVest » du deuxième lot de Jean.
// Textes et nom originaux ; les visuels sont de vraies captures du modèle d'appli « locatif » de Bingoo!, jamais des écrans dessinés.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Clef", slug: "clef", metier: "Logiciel de gestion locative", style: "Page de lancement SaaS", marque: "clef", bouton: "Essai gratuit", email: "hello@clef-app.fr",
  photo: "modern bright office, natural light, high detail, no text, no logo, no watermark, no screen content",
  theme: { rayon: 18, polices: { titres: "Outfit", texte: "Inter", import: "family=Outfit:wght@500;600;700&family=Inter:wght@400;500;600", graisseTitre: 700 }, couleurs: { fond: "#FBF8F3", texte: "#101322", doux: "#5C6174", accent: "#B45309", carte: "#FFFFFF", doux2: "#EEF0F6", ligne: "#E1E4EE", sombre: "#101322" } },
  nav: [["Fonctions","fonctions"],["Comment ça marche","etapes"],["Tarifs","tarifs"],["Questions","faq"]],
  hero: { type: "vitrine", sur: "Gestion locative", titre: "Vos biens loués, sans tableur", texte: "Loyers reçus, retards, quittances et locataires : tout votre patrimoine locatif sur une seule page.", bouton: "Essayer gratuitement", ancre: "tarifs", bouton2: "Voir une démo", image: "https://bingoo.fr/modeles/locatif-1.webp", alt: "Capture de l'application" },
  sections: [
    { id: "fonctions", type: "cartes", sous: "Fonctions", titre: "Tout au même endroit", colonnes: 3, ratio: "16 / 10", cartes: [{ titre: "Tableau de bord", texte: "Ce qui est encaissé, ce qui manque.", image: "https://bingoo.fr/modeles/locatif-1.webp" }, { titre: "Loyers", texte: "Chaque mois, bien par bien.", image: "https://bingoo.fr/modeles/locatif-2.webp" }, { titre: "Biens", texte: "Vos logements et leurs locataires.", image: "https://bingoo.fr/modeles/locatif-3.webp" }] },
    { id: "etapes", type: "etapes", fond: "doux", sous: "Comment ça marche", titre: "Prêt en dix minutes", etapes: [["Créez votre compte", "Sans carte bancaire, en une minute."], ["Ajoutez vos données", "Importez un fichier ou partez de zéro."], ["C'est parti", "Tout est à jour, pour toute l'équipe."]] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Un prix simple", offres: [{ nom: "Découverte", prix: "0 €", unite: " / mois", points: ["1 utilisateur", "Fonctions essentielles", "Aide par e-mail"] }, { nom: "Pro", prix: "19 €", unite: " / mois", points: ["Jusqu'à 10 utilisateurs", "Toutes les fonctions", "Aide prioritaire"] }, { nom: "Sur mesure", prix: "Sur devis", points: ["Utilisateurs illimités", "Accompagnement dédié", "Facturation annuelle"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Puis-je essayer sans payer ?", "Oui, l'offre Découverte est gratuite, sans limite de durée."], ["Mes données sont-elles en sécurité ?", "Elles sont hébergées en Europe et sauvegardées chaque jour."], ["Puis-je arrêter quand je veux ?", "Oui, sans engagement ni frais."]] },
  ],
  fin: { titre: "Prêt à vous lancer ?", texte: "Créez votre compte en une minute, sans carte bancaire." },
});
