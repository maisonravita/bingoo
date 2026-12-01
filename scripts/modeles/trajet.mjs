// Modèle « Trajet » (1er déc. 2026) : VTC et taxi, d'après une maquette envoyée par Jean (titre géant sur deux lignes,
// gris puis noir, bouton vert citron, grande photo arrondie avec pastilles et repères, phrase forte au centre, bloc noir).
// Textes originaux, aucune marque reprise.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Trajet", slug: "trajet", metier: "Chauffeur VTC", style: "Blanc et citron", marque: "trajet", bouton: "Réserver un trajet", email: "bonjour@trajet-vtc.fr",
  photo: "premium chauffeur service photography, modern city, natural daylight, clean, high detail, no text, no logo, no license plate, no watermark",
  theme: { rayon: 26, polices: { titres: "Nunito", texte: "Nunito Sans", import: "family=Nunito:wght@600;700;800&family=Nunito+Sans:wght@400;600;700", graisseTitre: 700 }, couleurs: { fond: "#FFFFFF", texte: "#111111", doux: "#9A9A9A", accent: "#C6F432", surAccent: "#111111", carte: "#F5F5F3", doux2: "#F5F5F3", ligne: "#E6E6E3", sombre: "#0B0B0B", etiquette: "#6B6B6B" } },
  nav: [["Accueil", "hero"], ["Services", "services"], ["Tarifs", "tarifs"], ["Questions", "questions"]],
  hero: { type: "titan", titre1: "Bienvenue", titre: "chez Trajet", texte: "Votre chauffeur privé, en ville, vers les gares et les aéroports.", bouton: "Réserver un trajet", ancre: "tarifs", mots: ["Ponctuel", "Prix fixe", "7 j / 7"], chiffres: [["24 h/24", "sur réservation"], ["Aéroports", "et gares"]], photo: "A modern white electric car parked on a clean city street with trees, a man in a black jacket walking toward it while looking at his phone", alt: "Une voiture de chauffeur garée en ville" },
  sections: [
    { id: "promesse", type: "manifeste", fond: "sombre", sous: "Trajet, chauffeur privé", titre: "Vous montez. Nous conduisons. *Vous arrivez détendu.*", texte: "Un chauffeur à l'heure, une voiture propre et un prix annoncé avant de partir." },
    { id: "services", type: "cartes", sous: "Nos services", titre: "Où que vous alliez", colonnes: 3, ratio: "4 / 3", format: "landscape_4_3", cartes: [
      { titre: "Aéroports et gares", texte: "Nous suivons votre vol ou votre train et vous attendons à l'arrivée.", photo: "A traveler with a suitcase walking in a bright modern airport terminal" },
      { titre: "Trajets en ville", texte: "Rendez-vous, dîner, soirée : une voiture vous attend devant la porte.", photo: "A black sedan driving through a city street at dusk with lights" },
      { titre: "Mise à disposition", texte: "Un chauffeur pour une demi-journée ou une journée entière.", photo: "A businessman in a suit stepping out of the back of a black car" },
    ] },
    { id: "comment", type: "etapes", fond: "doux", sous: "Comment ça marche", titre: "Réserver prend une minute", etapes: [["Votre trajet", "Départ, arrivée, date et heure."], ["Le prix", "Vous le connaissez avant de confirmer."], ["Le chauffeur", "Il vous attend à l'heure, au bon endroit."]] },
    { id: "tarifs", type: "liste", sous: "Tarifs", titre: "Des prix fixes, annoncés avant le départ", lignes: [["Centre-ville", "Trajet simple en ville.", "dès 25 €"], ["Gare", "Prise en charge à la gare, bagages compris.", "dès 35 €"], ["Aéroport", "Suivi du vol et attente comprise.", "dès 65 €"], ["Mise à disposition", "Chauffeur à l'heure, minimum 2 heures.", "dès 60 € / h"]] },
    { id: "questions", type: "faq", sous: "Questions", titre: "Vos questions", questions: [["Combien de temps à l'avance réserver ?", "Le plus tôt possible pour un aéroport ; quelques heures suffisent en ville."], ["Le prix peut-il changer ?", "Non, le prix annoncé est celui que vous payez."], ["Avez-vous des sièges enfants ?", "Oui, sur demande à la réservation."]] },
  ],
  fin: { titre: "Où allez-vous ?", texte: "Indiquez votre trajet, nous vous confirmons le prix et l'heure de prise en charge." },
});
