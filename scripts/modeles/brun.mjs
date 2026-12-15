// Modèle « Brun » : architecture d'intérieur, d'après la maquette « Vivida » (photo plein cadre, capitales, chiffres en grille, projets).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Brun", slug: "brun", metier: "Architecte d'intérieur, décoration", style: "Noyer et lin", marque: "brun", bouton: "Nous contacter", email: "bonjour@brun-interieurs.fr",
  photo: "interior design photography, warm walnut wood and leather, moody warm light, high detail, no text, no logo, no watermark, no people",
  theme: { rayon: 0, majuscules: true, polices: { titres: "Manrope", texte: "Manrope", import: "family=Manrope:wght@400;500;600;700", graisseTitre: 600 }, couleurs: { fond: "#F1ECE6", texte: "#1C1612", doux: "#6B5F56", accent: "#2B1F17", carte: "#FFFFFF", doux2: "#E8E1D8", ligne: "#D9CFC3", sombre: "#2B1F17" } },
  nav: [["À propos", "apropos"], ["Projets", "projets"], ["Démarche", "demarche"], ["Questions", "faq"]],
  hero: { type: "photo", titre: "Des espaces qui vous parlent", texte: "Des intérieurs chaleureux, réfléchis, et faits pour être vécus.", bouton: "Demander un rendez-vous", ancre: "contact", photo: "A warm living room with a walnut coffee table, a sculptural black lamp, books and a leather armchair, moody light", alt: "Un salon chaleureux" },
  sections: [
    { id: "apropos", type: "chiffres", sous: "À propos", titre: "Beaux, mais surtout pratiques", chiffres: [["6", "ans d'expérience"], ["44", "intérieurs aménagés"], ["82", "projets suivis"]] },
    { id: "projets", type: "cartes", sous: "Projets", titre: "Nos réalisations", colonnes: 3, cartes: [{ titre: "Chêne chaud", texte: "Rangements sur mesure en chêne naturel.", photo: "A dark living room with a large leather sofa and wood paneling" }, { titre: "Verre et métal", texte: "Une cuisine ouverte en métal patiné.", photo: "A dark bronze kitchen island with a stone vase, warm light" }, { titre: "Truffe", texte: "Une chambre douce, tout en nuances de brun.", photo: "A bedroom with brown linen bedding and a wooden bench, soft light" }] },
    { id: "demarche", type: "etapes", fond: "doux", sous: "Démarche", titre: "Comment nous travaillons", etapes: [["Visite", "Nous découvrons votre lieu et votre façon de vivre."], ["Projet", "Plans, matériaux et budget, présentés en images."], ["Réalisation", "Nous coordonnons les artisans jusqu'au dernier coussin."]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Vos questions", questions: [["Travaillez-vous sur de petites surfaces ?", "Oui, d'un studio à une maison entière."], ["Combien coûte un projet ?", "Le premier rendez-vous est offert ; le devis dépend de la surface et de l'accompagnement."]] },
  ],
  fin: { titre: "Parlons de votre intérieur", texte: "Premier rendez-vous offert, chez vous ou en visio." },
});
