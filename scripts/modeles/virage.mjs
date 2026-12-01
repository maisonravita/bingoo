// Modèle « Virage » : auto-école, d'après une maquette de Jean (titre géant, chiffres, formules par permis).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Virage", slug: "virage", metier: "Auto-école", style: "Blanc et orange", marque: "VIRAGE auto-école", bouton: "M'inscrire", email: "contact@virage-autoecole.fr",
  photo: "clean automotive photography, white car, white background, studio light, high detail, no text, no logo, no brand, no license plate, no watermark",
  theme: { rayon: 18, majuscules: true, polices: { titres: "Archivo Black", texte: "Inter", import: "family=Archivo+Black&family=Inter:wght@400;500;600", graisseTitre: 400 }, couleurs: { fond: "#FFFFFF", texte: "#151515", doux: "#606060", accent: "#F7A21B", surAccent: "#151515", carte: "#FFFFFF", doux2: "#F5F5F5", ligne: "#E7E7E7", sombre: "#151515" } },
  nav: [["Formules", "formules"], ["Résultats", "resultats"], ["Le code", "code"], ["Questions", "faq"]],
  hero: { type: "geant", titre: "AUTO-ÉCOLE", couleurTitre: "#151515", mots: ["Permis B", "Conduite accompagnée", "Permis moto"], texte: "Le permis en 1 à 3 mois, avec des moniteurs patients et des horaires qui s'adaptent à vous.", bouton: "Voir les formules", ancre: "formules", bouton2: "M'inscrire", photo: "A white car seen from above on a white background with an orange circle around it", alt: "Une voiture vue du dessus" },
  sections: [
    { id: "resultats", type: "chiffres", sous: "Résultats", titre: "Le permis, sans perdre de temps", chiffres: [["dès 990 €", "le permis B"], ["1 à 3 mois", "de formation"], ["80 %", "de réussite"]] },
    { id: "formules", type: "prix", fond: "doux", sous: "Formules", titre: "Choisissez votre permis", offres: [{ nom: "Permis B manuel", prix: "1 290 €", points: ["20 heures de conduite", "Code illimité en ligne", "Accompagnement à l'examen"] }, { nom: "Permis B automatique", prix: "990 €", points: ["13 heures de conduite", "Code illimité en ligne", "Accompagnement à l'examen"] }, { nom: "Permis moto A2", prix: "890 €", points: ["Plateau et circulation", "Équipement prêté", "Accompagnement à l'examen"] }] },
    { id: "code", type: "duo", sous: "Le code", titre: "Le code à votre rythme", texte: "Entraînez-vous en ligne, sur téléphone ou ordinateur, puis passez l'examen près de chez vous. Nos moniteurs répondent à vos questions en salle.", points: [["Tests illimités", "Sur téléphone et ordinateur."], ["Cours en salle", "Deux soirs par semaine."]], photo: "A young woman smiling at the wheel of a car with an instructor, daylight", alt: "Une élève au volant" },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Peut-on payer en plusieurs fois ?", "Oui, en 4 fois sans frais."], ["Acceptez-vous le CPF ?", "Oui, le permis B est finançable avec votre CPF."]] },
  ],
  fin: { titre: "Prêt à prendre le volant ?", texte: "Inscrivez-vous en ligne : premier rendez-vous d'évaluation offert." },
});
