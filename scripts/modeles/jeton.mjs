// Modèle « Jeton » : page de présentation d'un SaaS (Logiciel de caisse et fidélité), d'après la page « Sixpay » du deuxième lot de Jean.
// Textes et nom originaux ; les visuels sont de vraies captures du modèle d'appli « fidelite » de Bingoo!, jamais des écrans dessinés.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Jeton", slug: "jeton", metier: "Logiciel de caisse et fidélité", style: "Page de lancement SaaS", marque: "jeton", bouton: "Essai gratuit", email: "hello@jeton-app.fr",
  photo: "modern bright office, natural light, high detail, no text, no logo, no watermark, no screen content",
  theme: { rayon: 18, polices: { titres: "Sora", texte: "Inter", import: "family=Sora:wght@500;600;700&family=Inter:wght@400;500;600", graisseTitre: 700 }, couleurs: { fond: "#F6F5FF", texte: "#101322", doux: "#5C6174", accent: "#5B3DF5", carte: "#FFFFFF", doux2: "#EEF0F6", ligne: "#E1E4EE", sombre: "#101322" } },
  nav: [["Fonctions","fonctions"],["En bref","chiffres"],["Tarifs","tarifs"],["Questions","faq"]],
  hero: { type: "vitrine", fondSombre: true, sur: "Caisse et fidélité", titre: "Encaissez, fidélisez, recommencez", texte: "Une caisse simple qui crédite les points de vos clients à chaque passage et leur offre leurs récompenses toute seule.", bouton: "Essayer gratuitement", ancre: "tarifs", bouton2: "Voir une démo", image: "https://bingoo.fr/modeles/fidelite-1.webp", alt: "Capture de l'application" },
  sections: [
    { id: "fonctions", type: "cartes", sous: "Fonctions", titre: "Tout au même endroit", colonnes: 3, ratio: "16 / 10", cartes: [{ titre: "Caisse", texte: "Un client, un montant, c'est crédité.", image: "https://bingoo.fr/modeles/fidelite-1.webp" }, { titre: "Clients", texte: "Points, visites et dernière venue.", image: "https://bingoo.fr/modeles/fidelite-2.webp" }, { titre: "Récompenses", texte: "Offertes au bon moment.", image: "https://bingoo.fr/modeles/fidelite-3.webp" }] },
    { id: "chiffres", type: "chiffres", sous: "En bref", titre: "Pensé pour gagner du temps", chiffres: [["+18 %","de visites chez les clients fidèles"],["2 s","pour créditer un passage"],["0","carte papier à imprimer"]] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Un prix simple", offres: [{ nom: "Découverte", prix: "0 €", unite: " / mois", points: ["1 utilisateur", "Fonctions essentielles", "Aide par e-mail"] }, { nom: "Pro", prix: "24 €", unite: " / mois", points: ["Jusqu'à 10 utilisateurs", "Toutes les fonctions", "Aide prioritaire"] }, { nom: "Sur mesure", prix: "Sur devis", points: ["Utilisateurs illimités", "Accompagnement dédié", "Facturation annuelle"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Puis-je essayer sans payer ?", "Oui, l'offre Découverte est gratuite, sans limite de durée."], ["Mes données sont-elles en sécurité ?", "Elles sont hébergées en Europe et sauvegardées chaque jour."], ["Puis-je arrêter quand je veux ?", "Oui, sans engagement ni frais."]] },
  ],
  fin: { titre: "Prêt à vous lancer ?", texte: "Créez votre compte en une minute, sans carte bancaire." },
});
