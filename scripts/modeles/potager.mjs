// Modèle « Potager » : restaurant de salades et bols, d'après la maquette « restaurant carte ». Photos générées : sur le modèle seulement,
// jamais sur le site d'un vrai restaurant (consigne de Jean : on n'invente pas d'image pour un restaurant).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Potager", slug: "potager", metier: "Restaurant de salades et bols frais", style: "Vert tendre", marque: "potager", bouton: "Commander", email: "bonjour@potager-resto.fr",
  photo: "fresh food photography, overhead, natural daylight, vibrant vegetables, high detail, no text, no logo, no watermark",
  theme: { rayon: 26, polices: { titres: "DM Serif Display", serif: true, texte: "DM Sans", import: "family=DM+Serif+Display&family=DM+Sans:wght@400;500;700", graisseTitre: 400 }, couleurs: { fond: "#FBF8F1", texte: "#1E2B1F", doux: "#5F6B5F", accent: "#2F6B3A", carte: "#FFFFFF", doux2: "#EEF2E4", ligne: "#E3E6D8", sombre: "#1E2B1F" } },
  nav: [["La carte", "carte"], ["Nos produits", "produits"], ["Infos", "faq"]],
  hero: { type: "split", sur: "Fait maison chaque matin", titre: "Des bols frais, de saison et pleins de goût", texte: "Légumes de producteurs locaux, céréales complètes et sauces maison, à emporter ou sur place.", bouton: "Voir la carte", ancre: "carte", bouton2: "Commander", photo: "A colorful salad bowl with quinoa, avocado, roasted sweet potato and greens, top view on a light table", alt: "Un bol de salade coloré" },
  sections: [
    { id: "carte", type: "cartes", sous: "La carte", titre: "Nos bols du moment", cartes: [{ titre: "Bol du jardin", texte: "Quinoa, avocat, patate douce, pousses", prix: "12,50 €", photo: "A green salad bowl with avocado and quinoa, top view" }, { titre: "Poulet rôti", texte: "Riz complet, poulet, chou rouge, sésame", prix: "13,90 €", photo: "A bowl with roasted chicken, brown rice and red cabbage, top view" }, { titre: "Méditerranée", texte: "Boulgour, feta, concombre, olives", prix: "12,90 €", photo: "A mediterranean bowl with feta, cucumber and olives, top view" }, { titre: "Saumon & agrumes", texte: "Saumon, orange, fenouil, herbes", prix: "14,50 €", photo: "A bowl with salmon, orange slices and fennel, top view" }] },
    { id: "produits", type: "duo", fond: "doux", sous: "Nos produits", titre: "Ce que vous mangez vient d'ici", texte: "Nos légumes arrivent chaque matin de fermes à moins de 80 km. Tout est préparé sur place, sans plats tout prêts.", points: [["Producteurs locaux", "Nommés sur notre ardoise."], ["Fait maison", "Sauces, pickles et graines torréfiées."]], photo: "Crates of fresh seasonal vegetables on a wooden counter in a restaurant kitchen", alt: "Légumes frais en cagettes" },
    { id: "faq", type: "faq", sous: "Infos", titre: "Bon à savoir", questions: [["Horaires ?", "Du lundi au samedi, de 11 h 30 à 21 h."], ["Options végétariennes ?", "Plus de la moitié de la carte, et tout se compose à votre goût."]] },
  ],
  fin: { titre: "Une petite faim ?", texte: "Commandez en ligne et récupérez votre bol en 10 minutes." },
});
