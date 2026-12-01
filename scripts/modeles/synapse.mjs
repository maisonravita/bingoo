// Modèle « Synapse » : page de présentation d'un SaaS (Logiciel de support client), d'après la page « Cortexa » du deuxième lot de Jean.
// Textes et nom originaux ; les visuels sont de vraies captures du modèle d'appli « support » de Bingoo!, jamais des écrans dessinés.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Synapse", slug: "synapse", metier: "Logiciel de support client", style: "Page de lancement SaaS", marque: "synapse", bouton: "Essai gratuit", email: "hello@synapse-app.fr",
  photo: "modern bright office, natural light, high detail, no text, no logo, no watermark, no screen content",
  theme: { rayon: 18, polices: { titres: "Space Grotesk", texte: "Inter", import: "family=Space+Grotesk:wght@600;700&family=Inter:wght@400;500;600", graisseTitre: 700 }, couleurs: { fond: "#F7F5FC", texte: "#101322", doux: "#5C6174", accent: "#7C3AED", carte: "#FFFFFF", doux2: "#EEF0F6", ligne: "#E1E4EE", sombre: "#101322" } },
  nav: [["En bref","chiffres"],["Fonctions","fonctions"],["Comment ça marche","etapes"],["Tarifs","tarifs"]],
  hero: { type: "split", sur: "Support client", titre: "Chaque demande, une réponse rapide", texte: "Les questions de vos clients arrivent au même endroit, sont rangées par urgence et suivies jusqu'à la réponse.", bouton: "Essayer gratuitement", ancre: "tarifs", bouton2: "Voir une démo", image: "https://bingoo.fr/modeles/support-1.webp", alt: "Capture de l'application" },
  sections: [
    { id: "chiffres", type: "chiffres", sous: "En bref", titre: "Pensé pour gagner du temps", chiffres: [["4 h","de délai de réponse moyen"],["1","seul endroit pour tout"],["100 %","des demandes suivies"]] },
    { id: "fonctions", type: "cartes", sous: "Fonctions", titre: "Tout au même endroit", colonnes: 3, ratio: "16 / 10", cartes: [{ titre: "Demandes", texte: "Toutes au même endroit.", image: "https://bingoo.fr/modeles/support-1.webp" }, { titre: "Suivi", texte: "Qui répond, et en combien de temps.", image: "https://bingoo.fr/modeles/support-2.webp" }, { titre: "Réponses", texte: "Vos réponses types à portée de main.", image: "https://bingoo.fr/modeles/support-3.webp" }] },
    { id: "etapes", type: "etapes", fond: "doux", sous: "Comment ça marche", titre: "Prêt en dix minutes", etapes: [["Créez votre compte", "Sans carte bancaire, en une minute."], ["Ajoutez vos données", "Importez un fichier ou partez de zéro."], ["C'est parti", "Tout est à jour, pour toute l'équipe."]] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Un prix simple", offres: [{ nom: "Découverte", prix: "0 €", unite: " / mois", points: ["1 utilisateur", "Fonctions essentielles", "Aide par e-mail"] }, { nom: "Pro", prix: "35 €", unite: " / mois", points: ["Jusqu'à 10 utilisateurs", "Toutes les fonctions", "Aide prioritaire"] }, { nom: "Sur mesure", prix: "Sur devis", points: ["Utilisateurs illimités", "Accompagnement dédié", "Facturation annuelle"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Puis-je essayer sans payer ?", "Oui, l'offre Découverte est gratuite, sans limite de durée."], ["Mes données sont-elles en sécurité ?", "Elles sont hébergées en Europe et sauvegardées chaque jour."], ["Puis-je arrêter quand je veux ?", "Oui, sans engagement ni frais."]] },
  ],
  fin: { titre: "Prêt à vous lancer ?", texte: "Créez votre compte en une minute, sans carte bancaire." },
});
