// Modèle « Obole » : page de présentation d'un SaaS (Logiciel de devis et factures), d'après les pages SaaS de Jean. Les visuels sont de vraies captures
// des modèles d'application de Bingoo!, jamais des interfaces dessinées.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Obole", slug: "obole", metier: "Logiciel de devis et factures", style: "Page de lancement SaaS", marque: "obole", bouton: "Essai gratuit", email: "hello@obole-app.fr",
  photo: "modern bright office photography, people working on laptops, natural light, high detail, no text, no logo, no watermark, no screen content",
  theme: { rayon: 18, polices: { titres: "DM Sans", texte: "Inter", import: "family=DM+Sans:wght@500;700&family=Inter:wght@400;500;600", graisseTitre: 700 }, couleurs: { fond: "#F4F6F2", texte: "#0E1A14", doux: "#56645B", accent: "#2BB673", carte: "#FFFFFF", doux2: "#E9EEE7", ligne: "#DCE3DA", sombre: "#0E1A14" } },
  nav: [["Fonctions", "fonctions"], ["Comment ça marche", "etapes"], ["Tarifs", "tarifs"], ["Questions", "faq"]],
  hero: { type: "vitrine", fondSombre: true, sur: "Devis et factures", titre: "Devis signés, factures payées", texte: "Créez un devis en deux minutes, transformez-le en facture et suivez vos paiements.", bouton: "Essayer gratuitement", ancre: "tarifs", bouton2: "Voir une démo", image: "https://bingoo.fr/modeles/devis-1.webp", alt: "Capture de l'application" },
  sections: [
    { id: "fonctions", type: "cartes", sous: "Fonctions", titre: "Tout au même endroit", colonnes: 3, ratio: "16 / 10", cartes: [{ titre: "Devis", texte: "Prêts à envoyer en deux minutes.", image: "https://bingoo.fr/modeles/devis-1.webp" }, { titre: "Suivi", texte: "Ce qui est signé, ce qui reste.", image: "https://bingoo.fr/modeles/devis-2.webp" }, { titre: "Clients", texte: "Chaque client et son historique.", image: "https://bingoo.fr/modeles/devis-3.webp" }] },
    { id: "etapes", type: "etapes", fond: "doux", sous: "Comment ça marche", titre: "Prêt en dix minutes", etapes: [["Créez votre compte", "Sans carte bancaire, en une minute."], ["Ajoutez vos données", "Importez un fichier ou partez de zéro."], ["Travaillez sereinement", "Tout est à jour, pour toute l'équipe."]] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Un prix simple", offres: [{ nom: "Solo", prix: "0 €", unite: " / mois", points: ["1 utilisateur", "Fonctions essentielles", "Aide par e-mail"] }, { nom: "Équipe", prix: "29 €", unite: " / mois", points: ["Jusqu'à 10 utilisateurs", "Toutes les fonctions", "Aide prioritaire"] }, { nom: "Entreprise", prix: "Sur devis", points: ["Utilisateurs illimités", "Accompagnement dédié", "Facturation annuelle"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Puis-je essayer sans payer ?", "Oui, l'offre Solo est gratuite, sans limite de durée."], ["Mes données sont-elles en sécurité ?", "Elles sont hébergées en Europe et sauvegardées chaque jour."]] },
  ],
  fin: { titre: "Prêt à gagner du temps ?", texte: "Créez votre compte en une minute, sans carte bancaire." },
});
