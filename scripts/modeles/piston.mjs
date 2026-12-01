// Modèle « Piston » : garage, mécanique auto (1er déc. 2026, deuxième modèle garage à côté de Teinte).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Piston", slug: "piston", metier: "Garage, mécanique automobile", style: "Gris acier et jaune", marque: "Garage Piston", bouton: "Prendre rendez-vous", email: "atelier@garage-piston.fr",
  photo: "professional car mechanic photography, clean workshop, natural light, high detail, no text, no logo, no brand, no license plate, no watermark",
  theme: { rayon: 6, majuscules: true, polices: { titres: "Barlow Condensed", texte: "Barlow", import: "family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600", graisseTitre: 700 }, couleurs: { fond: "#F3F4F5", texte: "#16191D", doux: "#5B6168", accent: "#FFC21A", surAccent: "#16191D", carte: "#FFFFFF", doux2: "#E6E8EA", ligne: "#D6D9DD", sombre: "#16191D" } },
  nav: [["Prestations", "prestations"], ["L'atelier", "atelier"], ["Tarifs", "tarifs"], ["Questions", "faq"]],
  hero: { type: "sombre", sur: "Toutes marques", titre: "Votre voiture entre de bonnes mains", texte: "Entretien, freins, pneus, diagnostic : un devis clair avant chaque intervention et votre voiture rendue le jour promis.", bouton: "Prendre rendez-vous", ancre: "contact", bouton2: "Nos tarifs", photo: "A car mechanic working under the hood of a car in a garage", alt: "Un mécanicien au travail" },
  sections: [
    { id: "prestations", type: "cartes", sous: "Prestations", titre: "Tout l'entretien, au même endroit", colonnes: 3, cartes: [{ titre: "Révision et vidange", texte: "Selon le carnet constructeur, garantie préservée.", photo: "A mechanic changing engine oil in a car" }, { titre: "Freins et pneus", texte: "Contrôle gratuit, montage et équilibrage.", photo: "Car tires stacked in a garage" }, { titre: "Diagnostic", texte: "Valise électronique, voyants, panne moteur.", photo: "A mechanic using a diagnostic tool on a car" }] },
    { id: "atelier", type: "chiffres", fond: "doux", sous: "L'atelier", titre: "Un garage de quartier, équipé comme un grand", chiffres: [["20 ans", "de métier"], ["4", "ponts élévateurs"], ["48 h", "délai moyen"], ["1 an", "garantie pièces et main-d'œuvre"]] },
    { id: "tarifs", type: "liste", sous: "Tarifs", titre: "Des prix affichés", lignes: [["Vidange + filtre", "Huile adaptée à votre moteur", "dès 79 €"], ["Plaquettes avant", "Pièces et main-d'œuvre", "dès 129 €"], ["Diagnostic", "Lecture des codes défaut", "45 €"], ["Pré-contrôle technique", "Avant votre passage", "29 €"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Prêtez-vous un véhicule ?", "Oui, sur réservation, pendant l'intervention."], ["Mon entretien garde-t-il la garantie constructeur ?", "Oui, nous suivons le carnet d'entretien de votre voiture."]] },
  ],
  fin: { titre: "Un bruit, un voyant, une révision ?", texte: "Prenez rendez-vous en ligne, on vous rappelle dans la journée." },
});
