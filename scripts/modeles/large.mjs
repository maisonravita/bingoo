// Modèle « Large » (2 déc. 2026) : location de bateaux, d'après les maquettes envoyées par Jean (bateau sur les vagues, titre
// fin et large, barre de réservation sous la photo, fond bleu nuit, flotte en cartes avec prix). Textes originaux, aucune marque.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Large", slug: "large", metier: "Location de bateaux", style: "Bleu nuit et écume", marque: "LARGE", bouton: "Réserver", email: "bonjour@large-bateaux.fr",
  photo: "premium nautical photography, deep blue sea, crisp light, sharp, high detail, no text, no logo, no brand name on the hull, no watermark",
  theme: { rayon: 14, logoMaj: true, polices: { titres: "Marcellus", serif: true, texte: "Lato", import: "family=Marcellus&family=Lato:wght@400;700", graisseTitre: 400 }, couleurs: { fond: "#0C1E33", texte: "#EAF2F8", doux: "#9DB3C6", accent: "#3FB4D8", surAccent: "#071423", carte: "#132A44", doux2: "#10253D", ligne: "#21405F", sombre: "#071423", etiquette: "#6FCBE6" } },
  nav: [["La flotte", "flotte"], ["Sorties", "sorties"], ["Tarifs", "tarifs"], ["Questions", "questions"]],
  hero: { type: "reservation", titre: "Location de bateaux", texte: "Des bateaux entretenus, prêts à partir, avec ou sans skipper. Une journée au large, sans souci.", photo: "A white luxury motor yacht cutting through big white waves on a deep blue sea, dramatic sky, seen from the side", alt: "Un bateau à moteur dans les vagues", champs: [["Port", "Vieux-Port"], ["Bateau", "Tous les bateaux"], ["Départ", "Choisir une date"], ["Personnes", "2 à 12"]], resa: "Réserver" },
  sections: [
    { id: "sorties", type: "cartes", sous: "Sorties", titre: "Choisissez votre journée", colonnes: 4, cartes: [{ titre: "Balade", texte: "Deux heures le long de la côte." }, { titre: "Journée", texte: "Criques, baignade, déjeuner à bord." }, { titre: "Plongée", texte: "Masques et palmes fournis." }, { titre: "Coucher de soleil", texte: "Le retour au port à la tombée du jour." }] },
    { id: "flotte", type: "cartes", sous: "La flotte", titre: "Trouvez le bateau de votre sortie", colonnes: 4, ratio: "4 / 3", format: "landscape_4_3", cartes: [
      { tag: "dès 290 € / jour", titre: "Semi-rigide 6 m", texte: "6 personnes · sans permis possible", photo: "A grey rigid inflatable boat anchored in a turquoise cove, top view" },
      { tag: "dès 590 € / jour", titre: "Day-boat 8 m", texte: "8 personnes · bain de soleil", photo: "A small white day boat with a sun deck on calm blue water near rocks" },
      { tag: "dès 890 € / jour", titre: "Voilier 11 m", texte: "8 personnes · avec skipper", photo: "A white sailing yacht with full sails on a deep blue sea, aerial view" },
      { tag: "dès 1 900 € / jour", titre: "Yacht 15 m", texte: "12 personnes · équipage", photo: "A large white motor yacht at sea seen from above, wooden deck" },
    ] },
    { id: "tarifs", type: "liste", fond: "doux", sous: "Tarifs", titre: "Ce qui est compris", lignes: [["Carburant", "Compris pour les balades, au réel pour la journée.", "selon sortie"], ["Skipper", "Obligatoire au-delà de 9 m, en option sinon.", "dès 200 €"], ["Caution", "Bloquée sur votre carte, rendue au retour.", "1 500 €"]] },
    { id: "questions", type: "faq", sous: "Questions", titre: "Avant de partir", questions: [["Faut-il un permis ?", "Non pour le semi-rigide de moins de 6 chevaux ; oui au-delà, sinon prenez un skipper."], ["Et s'il fait mauvais ?", "Nous décalons ou remboursons si la météo empêche la sortie."], ["Que faut-il apporter ?", "Crème solaire, serviette, chapeau ; le reste est à bord."]] },
  ],
  fin: { titre: "Votre journée au large", texte: "Dites-nous la date, le nombre de personnes et le type de sortie : nous vous répondons avec le bateau qui convient." },
});
