// Modèle « Smash » : burger, fast-food, d'après une maquette de Jean (titre énorme orange et noir, burger qui flotte, produits en cartes).
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Smash", slug: "smash", metier: "Burger, fast-food", style: "Crème et orange", marque: "SMASH", bouton: "Commander", email: "hello@smash-burger.fr",
  photo: "dynamic burger food photography, floating ingredients, cream background, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 22, majuscules: true, polices: { titres: "Anton", texte: "Inter", import: "family=Anton&family=Inter:wght@400;500;600", graisseTitre: 400 }, couleurs: { fond: "#FBF1E4", texte: "#161210", doux: "#6F625A", accent: "#F47A20", surAccent: "#fff", carte: "#FFFFFF", doux2: "#F5E6D1", ligne: "#EAD8BF", sombre: "#161210" } },
  nav: [["Menu", "menu"], ["Signatures", "signatures"], ["Adresses", "adresses"], ["Questions", "faq"]],
  hero: { type: "geant", titre: "VRAI GOÛT", couleurTitre: "#F47A20", mots: ["Bœuf français", "Pain brioché", "Frites maison"], texte: "Des burgers généreux, des ingrédients de qualité et des saveurs franches, prêts en 10 minutes.", bouton: "Commander", ancre: "menu", photo: "A towering cheeseburger with flying onion rings, tomato and lettuce, splashes of sauce, cream background", alt: "Un burger généreux" },
  sections: [
    { id: "menu", type: "cartes", sous: "Menu", titre: "Nos burgers signatures", cartes: [{ titre: "Le Fumé", texte: "Bœuf, cheddar, sauce barbecue", prix: "11,90 €", photo: "A smoky BBQ burger on a cream background" }, { titre: "Le Piquant", texte: "Poulet croustillant, sauce épicée", prix: "10,90 €", photo: "A crispy spicy chicken burger, cream background" }, { titre: "Le Fondant", texte: "Double cheddar fondu", prix: "12,90 €", photo: "A cheesy melt burger with dripping cheese" }, { titre: "Le Végé", texte: "Galette de légumes, avocat", prix: "10,50 €", photo: "A veggie burger with avocado and lettuce" }] },
    { id: "signatures", type: "chiffres", fond: "sombre", sous: "Pourquoi nous", titre: "Fait minute, fait maison", chiffres: [["100 %", "bœuf français"], ["10 min", "pour être servi"], ["0", "conservateur"]] },
    { id: "adresses", type: "liste", sous: "Adresses", titre: "Où nous trouver", lignes: [["Centre-ville", "Sur place, à emporter, livraison", "11 h - 23 h"], ["Gare", "À emporter", "11 h - 22 h"]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Bon à savoir", questions: [["Livrez-vous ?", "Oui, via notre site et les applis de livraison."], ["Viande halal ?", "Oui, sur demande dans nos deux restaurants."]] },
  ],
  fin: { titre: "Une faim de burger ?", texte: "Commandez en ligne, récupérez en 10 minutes." },
});
