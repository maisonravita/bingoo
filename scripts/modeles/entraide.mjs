// Modèle « Entraide » : association humanitaire, ONG, d'après les maquettes de Jean (vert profond et vert vif, compteur de dons, chiffres).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Entraide", slug: "entraide", metier: "Association, ONG, fondation, collecte de dons", style: "Vert profond et vert vif", marque: "Entraide", bouton: "Faire un don", email: "contact@entraide-asso.fr",
  photo: "humanitarian documentary photography, smiling children and volunteers, warm natural light, dignified, high detail, no text, no logo, no watermark",
  theme: { rayon: 24, polices: { titres: "Nunito Sans", texte: "Nunito Sans", import: "family=Nunito+Sans:wght@400;600;800", graisseTitre: 700 }, couleurs: { fond: "#F4F7F2", texte: "#102F21", doux: "#56695F", accent: "#B5EA4A", surAccent: "#102F21", carte: "#FFFFFF", doux2: "#E6EFE2", ligne: "#D7E3D2", sombre: "#0E4A33" } },
  nav: [["Nos actions", "actions"], ["Qui sommes-nous", "nous"], ["Impact", "impact"], ["Questions", "faq"]],
  hero: { type: "carte", titre: "Agir avec bienveillance", texte: "Chaque geste apporte réconfort, soins et espoir aux enfants et aux familles qui en ont le plus besoin.", bouton: "Faire un don", ancre: "contact", bouton2: "Devenir bénévole", pastille: ["385 970 € collectés", "86 % de l'objectif atteint"], photo: "Joyful children running on a dirt path in a lush green village, documentary style", alt: "Des enfants qui courent" },
  sections: [
    { id: "nous", type: "duo", sous: "Qui sommes-nous", titre: "Portés par la compassion, guidés par l'humanité", texte: "Tout a commencé par une visite et une promesse : revenir. Aujourd'hui, nos bénévoles apportent l'éducation, l'eau potable et un accompagnement durable.", points: [["Transparence", "Comptes publiés chaque année."], ["Sur le terrain", "Des équipes locales."]], photo: "A group of smiling children and an elderly woman posing together, warm light", alt: "Des familles souriantes" },
    { id: "impact", type: "chiffres", fond: "sombre", sous: "Impact", titre: "Ce que vos dons ont permis", chiffres: [["22", "communautés aidées"], ["65", "projets terminés"], ["850", "bénévoles"]] },
    { id: "actions", type: "cartes", sous: "Nos actions", titre: "Où va votre argent", colonnes: 3, cartes: [{ titre: "Éducation", texte: "Écoles, fournitures, soutien.", photo: "Children studying in a simple classroom, warm light" }, { titre: "Eau potable", texte: "Puits et filtres.", photo: "Children drinking clean water from a tap in a village" }, { titre: "Urgences", texte: "Aide après les catastrophes.", photo: "Volunteers handing out supplies in a community" }] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Mon don est-il déductible ?", "Oui, 66 % de votre don est déductible de vos impôts."], ["Comment devenir bénévole ?", "Écrivez-nous : nous vous présentons nos missions."]] },
  ],
  fin: { titre: "Faites briller l'espoir", texte: "Un don ponctuel ou mensuel, en toute sécurité." },
});
