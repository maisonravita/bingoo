// Modèle « Damier » : plats cuisinés livrés, d'après une maquette de Jean (bleu roi, titre énorme, bandeau en damier). Photos générées : modèle seulement.
import { fabrique } from "./_fabrique.mjs";
export const { nom, slugBase, metier, design, images, nav, sections, journal } = fabrique({
  nom: "Damier", slug: "damier", metier: "Plats livrés, dark kitchen, livraison de repas", style: "Bleu roi et jaune", marque: "DAMIER", bouton: "Commander", email: "hello@damier-repas.fr",
  photo: "bold food photography, blue sky background, burger in a blue box held by a hand, high detail, no text, no logo, no brand, no watermark",
  theme: { rayon: 24, majuscules: true, polices: { titres: "Anton", texte: "Inter", import: "family=Anton&family=Inter:wght@400;500;600", graisseTitre: 400 }, couleurs: { fond: "#F4F6FF", texte: "#0B1A6E", doux: "#4A5592", accent: "#2541D8", surAccent: "#fff", carte: "#FFFFFF", doux2: "#E6EBFF", ligne: "#D2DAFA", sombre: "#1A2FB0" } },
  nav: [["Menu", "menu"], ["L'histoire", "histoire"], ["Livraison", "livraison"], ["Questions", "faq"]],
  hero: { type: "photo", titre: "Des bons plats livrés chez vous", texte: "Cuisinés par nos chefs avec des produits frais, livrés prêts à réchauffer et à savourer.", bouton: "Commander", ancre: "menu", bouton2: "Voir le menu", photo: "A hand holding up a juicy cheeseburger in a blue cardboard box against a bright blue sky", alt: "Un burger dans sa boîte bleue" },
  sections: [
    { id: "bandeau", type: "bandeau", fond: "accent", mots: ["Frais", "Bon", "Livré", "Prêt en 5 minutes"] },
    { id: "histoire", type: "duo", fond: "sombre", sous: "L'histoire", titre: "Bien manger, sans y passer des heures", texte: "Nous sommes partis d'une idée simple : rendre une cuisine saine et gourmande accessible à tout le monde, livrée en moins de 30 minutes.", points: [["Cuisiné le jour même", "Rien n'est congelé."], ["Emballages recyclables", "Pour tous nos plats."]], photo: "A grilled cheese sandwich and fries in blue packaging on a blue background", alt: "Des plats en boîte bleue" },
    { id: "menu", type: "cartes", sous: "Menu", titre: "Les plats de la semaine", cartes: [{ titre: "Double gourmand", texte: "Double bœuf, cheddar, bacon", prix: "14 €", photo: "A tall double burger with melted cheese, blue background" }, { titre: "Le piquant", texte: "Poulet épicé, avocat", prix: "12 €", photo: "A spicy chicken burger with avocado, blue background" }, { titre: "Ailes croustillantes", texte: "8 pièces, sauce maison", prix: "9 €", photo: "Crispy chicken wings close-up" }, { titre: "Bol frais", texte: "Riz, légumes, sauce sésame", prix: "11 €", photo: "A fresh rice bowl with vegetables, blue background" }] },
    { id: "livraison", type: "etapes", fond: "doux", sous: "Livraison", titre: "Comment ça marche", etapes: [["Choisissez", "Sur le site, en 1 minute."], ["On cuisine", "Votre plat est préparé à la commande."], ["On livre", "En moins de 30 minutes."]] },
    { id: "faq", type: "faq", sous: "Questions", titre: "Questions fréquentes", questions: [["Où livrez-vous ?", "Dans toute la ville et la proche banlieue."], ["Y a-t-il un minimum ?", "15 € de commande, livraison offerte dès 25 €."]] },
  ],
  fin: { titre: "Une petite faim ?", texte: "Commandez maintenant, c'est chez vous dans 30 minutes." },
});
