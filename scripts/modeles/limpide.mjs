// Modèle « Limpide » : page de présentation d'un SaaS (Espace client pour cabinets et indépendants), d'après la page « Clario » du deuxième lot de Jean.
// Textes et nom originaux ; les visuels sont de vraies captures du modèle d'appli « espace » de Bingoo!, jamais des écrans dessinés.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Limpide", slug: "limpide", metier: "Espace client pour cabinets et indépendants", style: "Page de lancement SaaS", marque: "limpide", bouton: "Essai gratuit", email: "hello@limpide-app.fr",
  photo: "modern bright office, natural light, high detail, no text, no logo, no watermark, no screen content",
  theme: { rayon: 12, polices: { titres: "Instrument Serif", serif: true, texte: "Inter", import: "family=Instrument+Serif&family=Inter:wght@400;500;600", graisseTitre: 400 }, couleurs: { fond: "#F5F7FB", texte: "#101322", doux: "#5C6174", accent: "#1D4ED8", carte: "#FFFFFF", doux2: "#EEF0F6", ligne: "#E1E4EE", sombre: "#101322" } },
  nav: [["Fonctions","fonctions"],["En bref","chiffres"],["Tarifs","tarifs"],["Questions","faq"]],
  hero: { type: "split", sur: "Espace client", titre: "Vos clients déposent, vous avancez", texte: "Un espace par client pour déposer les pièces, suivre l'avancement du dossier et retrouver les documents.", bouton: "Essayer gratuitement", ancre: "tarifs", bouton2: "Voir une démo", image: "https://bingoo.fr/modeles/espace-1.webp", alt: "Capture de l'application" },
  sections: [
    { id: "fonctions", type: "cartes", sous: "Fonctions", titre: "Tout au même endroit", colonnes: 3, ratio: "16 / 10", cartes: [{ titre: "Dossiers", texte: "L'avancement de chaque client.", image: "https://bingoo.fr/modeles/espace-1.webp" }, { titre: "Pièces", texte: "Ce qui est reçu, ce qui manque.", image: "https://bingoo.fr/modeles/espace-2.webp" }, { titre: "Documents", texte: "Partagés en un clic.", image: "https://bingoo.fr/modeles/espace-3.webp" }] },
    { id: "chiffres", type: "chiffres", sous: "En bref", titre: "Pensé pour gagner du temps", chiffres: [["0","pièce perdue par e-mail"],["1","espace par client"],["24/7","pour déposer"]] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Un prix simple", offres: [{ nom: "Découverte", prix: "0 €", unite: " / mois", points: ["1 utilisateur", "Fonctions essentielles", "Aide par e-mail"] }, { nom: "Pro", prix: "35 €", unite: " / mois", points: ["Jusqu'à 10 utilisateurs", "Toutes les fonctions", "Aide prioritaire"] }, { nom: "Sur mesure", prix: "Sur devis", points: ["Utilisateurs illimités", "Accompagnement dédié", "Facturation annuelle"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Puis-je essayer sans payer ?", "Oui, l'offre Découverte est gratuite, sans limite de durée."], ["Mes données sont-elles en sécurité ?", "Elles sont hébergées en Europe et sauvegardées chaque jour."], ["Puis-je arrêter quand je veux ?", "Oui, sans engagement ni frais."]] },
  ],
  fin: { titre: "Prêt à vous lancer ?", texte: "Créez votre compte en une minute, sans carte bancaire." },
});
