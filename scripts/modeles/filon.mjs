// Modèle « Filon » : page de présentation d'un SaaS (CRM, suivi des prospects), d'après la page « LeadPilot » du deuxième lot de Jean.
// Textes et nom originaux ; les visuels sont de vraies captures du modèle d'appli « crm » de Bingoo!, jamais des écrans dessinés.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Filon", slug: "filon", metier: "CRM, suivi des prospects", style: "Page de lancement SaaS", marque: "filon", bouton: "Essai gratuit", email: "hello@filon-app.fr",
  photo: "modern bright office, natural light, high detail, no text, no logo, no watermark, no screen content",
  theme: { rayon: 18, polices: { titres: "Urbanist", texte: "Inter", import: "family=Urbanist:wght@600;700&family=Inter:wght@400;500;600", graisseTitre: 700 }, couleurs: { fond: "#FFF7F8", texte: "#101322", doux: "#5C6174", accent: "#E11D48", carte: "#FFFFFF", doux2: "#EEF0F6", ligne: "#E1E4EE", sombre: "#101322" } },
  nav: [["Comment ça marche","etapes"],["Fonctions","fonctions"],["En bref","chiffres"],["Tarifs","tarifs"]],
  hero: { type: "vitrine", fondSombre: true, sur: "Suivi des prospects", titre: "Plus de ventes, moins d'oublis", texte: "Chaque prospect, chaque relance et chaque affaire en cours, rangés dans un tableau clair.", bouton: "Essayer gratuitement", ancre: "tarifs", bouton2: "Voir une démo", image: "https://bingoo.fr/modeles/crm-1.webp", alt: "Capture de l'application" },
  sections: [
    { id: "etapes", type: "etapes", fond: "doux", sous: "Comment ça marche", titre: "Prêt en dix minutes", etapes: [["Créez votre compte", "Sans carte bancaire, en une minute."], ["Ajoutez vos données", "Importez un fichier ou partez de zéro."], ["C'est parti", "Tout est à jour, pour toute l'équipe."]] },
    { id: "fonctions", type: "cartes", sous: "Fonctions", titre: "Tout au même endroit", colonnes: 3, ratio: "16 / 10", cartes: [{ titre: "Affaires", texte: "Toutes vos ventes en cours.", image: "https://bingoo.fr/modeles/crm-1.webp" }, { titre: "Contacts", texte: "L'historique de chaque échange.", image: "https://bingoo.fr/modeles/crm-2.webp" }, { titre: "Relances", texte: "Le bon rappel au bon moment.", image: "https://bingoo.fr/modeles/crm-3.webp" }] },
    { id: "chiffres", type: "chiffres", sous: "En bref", titre: "Pensé pour gagner du temps", chiffres: [["0","relance oubliée"],["1","tableau pour toute l'équipe"],["5 min","pour démarrer"]] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Un prix simple", offres: [{ nom: "Découverte", prix: "0 €", unite: " / mois", points: ["1 utilisateur", "Fonctions essentielles", "Aide par e-mail"] }, { nom: "Pro", prix: "24 €", unite: " / mois", points: ["Jusqu'à 10 utilisateurs", "Toutes les fonctions", "Aide prioritaire"] }, { nom: "Sur mesure", prix: "Sur devis", points: ["Utilisateurs illimités", "Accompagnement dédié", "Facturation annuelle"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Puis-je essayer sans payer ?", "Oui, l'offre Découverte est gratuite, sans limite de durée."], ["Mes données sont-elles en sécurité ?", "Elles sont hébergées en Europe et sauvegardées chaque jour."], ["Puis-je arrêter quand je veux ?", "Oui, sans engagement ni frais."]] },
  ],
  fin: { titre: "Prêt à vous lancer ?", texte: "Créez votre compte en une minute, sans carte bancaire." },
});
