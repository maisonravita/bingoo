// Modèle « Courbe » : présentation d'une appli d'investissement, d'après la maquette « trading app » de Jean. Aucune performance
// promise, rappel des risques, aucune interface dessinée (photo seulement).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Courbe", slug: "courbe", metier: "Application d'investissement", style: "Nuit et vert vif", marque: "courbe", bouton: "Ouvrir un compte", email: "contact@courbe-invest.fr",
  photo: "dark premium financial photography, abstract, deep green light, high detail, no text, no logo, no watermark, no screen, no chart",
  theme: { rayon: 20, polices: { titres: "Sora", texte: "Inter", import: "family=Sora:wght@500;600;700&family=Inter:wght@400;500;600", graisseTitre: 600 }, couleurs: { fond: "#F4F6F4", texte: "#0B110E", doux: "#5A645E", accent: "#22C55E", surAccent: "#0B110E", carte: "#FFFFFF", doux2: "#E9EEEA", ligne: "#DCE3DE", sombre: "#0B110E" } },
  nav: [["Fonctions", "fonctions"], ["Comment ça marche", "etapes"], ["Tarifs", "tarifs"], ["Questions", "faq"]],
  hero: { type: "sombre", centre: true, sur: "Investir simplement", titre: "Votre épargne, enfin lisible", texte: "Actions et fonds, depuis une appli claire, avec des frais affichés avant chaque ordre. Investir comporte un risque de perte en capital.", bouton: "Découvrir l'appli", ancre: "fonctions", bouton2: "Ouvrir un compte", photo: "Abstract dark green light waves flowing over a black background, soft glow", alt: "Ondes de lumière verte" },
  sections: [
    { id: "fonctions", type: "cartes", sous: "Fonctions", titre: "Tout ce qu'il faut, rien de trop", colonnes: 3, cartes: [{ titre: "Frais affichés", texte: "Le coût exact de chaque ordre avant de valider." }, { titre: "Investissement programmé", texte: "Un montant chaque mois, sans y penser." }, { titre: "Alertes de prix", texte: "Prévenu quand une valeur bouge." }] },
    { id: "etapes", type: "etapes", fond: "sombre", sous: "Comment ça marche", titre: "Prêt en quelques minutes", etapes: [["Ouvrez votre compte", "Une pièce d'identité suffit."], ["Alimentez-le", "Par virement, à votre rythme."], ["Investissez", "Choisissez, vérifiez les frais, validez."]] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Des frais clairs", offres: [{ nom: "Libre", prix: "0 €", unite: " / mois", points: ["1 € par ordre", "Investissement programmé", "Alertes de prix"] }, { nom: "Plus", prix: "4,99 €", unite: " / mois", points: ["5 ordres offerts par mois", "Analyses détaillées", "Aide prioritaire"] }, { nom: "Max", prix: "9,99 €", unite: " / mois", points: ["Ordres illimités offerts", "Toutes les analyses", "Conseiller dédié"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Avant d'investir", questions: [["Puis-je perdre de l'argent ?", "Oui. La valeur d'un investissement peut baisser, et les performances passées ne préjugent pas des performances futures."], ["Mon argent est-il protégé ?", "Les espèces et les titres sont conservés séparément, chez un établissement agréé."], ["Combien faut-il pour commencer ?", "À partir de 10 €."]] },
  ],
  fin: { titre: "Commencez à votre rythme", texte: "Ouvrez votre compte en quelques minutes. Investir comporte un risque de perte en capital." },
});
