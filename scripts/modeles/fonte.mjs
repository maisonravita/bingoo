// Modèle « Fonte » : salle de sport, d'après une maquette de Jean (fond noir, titre en trois lignes, cartes d'avis et d'essai, zones du club, accent citron).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Fonte", slug: "fonte", metier: "Salle de sport, fitness, musculation", style: "Noir et citron", marque: "FONTE", bouton: "Essai gratuit", email: "contact@fonte-club.fr",
  photo: "dramatic gym photography, black background, moody spot lighting, high detail, no text, no logo, no watermark",
  theme: { rayon: 22, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@600;700;800&family=Inter:wght@400;500", graisseTitre: 700 }, couleurs: { fond: "#0D0D0D", texte: "#F3F4EF", doux: "#A3A89F", accent: "#D4F53C", surAccent: "#0D0D0D", carte: "#181818", doux2: "#141414", ligne: "#2A2A2A", sombre: "#050605" } },
  nav: [["Le club", "club"], ["Zones", "zones"], ["Tarifs", "tarifs"], ["Questions", "faq"]],
  hero: { type: "photo", sur: "14 jours offerts", titre: "Plus en forme. Plus fort. Plus sûr de vous.", texte: "Une salle ouverte 7 jours sur 7, des coachs présents et un plan d'entraînement fait pour vous.", bouton: "Essayer gratuitement", ancre: "tarifs", bouton2: "Découvrir le club", pastille: ["10 000 membres", "nous ont fait confiance"], photo: "A man running on a treadmill in a dark gym, motion blur, dramatic light", alt: "Un sportif sur un tapis de course" },
  sections: [
    { id: "club", type: "chiffres", sous: "Le club", titre: "Tout pour progresser, au même endroit", chiffres: [["4", "zones d'entraînement"], ["500 m²", "de plateau"], ["12", "coachs diplômés"], ["7j/7", "de 6 h à 23 h"]] },
    { id: "zones", type: "cartes", sous: "Zones", titre: "Choisissez votre espace", colonnes: 3, cartes: [{ tag: "Force", titre: "Poids libres", texte: "Racks, barres et haltères jusqu'à 50 kg.", photo: "A concrete gym zone with barbells and weight plates, dramatic light" }, { tag: "Cardio", titre: "Cardio", texte: "Tapis, vélos et rameurs dernière génération.", photo: "A row of treadmills by large windows in a dark gym" }, { tag: "Cours", titre: "Salle de cours", texte: "Cross training, boxe, cycling.", photo: "A boxing bag zone in a moody gym" }] },
    { id: "tarifs", type: "prix", sous: "Tarifs", titre: "Des formules simples", offres: [{ nom: "Libre", prix: "29 €", unite: " / mois", points: ["Accès à toutes les zones", "Appli de suivi", "Sans engagement"] }, { nom: "Coaché", prix: "49 €", unite: " / mois", points: ["Tout le Libre", "Cours illimités", "Bilan avec un coach chaque mois"] }, { nom: "Premium", prix: "79 €", unite: " / mois", points: ["Tout le Coaché", "4 séances privées", "Massage et boissons au bar"] }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["L'essai est-il vraiment gratuit ?", "Oui, 14 jours sans carte bancaire."], ["Puis-je venir avec un ami ?", "Oui, une fois par mois avec la formule Coaché."]] },
  ],
  fin: { titre: "Votre premier entraînement est offert", texte: "Passez au club ou réservez votre essai en ligne." },
});
