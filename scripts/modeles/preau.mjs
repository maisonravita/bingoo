// Modèle « Préau » : école primaire privée, d'après une maquette de Jean (rouge et bleu ciel, blocs couleur et photos d'élèves).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Préau", slug: "preau", metier: "École, établissement scolaire", style: "Rouge brique et bleu ciel", marque: "École du Préau", bouton: "Inscriptions", email: "secretariat@ecole-preau.fr",
  photo: "joyful school photography, children in uniforms, natural daylight, high detail, no text, no logo, no watermark",
  theme: { rayon: 0, polices: { titres: "Inter Tight", texte: "Inter", import: "family=Inter+Tight:wght@600;700&family=Inter:wght@400;500", graisseTitre: 600 }, couleurs: { fond: "#FFFFFF", texte: "#14244A", doux: "#5A6480", accent: "#C8312A", surAccent: "#fff", carte: "#FFFFFF", doux2: "#E1F3FA", ligne: "#DCE5EE", sombre: "#C8312A" } },
  nav: [["L'école", "ecole"], ["Admissions", "admissions"], ["Actualités", "actus"], ["Questions", "faq"]],
  hero: { type: "split", titre: "Un bel endroit pour apprendre", texte: "Une école primaire à taille humaine, de la petite section au CM2, où chaque enfant avance à son rythme.", bouton: "Découvrir l'école", ancre: "ecole", photo: "Happy schoolchildren in white shirts and grey uniforms running down brick stairs", alt: "Des élèves qui sortent en récréation" },
  sections: [
    { id: "ecole", type: "duo", fond: "doux", sous: "L'école", titre: "La sécurité et le bien-être d'abord", texte: "Des classes de 22 élèves maximum, une cantine qui cuisine sur place et un accueil du matin et du soir pour les parents qui travaillent.", points: [["Petites classes", "22 élèves maximum."], ["Garderie", "De 7 h 30 à 18 h 30."]], photo: "Two children playing in a schoolyard under trees", alt: "Deux enfants dans la cour" },
    { id: "admissions", type: "cartes", sous: "Pourquoi nous choisir", titre: "Pourquoi l'École du Préau", colonnes: 3, cartes: [{ titre: "Notre pédagogie", texte: "Des bases solides et de la curiosité.", photo: "A girl writing at her school desk, thoughtful" }, { titre: "Admissions", texte: "Visites tous les mercredis.", photo: "A classroom with children raising their hands" }, { titre: "Activités", texte: "Anglais, théâtre, sport chaque semaine.", photo: "Smiling diverse children in a circle looking down at the camera" }] },
    { id: "actus", type: "etapes", fond: "doux", sous: "Inscriptions", titre: "Inscrire votre enfant", etapes: [["Visite", "Rencontrez l'équipe et voyez les classes."], ["Dossier", "Remis sur place ou en ligne."], ["Rentrée", "Une réunion d'accueil pour les familles."]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["L'école est-elle sous contrat ?", "Oui, sous contrat avec l'État."], ["Y a-t-il une cantine ?", "Oui, avec des repas cuisinés sur place."]] },
  ],
  fin: { titre: "Venez visiter l'école", texte: "Prenez rendez-vous avec le secrétariat." },
});
